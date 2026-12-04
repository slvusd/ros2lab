// code.js — CODE MODE (?code=on, or the toolbar's Code button): a CMU-CS-Academy-style window where the student writes Python (run by Brython, in the browser)
// that drives the thrusters from the keyboard and the mouse, with onKeyPress, onKeyRelease, onKeyHold, onStep and the mouse functions.
// app.js switches its own keyboard / mouse / game-controller driving off in this mode: only this program moves the ROV. The window's Python half is code/cmu.py.
// What this file does: the window (title bar, editor, the 400 x 400 canvas, Run / Stop), loading Brython the first time it is needed, and the examples.
//   setupCode({ backend, getState, toast })   builds the window (getState() = the latest state from the sim, for rov.depth and rov.heading); returns { run, stop, win }

export const CODE_KEY = "rovCode";                                          // the editor's text is kept in this browser's storage between visits

/** ?code=on (or 1, true, yes): true. Anything else, or nothing: false. */
export function codeMode(search = "") {
  const v = new URLSearchParams(search).get("code");
  return v !== null && /^(on|1|true|yes)$/i.test(v.trim());
}

/** The thruster layout's vertical thrusters, for the examples' comments: the default 4-thruster ROV has t1 = left, t2 = right, t3 and t4 = up/down. */
export const EXAMPLES = {
  "Float up and down": `# Up / Down arrow keys: float the ROV up and down.
# t3 and t4 are the two up/down thrusters (the default 4-thruster ROV): + pushes up, - pushes down.
# Click the picture first so it gets your keys, then press the Up or Down arrow.
app.background = 'lightBlue'
title = Label('Up / Down arrows: float', 200, 30, size=18, bold=True)
depthLabel = Label('', 200, 370, size=18)
rovShape = Rect(170, 190, 60, 30, fill='gold', border='black')
Line(0, 100, 400, 100, fill='white')                  # (the water's surface is the top of the pool: 0 m)

def onKeyPress(key):                                  # runs once when a key goes down
    if key == 'up':
        rov.t3 = 0.8
        rov.t4 = 0.8
    elif key == 'down':
        rov.t3 = -0.8
        rov.t4 = -0.8

def onKeyRelease(key):                                # runs once when a key is let go
    if key == 'up':
        rov.t3 = 0
        rov.t4 = 0
    elif key == 'down':
        rov.t3 = 0
        rov.t4 = 0

def onStep():
    depthLabel.value = 'depth: ' + str(round(rov.depth, 2)) + ' m'
    rovShape.centerY = 100 + rov.depth * 90           # draw the ROV as deep as it is
`,
  "Float with onKeyHold": `# onKeyHold runs over and over while a key is down. keys is the list of keys that are down:
# keys[0] is the first one (this program only looks at one key at a time).
app.background = 'lightBlue'
Label('Hold the Up or Down arrow', 200, 40, size=18)
state = Label('stopped', 200, 200, size=30, bold=True)

def onKeyHold(keys):
    if keys[0] == 'up':
        rov.t3 = 0.8
        rov.t4 = 0.8
        state.value = 'going UP'
    elif keys[0] == 'down':
        rov.t3 = -0.8
        rov.t4 = -0.8
        state.value = 'going DOWN'

def onKeyRelease(key):
    rov.stop()
    state.value = 'stopped'
`,
  "Drive with the keys": `# W / S: forward and back. A / D: turn. Up / Down: float. Press a key to go, let go to stop.
# t1 = left thruster, t2 = right thruster, t3 and t4 = up / down.
app.background = 'lightBlue'
Label('W S A D drive    Up Down float', 200, 30, size=16)
info = Label('', 200, 370, size=16)

def onKeyPress(key):
    if key == 'w':
        rov.t1 = 0.8
        rov.t2 = 0.8
    elif key == 's':
        rov.t1 = -0.8
        rov.t2 = -0.8
    elif key == 'd':                              # turn right: the left thruster pushes, the right one pulls
        rov.t1 = 0.8
        rov.t2 = -0.8
    elif key == 'a':
        rov.t1 = -0.8
        rov.t2 = 0.8
    elif key == 'up':
        rov.t3 = 0.8
        rov.t4 = 0.8
    elif key == 'down':
        rov.t3 = -0.8
        rov.t4 = -0.8

def onKeyRelease(key):
    rov.stop()

def onStep():
    info.value = 'heading ' + str(round(rov.heading)) + '    depth ' + str(round(rov.depth, 2)) + ' m'
`,
  "Steer with the mouse": `# The mouse as the controller: click and drag inside this window.
# Left / right of the middle turns, above / below the middle drives forward / back. Let go to stop.
app.background = 'lightBlue'
Label('Press and drag the mouse', 200, 30, size=18)
Line(200, 0, 200, 400, fill='white')
Line(0, 200, 400, 200, fill='white')
dot = Circle(200, 200, 12, fill='red')

def steer(x, y):
    dot.centerX = x
    dot.centerY = y
    forward = (200 - y) / 200                     # the top of the window = full forward
    turn = (x - 200) / 200
    rov.t1 = (forward + turn) * 0.8
    rov.t2 = (forward - turn) * 0.8

def onMousePress(x, y):
    steer(x, y)

def onMouseDrag(x, y):
    steer(x, y)

def onMouseRelease(x, y):
    rov.stop()
    dot.centerX = 200
    dot.centerY = 200
`,
};
const FIRST_EXAMPLE = Object.keys(EXAMPLES)[0];

