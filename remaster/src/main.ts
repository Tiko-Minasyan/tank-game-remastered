import { cannonCharge } from "./pass/transfer.ts";
import { Pass } from "./pass/pass.ts";
import {
  WIDTH,
  HEIGHT,
  wide,
  config,
  numerals,
  presets,
  modeLabel,
  coilCapacity,
  fuelCapacity,
  reload,
  RULES,
  shieldCap,
  stageDuration,
  stages,
  clamp,
} from "./model.ts";
import type { Config, Mode, Retry, World, Input } from "./model.ts";
import {
  start,
  step,
  continueRun,
  departureTime,
  departureTicks,
} from "./game.ts";
import { Clock } from "./clock.ts";
import { callout } from "./render.ts";
import { Mixer } from "./audio.ts";

const el = (id: string) => document.getElementById(id)!;
const home = el("home"),
  arena = el("arena"),
  rig = el("rig"),
  mode = el("mode") as HTMLSelectElement,
  retry = el("retry") as HTMLSelectElement;
const dialog = el("modal") as HTMLDialogElement;
const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d", { alpha: false })!;
const pass = new Pass(),
  clock = new Clock(),
  audio = new Mixer();
const keys = new Set<string>(),
  touches = new Map<number, string>();
const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-key]")];
const hint = [
  "",
  "Slip past the cannon beat. Intercept incoming triangles.",
  "Escape toward open track. Shock restores boost fuel.",
  "Watch the break travel down the beam. Follow the rotating gaps.",
  "Hit the core or disable the engines to buy time.",
  "Endless waves. One life. No boss.",
];
let world: World | null = null,
  paused = false,
  screen = "",
  back: () => void = () => {};
