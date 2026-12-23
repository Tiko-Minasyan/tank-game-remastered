import { samples } from "./src/cues.ts";
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const font = "node_modules/@fontsource/barlow-condensed/";
const file = async (path) => (await readFile(path)).toString("base64");
const bundle = await build({
  entryPoints: ["src/main.ts"],
  target: "es2022",
  bundle: true,
  format: "iife",
  write: false,
  minify: true,
  charset: "utf8",
});
const script = bundle.outputFiles[0].text;
const page = (await readFile("src/page.html", "utf8")).replace(
  "</head>",
  () => '<style id="theme"></style></head>',
);
const css = (await readFile("src/ui.css", "utf8")).replace(
  "FONT_DATA",
  await file(font + "files/barlow-condensed-latin-800-normal.woff2"),
);
const license = await readFile(font + "LICENSE", "utf8");
const sounds = Object.fromEntries(
  await Promise.all(
    samples.map(async (name) => [name, await file("audio/" + name + ".mp3")]),
  ),
);
const html = page
  .replace(
    "<body>",
    () =>
      '<body><script id="samples" type="application/json">' +
      JSON.stringify(sounds) +
      "</script>",
  )
  .replace(
    '<style id="theme"></style>',
    () =>
      "<style>" + css + "</style>\n<!-- Barlow Condensed\n" + license + "-->",
  )
  .replace("/*GAME*/", () => script.replaceAll("</script", "<\\/script"));
await mkdir("dist", { recursive: true });
await writeFile(
  "index.html",
  "<!-- Generated from remaster/src with npm run build -->\n" + html,
);
let portable = html;
for (const path of [
  "bastion",
  "pass/pursuer",
  "pass/coils",
  "pass/units",
  "pass/bridge",
  "pass/station",
]) {
  const src = "art/" + path + ".webp";
  portable = portable.replaceAll(
    src,
    "data:image/webp;base64," + (await file(src)),
  );
}
await writeFile("dist/Tank-Game-Remastered.html", portable);
