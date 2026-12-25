import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { digest } from "./jobs";
import { direct } from "./story";
import { voicePlan } from "./voice";
import { importAssets } from "./visual-sources";
import { recordings } from "./recordings";
import { prepare } from "./voice";
import { visuals } from "./visuals";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const story = await direct(
  read(process.argv[2] ?? "research.json"),
  {
    model: "simulation/documentary",
    maxTokens: 12000,
    inputCentsPerMillion: 0,
    outputCentsPerMillion: 0,
  },
  "data/stories",
);
const result = visuals(
  story,
  voicePlan(
    story,
    process.argv[4]
      ? recordings(process.argv[4], story.shots.map(prepare))
      : undefined,
  ).film,
  process.argv[3] && process.argv[3] !== "-"
    ? importAssets(process.argv[3])
    : [],
);
const dir = "data/edits/" + digest(JSON.stringify(result)).slice(0, 20);
mkdirSync(dir, { recursive: true });
const { film, ...report } = result;
writeFileSync(dir + "/film.json", JSON.stringify(film, null, 2));
writeFileSync(dir + "/assets.json", JSON.stringify(report, null, 2));
console.log("Review " + dir + "/assets.json");
console.log("Preview: npm run demo -- " + dir + "/film.json");