const CSS = `
#codewin { position: fixed; z-index: 20; right: 8px; top: 58px; width: 460px; background: rgba(8, 30, 50, .94); color: #fff; border-radius: 10px; box-shadow: 0 8px 30px #0008; font: 13px/1.35 -apple-system, system-ui, sans-serif; user-select: none; }
#codewin .cbar { display: flex; align-items: center; gap: 6px; padding: 6px 8px; cursor: move; border-radius: 10px 10px 0 0; background: rgba(255,255,255,.08); }
#codewin .cbar b { flex: 1; font-size: 13px; letter-spacing: .03em; }
#codewin button, #codewin select { background: #1d6f9f; color: #fff; border: 0; border-radius: 6px; padding: 4px 10px; font: inherit; cursor: pointer; }
#codewin button.run { background: #2fa866; font-weight: 600; } #codewin button.run.on { background: #f2b705; color: #111; }
#codewin button.quiet, #codewin select { background: rgba(255,255,255,.16); }
#codewin .body { padding: 8px; display: flex; flex-direction: column; gap: 6px; }
#codewin.min .body { display: none; }
#codewin textarea { width: 100%; box-sizing: border-box; height: 300px; resize: vertical; background: #fff; color: #1b1b1b; border: 1px solid #c8c8c8; border-radius: 6px; padding: 6px 8px; font: 12px/1.45 ui-monospace, Menlo, monospace; tab-size: 4; white-space: pre; overflow: auto; user-select: text; }
#codewin .tools { display: flex; gap: 6px; align-items: center; }
#codewin .tools select { flex: 1; min-width: 0; }
#codewin #rovcanvas { display: block; width: 240px; height: 240px; background: #fff; border-radius: 4px; outline: 3px solid transparent; align-self: center; cursor: crosshair; }
#codewin #rovcanvas:focus { outline-color: #f2b705; }
#codewin .hint { opacity: .75; font-size: 12px; }
#codewin .err { display: none; background: #5a1620; color: #ffd6da; border-radius: 6px; padding: 6px 8px; font: 12px/1.4 ui-monospace, Menlo, monospace; white-space: pre-wrap; user-select: text; }
body.codemode #switchbox, body.codemode #joys, body.codemode #keyhelp, body.codemode #altstick { display: none !important; }
`;

const loadScript = (src) => new Promise((resolve, reject) => {
  const s = document.createElement("script");
  s.src = src; s.onload = resolve; s.onerror = () => reject(new Error("could not load " + src));
  document.head.appendChild(s);
});

