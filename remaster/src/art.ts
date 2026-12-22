import { WIDTH, HEIGHT } from "./model.ts";
import type { Family } from "./model.ts";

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
function tracks(
  c: C,
  x: number,
  y: number,
  width: number,
  height: number,
  offset: number,
) {
  plate(c, x, y, width, height, "#10181b", 4);
  for (let k = 3 + (offset % 6); k < height - 1; k += 6) {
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
export function vehicle(
  c: C,
  f: Family | "player",
  t: number,
  tier = 0,
  recoil = 0,
) {
  const hero = f === "player",
    turret = ["gunner", "armed", "sniper"].includes(f);
  const accent = hero
    ? "#ffb449"
    : f === "drainer"
      ? "#e597ff"
      : f === "sprinter"
        ? "#ffdc66"
        : "#ff5135";
  const steel = hero
    ? "#2d8087"
    : f === "guard"
      ? "#606982"
      : f === "drainer"
        ? "#704474"
        : f === "gunner"
          ? "#99413c"
          : "#b53e2c";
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
  const narrow = f === "sprinter" || f === "sniper";
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    tracks(c, 17, narrow ? -31 : -34, 16, narrow ? 52 : 66, t);
    plate(c, 19, -25, 14, 41, steel, 3);
    for (let j = -21; j < -6; j += 4) line(c, 21, j, 29, j, "#101e22", 2);
    rect(c, 22, 6, 8, 6, accent);
    if (hero) {
      rect(c, 17, -18, 16, 6, accent);
      rect(c, 16, 21, 16, 4, "#c6ffff");
    }
    c.restore();
  }
  plate(c, -21, -29, 42, 56, "#253036", 7);
  plate(c, -17, -24, 34, 48, steel, 6);
  for (let i = -1; i <= 1; i++) rect(c, i * 8 - 2, -22, 4, 12, "#182024");
  if (hero || turret) {
    const len = f === "sniper" ? 42 : hero ? 38 : 31;
    for (const x of f === "gunner" ? [-9, 9] : [0])
      tube(c, x, -recoil, hero ? 10 : 7, len, hero ? "#8ebfc0" : "#859297");
    disk(c, 0, -2, 17, "#1a252a", "#0b161c", 2);
    plate(c, -15, -18, 30, 30, steel, 7);
    disk(c, -3, -5, 8, "#3d5258", "#b1b6a6", 1.5);
    rect(c, 8, -14, 4, 22, accent);
    rect(c, -7, 6, 13, 4, hero ? "#bdfcfa" : accent);
  } else if (f === "drainer") {
    for (let i = 0; i < 3; i++)
      disk(c, 0, i * 10 - 11, 8, "#340e54", "#e192ff", 2.5);
    rect(c, -4, 17, 8, 9, "#f6deff");
  } else if (f === "launcher") {
    for (const i of [-1, 1])
      for (const j of [-1, 0, 1])
        disk(c, i * 9, j * 15, 7, "#220f12", "#95989a", 2);
  } else if (f === "splitter") {
    for (const i of [-1, 1]) {
      plate(c, i * 11 - 9, -18, 18, 38, "#d77737");
      rect(c, i * 11 - 5, -12, 10, 6, "#ffdc68");
    }
  } else {
    for (const k of [-12, 0, 12]) plate(c, k - 5, -13, 10, 26, accent, 3);
    for (const k of [-8, 6]) rect(c, -17, k, 34, 4, "#41292c");
    if (narrow)
      for (const dy of [0, 9])
        polygon(
          c,
          [
            -16,
            10 + dy,
            0,
            19 + dy,
            16,
            10 + dy,
            16,
            17 + dy,
            0,
            26 + dy,
            -16,
            17 + dy,
          ],
          "#ffe495",
        );
  }
  if (tier || f === "guard")
    polygon(
      c,
      [-34, 16, 0, 24, 34, 16, 34, 28, 0, 36, -34, 28],
      "#879094",
      "#17242c",
      3,
    );
}
export function hull(c: C, stage: number, t: number, wind: number) {
  const steel = stage === 1 ? "#b44431" : stage === 2 ? "#415381" : "#803749";
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    tracks(c, 42, 5, 30, 170, t);
    plate(c, 39, 18, 31, 130, steel, 9);
    for (let y = 32; y < 83; y += 9) rect(c, 44, y, 20, 5, "#14191f");
    rect(c, 41, 112, 27, 10, "#efae48");
    c.restore();
  }
  plate(c, -52, 0, 104, 157, "#242e35", 14);
  plate(c, -45, 12, 90, 117, steel, 16);
  if (stage === 2) {
    for (const x of [-31, 31]) {
      tube(c, x, 92, 30, 102, "#629cae");
      for (let i = 0; i < 5; i++)
        plate(
          c,
          x - 20,
          111 + i * 13,
          40,
          10,
          i % 2 ? "#bceeff" : "#41c7e8",
          3,
        );
      disk(c, x, 75, 29, "#22314e", "#101922", 5);
      disk(c, x, 75, 21, "#4598c6", "#8eefff", 4);
      glow(c, x, 75, 40, "#98eaffaa");
      disk(c, x, 75, 9, "#d1fbff");
    }
  } else if (stage === 3) {
    polygon(
      c,
      [-57, 42, 0, 76, 57, 42, 49, 144, 0, 197, -49, 144],
      "#ae3e51",
      "#2c162d",
      4,
    );
    polygon(c, [-28, 82, 0, 109, 28, 82, 0, 176], "#210f28", "#ffb3b6", 3);
    rect(c, -6, 122, 12, 62, "#ff5c93");
    glow(c, 0, 161, 38, "#ff496d");
  } else {
    tube(c, 0, 86, 28, 111 - wind * 12, "#938984");
    disk(c, 0, 76, 48, "#232933", "#0e1518", 4);
    plate(c, -39, 29, 78, 94, "#a33528", 18);
    rect(c, -33, 78, 66, 9, "#fc803a");
    disk(c, 0, 58, 19, "#3a3430", "#cb8163", 2);
    plate(c, -22, 98, 44, 39, "#7a2924");
    if (wind > 0) glow(c, 0, 190, 44 * wind, "#ffab3c");
  }
}

