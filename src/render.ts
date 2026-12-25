import { execFileSync } from "node:child_process";
import {
  writeFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  copyFileSync,
} from "node:fs";
import { checkpoint, digest, intact, reserve, type Provider } from "./jobs";
import { project, timeline } from "./schema";

const film = project.parse(
  JSON.parse(readFileSync(process.argv[2] ?? "demo.json", "utf8")),
);
const local: Provider<number, string> = {
  id: "grain-v1",
  quoteCents: () => 0,
  produce(seconds, id) {
    const dest = "data/" + id + ".mp4";
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=gray:s=640x360:r=24,noise=alls=60:allf=t",
      "-t",
      String(seconds),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      dest,
    ]);
    return dest;
  },
};
const seconds = Math.ceil(Math.max(1, ...film.scenes.map((s) => s.seconds)));
const assetId = digest(local.id + seconds);
const asset = "data/" + assetId + ".mp4";
const key = digest(
  JSON.stringify(film) +
    assetId +
    [
      "src/components.tsx",
      "src/backdrop.tsx",
      "src/index.tsx",
      "src/schema.ts",
      "src/render.ts",
      "package-lock.json",
    ]
      .map((p) => digest(readFileSync(p)))
      .join(""),
);
const dir = "data/" + key;
mkdirSync(dir, { recursive: true });
mkdirSync("public", { recursive: true });
console.log("Job", dir);
reserve(film.budgetCents, 0, local.quoteCents(seconds));
const grainScenes = film.scenes.filter(
  (s) => s.kind === "title" && !s.background,
);
if (grainScenes.length) {
  checkpoint("data/" + assetId + ".json", film.retries, asset, () => {
    local.produce(seconds, assetId);
  });
  for (const s of grainScenes)
    if (s.kind === "title") copyFileSync(asset, "public/" + s.footage);
}
for (const s of film.scenes) {
  const id = s.background?.clip;
  if (!id) continue;
  const source = "data/visuals/" + id + ".mp4";
  if (!intact(source, id))
    throw Error("Missing or damaged licensed clip. Run visuals again.");
  copyFileSync(source, "public/" + id + ".mp4");
}
for (const scene of film.scenes) {
  const hash = scene.voice?.audioHash;
  if (!hash) continue;
  const source = "data/audio/" + hash + ".mp3";
  if (!intact(source, hash))
    throw Error(
      "Missing or damaged narration. Run npm run voice again with the original recordings.",
    );
  copyFileSync(source, "public/" + hash + ".mp3");
}
const props = dir + "/props.json";
const output = dir + "/film.mp4";
checkpoint(dir + "/job.json", film.retries, output, () => {
  writeFileSync(props, JSON.stringify({ film }));
  const temp = dir + "/partial.mp4";
  execFileSync(
    "node_modules/.bin/remotion",
    [
      "render",
      "src/index.tsx",
      "Documentary",
      temp,
      "--props=" + props,
      "--concurrency=2",
      "--is-production=false",
      "--overwrite",
    ],
    { stdio: "inherit" },
  );
  const frames = execFileSync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=nb_frames",
    "-of",
    "csv=p=0",
    temp,
  ]);
  if (Number(frames.toString()) !== timeline(film).frames)
    throw Error("Incomplete video");
  renameSync(temp, output);
});
copyFileSync(output, "data/latest.tmp");
renameSync("data/latest.tmp", "data/latest.mp4");
console.log("Ready: data/latest.mp4");
