# Topic protocol for Pico and micro:bit (plain text lines)

One line = one message. The same lines are used over USB serial (Pico) and over
the micro:bit radio. No libraries are needed on the device: just `print()` and
string splitting.

| Prefix | Line | Direction | Meaning |
|---|---|---|---|
| `p:` publish | `p:temp,23.5` | device -> Mac | publish a value on channel `temp` |
| `s:` subscribe | `s:led` | device -> Mac | "send me messages for channel `led`" |
| `r:` request | `r:depth` | device -> Mac | "send me channel `depth` **once**, now" (answered with one `m:` line) |
| `m:` message | `m:led,1` | Mac -> device | a value for channel `led` |

Rules
- `r:` is **only in the browser ROV pool**, not in ROS2 (there a node subscribes). It is the easy first step: ask, read one `m:` line, no repeating needed. The ROS bridge ignores it.
- Channel names: lower-case letters, digits and `_`, not starting with a digit
  (the Mac bridge cleans other names up, e.g. `Bad Name!` -> `bad_name_`).
- Value = everything after the **first** comma. Numbers and text only.
- Re-send `s:<name>` every few seconds so a bridge started later still learns it.
- Radio packets are 32 bytes max, so keep the whole line (`m:led,1`) short.

## ROS topics the bridge creates (`<ns>` = `pico` or `microbit`)
| Line | ROS topic | Type |
|---|---|---|
| `p:temp,23.5` | `/<ns>/temp` | `std_msgs/Float32` if the value is a number, else `std_msgs/String` |
| `s:led` | `/<ns>/in/led` | `std_msgs/String`; whatever is published there is sent to the device as `m:led,<text>` |

- A channel's type is fixed by its first message; later messages of the other type are dropped with a warning.
- The bridge creates at most 32 publishers and 32 subscribers, so stray packets cannot flood ROS.
- To send a number to a device, publish its text:
  `ros2 topic pub --once /pico/in/led std_msgs/msg/String "{data: '1'}"`
- Radio is a shared, unencrypted broadcast. Every micro:bit in the group hears
  every line, so a micro:bit "subscribes" by ignoring `m:` lines for other channels.
  Give boards distinct channel names (e.g. `team3_temp`) so topics do not collide.

## The ROV pool simulator (browser version, `nodes/rov_sim/web/`)
Click **Connect micro:bit / Pico** (Chrome, Edge or a Chromebook; https or localhost) and the page speaks these same lines over USB at 115200 baud.
No bridge or ROS is involved. Example: `p:t1,0.5` runs thruster 1 at half power; `s:depth` then makes the page send `m:depth,0.82` readings.

The channels, their units, the safety rules (the thrusters stop when the cable is unplugged) and worked examples are documented **once**, in the page's own
help, so they cannot drift: [`nodes/rov_sim/web/help.md`](../nodes/rov_sim/web/help.md) (the **Help** button on the page opens it as `help.html#microcontrollers`).
