// legacy.js — import this (first) in a test that checks MECHANICS (grips, the stairs, the fish, the mixing of thrusters ...) and not the pace: its numbers were made when the thrusters were 3.7 times
// stronger (side and vertical 0.5 of max_thrust, buoyancy 1.5 N), and it runs at that strength. The speeds the page has now are checked in physics.test.js ("realistic speeds").
import { TUNING, BUOYANCY_MODES } from "../physics.js";
TUNING.side = 0.5; TUNING.vert = 0.5;
BUOYANCY_MODES.positive = 1.5; BUOYANCY_MODES.negative = -1.5;
