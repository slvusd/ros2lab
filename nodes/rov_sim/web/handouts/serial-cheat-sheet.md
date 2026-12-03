# micro:bit Cheat Sheet: Controlling the ROV

> **serial:** bytes sent one after another

> **protocol:** an agreement on how a message looks

> **baud rate:** bits per second, same on both ends: `115200`

> **sensor:** measures something and gives your program a number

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

`print()` writes a line out over USB serial and adds the newline for you. On the micro:bit it goes straight to the USB cable.

| You write | Notes |
|---|---|
| `print("p:t1,0.5")` | a fixed line |
| `print("p:t1," + str(x))` | a number must become text first |
| `print("p:t1,%.2f" % x)` | rounds to 2 places and keeps the line short |

## 3. Raw reading to the simulator's range

Mapping asks one question: **how far along its range is the reading?** Then find the same spot in the new range.

| | Low | Middle | High |
|---|---|---|---|
| Your sensor (measure it) | `min` | `middle` | `max` |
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

### B. Stop, and a decision

```python
print("p:t1,0")                  # send this when the board is level, or when you quit

from microbit import pin_logo
if pin_logo.is_touched():        # micro:bit v2: touch the gold logo
    print("p:t1,0")              # do something different, for example
```

### C. Read a raw number

```python
# micro:bit: built-in sensors, no wiring
from microbit import accelerometer, button_a
x = accelerometer.get_x()        # tilt left or right, near 0 when level
y = accelerometer.get_y()        # tilt toward you (+) or away (-)
pressed = button_a.is_pressed()  # True or False
```

### D. Wait a little each time through the loop

```python
sleep(50)                        # milliseconds (from microbit import sleep)
```

### E. Ask for one reading, then use the answer (micro:bit)

You send `r:depth`. The pool answers with one line, like `m:depth,0.82`.

```python
from microbit import uart, sleep
uart.init(115200)                      # once, at the top
print("r:depth")                       # ask once
sleep(200)                             # give the pool a moment to answer
line = uart.readline()                 # the answer, or None if nothing came
if line:
    text = str(line, "utf-8").strip()  # "m:depth,0.82"
    depth = float(text.split(",")[1])  # 0.82 as a number
```

`s:depth` instead keeps the answers coming, but you must send it again every few seconds. Start with `r:`.

### F. Thonny and the pool

- **Test in Thonny.** Build the message in a variable, `print` it, and check it in the Shell before you send it.
- **Run for the pool.** Flash the program onto the board, close Thonny's Shell or serial window (only one program can hold the port), then click **Connect micro:bit / Pico** in the pool, and choose your micro:bit.

### G. The sensors you can use

| What | Code | Notes |
|---|---|---|
| Tilt left or right | `accelerometer.get_x()` | near `0` when level |
| Tilt toward or away | `accelerometer.get_y()` | away from you is negative |
| Button A or B | `button_a.is_pressed()` | `True` or `False` |
| Logo touch | `pin_logo.is_touched()` | micro:bit v2 only |