// Static, seeded surface. No gameplay stream or frame rate affects scenery.
const palettes = [
  ["#596457", "#71735f", "#b6a174"],
  ["#374f59", "#526466", "#90b5b4"],
  ["#73868b", "#80a0aa", "#e3e4d5"],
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
  rect(c, 0, 0, WIDTH, 600, land);
  for (let i = 0; i < 290; i++)
    glow(
      c,
      rand(WIDTH),
      rand(530),
      15 + rand(110),
      rand() > 0.5 ? "#15191522" : "#cab78524",
    );
  for (let y = 0; y <= 525; y += 106)
    for (let x = -10; x < WIDTH; x += 170) {
      rect(c, x, y, 168, 104, "#101c201b");
      rect(c, x + 2, y + 2, 165, 102, road + "45");
      rect(c, x + 3, y + 3, 164, 1, "#f2e9da28");
      if (rand() < 0.35)
        line(c, x + rand(100), y, x + rand(140), y + 104, "#17181822", 1.6);
    }
  for (const x of [195, 675, 1155]) {
    rect(c, x - 78, 0, 156, 520, "#11161d19");
    for (const s of [-1, 1]) {
      const a = x + 54 * s;
      rect(c, a - 10, 0, 20, 520, "#24201d20");
      for (let i = 0; i < 520; i += 8)
        line(c, a - 10, i, a + 10, i + 2, "#1a171522", 4);
      rect(c, x + 83 * s, 0, 3, 520, trim + "80");
    }
    for (let y = -10; y < 520; y += 63) rect(c, x - 2, y, 4, 24, trim + "60");
  }
  for (let i = 0; i < 17; i++) {
    const x = rand(1350),
      y = rand(530),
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
      rand(1350),
      rand(600),
      1 + rand(3),
      rand(2),
      rand() > 0.5 ? "#fad9a91b" : "#17192026",
    );
  for (const x of [0, 1324]) {
    rect(c, x, 0, 26, 530, "#0e1e2590");
    for (let y = -2; y < 516; y += 83) {
      plate(c, x, y, 26, 82, "#303c3f", 3);
      rect(c, x + 8, y + 12, 10, 30, "#121f22");
      rect(c, x + 10, y + 54, 6, 11, trim);
    }
  }
  const v = c.createLinearGradient(0, 0, 0, 550);
  v.addColorStop(0, "#040e18aa");
  v.addColorStop(0.25, "#050e1811");
  v.addColorStop(0.86, "#14181f05");
  v.addColorStop(1, "#080f19aa");
  c.fillStyle = v;
  c.fillRect(0, 0, 1350, 520);
  rect(c, 0, 520, 1350, 80, "#172024");
  for (let i = 0; i < 1350; i += 38) plate(c, i, 524, 29, 82, "#403833", 3);
  for (const y of [526, 579]) {
    rect(c, 0, y, WIDTH, 15, "#0d1114");
    rect(c, 0, y + 1, WIDTH, 6, "#7d8a86");
    rect(c, 0, y + 1, WIDTH, 2, "#c6d0bd");
    for (let i = 14; i < 1350; i += 38) disk(c, i, y + 6, 2.4, "#344047");
  }
  for (let x = 0; x < 1350; x += 54) rect(c, x, 516, 24, 3, "#edac4677");
  return canvas;
}
