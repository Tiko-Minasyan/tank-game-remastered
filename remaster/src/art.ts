import { clamp, CENTER, RAIL, WIDTH, HEIGHT } from "./model.ts";
import type { Family } from "./model.ts";
import { tubePort, emitterY, muzzleY } from "./hazards.ts";

export type C = CanvasRenderingContext2D;
export function rect(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
export function line(
  c: C,
  x: number,
  y: number,
  X: number,
  Y: number,
  color: string,
  n = 1,
) {
  c.lineWidth = n;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
export function polygon(
  c: C,
  pts: number[],
  color: string,
  edge = "",
  width = 1,
) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke();
  }
}
export function disk(
  c: C,
  x: number,
  y: number,
  r: number,
  fill: string,
  edge = "",
  stroke = 1,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = stroke;
    c.stroke();
  }
}
export function glow(c: C, x: number, y: number, r: number, color: string) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = grad;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function label(
  c: C,
  s: string,
  x: number,
  y: number,
  n = 15,
  col = "#fff",
  align: CanvasTextAlign = "center",
) {
  c.font = "bold " + n + "px ui-monospace, monospace";
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = col;
  c.fillText(s, x, y);
}
export function plate(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  k = 5,
  edge = "#081314",
) {
  const X = x + w,
    Y = y + h;
  polygon(
    c,
    [
      x + k,
      y,
      X - k,
      y,
      X,
      y + k,
      X,
      Y - k,
      X - k,
      Y,
      x + k,
      Y,
      x,
      Y - k,
      x,
      y + k,
    ],
    color,
    edge,
    2,
  );
  line(c, x + k, y + 2, X - k, y + 2, "#ffffff65", 2);
  line(c, x + k, Y - 3, X - k, Y - 3, "#000a", 4);
  line(c, x + 2, y + k, x + 2, Y - k, "#ffffff25", 2);
  line(c, X - 2, y + k, X - 2, Y - k, "#0006", 3);
}
export function tracks(
  c: C,
  x: number,
  y: number,
  width: number,
  height: number,
  offset: number,
) {
  plate(c, x, y, width, height, "#10181b", 4);
  for (let k = 1 + (((-offset % 6) + 6) % 6); k < height - 1; k += 6) {
    rect(c, x + 1, y + k, width - 2, 4, "#394045");
    rect(c, x + 1, y + k, width - 2, 1, "#879090");
    rect(c, x + 4, y + k, width - 8, 4, "#22292b");
  }
}
function tube(c: C, x: number, y: number, w: number, h: number, color: string) {
  rect(c, x - w / 2 - 2, y, w + 4, h, "#0b151b");
  rect(c, x - w / 2, y, w, h - 2, color);
  rect(c, x - w / 2 + 2, y, w * 0.28, h - 3, "#ffeedd88");
  rect(c, x + w / 2 - 2, y, 2, h - 1, "#0b141777");
  rect(c, x - w / 2 - 2, y + h - 6, w + 4, 6, "#19252b");
  rect(c, x - w / 2 - 1, y + h - 6, w + 2, 2, "#839196");
}
// Only families without a reviewed sprite use this placeholder chassis.
export function vehicle(
  c: C,
  f: Family,
  t: number,
  x: number,
  y: number,
  recoil: number,
  armedPort: number,
  active: boolean,
) {
  const accent = f === "drainer" ? "#e597ff" : "#ff5135";
  const steel =
    f === "guard" ? "#606982" : f === "drainer" ? "#704474" : "#b53e2c";
  if (f === "drone") {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        line(c, i * 22, j * 22, 0, 0, "#293840", 10);
        disk(c, i * 22, j * 22, 12, "#183840", "#93ffff", 2);
        line(
          c,
          i * 22 - 9 * Math.sin(t),
          j * 22 - 9 * Math.cos(t),
          i * 22 + 9 * Math.sin(t),
          j * 22 + 9 * Math.cos(t),
          "#c8ffff",
          3,
        );
      }
    plate(c, -12, -16, 24, 32, "#3e737c");
    rect(c, -8, -2, 16, 5, "#9ffaff");
    rect(c, -2, -8, 5, 16, "#9ffaff");
    return;
  }
  const mobile = f === "drainer";
  if (mobile) {
    const a = clamp((y - 133) / 35, 0, 1);
    c.rotate(-Math.PI * 0.5 * a * a * (3 - 2 * a));
  }
  const distance = mobile && y >= 168 ? x : y;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    tracks(c, 17, -34, 16, 66, distance);
    plate(c, 19, -25, 14, 41, steel, 3);
    for (let j = -21; j < -6; j += 4) line(c, 21, j, 29, j, "#101e22", 2);
    rect(c, 22, 6, 8, 6, accent);
    c.restore();
  }
  plate(c, -21, -29, 42, 56, "#253036", 7);
  plate(c, -17, -24, 34, 48, steel, 6);
  for (let i = -1; i <= 1; i++) rect(c, i * 8 - 2, -22, 4, 12, "#182024");
  if (f === "armed") {
    const kick = 6 * Math.sin((recoil * Math.PI) / 10);
    for (const side of [-1, 1]) {
      plate(c, side * 22 - 7, -23, 14, 45, "#8a3324", 3);
      rect(c, side * 22 - 4, -16, 8, 21, "#dda447");
      for (let j = 0; j < 3; j++)
        line(
          c,
          side * 22 - 4,
          j * 6 - 11,
          side * 22 + 4,
          j * 6 - 15,
          "#433936",
          3,
        );
    }
    tube(c, 0, 0, 11, 34 - kick, "#859297");
    plate(c, -9, 24 - kick, 18, 10, "#474f51", 2);
    rect(c, -6, 31 - kick, 12, 4, "#170e0e");
    if (recoil > 6) glow(c, 0, 34, 28, "#ff8128ee");
    disk(c, 0, -2, 17, "#1a252a", "#0b161c", 2);
    plate(c, -15, -18, 30, 30, steel, 7);
    disk(c, -3, -5, 8, "#3d5258", "#b1b6a6", 1.5);
    rect(c, 8, -14, 4, 22, accent);
    rect(c, -7, 6, 13, 4, accent);
  } else if (f === "drainer") {
    for (const d of [-1, 1]) {
      plate(c, d * 19 - 7, -19, 14, 38, "#42264f", 4);
      for (let j = -14; j < 17; j += 6)
        line(
          c,
          d * 19 - 5,
          j,
          d * 19 + 5,
          j,
          active ? "#efa5ff" : "#927099",
          3,
        );
    }
    disk(c, 0, 0, 18, "#251c32", "#ac93b2", 3);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + t * (active ? 0.11 : 0.026);
      c.beginPath();
      c.arc(0, 0, 12, a, a + 1.42);
      c.strokeStyle = active ? "#ef8cff" : "#a966c7";
      c.lineWidth = 4;
      c.stroke();
    }
    disk(c, 0, 0, 6, active ? "#ffffff" : "#d18fed");
    if (active) glow(c, 0, 0, 36, "#eb58ffb0");
  } else if (f === "launcher") {
    // Kick back only after the round clears the tube at its rest position.
    c.save();
    c.translate(0, -5 * Math.sin((recoil * Math.PI) / 10));
    for (const d of [-1, 1]) {
      plate(c, d * 16 - 13, -32, 26, 47, "#8c5130", 5);
      line(c, d * 16 - 9, -28, d * 16 + 9, -28, "#ffab46", 3);
      plate(c, d * 20 - 8, 15, 16, 15, "#76422b", 3);
    }
    for (let i = 0; i < 4; i++) {
      const port = tubePort(i),
        X = port.x,
        Y = port.y - 35;
      disk(c, X, Y, 10, "#080e13", "#a4a5a1", 2);
      disk(c, X, Y, 7, "#232025", "#54382b", 2);
      if (i === armedPort) {
        glow(c, X, Y, 26, "#ff601ac7");
        disk(c, X, Y, 6, "#ff8d38");
        disk(c, X, Y, 3, "#fff6ce");
      } else disk(c, X, Y, 4, "#a84023");
    }
    plate(c, -4, -31, 8, 56, "#384147", 2);
    if (recoil) glow(c, 0, -8, 26, "#ffa85b55");
    c.restore();
  } else if (f === "splitter") {
    for (const i of [-1, 1]) {
      plate(c, i * 11 - 9, -18, 18, 38, "#d77737");
      rect(c, i * 11 - 5, -12, 10, 6, "#ffdc68");
    }
  } else {
    for (const k of [-12, 0, 12]) plate(c, k - 5, -13, 10, 26, accent, 3);
    for (const k of [-8, 6]) rect(c, -17, k, 34, 4, "#41292c");
  }
  if (f === "guard")
    polygon(
      c,
      [-34, 16, 0, 24, 34, 16, 34, 28, 0, 36, -34, 28],
      "#879094",
      "#17242c",
      3,
    );
}
// The central optical assembly emits rings. The lower barrel emits the scan.
export function sweeperHull(
  c: C,
  x: number,
  y: number,
  t: number,
  charge: number,
  phase: number,
) {
  const steel = phase === 2 ? "#a72c3f" : "#77374b";
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (const top of [17, 141]) {
      c.save();
      c.translate(34, top);
      c.rotate(-Math.PI / 2);
      tracks(c, -13, -36, 26, 72, x * side);
      c.restore();
    }
    plate(c, 4, 15, 54, 137, "#26323a", 9);
    plate(c, 28, 27, 40, 108, "#4a4147", 7);
    polygon(
      c,
      [39, 26, 65, 39, 74, 76, 70, 124, 52, 157, 41, 135, 32, 67],
      steel,
      "#111821",
      3,
    );
    line(c, 39, 30, 62, 41, "#da9a91", 3);
    plate(c, 44, 56, 20, 66, "#241b28", 4);
    for (let j = 0; j < 8; j++) {
      const Y = 62 + j * 7;
      line(c, 48, Y, 60, Y + 2, j / 9 < charge ? "#ff567e" : "#804453", 4);
    }
    for (const Y of [39, 130]) disk(c, 53, Y, 4, "#313237", "#b98b85", 2);
    polygon(
      c,
      [7, 112, 23, 106, 48, 128, 39, 163, 25, 182, 14, 176],
      "#57303d",
      "#101923",
      3,
    );
    line(c, 39, 141, 26, 168, "#c69b93", 3);
    plate(c, 8, 21, 31, 56, "#303942", 6);
    for (let j = 0; j < 4; j++) rect(c, 15, 28 + j * 7, 17, 3, "#101519");
    disk(c, 27, 62, 4, phase ? "#ff3737" : "#ffb888");
    c.restore();
  }
  plate(c, -16, 14, 32, 154, "#121822", 6);
  for (const s of [-1, 1]) tube(c, s * 9, 93, 9, 75, "#837e84");
  plate(c, -19, 135, 38, 25, "#73515f", 4);
  rect(c, -13, 150, 26, 10, "#2f131d");
  const Y = emitterY - y;
  for (const [r, color] of [
    [41, "#131a23"],
    [36, "#746775"],
    [32, "#291c35"],
    [24, "#100f20"],
  ] as const)
    disk(c, 0, Y, r, color, "#080f16", 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + t * 0.014;
    c.beginPath();
    c.arc(0, Y, 28, a, a + 0.37);
    c.lineWidth = 4;
    c.strokeStyle = i / 12 <= charge ? "#ffe1f2" : "#b9456b";
    c.stroke();
  }
  disk(c, 0, Y, 17, "#5e102d", "#ff77a8", 2);
  glow(c, 0, Y, 34 + charge * 51, "#ff215fbd");
  disk(c, 0, Y, 7 + charge * 6, "#ffeaf2");
  const m = muzzleY - y;
  line(c, -8, m, 8, m, "#ff427e", 6);
  if (charge > 0.05) glow(c, 0, m, 8 + charge * 40, "#ff326ade");
}
// Static, seeded surface. No gameplay stream or frame rate affects scenery.
const palettes = [
  ["#596457", "#71735f", "#b6a174"],
  ["#374f59", "#526466", "#90b5b4"],
  ["#263438", "#344249", "#bf7e43"],
  ["#4e4240", "#705448", "#db9863"],
  ["#323f4c", "#474755", "#c57962"],
];
export function surface(level: number) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext("2d")!;
  const [land, road, trim] = palettes[level - 1];
  let seed = level;
  const rand = (n = 1) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed * n) / 4294967296;
  };
  rect(c, 0, 0, WIDTH, HEIGHT, land);
  for (let i = 0; i < 290; i++)
    glow(
      c,
      rand(WIDTH),
      rand(RAIL + 10),
      15 + rand(110),
      rand() > 0.5 ? "#15191522" : "#cab78524",
    );
  for (let y = 0; y <= RAIL + 5; y += 106)
    for (let x = -10; x < WIDTH; x += 170) {
      rect(c, x, y, 168, 104, "#101c201b");
      rect(c, x + 2, y + 2, 165, 102, road + "45");
      rect(c, x + 3, y + 3, 164, 1, "#f2e9da28");
      if (rand() < 0.35)
        line(c, x + rand(100), y, x + rand(140), y + 104, "#17181822", 1.6);
    }
  for (const x of [195, CENTER, WIDTH - 195]) {
    rect(c, x - 78, 0, 156, RAIL, "#11161d19");
    for (const s of [-1, 1]) {
      const a = x + 54 * s;
      rect(c, a - 10, 0, 20, RAIL, "#24201d20");
      for (let i = 0; i < RAIL; i += 8)
        line(c, a - 10, i, a + 10, i + 2, "#1a171522", 4);
      rect(c, x + 83 * s, 0, 3, RAIL, trim + "80");
    }
    for (let y = -10; y < RAIL; y += 63) rect(c, x - 2, y, 4, 24, trim + "60");
  }
  for (let i = 0; i < 17; i++) {
    const x = rand(WIDTH),
      y = rand(RAIL + 10),
      r = rand(18) + 6;
    glow(c, x, y, r * 1.9, "#0b0b0a80");
    disk(c, x, y, r, "#302b2625", "#110f0c18", 2);
    for (let j = 0; j < 26; j++)
      disk(
        c,
        x + rand(4 * r) - 2 * r,
        y + rand(4 * r) - 2 * r,
        rand(2),
        "#24252644",
      );
  }
  for (let i = 0; i < 45000; i++)
    rect(
      c,
      rand(WIDTH),
      rand(HEIGHT),
      1 + rand(3),
      rand(2),
      rand() > 0.5 ? "#fad9a91b" : "#17192026",
    );
  for (const x of [0, WIDTH - 26]) {
    rect(c, x, 0, 26, RAIL + 10, "#0e1e2590");
    for (let y = -2; y < RAIL - 4; y += 83) {
      plate(c, x, y, 26, 82, "#303c3f", 3);
      rect(c, x + 8, y + 12, 10, 30, "#121f22");
      rect(c, x + 10, y + 54, 6, 11, trim);
    }
  }
  if (level === 3) foundry(c);
  const v = c.createLinearGradient(0, 0, 0, RAIL + 30);
  v.addColorStop(0, "#040e18aa");
  v.addColorStop(0.25, "#050e1811");
  v.addColorStop(0.86, "#14181f05");
  v.addColorStop(1, "#080f19aa");
  c.fillStyle = v;
  c.fillRect(0, 0, WIDTH, RAIL);
  return canvas;
}

