import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { direct } from "./story";
import { estimate, prepare, voicePlan } from "./voice";
import { recordings } from "./recordings";
import { digest, reserve } from "./jobs";
const raw = JSON.parse(
  readFileSync(process.argv[2] ?? "research.json", "utf8"),
);
const story = await direct(
  raw,
  {
    model: "simulation/documentary",
    maxTokens: 12000,
    inputCentsPerMillion: 0,
    outputCentsPerMillion: 0,
  },
  "data/stories",
);
const input = process.argv[3];
const requests = story.shots.map(prepare);
const budget = {
  limitCents: 0,
  spentCents: 0,
  illustrativeOnly: estimate(
    requests.map((r) => r.request.body.text),
    10,
  ),
};
reserve(budget.limitCents, 0, budget.spentCents);
const result = voicePlan(
  story,
  input ? recordings(input, requests) : undefined,
);
const dir =
  "data/voice/" + digest(JSON.stringify({ result, budget })).slice(0, 20);
mkdirSync(dir, { recursive: true });
for (const [name, value] of Object.entries({
  film: result.film,
  captions: result.cues,
  requests,
  budget,
})) {
  writeFileSync(dir + "/" + name + ".json", JSON.stringify(value, null, 2));
}
writeFileSync(dir + "/subtitles.srt", result.srt);
writeFileSync(dir + "/guide.txt", result.guide);
console.log(
  input
    ? "Local recordings imported"
    : "Silent rehearsal with estimated timings",
);
console.log("Review " + dir + "/guide.txt");
console.log("Preview: npm run demo -- " + dir + "/film.json");
