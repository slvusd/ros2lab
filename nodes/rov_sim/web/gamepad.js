// gamepad.js — drive the ROV with a game controller (Chrome's Gamepad API; tested with the "standard" layout that Logitech, Xbox and PlayStation pads report). No DOM here except readPads(), so
// readPad() is tested in Node. The sticks are analog: the page adds them to what the keys and switches say (computeCommand's `analog`).
//   left stick   up / down = forward / reverse (steering reverses going backward, like a car), left / right = turn (a bigger dead zone, so forward and reverse win)
//   right stick  up / down = the up/down thruster(s), left / right = slide sideways (6 and 8 thrusters)
//   RT / LT      up / down too (the triggers)       RB / LB   open / close the claw (hold)       d-pad left / right   roll the claw (hold)       A   G: let go / hand the ring to the crew       X   nose / claw
export const FORWARD_DEAD = 0.15, TURN_DEAD = 0.25;             // stick dead zones: resting sticks are never exactly 0, and a crooked table must not move the ROV
const dead = (v, d) => { const a = Math.abs(v); return a < d ? 0 : Math.round(Math.sign(v) * (a - d) / (1 - d) * 100) / 100; };   // 0 inside the dead zone, then 0..1 smoothly
const clamp = (v) => Math.max(-1, Math.min(1, v));

/** One gamepad (the browser's object, or a plain {axes, buttons} in tests) as { fwd, turn, up, strafe, claw, a, x } (analog -1..1, claw -1/0/1, a and x pressed). */
export function readPad(gp) {
  const ax = (i) => (gp && gp.axes && Number.isFinite(gp.axes[i]) ? gp.axes[i] : 0);
  const b = (i) => (gp && gp.buttons && gp.buttons[i] ? (typeof gp.buttons[i] === "object" ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : Number(gp.buttons[i])) : 0);
  const fwd = 0 - dead(ax(1), FORWARD_DEAD);                                     // (a stick pushed up reads negative)
  let turn = dead(ax(0), TURN_DEAD);
  if (fwd < 0) turn = 0 - turn;                                                  // going backward the steering is reversed, like a car: the tail goes the way you push
  return {
    fwd, turn,
    up: clamp(0 - dead(ax(3), FORWARD_DEAD) + b(7) - b(6)),
    strafe: dead(ax(2), TURN_DEAD),
    claw: (b(5) > 0.5 ? 1 : 0) - (b(4) > 0.5 ? 1 : 0),
    wrist: (b(15) > 0.5 ? 1 : 0) - (b(14) > 0.5 ? 1 : 0),                         // the d-pad right / left rolls the claw
    a: b(0) > 0.5, x: b(2) > 0.5,
  };
}

/** The first connected gamepad in the browser as a readPad() result plus its name, or null. (Chrome only shows a pad after a button is pressed on it with the page in front.) */
export function readPads() {
  const list = typeof navigator !== "undefined" && navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : [];
  if (!list.length) return null;
  return { ...readPad(list[0]), id: list[0].id, standard: list[0].mapping === "standard" };
}
