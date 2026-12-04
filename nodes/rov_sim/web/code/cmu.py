# cmu.py — the student's "CMU-style" window, written in Python for Brython (it runs in the browser, see code.js).
# It gives a student program:
#   app, Rect, Circle, Oval, Line, Polygon, Label, rgb, distance      the drawing part of CMU CS Academy's graphics
#   onKeyPress(key) onKeyRelease(key) onKeyHold(keys) onStep()        the event functions, CMU's way (they are optional)
#   onMousePress(x, y) onMouseRelease(x, y) onMouseMove(x, y) onMouseDrag(x, y)
#   rov.t1 ... rov.t8, rov.stop(), rov.depth, rov.heading             the ROV: what the student program is for
# The page's own keyboard and mouse driving are switched off in this mode (app.js), so the thrusters answer only to this program.
# code.js runs this file once (window.rovRun / window.rovStop are made here), then each Run button press calls rovRun(source).
from browser import document, window

WIDTH, HEIGHT = 400, 400
SPECIAL_KEYS = {"ArrowUp": "up", "ArrowDown": "down", "ArrowLeft": "left", "ArrowRight": "right", " ": "space", "Enter": "enter",
                "Backspace": "backspace", "Tab": "tab", "Escape": "escape", "Shift": "shift", "Control": "control", "Alt": "alt", "Meta": "meta"}


def key_name(key):
    """The name CMU gives a key: 'a', 'A' (with shift), '5', 'up', 'down', 'left', 'right', 'space', 'enter' ..."""
    return SPECIAL_KEYS.get(key, key)


def rgb(r, g, b, opacity=100):
    return "rgba(%d,%d,%d,%s)" % (max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b))), max(0, min(100, opacity)) / 100)


def distance(x1, y1, x2, y2):
    return ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5


def css(color):
    """CMU colour names are camelCase ('lightBlue'); the canvas wants them in lower case."""
    return color.lower() if isinstance(color, str) else color


class App:
    def __init__(self):
        self.width, self.height = WIDTH, HEIGHT
        self.background = "white"
        self.stepsPerSecond = 30
        self.shapes = []
        self.stopped = False

    def stop(self):
        self.stopped = True


app = App()


class Shape:
    """What every shape shares: fill, border, opacity, rotateAngle, visible, toFront() and toBack()."""
    def __init__(self, fill="black", border=None, borderWidth=2, opacity=100, rotateAngle=0, visible=True, dashes=False):
        self.fill, self.border, self.borderWidth = fill, border, borderWidth
        self.opacity, self.rotateAngle, self.visible, self.dashes = opacity, rotateAngle, visible, dashes
        app.shapes.append(self)

    def toFront(self):
        app.shapes.remove(self); app.shapes.append(self)

    def toBack(self):
        app.shapes.remove(self); app.shapes.insert(0, self)

    def delete(self):
        if self in app.shapes:
            app.shapes.remove(self)

    def hitsShape(self, other):
        return self.left < other.right and other.left < self.right and self.top < other.bottom and other.top < self.bottom

    # -- drawing --
    def center_for_rotation(self):
        return self.centerX, self.centerY

    def draw(self, ctx):
        if not self.visible:
            return
        ctx.save()
        ctx.globalAlpha = max(0, min(100, self.opacity)) / 100
        if self.rotateAngle:
            cx, cy = self.center_for_rotation()
            ctx.translate(cx, cy); ctx.rotate(self.rotateAngle * 3.141592653589793 / 180); ctx.translate(-cx, -cy)
        ctx.beginPath()
        self.path(ctx)
        if self.fill is not None and self.fills:
            ctx.fillStyle = css(self.fill); ctx.fill()
        if self.border is not None:
            ctx.strokeStyle = css(self.border); ctx.lineWidth = self.borderWidth
            ctx.setLineDash([6, 4] if self.dashes else []); ctx.stroke()
        ctx.restore()

    fills = True


class Rect(Shape):
    def __init__(self, left, top, width, height, **kw):
        Shape.__init__(self, **kw)
        self.left, self.top, self.width, self.height = left, top, width, height

    right = property(lambda s: s.left + s.width)
    bottom = property(lambda s: s.top + s.height)

    def _get_cx(self): return self.left + self.width / 2
    def _set_cx(self, v): self.left = v - self.width / 2
    def _get_cy(self): return self.top + self.height / 2
    def _set_cy(self, v): self.top = v - self.height / 2
    centerX = property(_get_cx, _set_cx)
    centerY = property(_get_cy, _set_cy)

    def path(self, ctx):
        ctx.rect(self.left, self.top, self.width, self.height)

    def hits(self, x, y):
        return self.left <= x <= self.right and self.top <= y <= self.bottom


