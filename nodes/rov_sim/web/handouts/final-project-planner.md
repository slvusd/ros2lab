# Final Project Planning Organizer

**Name:** ______________________  **Period:** ______

Fill this out **before** you write code. Use real numbers, not guesses.

## 1. Input device and pins

> **ADC:** turns a voltage into a number

| Which device, and which pins? Include power and ground. | Your answer |
|---|---|
| Device (pot, joystick, micro:bit) | |
| Signal pin (GP or pin number) | |
| Power pin and ground pin | |

## 2. Raw readings

Print the raw value and write down what you actually measure. Real pots rarely reach the textbook min and max. A Pico reads `0` to `65535`, a micro:bit `0` to `1023`.

| Min | Middle | Max |
|---|---|---|
| | | |

## 3. Mapping

> **mapping:** a number in one range becomes the matching number in another

| Your measured range goes in, the simulator's range comes out. | Your answer |
|---|---|
| Raw range, from ____ to ____ | |
| Simulator range, from ____ to ____ | |
| What does center / stopped send? | |
| In words, how does the mapping work? | |

## 4. Message design

> **protocol:** an agreement on what a message looks like

Write each message exactly as it goes on the wire. Check it against the cheat sheet: prefix, channel, comma, value.

| Situation | The exact message |
|---|---|
| Full forward | |
| Stopped | |
| Full reverse | |

## 5. Class design

> **class:** a blueprint that bundles data with the code that uses it

> **attribute:** a value an object remembers, like `self.pin`

> **method:** a function that belongs to a class

Name of your class: ______________________

| Attributes (what it remembers), for example pin, raw min, raw max | Why it needs it |
|---|---|
| | |
| | |
| | |

| Method, for example `read`, `map`, `send` | What does it do? | What does it return? |
|---|---|---|
| | | |
| | | |
| | | |

If a method returns nothing, write "nothing".

## 6. Loop plan

| Each time through the loop | Your answer |
|---|---|
| Steps, in order | |
| Sleep per loop (ms) and why. The simulator handles about 16 lines a second. | |

## 7. Test plan

How will you know each piece works **before** you connect to the simulator? Print it first.

| Test | What I should see when it is right |
|---|---|
| 1. Raw reading | |
| 2. Mapped value | |
| 3. The whole message | |

## 8. Stretch goal

Pick one or invent your own: a second axis, a button for the claw, smoothing a jittery reading, or a dead zone around center.

| | Your answer |
|---|---|
| My stretch goal | |
| What would I change in my plan? | |
