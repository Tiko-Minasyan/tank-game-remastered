import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const dir = "src/whiteout/";
const font = "node_modules/@fontsource/barlow-condensed/";
const encode = async (path) => (await readFile(path)).toString("base64");
const page = await readFile(dir + "page.html", "utf8");
const script = await build({
  entryPoints: [dir + "main.ts"],
  target: "es2022",
  format: "iife",
  minify: true,
  write: false,
  bundle: true,
  charset: "utf8",
});
const license = await readFile(font + "LICENSE", "utf8");
let source = page
  .replace(
    "FONT",
    await encode(font + "files/barlow-condensed-latin-800-normal.woff2"),
  )
  .replace("</head>", () => "<!-- Barlow Condensed " + license + "--></head>")
  .replace("/*RUN*/", () =>
    script.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  );
let linked = source;
for (const [name, path] of [
  ["PASS_IMG", "pass"],
  ["UNITS", "units"],
  ["SIEGE_IMG", "siege"],
]) {
  linked = linked.replace(name, "art/whiteout/" + path + ".webp");
  source = source.replace(
    name,
    "data:image/webp;base64," +
      (await encode("art/whiteout/" + path + ".webp")),
  );
}
await writeFile("whiteout.html", linked);
await mkdir("dist", { recursive: true });
await writeFile("dist/Whiteout.html", source);
