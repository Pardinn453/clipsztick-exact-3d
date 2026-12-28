import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const outDir = path.join(cwd, "out");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "clipsztick-exact.mp4");

const extraArgs = process.argv.slice(2);
const hasGlFlag = extraArgs.some((a) => a.startsWith("--gl"));
const glArg = hasGlFlag ? [] : ["--gl=angle"];

const chromeCandidates = [
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];
const detectedChrome =
  process.platform === "linux"
    ? chromeCandidates.find((p) => fs.existsSync(p))
    : undefined;
const browserArg =
  detectedChrome && !extraArgs.some((a) => a.startsWith("--browser-executable"))
    ? [`--browser-executable=${detectedChrome}`]
    : [];

const args = [
  "remotion",
  "render",
  "src/index.ts",
  "ClipsztickExact",
  "out/clipsztick-exact.mp4",
  "--codec=h264",
  "--crf=18",
  "--pixel-format=yuv420p",
  "--audio-bitrate=192k",
  "--image-format=png",
  "--log=info",
  ...glArg,
  ...browserArg,
  ...extraArgs,
];

const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
console.log("\n[render] Iniciando renderizacao 3D Full HD (1920x1080, 30fps, H.264 CRF 18)...");
console.log(`[render] Comando: ${npxCmd} ${args.join(" ")}\n`);

const res = spawnSync(npxCmd, args, {
  cwd,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (res.status !== 0) {
  process.exit(res.status ?? 1);
}

if (fs.existsSync(outFile)) {
  const mb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(`\n[render] CONCLUIDO! Video salvo em:\n  ${outFile} (${mb} MB)\n`);
}
