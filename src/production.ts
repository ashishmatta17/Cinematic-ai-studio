import { readFileSync, writeFileSync } from "node:fs";
import { project, timeline } from "./schema";

export function makeProduction(source: unknown) {
const sourceFilm = project.parse(source);
const film = project.parse({ ...sourceFilm, width: 1920 });
const frames = timeline(film).frames;
const minutes = frames / film.fps / 60;
const characters = film.scenes.reduce((sum, scene) => sum + scene.caption.length, 0);
const forecast = {
  currency: "USD",
  paid: false,
  narration: { exampleRatePerThousandCharacters: 0.1, characters, cents: Math.ceil(characters / 1000 * 10) },
  visuals: { exampleBudgetCents: 0, selectedAssets: film.scenes.length },
  totalExampleCents: Math.ceil(characters / 1000 * 10),
  note: "Illustrative planning only. No provider was contacted.",
};
return { film, production: { width: 1920, height: 1080, fps: film.fps, frames, minutes }, forecast };
}
if (process.argv[1]?.endsWith("/production.ts")) {
const input = process.argv[2] ?? "data/growth/film.json";
const output = process.argv[3] ?? "data/growth/production.json";
const result = makeProduction(JSON.parse(readFileSync(input, "utf8")));
writeFileSync(output, JSON.stringify(result.film, null, 2));
writeFileSync(output.replace(/\.json$/, ".forecast.json"), JSON.stringify({ production: result.production, forecast: result.forecast }, null, 2));
writeFileSync(output.replace(/\.json$/, ".props.json"), JSON.stringify({ film: result.film }, null, 2));
console.log("Production plan ready: " + output);
}
