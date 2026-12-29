// The former compact field remains available for comparison. Choose once at load, never from screen size or refresh.
export const wide =
  typeof location === "undefined" ||
  new URLSearchParams(location.search).get("field") !== "compact";
export const WIDTH = wide ? 1512 : 1350,
  HEIGHT = (WIDTH * 4) / 9,
  CENTER = WIDTH / 2,
  RAIL = HEIGHT - 80,
  maxHull = 200,
  fuelCapacity = 200,
  fuelRecharge = 0.5,
  RULES = wide ? "pre-iv-5" : "pre-iv-5-compact";
export const stages = [
  "",
  "Pursuer",
  "Electromagnet",
  "Sweeper",
  "Juggernaut",
  "Survival",
];
export const numerals = ["", "I", "II", "III", "IV", "V"];
export type Retry = "respawn" | "level" | "limited" | "global";
type Preset = {
  retry: Retry;
  interval: number;
  lead: number;
  speed: number;
  recovery: number;
  density: number;
  steering: number;
};
export const presets = {
  Easy: {
    retry: "respawn",
    interval: 1.48,
    lead: 1.55,
    speed: 0.74,
    recovery: 1.62,
    density: 1.68,
    steering: 2.3,
  },
  Normal: {
    retry: "level",
    interval: 1.21,
    lead: 1.25,
    speed: 0.9,
    recovery: 1.23,
    density: 1.29,
    steering: 3,
  },
  Hard: {
    retry: "limited",
    interval: 1.09,
    lead: 1.1,
    speed: 0.96,
    recovery: 1.1,
    density: 1.12,
    steering: 3,
  },
  // Stable storage key for the preset now displayed as Nightmare.
  Classic: {
    retry: "global",
    interval: 1,
    lead: 1,
    speed: 1,
    recovery: 1,
    density: 1,
    steering: 3,
  },
} satisfies Record<string, Preset>;
export type Mode = keyof typeof presets;
export const modeLabel = (mode: Mode) =>
  mode === "Classic" ? "Nightmare" : mode;
export type Config = {
  mode: Mode;
  retry: Retry;
  seed: number;
  limit: number;
  practice?: number;
  practiceApproach?: boolean;
};
export function config(mode: Mode = "Normal", seed = 1): Config {
  return { mode, seed: seed >>> 0, limit: 2, retry: presets[mode].retry };
}
export type Position = { x: number; y: number; px: number; py: number };
export type Box = Position & { w: number; h: number };
export function box(x: number, y: number, w: number, h: number): Box {
  return { x, y, px: x, py: y, w, h };
}
export function savePosition(b: Position) {
  b.px = b.x;
  b.py = b.y;
}
export type Input = {
  move: number;
  fire?: boolean;
  boost?: boolean;
  heavy?: boolean;
  skip?: boolean;
};
export const idle: Input = { move: 0 };
export const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
export const approach = (x: number, target: number, amount: number) =>
  x + clamp(target - x, -amount, amount);
export type Cue =
  | "trapCharge"
  | "trapFire"
  | "trapImpact"
  | "cutoff"
  | "laser"
  | "ring"
  | "launch"
  | "shot"
  | "load"
  | "hit"
  | "destroy"
  | "hurt"
  | "alarm"
  | "charge"
  | "lock"
  | "boom"
  | "reward"
  | "phase"
  | "ready"
  | "shock"
  | "blast"
  | "break"
  | "failure"
  | "breach"
  | "absorb"
  | "bolt"
  | "discharge"
  | "rifle"
  | "gun"
  | "plate";
export type Effect = { kind: Cue; x: number; y: number; gunnerLayer?: number };
export type Player = Box & {
  hp: number;
  shield: number;
  fuel: number;
  ammo: number;
  recoil: number;
  load: number;
  heavy: number;
  boosting: boolean;
  exhausted: boolean;
  grace: number;
  hurt: number;
  shieldPulse: number;
  speed: number;
  drain: number;
};
export const debut = {
  runner: 1,
  sprinter: 1,
  gunner: 2,
  sniper: 2,
  armed: 3,
  guard: 4,
  launcher: 3,
  drainer: 3,
  splitter: 4,
  drone: 4,
};
export type Family = keyof typeof debut;
export type Spawn = {
  family: Family;
  x: number;
  y: number;
  tier: number;
  small?: boolean;
  formation?: boolean;
  entryDelay?: number;
  drainerEscort?: boolean;
};
export type Enemy = Box & {
  id: number;
  family: Family;
  hp: number;
  tier: number;
  age: number;
  dir: number;
  delay: number;
  ward: number;
  guarded: boolean;
  protected: boolean;
  small: boolean;
  formation: boolean;
  flash: number;
  mark: number;
  wind: number;
  recoil: number;
  port: number;
};
export type Formation = { name: string; units: Spawn[]; due: number };
export type Round =
  "shell" | "heavy" | "slug" | "bolt" | "pulse" | "sniper" | "ball";
