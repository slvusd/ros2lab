// Code mode: the address option, and that the examples the editor offers are the shape cmu.py expects. (The Python half runs in a browser: it is checked by hand / headless.)
// Run: node --test nodes/rov_sim/web/sim/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { codeMode, EXAMPLES } from "../../code.js";

test("?code=on turns code mode on; nothing else does", () => {
  for (const q of ["?code=on", "code=1", "?code=TRUE", "?x=1&code=yes"]) assert.equal(codeMode(q), true, q);
  for (const q of ["", "?code", "?code=off", "?code=0", "?code=maybe", "?mode=local"]) assert.equal(codeMode(q), false, q);
});

test("the examples only use what cmu.py gives a program", () => {
  const py = readFileSync(new URL("../../code/cmu.py", import.meta.url), "utf8");
  const events = ["onKeyPress", "onKeyRelease", "onKeyHold", "onStep", "onMousePress", "onMouseRelease", "onMouseMove", "onMouseDrag"];
  for (const e of events) assert.ok(py.includes(`"${e}"`), `cmu.py never calls ${e}`);
  const given = ["app", "rov", "Rect", "Circle", "Oval", "Line", "Polygon", "Label", "rgb", "distance"];
  for (const g of given) assert.ok(new RegExp(`"${g}": ${g}`).test(py), `cmu.py does not give programs ${g}`);
  for (const [name, code] of Object.entries(EXAMPLES)) {
    for (const m of code.matchAll(/^def (\w+)\(/gm)) assert.ok(events.includes(m[1]) || m[1] === "steer", `${name}: def ${m[1]} is not an event function`);
    for (const m of code.matchAll(/\brov\.(\w+)/g)) assert.ok(/^(t[1-8]|stop|depth|heading)$/.test(m[1]), `${name}: rov.${m[1]} does not exist`);
    for (const m of code.matchAll(/\b([A-Z]\w+)\(/g)) assert.ok(given.includes(m[1]), `${name}: ${m[1]}( is not given`);
  }
});

test("the first example floats up and down with the arrow keys, and no example uses Python's `in` (the students are new to CMU)", () => {
  const first = Object.values(EXAMPLES)[0];
  assert.match(first, /key == 'up'/); assert.match(first, /key == 'down'/); assert.match(first, /onKeyPress/); assert.match(first, /onKeyRelease/);
  assert.ok(Object.values(EXAMPLES).some((c) => c.includes("onKeyHold")), "one example shows onKeyHold");
  for (const [name, code] of Object.entries(EXAMPLES)) assert.doesNotMatch(code.replace(/#.*$/gm, ""), /\bin\b/, `${name} uses "in"`);
});
