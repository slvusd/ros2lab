# Two micro:bits, One ROV (Radio)

> **radio:** the micro:bit sends short messages through the air to other micro:bits

> **group:** a number (0 to 255). Only micro:bits on the same group hear each other

> **gateway:** a third micro:bit, plugged into the computer, that passes messages between the radio and USB

## 1. How it works

The messages are the **same lines** as on the cheat sheet. Only the way they travel changes.

| Step | What happens |
|---|---|
| Pilot micro:bit | `radio.send("p:t1,0.5")` sends one line through the air |
| Gateway micro:bit | hears it and prints it to USB, unchanged |
| The pool | gets the line from the gateway's USB port and moves the ROV |
| Back the other way | the pool's `m:` answers go to the gateway, then out over radio |

Radio messages are **32 bytes at most**, so keep lines short. A line has no newline here; the gateway adds it.

## 2. The three jobs

| Job | Who |
|---|---|
| Gateway: flash `gateway.py`, set its `GROUP`, plug into the computer, connect the pool to **its** port | Your teacher or one student |
| Pilot 1 and pilot 2: your own program, powered by a battery pack or any USB power | Two students |
| Open the pool and click **Connect micro:bit / Pico**, choose the gateway | Anyone |

Each team uses its **own group number**, so the other teams do not hear you.

## 3. Sending and reading over radio

```python
import radio
radio.config(group=7)             # the same number as the gateway
radio.on()
radio.send("p:t1,0.5")            # one message, no newline, 32 bytes or fewer
```

```python
radio.send("r:depth")             # ask once
sleep(300)
line = radio.receive()            # a text line, or None if nothing came
if line and line.startswith("m:depth,"):
    depth = float(line.split(",")[1])
```

Both pilots hear every `m:` answer, and any other line on the group. Check what a line starts with before you use it.

## 4. Split the job

Two pilots must not send the **same** thruster, because the last value wins. Decide who sends what.

| Pilot | Sends these channels | Controlled by |
|---|---|---|
| Pilot 1, the driver | `t1`, `t2` | |
| Pilot 2 | `t3`, `t4`, `claw` | |

## 5. Common problems

| What you see | Try this |
|---|---|
| Nothing reaches the ROV | The group numbers do not match, or the gateway is not the port you connected. |
| It works, then goes odd | Two pilots sending the same channel, or lines too long. Keep lines under 32 bytes. |
| The pool says it cannot open the port | Close Thonny's Shell. Only one program per port. |
| No answer to `r:depth` | A pilot must be listening with `radio.receive()` after asking. |
