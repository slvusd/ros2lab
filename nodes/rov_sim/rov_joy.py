#!/usr/bin/env python3
# =============================================================================
# rov_joy.py — drive the ROV with a real game controller (ROS 2 joy_node -> /sim/t1..t4)
# =============================================================================
# Run (three terminals, each after `source mac/env.sh`):
#   1. python nodes/rov_sim/rov_bridge.py                  the pool   (http://localhost:8000; keep that tab visible)
#   2. ros2 run joy joy_node                               reads the controller, publishes /joy
#   3. python nodes/rov_sim/rov_joy.py                     turns /joy into thruster commands
# Or all at once:  ros2 launch launch/rov_joy.launch.py
#
# Default layout (same idea as the browser's gamepad.js):
#   left stick   up/down = forward/reverse, left/right = turn (steering reverses going backward, like a car)
#   right stick  up/down = both vertical thrusters (up/down)
#   RB / LB      open / close the claw (hold)          Start (button 7): reset the pool
#
# Your controller's axes may be numbered differently. Find out which number is which stick with:
#   python nodes/rov_sim/rov_joy.py --probe        (move each stick and button; prints what changes)
# then set the numbers with parameters, e.g.:  python nodes/rov_sim/rov_joy.py --ros-args -p axis_up:=4
# =============================================================================
import sys

import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from sensor_msgs.msg import Joy
from std_msgs.msg import Empty, Float32

P = "/sim"
FORWARD_DEAD, TURN_DEAD = 0.15, 0.25        # resting sticks are never exactly 0; turning gets a bigger dead zone so forward wins


def clamp(v, lo=-1.0, hi=1.0):
    return max(lo, min(hi, v))


def dead(v, d):
    """0 inside the dead zone, then 0..1 smoothly."""
    a = abs(v)
    return 0.0 if a < d else (1 if v > 0 else -1) * (a - d) / (1 - d)


