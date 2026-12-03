# Serial Protocol Cheat Sheet

**Name:** ______________________  **Period:** ______

> **serial:** bytes sent one after another

> **protocol:** an agreement on how a message looks

> **baud rate:** bits per second, same on both ends: `115200`

> **ADC:** turns a voltage into a number

> **mapping:** a number in one range becomes the matching one in another

## 1. What a message looks like

| Message | What it means |
|---|---|
| `p:t1,0.5` | thruster 1, half power forward |
| `p:t2,-1.0` | thruster 2, full reverse |
| `p:t1,0` | thruster 1, stopped |

- `p:` is the **prefix**: publish a value. `t1` is the **channel**: which thruster. Then a comma, then the **value**.
- A **newline** ends the line. No newline, no message.
- The value is from `-1` to `1`. Bigger is clamped. Not a number, and the line is ignored.
- A thruster **keeps its last value** until you send a new one. If your program freezes, it keeps going, so send `p:t1,0` to stop.
- Boot messages and debug prints are ignored, so printing extra is safe.
- To get data **back**, send `r:depth` and the pool answers once with `m:depth,0.82`. See the back.

## 2. Sending one line

`print()` writes a line out over USB serial and adds the newline for you. It is the same on the Pico and the micro:bit.

| You write | Notes |
|---|---|
| `print("p:t1,0.5")` | a fixed line |
| `print("p:t1," + str(x))` | a number must become text first |
| `print("p:t1,%.2f" % x)` | rounds to 2 places and keeps the line short |

## 3. Raw reading to the simulator's range

Mapping asks one question: **how far along its range is the reading?** Then find the same spot in the new range.

| | Low | Middle | High |
|---|---|---|---|
| Your pot (measure it) | `min` | `middle` | `max` |
| Simulator | `-1.0` | `0` | `1.0` |

Three steps to put in order: subtract the low end, divide by the span (now `0` to `1`), stretch and shift to `-1` to `1`. Use the min and max you measured, not the textbook ones.

## 4. Pacing

Put a short sleep in the loop, about `50` to `100` ms. The pool handles about 16 lines a second. With no sleep the port backs up and the ROV lags.

## 5. Common problems

| What you see | Try this |
|---|---|
| "Could not open the port" | One program per port. Close Thonny or the editor's serial window first. |
| Nothing moves | Missing newline (if you skipped `print`) or wrong channel. Check the pool's log. |
| `TypeError` building the line | You added a number to a string. Use `str()` or `%`. |
| The ROV jumps or ignores you | The value is out of range or not a number. Print the exact line and compare it to section 1. |

---

## Examples (back)

Little pieces to copy the *idea* from. You still write the program. Every `print` is one message.

### A. Send a message

```python
print("p:t1,0.5")                # a fixed line: thruster 1, half power
power = 0.25
print("p:t1," + str(power))      # build the line from a number
print("p:t1,%.2f" % power)       # same, rounded to 2 places
```

### B. Stop

```python
print("p:t1,0")                  # send this when the knob is centered, or when you quit
```

### C. Read a raw number

```python
# Pico
from machine import ADC
pot = ADC(26)
raw = pot.read_u16()             # 0 to 65535

# micro:bit
from microbit import pin0
raw = pin0.read_analog()         # 0 to 1023
```

### D. Wait a little each time through the loop

```python
time.sleep(0.05)                 # Pico (after import time)
sleep(50)                        # micro:bit (milliseconds)
```

### E. Ask for one reading, then use the answer

You send `r:depth`. The pool answers with one line, like `m:depth,0.82`.

```python
print("r:depth")                       # ask once
line = "m:depth,0.82"                  # what comes back (you read it from the port)
parts = line.split(",")                # ["m:depth", "0.82"]
depth = float(parts[1])                # 0.82 as a number
```

`s:depth` instead keeps the answers coming, but you must send it again every few seconds. Start with `r:`.

### F. Check it before you send it

```python
msg = "p:t1,%.2f" % power
print(msg)                       # run in Thonny first: does it look like section 1?
```

### G. Thonny and the pool

- **Test in Thonny.** Your `print` lines show in the Shell. Check them there first.
- **Run for the pool.** Save the program on the Pico as `main.py`, close Thonny, unplug and replug, then click **Connect micro:bit / Pico** in the pool.

### H. Pico vs micro:bit

| | Raspberry Pi Pico 2 | micro:bit |
|---|---|---|
| Analog read, and its range | `ADC(26).read_u16()`, `0` to `65535` | `pin0.read_analog()`, `0` to `1023` |
| Analog pins | `GP26`, `GP27`, `GP28` (pins 31, 32, 34) | `pin0`, `pin1`, `pin2` |
| Sleep | `time.sleep(0.05)` | `sleep(50)` (milliseconds) |
| Port on a Mac | `/dev/tty.usbmodem*` | `/dev/tty.usbmodem*` |
