import { Scene } from "./scene.ts";
import { AudioBus } from "./sound.ts";
import { Clock } from "../clock.ts";
import type { Assets } from "./machines.ts";

const $ = (id: string) => document.getElementById(id)!;
const canvas = $("battle") as HTMLCanvasElement,
  c = canvas.getContext("2d", { alpha: false })!;
const assets: Assets = {
  pass: $("pass") as HTMLImageElement,
  units: $("units") as HTMLImageElement,
  siege: $("siege") as HTMLImageElement,
};
const sound = new AudioBus(),
  clock = new Clock();
const keys = new Set<string>(),
  taps = new Set<string>(),
  touches = new Map<number, string>();
let scene: Scene,
  mode: "title" | "fight" | "paused" | "over" = "title";
const controls = [
  ...document.querySelectorAll<HTMLButtonElement>("[data-key]"),
];
function clear() {
  keys.clear();
  taps.clear();
  touches.clear();
  clock.reset();
  for (const b of controls) b.classList.remove("down");
}
function menu() {
  clear();
  sound.reset();
  sound.pause();
  mode = "title";
  $("home").hidden = false;
  $("game").hidden = true;
}
function launch(watch: boolean) {
  if (!scene) return;
  clear();
  sound.reset();
  sound.unlock();
  scene.reset(watch);
  mode = "fight";
  $("home").hidden = true;
  $("game").hidden = false;
  $("modal").hidden = true;
  $("mute").hidden = $("pause").hidden = false;
  $("take").hidden = !watch;

  scene.draw(c, 1, sound.enabled);
}
function manual() {
  if (mode !== "fight" || scene.m.finished) return;
  scene.watch = false;
  $("take").hidden = true;
  scene.draw(c, 1, sound.enabled);
}
function pause() {
  if (mode === "paused") {
    clear();
    sound.unlock();
    $("modal").hidden = true;
    mode = "fight";
    return;
  }
  if (mode !== "fight") return;
  mode = "paused";
  clear();
  sound.pause();
  $("modal").hidden = false;
  $("modal").classList.remove("over");
  $("resume").hidden = false;
  $("restart").textContent = "Restart";
  $("resume").focus();
}
function end() {
  $("mute").hidden = $("pause").hidden = true;
  mode = "over";
  clear();
  sound.reset();
  sound.pause();
  $("modal").hidden = false;
  $("modal").classList.add("over");
  $("resume").hidden = true;
  $("restart").textContent = "Play again";
  $("restart").focus();
}
function startSound() {
  if (mode === "fight") {
    sound.toggle(scene.m.finished ? 2700 : scene.t);
    scene.draw(c, 1, sound.enabled);
    $("mute").ariaLabel = sound.enabled ? "Mute" : "Enable sound";
  }
}
$("pause").onclick = pause;
$("resume").onclick = pause;
$("mute").onclick = startSound;
$("start").onclick = () => launch(false);
$("watch").onclick = () => launch(true);
$("restart").onclick = () => launch(false);
$("return").onclick = menu;
$("take").onclick = manual;
$("again").onclick = () => launch(true);
const moves = [
  "KeyA",
  "KeyD",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "ShiftRight",
  "ShiftLeft",
  "KeyE",
];
window.addEventListener("keydown", (e) => {
  if (
    e.target instanceof HTMLButtonElement &&
    e.target.offsetWidth &&
    e.code === "Enter"
  )
    return;
  if (!e.repeat && e.code === "Enter" && mode === "title") launch(false);
  if (!e.repeat && (e.code === "Escape" || e.code === "KeyP")) pause();
  if (!e.repeat && e.code === "KeyM") startSound();
  if (!e.repeat && e.code === "KeyR" && mode === "over") launch(false);
  if (mode === "fight" && moves.includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      if (scene.watch) manual();
      keys.add(e.code);
      taps.add(e.code);
    }
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  if (mode === "fight") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "fight") pause();
});
for (const button of controls) {
  const code = button.dataset.key!;
  button.onpointerdown = (e) => {
    e.preventDefault();
    if (mode !== "fight") return;
    if (scene.watch) manual();
    button.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, code);
    taps.add(code);
    button.classList.add("down");
  };
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      (e) => {
        touches.delete(e.pointerId);
        if (![...touches.values()].includes(code))
          button.classList.remove("down");
      };
}
function down(key: string) {
  return (
    keys.has(key) ||
    taps.has(key) ||
    (touches.size > 0 && [...touches.values()].includes(key))
  );
}
function frame(ms: number) {
  if (mode === "fight") {
    const alpha = clock.frame(ms, () => {
      const action = {
        move:
          Number(down("ArrowRight") || down("KeyD")) -
          Number(down("ArrowLeft") || down("KeyA")),
        fire: down("Space"),
        boost: down("ShiftLeft") || down("ShiftRight"),
        heavy: down("KeyE"),
      };
      for (const s of scene.step(action)) sound.play(s);
      if (scene.t === scene.m.w.tick && scene.m.finished) {
        $("take").hidden = true;
        sound.stopMusic();
      }
      taps.clear();
    });
    scene.draw(c, alpha, sound.enabled);
    if (scene.done) end();
  }
  requestAnimationFrame(frame);
}
async function ready() {
  await Promise.all([
    ...Object.values(assets).map((i) => i.decode()),
    document.fonts.load("800 24px Barlow"),
  ]);
  scene = new Scene(assets);
  for (const id of ["start", "watch"]) $(id).removeAttribute("disabled");
  $("hint").textContent = "45-SECOND OPERATION";
  requestAnimationFrame(frame);
}
ready().catch(() => {
  $("hint").textContent = "Assets unavailable. Open the complete offline file.";
});