class RovJoy(Node):
    def __init__(self):
        super().__init__("rov_joy")
        # which /joy axis / button is which (a stick pushed UP reads negative on most controllers: set invert_* if yours doesn't)
        for name, default in (("axis_forward", 1), ("axis_turn", 0), ("axis_up", 4),
                              ("button_claw_open", 5), ("button_claw_close", 4), ("button_reset", 7)):
            self.declare_parameter(name, default)
        self.declare_parameter("invert_forward", False)
        self.declare_parameter("invert_up", False)
        self.declare_parameter("invert_turn", False)
        self.declare_parameter("claw_speed", 1.0)          # claw travel per second while a bumper is held (0 closed .. 1 open)
        self.t = [self.create_publisher(Float32, f"{P}/t{i}", 10) for i in (1, 2, 3, 4)]
        self.claw_pub = self.create_publisher(Float32, f"{P}/claw", 10)
        self.reset_pub = self.create_publisher(Empty, f"{P}/reset", 10)
        self.claw = 0.0
        self._last = self.get_clock().now()
        self._reset_down = False
        self.create_subscription(Joy, "/joy", self.on_joy, 10)
        self.get_logger().info("waiting for /joy (is `ros2 run joy joy_node` running?)")

    def on_joy(self, m):
        g = self.get_parameter
        # Helpers. m.axes is a list of numbers from -1 to +1, one per stick direction. ax(i) reads axis number i
        # (0.0 if this controller has no such axis); bt(i) does the same for buttons (0 = up, 1 = pressed).
        ax = lambda i: m.axes[i] if 0 <= i < len(m.axes) else 0.0
        bt = lambda i: m.buttons[i] if 0 <= i < len(m.buttons) else 0
        # s("invert_x") is the sign flip for a controller whose stick reads the other way: -1 if that parameter is true, else +1.
        s = lambda inv: -1.0 if g(inv).value else 1.0

        # ---- 1. Read the left stick as two numbers, each -1 .. +1 --------------------------------------------------
        # dead(v, d) first ignores a stick that is nearly centred (a resting stick reads 0.02, not 0.0), then rescales
        # what is left so it still reaches 1.0 at full travel. E.g. dead(0.5, 0.15) = (0.5 - 0.15) / 0.85 = 0.41.
        # On most controllers pushing a stick UP reads NEGATIVE, so forward needs a minus sign: stick up -> fwd > 0.
        fwd = -dead(ax(g("axis_forward").value), FORWARD_DEAD) * s("invert_forward")      # +1 full forward, -1 full reverse
        # Pushing RIGHT reads positive, so turn > 0 means "turn right". TURN_DEAD is bigger than FORWARD_DEAD,
        # so a stick that is only a little off to the side still drives straight instead of wandering.
        turn = dead(ax(g("axis_turn").value), TURN_DEAD) * s("invert_turn")               # +1 full right, -1 full left
        # Like a car: going backward, "right" should swing the tail right, which steers the ROV's nose left,
        # so the turn flips sign. (Sitting still, fwd == 0, there is no flip: left/right pivots on the spot.)
        if fwd < 0:
            turn = -turn
        # The right stick's up/down works the same way (up = negative on the controller, so the minus sign) and
        # drives both vertical thrusters together: +1 rises, -1 dives.
        up = -dead(ax(g("axis_up").value), FORWARD_DEAD) * s("invert_up")

        # ---- 2. Mix them into the four thrusters (send() clips each value to -1 .. +1) -----------------------------
        # t1 is the LEFT horizontal thruster and t2 the RIGHT. Equal values drive straight; a difference turns the ROV
        # toward the slower side. So to turn right, the left thruster works harder and the right one backs off:
        #   t1 = fwd + turn      t2 = fwd - turn
        # Examples (fwd, turn -> t1, t2):
        #   (0.5,  0.0) -> 0.5, 0.5     straight ahead at half speed
        #   (0.5,  0.3) -> 0.8, 0.2     ahead, curving right
        #   (0.0,  1.0) -> 1.0, -1.0    pivot right on the spot (left thruster forward, right thruster reverse)
        #   (1.0,  1.0) -> 2.0, 0.0     clipped to 1.0, 0.0: full speed ahead turning right costs some forward speed
        #   (-0.5, -0.3) -> -0.8, -0.2  reversing with the stick pushed right: the flip above turned +0.3 into -0.3,
        #                               so the left thruster backs harder and the nose swings LEFT, like a car in reverse
        self.send(0, fwd + turn)
        self.send(1, fwd - turn)
        self.send(2, up)                              # t3, t4: the vertical thrusters, the same value (rise / dive together)
        self.send(3, up)

        now = self.get_clock().now()
        dt = (now - self._last).nanoseconds / 1e9
        self._last = now
        move = bt(g("button_claw_open").value) - bt(g("button_claw_close").value)
        if move:
            self.claw = clamp(self.claw + move * g("claw_speed").value * dt, 0.0, 1.0)
            self.claw_pub.publish(Float32(data=self.claw))

        down = bool(bt(g("button_reset").value))
        if down and not self._reset_down:
            self.reset_pub.publish(Empty())
        self._reset_down = down

    def send(self, i, v):
        self.t[i].publish(Float32(data=float(clamp(v))))


class Probe(Node):
    """Print every axis / button that changes, so you can see which number is which."""

    def __init__(self):
        super().__init__("rov_joy_probe")
        self.axes = self.buttons = None
        self.create_subscription(Joy, "/joy", self.on_joy, 10)
        print("Move each stick and press each button (Ctrl+C to stop).", flush=True)

    def on_joy(self, m):
        if self.axes is None:
            self.axes, self.buttons = [0.0] * len(m.axes), [0] * len(m.buttons)    # joy_node only publishes on change, so this first message may already be mid-move
            print(f"{len(m.axes)} axes, {len(m.buttons)} buttons", flush=True)
        for i, b in enumerate(m.axes):
            if abs(self.axes[i] - b) > 0.3:
                print(f"axis {i}: {b:+.2f}", flush=True)
                self.axes[i] = b
        for i, b in enumerate(m.buttons):
            if self.buttons[i] != b:
                print(f"button {i}: {'pressed' if b else 'released'}", flush=True)
                self.buttons[i] = b


def main():
    probe = "--probe" in sys.argv
    args = [a for a in sys.argv if a != "--probe"]
    rclpy.init(args=args)
    node = Probe() if probe else RovJoy()
    try:
        rclpy.spin(node)
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    if not probe:                                   # stop everything when we quit
        for i in range(4):
            node.send(i, 0.0)
    node.destroy_node()
    if rclpy.ok():
        rclpy.shutdown()


if __name__ == "__main__":
    main()
