// The classroom handouts (handouts/*.md, shown by handout.html) quote the serial protocol. These tests keep them honest.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { render } from "../../mdrender.js";
import { DeviceLink } from "../devicelink.js";
import { World } from "../world.js";
import { HANDOUTS } from "../../handouts/index.js";

const docs = Object.entries(HANDOUTS).map(([key, file]) => [key, readFileSync(new URL(`../../handouts/${file}`, import.meta.url), "utf8")]);

test("each handout renders with a title, tables and no leftovers", () => {
  for (const [key, md] of docs) {
    const html = render(md);
    assert.match(html, /<h1 id="[\w-]+">/, key);
    assert.ok(/<table>/.test(html), key);
    assert.ok(!/<script|undefined|\[object/i.test(html), key);
  }
});

test("every example message in the handouts is understood by the real protocol code", () => {
  const link = new DeviceLink(new World());
  let n = 0;
  for (const [key, md] of docs) {
    const quoted = [...md.matchAll(/["`]((?:p|s):[a-z0-9_]+(?:,[^"`]*)?)["`]/g)].map((m) => m[1]).filter((l) => !l.endsWith(",") && !l.includes("%"));
    for (const line of quoted) { n++; assert.ok(link.onLine(line, 0), `${key}: ${JSON.stringify(line)} is not understood`); }
  }
  assert.ok(n >= 4, `expected several example lines, found ${n}`);
});

test("the baud rate and the 3 forward / stop / reverse messages are right", () => {
  assert.ok(docs.find(([k]) => k === "cheatsheet")[1].includes("115200"));
  const link = new DeviceLink(new World());
  for (const v of ["1.0", "0", "-1.0"]) assert.ok(link.onLine(`p:t1,${v}`, 0));
});

test("no em or en dashes in the student text", () => {
  for (const [key, md] of docs) assert.ok(!/[–—]/.test(md), key);
});
