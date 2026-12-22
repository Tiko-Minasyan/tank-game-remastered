// Offline reproducibility checks, requiring only Node. No repository writes.
const { execFileSync } = require("node:child_process");
const { readFileSync, existsSync, readdirSync } = require("node:fs");
const { resolve, dirname } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, "../..");
for (const name of [
  "probes",
  "pressure",
  "fixtures",
  "sweep",
  "clock",
  "gap",
  "pilot",
]) {
  const raw = execFileSync(
    process.execPath,
    [resolve(__dirname, name + ".cjs")],
    { cwd: root, encoding: "utf8" },
  );
  assert.deepEqual(
    JSON.parse(raw),
    JSON.parse(
      readFileSync(resolve(root, "research/results/" + name + ".json")),
    ),
    name + " differs",
  );
  console.log(name + " matched");
}
const replay = require("../results/replay.json");
assert.deepEqual(require("./pilot.cjs").play(1, 60, 1, 400, true), replay);
const browser = require("../results/browser.json").replay["level-three"];
assert.equal(browser.frame, Math.round(replay.seconds * 60));
assert.equal(browser.score, replay.score);
assert.equal(browser.idx, replay.events.length);
assert.equal(browser.level, replay.level);
console.log("Input replay regenerated and compared to recorded browser report");
const docs = [
  ...readdirSync(root).filter((name) => name.endsWith(".md")),
  "research/README.md",
  "research/SWEEP.md",
];
let count = 0;
for (const doc of docs) {
  const filename = resolve(root, doc);
  for (const [, href] of readFileSync(filename, "utf8").matchAll(
    /\]\(([^)]+)\)/g,
  )) {
    if (/^https?:/.test(href)) continue;
    const file = resolve(dirname(filename), href.split("#")[0]);
    assert(existsSync(file), doc + " has missing link " + href);
    count++;
  }
}
console.log(docs.length + " documents, " + count + " local targets verified");