export type Shot = Box & {
  id: number;
  type: Round;
  vx: number;
  vy: number;
  damage: number;
  friendly: boolean;
  nextContact?: number;
};
export type Rocket = {
  source?: number;
  port?: number;
  launch?: number;
  origin?: { x: number; y: number };
  x: number;
  y: number;
  radius: number;
  start: number;
  due: number;
  power: number;
};
export type Trap = { x: number; r: number; start: number; end: number };
export type TrapFlight = {
  from: number;
  target: number;
  launch: number;
  impact: number;
};
export type Arc = {
  start: number;
  land: number;
  end: number;
  gap: number;
  x: number;
  y: number;
  speed: number;
  drift: number;
  half: number;
  nextContact?: number;
  curve: number;
};
export type Segment = { x: number; age: number };
export const modules = [
  "rocket",
  "radar",
  "auxiliary",
  "escort",
  "trap",
  "accelerator",
  "defense",
  "em",
] as const;
export type Module = (typeof modules)[number];
export type PartName = Module | "engine" | "core" | "door";
export type Part = Box & {
  id: number;
  name: PartName;
  hp: number;
  max: number;
  offset: number;
  slot: number;
  flash: number;
  ward: number;
  returnAt: number;
};
export type Fortress = {
  fixed: Part[];
  bays: Part[];
  reserve: Part[];
  routing: number[];
  powerAt: number;
  powerEnd: number;
  nextPower: number;
  swapAt: number;
  swapSlot: number;
  deployAt: number;
  door: number;
  openUntil: number;
};
export type Boss = Box & {
  stage: number;
  hp: number;
  max: number;
  phase: number;
  age: number;
  dir: number;
  flash: number;
  fireAt: number;
  specialAt: number;
  action:
    | "patrol"
    | "surge"
    | "pull"
    | "field"
    | "seek"
    | "sweep"
    | "return"
    | "align"
    | "barrage";
  end: number;
  burst: number;
  nextShot: number;
  shotIndex: number;
  gap: number;
  scanSpeed: number;
  contact: boolean;
  nextBeamHit?: number;
  shield: number;
  shieldFlash: number;
  kick: number;
  previousKick: number;
  scans: number;
  arcAt: number;
  trapAt: number;
  lastTrapX?: number;
  chargeStart: number;
  // Positive for consecutive sweeps, negative for consecutive barrages.
  specialStreak: number;
  fort: Fortress | null;
};
export type Phase =
  | "approach"
  | "alarm"
  | "fight"
  | "reward"
  | "clear"
  | "lost"
  | "over"
  | "survival";
export type Stats = {
  score: number;
  fired: number;
  hits: number;
  breaches: number;
  kills: number;
};
export type Checkpoint = {
  player: Player;
  stats: Stats;
  spawn: number;
  combat: number;
};
export type World = {
  config: Config;
  rules: Preset;
  phase: Phase;
  beforeLoss: Phase;
  tick: number;
  level: number;
  time: number;
  timer: number;
  departure?: { wreck: number; start: number; height: number; boss: Boss };
  uid: number;
  player: Player;
  stats: Stats;
  checkpoint: Checkpoint;
  deaths: number;
  attempts: number;
  retries: number;
  cleared: boolean;
  clearScore: number;
  clearTick: number;
  endlessTicks: number;
  spawn: number;
  combat: number;
  nextEnemy: number;
  lastX: number;
  waveBounds?: [number, number];
  nextWave: number;
  waves: number;
  enemies: Enemy[];
  shots: Shot[];
  plans: Formation[];
  rockets: Rocket[];
  arcs: Arc[];
  traps: Trap[];
  trapShot?: { release: number } | TrapFlight;
  beam: Segment[];
  boss: Boss | null;
  events: Effect[];
};
export function random(w: World, stream: "spawn" | "combat", n: number) {
  w[stream] = (Math.imul(w[stream], 1664525) + 1013904223) >>> 0;
  return Math.floor((w[stream] * n) / 4294967296);
}
export function emit(w: World, kind: Cue, x = w.player.x, y = RAIL + 20) {
  w.events.push({ kind, x, y });
}
export const firstSpawn = (level: number) => (level === 5 ? 1 : 75);
export const coilCapacity = 20;
export const shieldCap = (level: number) =>
  level < 3 ? 0 : maxHull * (level === 3 ? 0.3 : level === 4 ? 0.6 : 1);
export const reload = (level: number) =>
  level < 2 ? 48 : level === 2 ? 36 : level === 3 ? 30 : 18;
export const specialCooldown = 1320;
export const stageDuration = [0, 3600, 5400, 5400, 5400, Infinity];
export function checkpoint(w: World): Checkpoint {
  return {
    player: { ...w.player },
    stats: { ...w.stats },
    spawn: w.spawn,
    combat: w.combat,
  };
}
export function createWorld(c: Config = config()): World {
  const level = c.practice ?? 1;
  const player: Player = {
    ...box(CENTER - 5, RAIL, 80, 80),
    hp: maxHull,
    shield: c.practice ? shieldCap(level) : 0,
    fuel: fuelCapacity,
    ammo: 10,
    recoil: 0,
    load: 0,
    heavy: 0,
    boosting: false,
    exhausted: false,
    grace: 0,
    hurt: 0,
    shieldPulse: 0,
    speed: 1,
    drain: 0,
  };
  const stats = { score: 0, fired: 0, hits: 0, kills: 0, breaches: 0 };
  const spawn = (c.seed ^ 0x49bd637a) >>> 0,
    combat = (c.seed ^ 0xdc16fc99) >>> 0;
  return {
    config: { ...c },
    rules: presets[c.mode],
    phase: level === 5 ? "survival" : "approach",
    beforeLoss: "approach",
    tick: 0,
    level,
    time: 0,
    timer: 0,
    uid: 0,
    player,
    stats,
    checkpoint: { player: { ...player }, stats: { ...stats }, spawn, combat },
    deaths: 0,
    attempts: 0,
    retries: c.limit,
    cleared: false,
    clearScore: 0,
    clearTick: 0,
    endlessTicks: 0,
    spawn,
    combat,
    nextEnemy: firstSpawn(level),
    lastX: -1,
    nextWave: 900,
    waves: 0,
    enemies: [],
    shots: [],
    plans: [],
    rockets: [],
    traps: [],
    arcs: [],
    beam: [],
    boss: null,
    events: [],
  };
}