class Oval(Shape):
    def __init__(self, centerX, centerY, width, height, **kw):
        Shape.__init__(self, **kw)
        self.centerX, self.centerY, self.width, self.height = centerX, centerY, width, height

    left = property(lambda s: s.centerX - s.width / 2)
    right = property(lambda s: s.centerX + s.width / 2)
    top = property(lambda s: s.centerY - s.height / 2)
    bottom = property(lambda s: s.centerY + s.height / 2)

    def path(self, ctx):
        ctx.ellipse(self.centerX, self.centerY, abs(self.width) / 2, abs(self.height) / 2, 0, 0, 6.283185307179586)

    def hits(self, x, y):
        a, b = self.width / 2, self.height / 2
        return a > 0 and b > 0 and ((x - self.centerX) / a) ** 2 + ((y - self.centerY) / b) ** 2 <= 1


class Circle(Oval):
    def __init__(self, centerX, centerY, radius, **kw):
        Oval.__init__(self, centerX, centerY, 2 * radius, 2 * radius, **kw)

    def _get_r(self): return self.width / 2
    def _set_r(self, v): self.width = self.height = 2 * v
    radius = property(_get_r, _set_r)


class Line(Shape):
    fills = False

    def __init__(self, x1, y1, x2, y2, fill="black", lineWidth=2, **kw):
        Shape.__init__(self, fill=fill, **kw)
        self.x1, self.y1, self.x2, self.y2, self.lineWidth = x1, y1, x2, y2, lineWidth

    centerX = property(lambda s: (s.x1 + s.x2) / 2)
    centerY = property(lambda s: (s.y1 + s.y2) / 2)

    def path(self, ctx):
        ctx.moveTo(self.x1, self.y1); ctx.lineTo(self.x2, self.y2)

    def draw(self, ctx):
        self.border, self.borderWidth = self.fill, self.lineWidth                  # a line is drawn in its "fill" colour, like CMU's
        Shape.draw(self, ctx)


class Polygon(Shape):
    def __init__(self, *points, **kw):
        Shape.__init__(self, **kw)
        self.points = list(points)

    def _pairs(self):
        return [(self.points[i], self.points[i + 1]) for i in range(0, len(self.points) - 1, 2)]

    centerX = property(lambda s: sum(p[0] for p in s._pairs()) / max(1, len(s._pairs())))
    centerY = property(lambda s: sum(p[1] for p in s._pairs()) / max(1, len(s._pairs())))
    left = property(lambda s: min(p[0] for p in s._pairs()))
    right = property(lambda s: max(p[0] for p in s._pairs()))
    top = property(lambda s: min(p[1] for p in s._pairs()))
    bottom = property(lambda s: max(p[1] for p in s._pairs()))

    def path(self, ctx):
        pts = self._pairs()
        if not pts:
            return
        ctx.moveTo(pts[0][0], pts[0][1])
        for x, y in pts[1:]:
            ctx.lineTo(x, y)
        ctx.closePath()


class Label(Shape):
    def __init__(self, value, centerX, centerY, size=12, bold=False, italic=False, font="arial", align="center", fill="black", **kw):
        Shape.__init__(self, fill=fill, **kw)
        self.value, self.centerX, self.centerY, self.size, self.bold, self.italic, self.font, self.align = value, centerX, centerY, size, bold, italic, font, align

    def draw(self, ctx):
        if not self.visible:
            return
        ctx.save()
        ctx.globalAlpha = max(0, min(100, self.opacity)) / 100
        ctx.font = "%s%s%spx %s" % ("italic " if self.italic else "", "bold " if self.bold else "", self.size, self.font)
        ctx.textBaseline = "middle"
        ctx.textAlign = {"left": "left", "right": "right"}.get(self.align, "center")
        if self.rotateAngle:
            ctx.translate(self.centerX, self.centerY); ctx.rotate(self.rotateAngle * 3.141592653589793 / 180); ctx.translate(-self.centerX, -self.centerY)
        if self.fill is not None:
            ctx.fillStyle = css(self.fill); ctx.fillText(str(self.value), self.centerX, self.centerY)
        if self.border is not None:
            ctx.strokeStyle = css(self.border); ctx.lineWidth = self.borderWidth; ctx.strokeText(str(self.value), self.centerX, self.centerY)
        ctx.restore()


# ---------- the ROV ----------
class Rov:
    """rov.t1 = 0.8 turns thruster 1 on at 80% forward; -1 .. 1; rov.stop() stops them all. Sent to the pool after every step and every key."""
    NAMES = ("t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8")

    def __init__(self):
        object.__setattr__(self, "power", {n: 0 for n in self.NAMES})

    def __setattr__(self, name, value):
        if name not in self.NAMES:
            raise AttributeError("the ROV has thrusters t1 ... t8 (rov." + name + " is not one of them)")
        self.power[name] = max(-1, min(1, float(value)))

    def __getattr__(self, name):
        if name in Rov.NAMES:
            return self.power[name]
        if name == "depth":
            return window.rovState().depth
        if name == "heading":
            return window.rovState().heading
        raise AttributeError("the ROV has no " + name)

    def stop(self):
        for n in self.NAMES:
            self.power[n] = 0