export function setupCode({ backend, getState = () => ({}), toast = () => {} }) {
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
  document.body.classList.add("codemode");
  const win = document.createElement("div"); win.id = "codewin";
  win.innerHTML = `<div class="cbar"><b>Code window</b><button class="quiet" id="codemin" title="Hide or show the window">&ndash;</button></div>
    <div class="body">
      <div class="tools"><select id="codeexample" aria-label="Examples"></select><button class="run" id="coderun" title="Run the program (Ctrl+Enter in the editor)">Run &#9654;</button><button class="quiet" id="codestop">Stop</button></div>
      <textarea id="codesrc" spellcheck="false" aria-label="Python program"></textarea>
      <div class="err" id="codeerr" role="alert"></div>
      <canvas id="rovcanvas" width="400" height="400" tabindex="0" aria-label="The program's window: click it to give it the keyboard"></canvas>
      <div class="hint" id="codehint">Run, then <b>click the picture</b> so it gets your keys (a yellow edge means it has them).</div>
    </div>`;
  document.body.appendChild(win);
  const $ = (id) => win.querySelector("#" + id);
  const src = $("codesrc"), err = $("codeerr"), runBtn = $("coderun"), sel = $("codeexample");

  // the editor's text, and the examples
  let saved = null; try { saved = localStorage.getItem(CODE_KEY); } catch (e) { /* no storage */ }
  src.value = saved || EXAMPLES[FIRST_EXAMPLE];
  sel.innerHTML = `<option value="">Examples…</option>` + Object.keys(EXAMPLES).map((n) => `<option>${n}</option>`).join("");
  sel.addEventListener("change", () => {
    if (!sel.value) return;
    if (src.value.trim() !== "" && !Object.values(EXAMPLES).includes(src.value) && !confirm("Replace what is in the editor with this example?")) { sel.value = ""; return; }
    src.value = EXAMPLES[sel.value]; sel.value = ""; remember(); showError("");
  });
  const remember = () => { try { localStorage.setItem(CODE_KEY, src.value); saved = src.value; } catch (e) { /* ignore */ } };
  src.addEventListener("input", remember);
  src.addEventListener("keydown", (e) => {
    e.stopPropagation();                                                   // typing in the editor is never a ROV key
    if (e.key === "Tab") { e.preventDefault(); document.execCommand("insertText", false, "    "); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
  });
  src.addEventListener("keyup", (e) => e.stopPropagation());

  // drag the window by its title bar; – hides the editor and picture
  $("codemin").addEventListener("click", () => win.classList.toggle("min"));
  win.querySelector(".cbar").addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const r = win.getBoundingClientRect(); win.style.right = "auto"; const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = (m) => { win.style.left = Math.max(0, Math.min(innerWidth - 60, m.clientX - dx)) + "px"; win.style.top = Math.max(0, Math.min(innerHeight - 30, m.clientY - dy)) + "px"; };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    e.preventDefault();
  });

  // what the Python half calls
  function showError(text) { err.textContent = text; err.style.display = text ? "block" : "none"; }
  window.rovCmd = (json) => { try { backend.cmd(JSON.parse(json)); } catch (e) { console.warn("rovCmd:", e); } };
  window.rovState = () => { const s = getState() || {}; return { depth: s.depth || 0, heading: (((s.yaw || 0) * 180 / Math.PI) % 360 + 360) % 360, pitch: s.pitch || 0, roll: s.roll || 0 }; };
  window.rovCodeError = (text) => showError(text);
  window.rovRunning = () => { runBtn.classList.add("on"); runBtn.innerHTML = "Running"; $("codehint").style.display = ""; $("rovcanvas").focus(); };
  window.rovStopped = () => { runBtn.classList.remove("on"); runBtn.innerHTML = "Run &#9654;"; };

  // Brython: loaded the first time Run is pressed, then cmu.py once; after that Run calls window.rovRun(source)
  let ready = null;
  function boot() {
    if (ready) return ready;
    ready = (async () => {
      await loadScript(new URL("./vendor/brython.min.js", import.meta.url).href);
      await loadScript(new URL("./vendor/brython_stdlib.js", import.meta.url).href);       // (before the first program runs, or its imports (math, random ...) are not found)
      const py = await (await fetch(new URL("./code/cmu.py", import.meta.url).href)).text();
      const got = new Promise((resolve) => { window.rovReady = resolve; });
      window.__BRYTHON__.runPythonSource(py, { pythonpath: [], id: "cmu" });          // (a mistake in cmu.py is thrown right here)
      await got;
    })().catch((e) => { ready = null; throw e; });
    return ready;
  }
  async function run() {
    showError("");
    const source = src.value;
    try {
      if (!ready) runBtn.textContent = "Loading…";
      await boot();
    } catch (e) { showError(String(e.message || e)); return; }
    window.rovRun(source);
  }
  const stop = () => { if (window.rovStop) window.rovStop(); else backend.cmd({ t1: 0, t2: 0, t3: 0, t4: 0, t5: 0, t6: 0, t7: 0, t8: 0, claw: 0 }); };
  runBtn.addEventListener("click", () => { runBtn.disabled = true; run().finally(() => { runBtn.disabled = false; }); });
  $("codestop").addEventListener("click", stop);
  return { run, stop, win };
}
