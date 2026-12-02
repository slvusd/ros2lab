// The second (down) camera and the Cameras view. Run: node --test nodes/rov_sim/web/
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startView, VIEWS, parseConfig } from "../../config.js";

const app = readFileSync(new URL("../../app.js", import.meta.url), "utf8"), html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

test("?view=cams is a view; the Cameras button is in the toolbar, hidden until the camera is on", () => {
  assert.ok(VIEWS.includes("cams")); assert.equal(startView("?view=CAMS", "ranger2027beta"), "cams");
  assert.match(html, /<button data-view="cams" id="camsbtn" style="display:none"/, "hidden in the page itself");
  assert.match(app, /\$\("camsbtn"\)\.style\.display = cfg\.camera \? "" : "none"/, "shown only when the camera is on in the config");
  assert.match(app, /v0 === "cams" && !cfg\.camera \? "orbit"/, "?view=cams without the camera starts in Orbit");
  assert.equal(parseConfig("?mission=ranger2027beta").camera, true); assert.equal(parseConfig("?mission=ranger2027beta&camera=off").camera, false);
});

test("the Cameras view draws no pool (only the two pictures), and there are two cameras: forward and straight down", () => {
  assert.match(app, /if \(view !== "cams"\) renderScene\(\)/);
  assert.match(app, /document\.body\.classList\.toggle\("camsonly"/);
  assert.match(app, /const downCam = new THREE\.PerspectiveCamera/); assert.match(app, /downCam\.rotation\.set\(-Math\.PI \/ 2, -Math\.PI \/ 2, 0\)/, "straight down, the top of the picture is the front of the ROV");
  assert.match(app, /camFeeds = \[\{ cam: rovCam.*\{ cam: downCam/s);
  assert.match(html, /id="camdownview"/); assert.match(html, /body\.camsonly #cam, body\.camsonly #camdown/);
});

test("the down camera hangs under the bottom of the ROV, looking straight down; the two cameras sit side by side", () => {
  assert.match(app, /downCam\.position\.set\(0\.10, -H - 0\.08, 0\)/, "under the bottom frame");
  assert.match(html, /<div id="camrow">[\s\S]*id="cam"[\s\S]*id="camdown"[\s\S]*<\/div>\s*<\/div>/);
  assert.match(html, /#camrow \{ display: flex; gap: 8px/);
});

test("the Alt stick is drawn (a ring, a dot and words) and its dead zone is big enough that a swipe's nudge of the pointer does not turn the ROV", async () => {
  const { mouseStickFrom, MOUSE_DEAD_PX } = await import("../../controls.js");
  assert.ok(MOUSE_DEAD_PX >= 16);
  assert.equal(mouseStickFrom(12, -10), null, "a nudge of a few pixels is nothing");
  assert.match(app, /function drawStick\(\)/); assert.match(html, /#altstick \.dot/);
});

test("in the Cameras view the thruster / sensor panel floats on top of the pictures", () => {
  assert.match(html, /body\.camsonly #hud \{ z-index: 10;/);
});
