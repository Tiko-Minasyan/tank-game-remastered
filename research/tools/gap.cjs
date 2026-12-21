// Proposal only. One simultaneous rail crossing during a lateral scan.
// Position 40..1310, 80 px hull. Fuel in tenths. Max fuel dominates at
// equal x since any action can be declined and regen is capped.
const { rng } = require("./legacy.cjs"),
  assert = require("node:assert/strict");
const random = rng(7701);
const tests = Array.from({ length: 120 }, (_, i) => ({
  x: [40, 270, 675, 1080, 1310][i % 5],
  fuel: [0, 780, 1550][i % 3],
  gap: 160 + Math.floor(random() * 1031),
  escortOffset: Math.floor(random() * 241) - 120,
}));
function route({ x, fuel, gap, escortOffset }, lead, delay, width, escort) {
  let now = new Map([[x, fuel]]);
  // Held neutral until the reaction budget is over. No assumed input before tell.
  for (let t = 1; t <= lead + 30; t++) {
    const next = new Map();
    for (const [p, f] of now) {
      for (const v of t <= delay
        ? [0]
        : f >= 20
          ? [-12, -6, 0, 6, 12]
          : [-6, 0, 6]) {
        const q = Math.max(40, Math.min(1310, p + v));
        if (t >= lead && Math.abs(q - gap) > (width - 80) / 2) continue;
        if (
          escort &&
          t >= lead - 6 &&
          t <= lead + 10 &&
          (Math.abs(q - (gap + escortOffset)) < 52.5 ||
            (escort === 2 && Math.abs(q - (gap - escortOffset)) < 52.5))
        )
          continue;
        const reserve = Math.abs(v) === 12 ? f - 20 : Math.min(1550, f + 7);
        if ((next.get(q) ?? -1) < reserve) next.set(q, reserve);
      }
    }
    now = next;
    if (!now.size) return false;
  }
  return true;
}
const report = {
  assumptions:
    "120 synthetic states, neutral latency, clamped fuel, one rail event lasting 31 ticks, optional 25px shots (true = one, 2 = symmetric pair) from -6 to +10 ticks",
  cases: [],
};
for (const [width, lead, delay, escort] of [
  [196, 90, 12, false],
  [196, 120, 12, false],
  [196, 150, 12, false],
  [196, 180, 12, false],
  [196, 180, 12, true],
  [180, 180, 12, true],
  [196, 180, 12, 2],
  [240, 180, 12, 2],
  [300, 180, 12, 2],
  [240, 180, 12, true],
  [196, 180, 18, false],
]) {
  const failed = tests.filter((s) => !route(s, lead, delay, width, escort));
  report.cases.push({
    width,
    lead,
    delay,
    escort,
    accepted: tests.length - failed.length,
    exampleFailure: failed[0] ?? null,
  });
}
assert(!route({ x: 40, fuel: 0, gap: 1260 }, 60, 10, 196, false));
assert(route({ x: 675, fuel: 0, gap: 675 }, 60, 10, 196, false));
console.log(JSON.stringify(report, null, 2));
