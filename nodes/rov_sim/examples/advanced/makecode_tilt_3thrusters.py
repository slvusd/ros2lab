# =============================================================================
# makecode_tilt_3thrusters.py — steer a 3-thruster ROV by TILTING a micro:bit.
# Written for MakeCode (https://makecode.microbit.org, switch the editor to Python). Not on the website.
# =============================================================================
# Pool page address:  ...?thrusters=3      (t1 red/left, t2 green/right, t3 the ONE up/down thruster)
# Tilt forward (top edge down, away from you) = forward, tilt back = reverse.
# Tilt right = turn right, tilt left = turn left. Button B = up, button A = down.
# Going backward the steering is reversed, like a car: tilt back and right = the tail swings right.
# (Delete the two lines "if forward < 0: turn = -turn" if you would rather not have that.)
# Lying on the table (even a bit crooked) = stopped: there is a dead zone, and a bigger one for left/right
# so that forward and reverse win over small sideways tilts.
# Same serial line as the program that worked:  serial.write_line("p:t1,1")
# Close the MakeCode serial window before clicking "Connect micro:bit / Pico" on the pool page.
# =============================================================================

# Tilt is read as acceleration, about 1000 = one full "g". Tilted 10 degrees it reads about 170, 35 degrees about 590.
FORWARD_DEAD = 200      # forward/back: no power until tilted about 11 degrees
TURN_DEAD = 320         # left/right: bigger, about 18 degrees
FULL = 600              # about 35 degrees = full power
FORWARD_SIGN = -1       # if forward and reverse are the wrong way round on your micro:bit, change -1 to 1
TURN_SIGN = 1           # if left and right are the wrong way round, change 1 to -1


def clamp(v: number):
    return max(-1, min(1, v))


def tilt(raw: number, dead: number):
    size = abs(raw)
    if size < dead:                           # inside the dead zone: stopped, however crooked the table is
        return 0
    v = min(1, (size - dead) / (FULL - dead)) # power grows smoothly from 0 at the edge of the dead zone to 1
    v = Math.round(v * 100) / 100             # 2 decimals keeps every line short
    if raw < 0:
        return -v
    return v


def send(channel: str, value: number):
    serial.write_line("p:" + channel + "," + str(value))


def on_forever():
    forward = tilt(FORWARD_SIGN * input.acceleration(Dimension.Y), FORWARD_DEAD)
    turn = tilt(TURN_SIGN * input.acceleration(Dimension.X), TURN_DEAD)
    if forward < 0:                           # reversing: steer like a car, the tail goes the way you tilt
        turn = -turn
    up = 0
    if input.button_is_pressed(Button.B):
        up = 1
    if input.button_is_pressed(Button.A):
        up = -1
    send("t1", clamp(forward + turn))         # left thruster works harder to turn right
    send("t2", clamp(forward - turn))         # right thruster
    send("t3", up)                            # the single up/down thruster (+ is up)
    basic.pause(100)
basic.forever(on_forever)