rov = Rov()
sent = ""


def flush(force=False):
    """Hand the thruster powers to the pool (only when they changed)."""
    global sent
    text = "{" + ",".join('"%s":%s' % (n, round(rov.power[n], 3)) for n in Rov.NAMES) + "}"
    if text != sent or force:
        sent = text
        window.rovCmd(text)


# ---------- running the student's program ----------
canvas = document["rovcanvas"]
ctx = canvas.getContext("2d")
env = {}                   # the student program's globals
held = {}                  # e.code -> the key's name, for every key that is down
mouse_down = False
timer_id = None
failed = False


def report(exc):
    global failed
    failed = True
    line = getattr(exc, "lineno", None)
    window.rovCodeError(type(exc).__name__ + ": " + str(exc) + (" (line %s)" % line if line else ""))
    stop(False)


def call(name, *args):
    f = env.get(name)
    if f is None or not callable(f) or failed:
        return
    try:
        f(*args)
    except Exception as exc:
        report(exc)


def draw():
    ctx.save()
    ctx.clearRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = css(app.background) if app.background else "white"
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    for s in list(app.shapes):
        try:
            s.draw(ctx)
        except Exception as exc:
            report(exc)
            break
    ctx.restore()


def step():
    global timer_id
    if held:
        call("onKeyHold", list(held.values()))
    call("onStep")
    draw()
    flush()
    if app.stopped:
        stop(True)
    elif timer_id is not None and app.stepsPerSecond != step.rate:       # app.stepsPerSecond = 60 in the student's program
        window.clearInterval(timer_id)
        timer_id = start_timer()


def start_timer():
    step.rate = max(1, min(60, app.stepsPerSecond))
    return window.setInterval(step, int(1000 / step.rate))


step.rate = 30


def stop(zero=True):
    """Stop the program's steps; the thrusters go to zero (so a program that dies can not leave one running)."""
    global timer_id
    if timer_id is not None:
        window.clearInterval(timer_id)
        timer_id = None
    held.clear()
    if zero:
        rov.stop()
    flush(True)
    window.rovStopped()


def on_keydown(ev):
    if env.get("onKeyPress") is None and env.get("onKeyHold") is None and env.get("onKeyRelease") is None:
        return
    ev.preventDefault()                                       # (the arrow keys and space must not scroll the page)
    if ev.repeat or ev.code in held or ev.ctrlKey or ev.metaKey:
        return
    held[ev.code] = key_name(ev.key)
    call("onKeyPress", held[ev.code])
    flush()


def on_keyup(ev):
    name = held.pop(ev.code, None)
    if name is not None:
        call("onKeyRelease", name)
        flush()


def release_all(ev=None):
    """The window lost the keyboard (the student clicked away): every held key counts as let go, so no thruster stays on."""
    global mouse_down
    for code in list(held):
        call("onKeyRelease", held.pop(code))
    if mouse_down:
        mouse_down = False
    flush()


def where(ev):
    r = canvas.getBoundingClientRect()
    return round((ev.clientX - r.left) * WIDTH / r.width), round((ev.clientY - r.top) * HEIGHT / r.height)


def on_mousedown(ev):
    global mouse_down
    canvas.focus()
    mouse_down = True
    x, y = where(ev)
    call("onMousePress", x, y)
    flush()


def on_mouseup(ev):
    global mouse_down
    if mouse_down:
        mouse_down = False
        x, y = where(ev)
        call("onMouseRelease", x, y)
        flush()


def on_mousemove(ev):
    x, y = where(ev)
    call("onMouseDrag" if mouse_down else "onMouseMove", x, y)
    flush()


canvas.bind("keydown", on_keydown)
canvas.bind("keyup", on_keyup)
canvas.bind("blur", release_all)
canvas.bind("mousedown", on_mousedown)
canvas.bind("mousemove", on_mousemove)
document.bind("mouseup", on_mouseup)

NAMESPACE = {"app": app, "rov": rov, "Rect": Rect, "Circle": Circle, "Oval": Oval, "Line": Line, "Polygon": Polygon, "Label": Label, "rgb": rgb, "distance": distance}


def run(source):
    """The Run button: forget the last program, start this one."""
    global env, failed, mouse_down
    stop(True)
    app.shapes.clear()
    app.background, app.stepsPerSecond, app.stopped = "white", 30, False
    failed, mouse_down = False, False
    env = dict(NAMESPACE)
    env["__name__"] = "__main__"
    try:
        exec(source, env)
    except Exception as exc:                                   # a mistake in the program itself (a SyntaxError shows its line)
        draw()
        report(exc)
        return
    draw()
    global timer_id
    timer_id = start_timer()
    window.rovRunning()


window.rovRun = run
window.rovStop = lambda: stop(True)
window.rovReady()
