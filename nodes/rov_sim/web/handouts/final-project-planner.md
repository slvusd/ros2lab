# Final Project Planning Organizer

**Name:** ______________________  **Period:** ______

Fill this out **before** you write code. Use real numbers, not guesses.

> **input:** what goes in: a tilt, button, touch or reading

> **output:** what comes out: a message, then the ROV moves

> **protocol:** an agreement on what a message looks like

> **sensor:** measures something and gives your program a number

> **mapping:** a number in one range becomes the matching one in another

## 1. Input

| What will you use to steer? | Your answer |
|---|---|
| Which sensor or button? (tilt, button A, button B, logo touch) | |
| How does your code read it? | |

## 2. Raw readings

Print the raw value and write down what you actually measure, holding the board level, then tilted each way. Real sensors never hit the textbook numbers. A button is just not pressed or pressed.

| Min | Middle | Max |
|---|---|---|
| | | |

## 3. Outputs: what should the ROV do?

Each way you can move your input should do one thing. Use the channels on the cheat sheet (`t1`, `t2`, `t3`, `claw`, ...).

| Input position | What the ROV should do | Which channel? |
|---|---|---|
| One end (tilt forward, button A, ...) | | |
| Middle (resting) | Stop | |
| The other end (tilt back, button B, ...) | | |
| Button pressed (if you use one) | | |

## 4. Mapping

| Your measured range goes in, the simulator's range comes out. | Your answer |
|---|---|
| Raw range, from ____ to ____ | |
| Simulator range, from ____ to ____ | |
| What does the middle send? | |

## 5. Message design (the protocol)

Write each message exactly as it goes on the wire. Check it against the cheat sheet: prefix, channel, comma, value.

| Situation | The exact message |
|---|---|
| Full forward | |
| Stopped | |
| Full reverse | |
| Anything else you send (claw, second thruster) | |

## 6. Challenge: make it decide

Your program can read the simulator too: `r:depth` (metres below the surface), `r:heading`, `r:pitch`, `r:speed`, `r:accel`. Write **rules** that change what the controls do. An input can come from the **micro:bit** (tilt, buttons, the logo) or from the **simulator** (a reading).

| If (the condition) | Input from the micro:bit or the simulator? | Then (the exact messages you send) |
|---|---|---|
| | | |
| | | |
| | | |

Ideas: below a certain depth the thrusters go half power. Touch the logo to **pretend the link is lost**, and the ROV must surface.

## 7. Loop plan

| Each time through the loop | Your answer |
|---|---|
| Steps, in order | |
| Sleep per loop (ms) and why. The pool handles about 16 lines a second. | |

## 8. Test plan

How will you know each piece works **before** you connect to the simulator? Print it first.

| Test | What I should see when it is right |
|---|---|
| 1. Raw reading | |
| 2. Mapped value | |
| 3. The whole message | |

## 9. Goal

Pick one or invent your own: a second axis, a button for the claw, smoothing a jittery reading, a dead zone around center, or **two micro:bits steering one ROV over radio** (see the radio handout).

| | Your answer |
|---|---|
| My goal | |
