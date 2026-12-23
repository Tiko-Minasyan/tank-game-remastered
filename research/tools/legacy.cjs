// Deterministic lab for the pinned, reviewed game. No source edits, no network.
// Only run on the trusted baseline. Function is a binding adapter, not a sandbox.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const code = fs.readFileSync(path.join(__dirname, "../../original/js/main.js"), "utf8");
if (
  crypto
    .createHash("sha1")
    .update("blob " + Buffer.byteLength(code) + "\0" + code)
    .digest("hex") !== "1fdf839beff0bef81a83617b884bb14e56dbbec8"
)
  throw Error(
    "Lab requires the 2022 original/js/main.js. Use a separate checkout or restore it in a scratch copy.",
  );
// Bind implicit globals per trial so runs never share scheduled callbacks.
const globals =
  "makeBullet waveInterval timeInterval playerExplosion waveMark waveEnemy bossAlarmInterval bossShootInterval bossImg bossBulletImg bossExplosionInterval boss2SuperImg boss2Super1Img bossSuperBullet enemyNum enemyNumHelper enemy drawReloadInterval autoReload i";
const vars =
  "time score bossTime waveSize bossComing bossAlive bossDying level bossLife bossPower bossPowerActive bossAlarmCount bossExplosionCount fuel life armor bulletCount reloadSpeed recoil reload gameLost speedBoost spawnEnemyCD spawnEnemyRate bossSuperSkip bossShooting".split(
    " ",
  );
const load = Function(
  "document",
  "$",
  "Image",
  "Audio",
  "Math",
  "setInterval",
  "clearInterval",
  "setTimeout",
  "clearTimeout",
  "requestAnimationFrame",
  "location",
  "var " +
    globals.split(" ").join(",") +
    ";\n" +
    code +
    "\nreturn {player,boss,enemies,enemyBullets,bossBullets,waveEnemies,waveWarning,bullets,explosions,bossExplosions,move,shoot,draw,wave,spawnEnemy,bossArrival,bossAlarm,bossFight1,bossFight2,bossFight3,bossFight4,bossShoot1,bossShoot2,bossShoot3,bossShoot4,die,gameStart,loop,get special(){return bossSuperBullets}," +
    vars
      .map(
        (v) =>
          "get " + v + "(){return " + v + "},set " + v + "(x){" + v + "=x}",
      )
      .join(",") +
    "}",
);
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function make(fps = 60, seed = 1) {
  let frame = 0,
    now = 0,
    id = 0,
    raf,
    down,
    up;
  const timers = new Map(),
    sounds = {},
    noop = () => {};
  const schedule = (fn, ms, repeat) => {
    timers.set(++id, { fn, due: now + ms * fps, repeat: repeat ? ms : 0 });
    return id;
  };
  const cancel = (k) => timers.delete(k);
  const ctx = {
    clearRect: noop,
    drawImage: noop,
    beginPath: noop,
    fillRect: noop,
    rect: noop,
    stroke: noop,
    fillText: noop,
  };
  const game = load(
    {
      getElementById: () => ({
        width: 1350,
        height: 600,
        getContext: () => ctx,
      }),
    },
    () => ({ keydown: (fn) => (down = fn), keyup: (fn) => (up = fn) }),
    class {},
    class {
      constructor(name) {
        this.name = name;
      }
      play() {
        sounds[this.name] = (sounds[this.name] || 0) + 1;
      }
      pause() {}
    },
    Object.assign(Object.create(Math), { random: rng(seed) }),
    (fn, ms) => schedule(fn, ms, true),
    cancel,
    (fn, ms) => schedule(fn, ms, false),
    cancel,
    (fn) => (raf = fn),
    { reload: noop },
  );
  function step(render = true) {
    const end = ++frame * 1000;
    for (;;) {
      let next = null,
        index;
      for (const [k, t] of timers)
        if (t.due <= end && (!next || t.due < next.due)) {
          next = t;
          index = k;
        }
      if (!next) break;
      now = next.due;
      if (next.repeat) next.due += next.repeat * fps;
      else timers.delete(index);
      next.fn();
    }
    now = end;
    if (render && raf) {
      let fn = raf;
      raf = null;
      fn();
    }
  }
  return Object.assign(game, {
    fps,
    step,
    sounds,
    timers,
    frames: (n, render = true) => {
      for (let i = 0; i < n; i++) step(render);
    },
    key: (keyCode, pressed = true) => (pressed ? down : up)({ keyCode }),
    elapsed: () => frame / fps,
  });
}
module.exports = { make, rng };
