# rov_joy.launch.py — drive the rov_sim pool with a joystick. Run (after `source mac/env.sh`):
#   ros2 launch launch/rov_joy.launch.py
# Starts the pool (rov_bridge.py: the browser tab runs the physics, so keep it visible), joy_node (reads the controller) and rov_joy.py (turns /joy into thruster commands).
# Then open http://localhost:8000. Wrong sticks? `python nodes/rov_sim/rov_joy.py --probe` shows the axis numbers.
import os

from launch import LaunchDescription
from launch.actions import ExecuteProcess
from launch_ros.actions import Node

SIM = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "nodes", "rov_sim")


def generate_launch_description():
    return LaunchDescription([
        ExecuteProcess(cmd=["python", os.path.join(SIM, "rov_bridge.py")], output="screen"),
        Node(package="joy", executable="joy_node", parameters=[{"device_id": 0, "deadzone": 0.05}]),
        ExecuteProcess(cmd=["python", os.path.join(SIM, "rov_joy.py")], output="screen"),
    ])