// Cast plates, heat vents and gantries are baked into the arena once.
function foundry(c: C) {
  c.save();
  const vx = CENTER;
  for (const side of [-1, 1]) {
    c.save();
    c.translate(vx, 0);
    c.scale(side, 1);
    for (const x of [vx - 140, vx - 97]) {
      rect(c, x, 0, 24, RAIL, "#0d1419");
      rect(c, x + 2, 0, 16, RAIL, "#4c4542");
      rect(c, x + 3, 0, 4, RAIL, "#a27f61");
      for (let j = 0; j < RAIL; j += 91)
        plate(c, x - 3, j, 29, 13, "#45484a", 3);
    }
    for (let i = 0; i < 4; i++) {
      const y = 22 + i * 144;
      plate(c, vx - 143, y, 111, 112, "#443f39", 9);
      plate(c, vx - 134, y + 8, 93, 94, "#12191d", 5);
      for (let j = 0; j < 8; j++) {
        const top = y + 16 + 10 * j;
        rect(c, vx - 126, top, 77, 7, "#973118");
        rect(c, vx - 119, top + 1, 63, 4, "#ffa046");
        line(c, vx - 126, top + 8, vx - 50, top + 8, "#4d4e4a", 3);
      }
      glow(c, vx - 88, y + 57, 101, "#ff6a174e");
      for (const x of [vx - 130, vx - 48])
        for (const yy of [y + 6, y + 105]) disk(c, x, yy, 3, "#ad9c83");
    }
    for (const x of [153, vx - 185]) {
      rect(c, x, 0, 13, RAIL, "#11191c9c");
      rect(c, x + 2, 0, 2, RAIL, "#76817977");
      for (let j = 3; j < RAIL; j += 29) rect(c, x + 6, j, 5, 14, "#9b805387");
    }
    c.restore();
  }
  c.translate(vx, RAIL * 0.52);
  for (const r of [118, 130, 140])
    disk(c, 0, 0, r, "#00000000", "#b1b8a825", 3);
  for (let i = 0; i < 24; i++) {
    line(c, 0, 132, 0, 139, "#d9ad732e", 10);
    c.rotate(Math.PI / 12);
  }
  c.font = "900 115px 'Barlow Condensed',sans-serif";
  c.textAlign = "center";
  c.fillStyle = "#d7d8bc20";
  c.fillText("03", 0, 40);
  c.restore();
}
