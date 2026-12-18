// verify.mjs — bot-proves every one of the 432 nights beatable unseen
// (breadth-first start -> crank -> exit on open tiles) and recounts the
// campaign totals the footer and title claim. Run: node dev/verify.mjs
import { DISTRICTS, MEDALS_PER_LEVEL, NIGHTS_PER_DISTRICT } from "../game/src/config.js";
import { makeLevel, proveBeatable } from "../game/src/levels.js";

let proven = 0, wardens = 0, pearls = 0;
for (let d = 0; d < DISTRICTS.length; d++) {
  for (let n = 0; n < NIGHTS_PER_DISTRICT; n++) {
    const level = makeLevel(d, n);
    if (proveBeatable(level)) proven += 1;
    else console.error("UNPROVEN", DISTRICTS[d].name, n);
    wardens += level.guards.length;
    pearls += level.pearls.length;
  }
}
const levels = DISTRICTS.length * NIGHTS_PER_DISTRICT;
console.log(JSON.stringify({
  levels, proven, wardens, pearls,
  medals: levels * MEDALS_PER_LEVEL,
  districts: DISTRICTS.length,
}, null, 2));
if (proven !== levels) process.exit(1);
