#!/usr/bin/env python3
# =============================================================================
# rov_bridge.py — ROS 2 <-> the browser simulator. No physics in here: the page runs it (web/sim/*.js).
# =============================================================================
# PROTOTYPE of "the ROS sim is a shell": same /sim topics as rov_sim.py, but the pool, ROV, fish, rings and missions are the
# browser version's. Run (after `source mac/env.sh`):
#   python nodes/rov_sim/rov_bridge.py            then open http://localhost:8000 (the page finds the bridge by itself)
# The browser tab must stay visible: the sim pauses while it is hidden, and the sensor topics go quiet.
#
# NODE   /rov_bridge
#   subscribes  /sim/t1 .. /sim/t8  std_msgs/Float32   thrusters -1..1 (the ones the chosen ROV has)
#               /sim/claw, /sim/wrist  Float32          claw 0..1, wrist -1..1
#               /sim/tool  String ("claw"|"nose"),  /sim/reset  Empty
#   publishes   /sim/imu (Imu), /sim/depth (Float32, m), /sim/heading (Float32, degrees)     only while the page is sending
# PARAMETERS  port (8000)
# =============================================================================
import json
import math
import os
import queue
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Imu
from std_msgs.msg import Empty, Float32, String

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
P = "/sim"
THRUSTERS = [f"t{i}" for i in range(1, 9)]
STALE = 0.5                      # seconds: no sensors from the page for this long = the page is gone or hidden, publish nothing


class Hub:
    """Between the ROS callbacks and the web threads."""
    def __init__(self):
        self.lock = threading.Lock()
        self.latched = {}        # last value of every thruster / claw / wrist / tool: replayed to a page that connects later
        self.clients = []        # one queue per open page
        self.sensors = None
        self.sensors_at = 0.0

    def command(self, msg):
        with self.lock:
            if "reset" not in msg:                 # a node that republishes the same value 50 times a second (joy_node) is forwarded once:
                msg = {k: v for k, v in msg.items() if self.latched.get(k) != v}     # the keyboard is not overwritten by an unchanged ROS value
                if not msg:
                    return
                self.latched.update(msg)
            for q in self.clients:
                q.put(msg)

    def add_client(self):
        q = queue.Queue()
        with self.lock:
            if self.latched:
                q.put(dict(self.latched))
            self.clients.append(q)
        return q

    def remove_client(self, q):
        with self.lock:
            if q in self.clients:
                self.clients.remove(q)

    def set_sensors(self, d):
        with self.lock:
            self.sensors, self.sensors_at = d, time.monotonic()

    def fresh_sensors(self):
        with self.lock:
            return self.sensors if self.sensors and time.monotonic() - self.sensors_at < STALE else None


def make_handler(hub):
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=WEB, **kw)

        def log_message(self, *a):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def do_GET(self):
            if self.path == "/ping":
                self.send_response(200)
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(b"rov_bridge")
                return
            if self.path != "/bridge":
                return super().do_GET()
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.end_headers()
            q = hub.add_client()
            try:
                while True:
                    try:
                        line = f"data: {json.dumps(q.get(timeout=5))}\n\n"
                    except queue.Empty:
                        line = ": keepalive\n\n"
                    self.wfile.write(line.encode())
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
            finally:
                hub.remove_client(q)

        def do_POST(self):
            if self.path == "/sensors":
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    d = json.loads(self.rfile.read(min(n, 2000)))
                    imu = d["imu"]
                    hub.set_sensors({"depth": float(d["depth"]), "heading": float(d["heading"]),
                                     "imu": {k: float(imu[k]) for k in ("roll", "pitch", "yaw", "gx", "gy", "gz", "ax", "ay", "az")}})
                except (ValueError, KeyError, TypeError):
                    pass
            self.send_response(204)
            self.end_headers()

    return Handler


class RovBridge(Node):
    def __init__(self, hub):
        super().__init__("rov_bridge")
        self.hub = hub
        self.declare_parameter("port", 8000)
        for name in THRUSTERS + ["claw", "wrist"]:
            self.create_subscription(Float32, f"{P}/{name}", lambda m, n=name: hub.command({n: float(m.data)}), 10)
        self.create_subscription(String, f"{P}/tool", lambda m: hub.command({"tool": m.data}), 10)
        self.create_subscription(Empty, f"{P}/reset", lambda m: hub.command({"reset": 1}), 10)
        self.imu_pub = self.create_publisher(Imu, f"{P}/imu", 10)
        self.depth_pub = self.create_publisher(Float32, f"{P}/depth", 10)
        self.heading_pub = self.create_publisher(Float32, f"{P}/heading", 10)
        self.create_timer(0.04, self.publish)

    def publish(self):
        s = self.hub.fresh_sensors()
        if not s:
            return
        d = s["imu"]
        m = Imu()
        m.header.stamp = self.get_clock().now().to_msg()
        m.header.frame_id = "rov_imu"
        cr, sr = math.cos(d["roll"] / 2), math.sin(d["roll"] / 2)
        cp, sp = math.cos(d["pitch"] / 2), math.sin(d["pitch"] / 2)
        cy, sy = math.cos(d["yaw"] / 2), math.sin(d["yaw"] / 2)
        m.orientation.w = cr * cp * cy + sr * sp * sy
        m.orientation.x = sr * cp * cy - cr * sp * sy
        m.orientation.y = cr * sp * cy + sr * cp * sy
        m.orientation.z = cr * cp * sy - sr * sp * cy
        m.angular_velocity.x, m.angular_velocity.y, m.angular_velocity.z = d["gx"], d["gy"], d["gz"]
        m.linear_acceleration.x, m.linear_acceleration.y, m.linear_acceleration.z = d["ax"], d["ay"], d["az"]
        self.imu_pub.publish(m)
        self.depth_pub.publish(Float32(data=s["depth"]))
        self.heading_pub.publish(Float32(data=s["heading"]))


def main():
    rclpy.init()
    hub = Hub()
    node = RovBridge(hub)
    port = node.get_parameter("port").value
    server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(hub))
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    node.get_logger().info(f"ROV pool (browser physics) is at http://localhost:{port}")
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()


if __name__ == "__main__":
    main()
