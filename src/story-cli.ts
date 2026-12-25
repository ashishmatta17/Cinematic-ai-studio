import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { direct } from "./story";
import { request } from "./router";
const input = JSON.parse(
  readFileSync(process.argv[2] ?? "research.json", "utf8"),
);
const model = {
  model: process.argv[3] ?? "simulation/documentary",
  maxTokens: 12000,
  inputCentsPerMillion: 0,
  outputCentsPerMillion: 0,
};
const result = await direct(input, model, "data/stories");
const dir = "data/stories/" + result.id;
mkdirSync(dir, { recursive: true });
const { review, film, shots, flags } = result;
const illustrative = request(
  { ...model, inputCentsPerMillion: 100, outputCentsPerMillion: 300 },
  result.request.body.messages[0].content,
  JSON.parse(result.request.body.messages[1].content),
);
const budget = {
  mode: "offline simulation",
  spentCents: 0,
  limitCents: 0,
  exampleOnly: {
    inputUSDPerMillion: 1,
    outputUSDPerMillion: 3,
    estimatedCents: illustrative.estimateCents,
  },
};
for (const [name, value] of Object.entries({
  film,
  storyboard: { shots, flags },
  research: result.research,
  budget,
  request: result.request,
})) {
  writeFileSync(dir + "/" + name + ".json", JSON.stringify(value, null, 2));
}
writeFileSync(dir + "/review.txt", review + "\n");
console.log("Simulation only. $0 spent. Review " + dir + "/review.txt");
console.log("Silent preview: npm run demo -- " + dir + "/film.json");
