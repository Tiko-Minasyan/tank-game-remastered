// Analytical demand, no combat or pilot. Rules from enemies.ts, Level II
// Classic. Treat the individual draws as independent, including armor.
function combine(a, b) {
  const out = Array(a.length + b.length - 1).fill(0);
  a.forEach((p, i) => b.forEach((q, j) => (out[i + j] += p * q)));
  return out;
}
function extras(n, probability) {
  let mass = [1];
  for (let i = 0; i < n; i++)
    mass = combine(mass, [1 - probability, probability]);
  return mass;
}
// Six waves. Triangles on 1 and 4. Remaining shapes have 4, 5 or 6 members.
let counts = Array(12).fill(0).concat(1);
for (let i = 0; i < 4; i++)
  counts = combine(counts, [0, 0, 0, 0, 1 / 8, 3 / 8, 4 / 8]);
const ordinary = extras(84, 0.65 * 0.3);
const cost = Array(241).fill(0);
counts.forEach((p, n) => {
  if (p)
    combine(ordinary, extras(n, 0.3)).forEach((q, armor) => {
      cost[84 + n + armor] += p * q;
    });
});
const sum = (a) => a.reduce((s, v) => s + v, 0);
console.log({
  expected: sum(cost.map((p, i) => p * i)),
  p95: cost.findIndex((_, i) => sum(cost.slice(0, i + 1)) >= 0.95),
  over159: sum(cost.slice(160)),
});
