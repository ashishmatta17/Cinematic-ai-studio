import { writeFileSync, mkdirSync } from "node:fs";
import { prototype } from "./growth";
const p = await prototype(
  "data/stories",
  process.env.STUDIO_CATALOG,
  process.env.STUDIO_RECORDINGS,
);
const dir = "data/growth/";
mkdirSync(dir, { recursive: true });
for (const [name, value] of Object.entries({
  film: p.film,
  requests: p.voice.requests,
  assets: p.manifest,
  evidence: p.notes,
  shots: p.shots,
})) {
  writeFileSync(dir + name + ".json", JSON.stringify(value, null, 2));
}
writeFileSync(dir + "subtitles.srt", p.voice.srt);
writeFileSync(dir + "guide.txt", p.voice.guide);
console.log("Three-minute plan ready in data/growth/");