const two = (n: number) => String(n).padStart(2, "0");
function time(t: number) {
  return Math.floor(t / 3600) + ":" + two(Math.floor(t / 60) % 60);
}
function pct(n: number) {
  return clamp(n, 0, 1) * 100 + "%";
}
function bestKey(c: Config) {
  return ["tank", RULES, c.mode, c.retry, c.limit].join("-");
}
type RecordData = {
  score: number;
  clear: number;
  survival: number;
  deathless: boolean;
};
function record(c: Config) {
  try {
    return JSON.parse(
      localStorage.getItem(bestKey(c)) ?? "null",
    ) as RecordData | null;
  } catch {
    return null;
  }
}
function save(w: World) {
  if (w.config.practice) return;
  const prev = record(w.config);
  const best: RecordData = {
    score: Math.max(prev?.score ?? 0, w.stats.score),
    clear: Math.max(w.clearScore, prev?.clear ?? 0),
    survival: Math.max(w.endlessTicks, prev?.survival ?? 0),
    deathless: !!prev?.deathless || (w.cleared && !w.deaths),
  };
  try {
    localStorage.setItem(bestKey(w.config), JSON.stringify(best));
  } catch {
    /* Private browsing can disable storage. */
  }
}
const preferenceKey = "tank-settings-v1";
function settings(seed = 1): Config {
  const c = config(mode.value as Mode, seed);
  const [policy, amount] = retry.value.split("-");
  return {
    ...c,
    retry: policy as Retry,
    limit: amount ? Number(amount) : c.limit,
  };
}
function remember() {
  const { mode, retry, limit } = settings();
  try {
    localStorage.setItem(
      preferenceKey,
      JSON.stringify({ mode, retry, limit, sound: audio.enabled }),
    );
  } catch {
    /* Storage is optional. */
  }
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? "null");
    if (!saved || typeof saved !== "object") return;
    if (typeof saved.mode === "string" && Object.hasOwn(presets, saved.mode))
      mode.value = saved.mode;
    const option =
      saved.retry === "limited" && (saved.limit === 1 || saved.limit === 3)
        ? "limited-" + saved.limit
        : saved.retry;
    retry.value = Array.from(retry.options).some((o) => o.value === option)
      ? option
      : presets[mode.value as Mode].retry;
    if (typeof saved.sound === "boolean") audio.enabled = saved.sound;
  } catch {
    /* Keep safe defaults even when storage or JSON is unavailable. */
  }
}
function readBest() {
  const d = record(settings());
  el("record").textContent = d
    ? "BEST   " +
      d.score +
      (d.clear ? "    /    V  " + time(d.survival) : "") +
      (d.deathless ? "  ★" : "")
    : "";
}
mode.onchange = () => {
  retry.value = presets[mode.value as Mode].retry;
  remember();
  readBest();
};
retry.onchange = () => {
  remember();
  readBest();
};
const taps = new Set<string>();
function resetInput() {
  taps.clear();
  keys.clear();
  touches.clear();
  buttons.forEach((b) => b.classList.remove("down"));
}
function layout() {
  if (!world) return;
  const w = canvas.clientWidth,
    ratio = clamp((w * devicePixelRatio) / WIDTH, 1, 2);
  canvas.width = Math.round(WIDTH * ratio);
  canvas.height = Math.round(HEIGHT * ratio);
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  pass.draw(ctx, world, 1);
  const r = rig.getBoundingClientRect(),
    size = r.width * 0.035;
  document.body.style.setProperty("--ntop", r.top + size * 0.27 + "px");
  document.body.style.setProperty(
    "--nright",
    innerWidth - r.right + size * 0.2 + "px",
  );
  document.body.style.setProperty("--nsize", size + "px");
}
new ResizeObserver(layout).observe(rig);
window.addEventListener("resize", layout);
function close() {
  if (dialog.open) dialog.close();
  screen = "";
  clock.reset();
  resetInput();
}
function show(
  id: string,
  heading: string,
  context: string,
  summary: string,
  onBack?: () => void,
) {
  close();
  screen = id;
  el("title").textContent = heading;
  el("context").textContent = context;
  el("message").textContent = summary;
  el("actions").replaceChildren();
  el("close").hidden = !onBack;
  back = onBack ?? (() => {});
  dialog.showModal();
  dialog.scrollTop = 0;
}
function action(name: string, fn: () => void, primary = false) {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = fn;
  if (primary) {
    button.className = "primary";
    button.append(
      Object.assign(document.createElement("span"), { textContent: "→" }),
    );
  }
  el("actions").append(button);
  return button;
}
function mainMenu() {
  close();
  audio.stop();
  world = null;
  paused = false;
  audio.pause();
  home.hidden = false;
  arena.hidden = true;
  el("pause").hidden = true;
  document.body.classList.remove("play");
  readBest();
}
function manual() {
  const leave = world ? pause : close;
  show("manual", "Field manual", "Controls and combat", "", leave);
  el("message").append(
    (el("manual") as HTMLTemplateElement).content.cloneNode(true),
  );
  action("Back", leave);
}
function practice() {
  show(
    "practice",
    "Practice",
    modeLabel(mode.value as Mode) + " / unranked",
    "Start with the upgrades available at that encounter. Practice runs never affect your records.",
    close,
  );
  for (const [level, name] of [
    [2, "II   /   Power Station + boss"],
    [3, "III   /   Foundry + boss"],
  ] as const) {
    const drill = action(name, () => launch(level, true));
    drill.className = level === 2 ? "station-drill" : "foundry-drill";
    el("message").append(drill);
  }
  for (let i = 1; i <= 5; i++) {
    const btn = action("", () => launch(i));
    btn.className = "pick";
    const n = document.createElement("b");
    n.textContent = numerals[i];
    const title = document.createElement("div");
    title.textContent = i === 2 ? "Electromagnet · Twin Coils" : stages[i];
    title.append(
      Object.assign(document.createElement("small"), { textContent: hint[i] }),
    );
    btn.append(n, title);
  }
}
function launch(practice?: number, practiceApproach = false) {
  if ((el("start") as HTMLButtonElement).disabled) return;
  pass.fx.reset();
  audio.stop();
  const param = new URLSearchParams(location.search).get("seed");
  const seed =
    param === null
      ? Math.floor(Math.random() * 4294967296)
      : Number(param) >>> 0;
  close();
  audio.unlock();
  world = start({ ...settings(seed), practice, practiceApproach });
  paused = false;
  home.hidden = true;
  arena.hidden = false;
  el("pause").hidden = false;
  document.body.classList.add("play");
  layout();
  hud(world);
  pass.draw(ctx, world, 1);
}
function resume() {
  close();
  paused = false;
  audio.unlock();
}
function pause() {
  if (!world) return;
  const w = world;
  paused = true;
  audio.pause();
  show(
    "pause",
    "Paused",
    modeLabel(w.config.mode) +
      " / " +
      retry.selectedOptions[0].text +
      " / " +
      numerals[w.level],
    hint[w.level],
    resume,
  );
  const detail = document.createElement("p");
  detail.textContent =
    (wide ? "Seed " : "Compact · Seed ") +
    w.config.seed +
    "  ·  " +
    w.stats.score +
    " points  ·  " +
    time(w.tick) +
    (w.config.retry === "limited" ? "  ·  " + w.retries + " retries left" : "");
  el("message").append(detail);
  action("Resume", resume, true);
  action("Field manual", manual);
  action(w.config.practice ? "Restart practice" : "Restart campaign", () =>
    launch(w.config.practice, w.config.practiceApproach),
  );
  action("Main menu", mainMenu);
}
function results(w: World) {
  const clear = w.phase === "clear",
    lost = w.phase === "lost",
    practiceMode = !!w.config.practice;
  const win = w.cleared;
  audio.stopMusic();
  const title = clear
    ? "Campaign clear"
    : win || w.level === 5
      ? "Survival ended"
      : lost
        ? "Hull destroyed"
        : "Run over";
  const note = clear
    ? "Juggernaut destroyed. Maximum shield increased to 200. Your campaign clear is secure. Level V has one life and no final boss."
    : lost
      ? w.config.retry === "respawn"
        ? "Resume here with a brief shield and a 20% score penalty."
        : "Retry this level with its starting supplies and a 50-point penalty per attempt."
      : win
        ? "Campaign complete. Your survival record is separate."
        : w.level === 5
          ? "Survival practice complete."
          : "The line fell at Level " + numerals[w.level] + ".";
  show(
    "result",
    title,
    (practiceMode ? "Practice / " : modeLabel(w.config.mode) + " / ") +
      stages[w.level],
    note,
  );
  const stats = document.createElement("dl");
  function row(name: string, v: number | string) {
    const k = document.createElement("dt"),
      a = document.createElement("dd");
    k.textContent = name;
    a.textContent = String(v);
    stats.append(k, a);
  }
  if (win)
    row(
      "Clear",
      w.clearScore + (!w.deaths && !practiceMode ? " • Deathless +500" : ""),
    );
  if (w.endlessTicks) row("Survival", time(w.endlessTicks));
  row("Score", w.stats.score);
  row(
    "Accuracy",
    Math.round((w.stats.hits / Math.max(1, w.stats.fired)) * 100) + "%",
  );
  row("Breaches", w.stats.breaches);
  row("Deaths", w.deaths);
  row("Time", time(w.tick));
  row("Seed", w.config.seed);
  el("message").append(stats);
  const again = () => {
    if (clear || lost) {
      close();
      pass.fx.reset();
      audio.stop();
      continueRun(w);
      audio.unlock();
      hud(w);
    } else launch(w.config.practice, w.config.practiceApproach);
  };
  action(
    clear
      ? "Enter Level V"
      : lost
        ? w.config.retry === "respawn"
          ? "Respawn"
          : w.config.retry === "limited"
            ? "Retry level (" + w.retries + " left)"
            : "Retry level"
        : "Play again",
    again,
    true,
  );
  action("Main menu", mainMenu);
}
function sound() {
  audio.enabled = !audio.enabled;
  if (audio.enabled) audio.unlock();
  else {
    audio.stop();
    audio.pause();
  }
  remember();
  soundIcon();
}
function soundIcon() {
  el("sound").title = audio.enabled ? "Mute sound" : "Enable sound";
  el("waves").setAttribute(
    "d",
    audio.enabled
      ? "M15 8Q19 12 15 16 M18 5Q25 12 18 19"
      : "M15 8L22 16 M22 8L15 16",
  );
  el("sound").setAttribute(
    "aria-label",
    audio.enabled ? "Mute sound" : "Enable sound",
  );
}
el("sound").onclick = sound;
el("pause").onclick = pause;
el("start").onclick = () => launch();
el("brief").onclick = manual;
el("practice").onclick = practice;
el("close").onclick = () => back();
dialog.oncancel = (e) => {
  e.preventDefault();
  back();
};
el("full").hidden = !document.fullscreenEnabled;
el("full").onclick = () => {
  void (
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
  ).catch(() => {});
};
function freeze() {
  if (world && !screen) pause();
  resetInput();
}
window.addEventListener("blur", freeze);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) freeze();
});
const playKeys = [
  "KeyA",
  "KeyD",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "KeyE",
  "ShiftRight",
  "ShiftLeft",
];
window.addEventListener("keydown", (e) => {
  if (screen) {
    if (e.code === "Enter" && e.repeat && screen === "result")
      e.preventDefault();
    else if (e.code === "KeyP" && screen === "pause" && !e.repeat) resume();
    else if (e.code === "Enter" && screen === "result" && e.target === dialog) {
      e.preventDefault();
      el("actions").querySelector("button")?.click();
    }
    return;
  }
  if (!world) {
    if (e.code === "Enter" && !e.repeat && e.target === document.body) launch();
    return;
  }
  if (e.code === "KeyM" && !e.repeat) {
    sound();
    return;
  }
  if (e.code === "Enter" && (world.departure || pass.fx.failed)) {
    e.preventDefault();
    if (!e.repeat) taps.add("Skip");
    return;
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    e.preventDefault();
    if (!e.repeat) pause();
  } else if (playKeys.includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      keys.add(e.code);
      taps.add(e.code);
    }
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
// Pointer capture keeps a thumb active through gaps. Resolve its current
// steering zone independently of the firing thumb, including on reversal.
function touch(id: number, key?: string) {
  if (key) touches.set(id, key);
  else touches.delete(id);
  for (const b of buttons)
    b.classList.toggle("down", [...touches.values()].includes(b.dataset.key!));
}
// iOS can select a button label on repeated taps even with pointer capture.
// Gameplay uses pointer events, so suppress native gestures only on this pad.
const pad = el("buttons");
for (const event of ["touchstart", "selectstart", "contextmenu", "dblclick"])
  pad.addEventListener(event, (e) => e.preventDefault(), { passive: false });
for (const b of buttons) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    touch(e.pointerId, b.dataset.key);
    taps.add(b.dataset.key!);
  };
  b.onpointermove = (e) => {
    if (
      !touches.has(e.pointerId) ||
      !b.matches("[data-key^=Arrow],[data-key^=Boost]")
    )
      return;
    const next = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLButtonElement>("[data-key^=Arrow],[data-key^=Boost]");
    if (
      next &&
      !next.disabled &&
      next.dataset.key !== touches.get(e.pointerId)
    ) {
      taps.delete(touches.get(e.pointerId)!);
      touch(e.pointerId, next.dataset.key);
    }
  };
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      (e) => touch(e.pointerId);
}
el("skip").onclick = () => taps.add("Skip");
function input(): Input {
  const down = (k: string) =>
    keys.has(k) ||
    taps.has(k) ||
    (touches.size > 0 && [...touches.values()].includes(k));
  return {
    move:
      Number(down("BoostRight") || down("ArrowRight") || down("KeyD")) -
      Number(down("BoostLeft") || down("ArrowLeft") || down("KeyA")),
    fire: down("Space"),
    skip: taps.has("Skip"),
    heavy: down("KeyE"),
    boost:
      down("BoostLeft") ||
      down("BoostRight") ||
      down("ShiftLeft") ||
      down("ShiftRight"),
  };
}
function text(id: string, s: string) {
  if (el(id).textContent !== s) el(id).textContent = s;
}
function resource(id: string, val: string, percentage: number, locked = false) {
  const div = el(id),
    n = div.querySelector("b")!,
    bar = div.querySelector("i")!;
  const s = locked ? "—" : val;
  if (n.textContent !== s) n.textContent = s;
  bar.style.width = pct(locked ? 0 : percentage);
  div.style.opacity = locked ? ".45" : "1";
}
function hud(w: World) {
  const b = w.boss,
    p = w.player,
    l = w.level;
  text(
    "stage",
    (w.config.practice ? "Drill " : "Level ") +
      numerals[l] +
      "  /  " +
      (l === 5 ? time(w.endlessTicks) : time(w.tick)),
  );
  if (l > 2) {
    text(
      "name",
      b
        ? stages[l] + "  " + b.hp + " / " + b.max
        : l === 5
          ? "Survival"
          : w.phase === "alarm"
            ? "Incoming"
            : w.phase === "reward"
              ? "Sector clear"
              : l === 3
                ? "Foundry"
                : "Defend the line",
    );
    text(
      "call",
      b || l === 5
        ? callout(w)
        : w.phase === "alarm"
          ? stages[l] + "  " + Math.ceil(w.timer / 60) + "s"
          : w.departure
            ? l === 3
              ? "Heavy + shield"
              : "Fortress down"
            : stages[l] + "  " + time(Math.max(0, stageDuration[l] - w.time)),
    );
  }
  text("score", w.stats.score.toString().padStart(6, "0") + " PTS");
  // One combined capacity bar. Cyan is the remaining coil charge.
  const total = b ? b.max + (b.stage === 2 ? coilCapacity : 0) : 1;
  const bar = el("targetBar");
  bar.style.background = b?.shield
    ? "linear-gradient(to right,var(--color) 0 " +
      pct(b.hp / (b.hp + b.shield)) +
      ",#64e8ff 0)"
    : "";
  bar.style.width = pct(
    w.departure
      ? departureTime(w) / departureTicks
      : b
        ? (b.hp + b.shield) / total
        : l === 5
          ? 1
          : w.time / stageDuration[l],
  );
  el("skip").hidden = !!screen || !(w.departure || pass.fx.failed);
  if (l === 1) {
    const age = departureTime(w);
    text(
      "name",
      w.departure
        ? age < 95
          ? "Pursuer destroyed"
          : age < 161
            ? "Fitting boost"
            : age < 186
              ? "Boost installed"
              : "Sector II   /   Power station"
        : b
          ? "Pursuer   " + b.hp + " / " + b.max
          : w.phase === "alarm"
            ? "Pursuer inbound"
            : "North Pass",
    );
    text(
      "call",
      w.departure
        ? age < 95
          ? "+50 PTS"
          : age < 186
            ? "FASTER RELOAD"
            : matchMedia("(pointer:coarse)").matches
              ? "❮❮   BOOST   ❯❯"
              : "SHIFT   /   BOOST"
        : b?.phase
          ? "ENRAGED"
          : "",
    );
  }
  if (l === 2) {
    const age = departureTime(w);
    text(
      "name",
      w.departure
        ? age < 95
          ? "Coils disabled"
          : age < 161
            ? "Fitting shield"
            : age < 186
              ? "Shield online"
              : "Sector III   /   Foundry"
        : b
          ? "Twin Coils   " +
            Math.ceil(b.hp - 1e-8) +
            " / " +
            b.max +
            "   SH " +
            b.shield.toFixed(1)
          : w.phase === "alarm"
            ? "Twin Coils inbound"
            : "Power Station",
    );
    text(
      "call",
      w.departure
        ? age < 95
          ? "+50 PTS"
          : "60 SHIELD"
        : b?.phase
          ? "ENRAGED"
          : "",
    );
  }
  if (rig.dataset.level !== String(l)) rig.dataset.level = String(l);
  const fight = b ? "yes" : "no";
  if (rig.dataset.fight !== fight) rig.dataset.fight = fight;
  resource("hull", String(Math.floor(p.hp + 1e-8)), p.hp / 200);
  const fraction = (p.hp + 1e-8) % 1;
  el("fraction").style.width = pct(p.hp >= 200 ? 0 : fraction);
  el("fraction").style.opacity = p.hp >= 200 ? "0" : "1";
  if (l > 2 && w.departure) {
    const reward = l === 3 ? "Heavy shell" : "Survival armor";
    const age = departureTime(w);
    text(
      "name",
      age < 75
        ? stages[l] + " destroyed"
        : age < 161
          ? "Fitting " + reward
          : age < 186
            ? reward + " online"
            : "Sector " + numerals[l + 1],
    );
    text(
      "call",
      age < 75
        ? "+50 PTS"
        : l === 3
          ? age < 161
            ? "LASER CAPACITORS"
            : "FASTER FEED  /  +60 SHIELD"
          : "+" + (shieldCap(l + 1) - shieldCap(l)) + " SHIELD",
    );
  }
  if (pass.fx.failed) {
    text("name", "Hull destroyed");
    text("call", "");
  }
  const installed = departureTime(w) >= 161;
  const cap = shieldCap(installed ? l + 1 : l),
    charge = p.shield + cap - shieldCap(l);
  resource(
    "shield",
    Math.floor(charge + 1e-8) + " / " + cap,
    cap ? charge / cap : 0,
    !cap,
  );
  resource(
    "fuel",
    Math.ceil((100 * p.fuel) / fuelCapacity) + "%",
    p.fuel / fuelCapacity,
    l < 2 && departureTime(w) < 161,
  );
  resource(
    "ammo",
    p.ammo + " / 10",
    (p.ammo + (p.load ? clamp(1 - p.load / reload(l), 0, 1) : 0)) / 10,
  );
  resource(
    "heavy",
    p.heavy ? Math.ceil(p.heavy / 60) + "s" : "Ready",
    cannonCharge(p.heavy),
    l < 4 && !(l === 3 && installed),
  );
  for (const b of buttons)
    b.disabled =
      !!w.departure ||
      pass.fx.failed ||
      (b.dataset.key === "KeyE"
        ? l < 4
        : b.dataset.key!.startsWith("Boost") && l < 2);
}
function frame(ms: number) {
  const w = world;
  if (w && !paused && !screen) {
    const alpha = clock.frame(ms, () => {
      if (screen) return;
      if (pass.fx.failed) {
        // Drive the destruction sequence on a separate clock. Never step
        // combat, retry logic or score timers after the lethal tick.
        const skip = taps.has("Skip");
        taps.clear();
        const done = pass.fx.failureStep(w, skip);
        if (!skip) audio.failure(pass.fx.failureAge, w.player.x);
        if (done) results(w);
        return;
      }
      const previous = w.level;
      step(w, input());
      if (w.level !== previous) {
        pass.fx.reset();
        resetInput();
      }
      taps.clear();
      pass.fx.update(w);
      audio.update(w);
      if (w.phase === "over" || w.phase === "lost") {
        save(w);
        resetInput();
        audio.stopMusic();
      } else if (w.phase === "clear") results(w);
      else if (w.clearTick === w.tick && w.cleared) save(w);
    });
    pass.draw(ctx, w, alpha);
    hud(w);
  }
  requestAnimationFrame(frame);
}
if (!wide) el("build").textContent = "FOUNDRY R5 / COMPACT";
restore();
soundIcon();
readBest();
pass
  .ready()
  .then(() => {
    for (const id of ["start", "practice"]) el(id).removeAttribute("disabled");
  })
  .catch(() => {
    el("record").textContent =
      "Missing images. Open the standalone game or keep the art folder beside it.";
  });
requestAnimationFrame(frame);
