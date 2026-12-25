import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { project, timeline } from "./schema";
import { makeProduction } from "./production";

test("production preset upgrades the three-minute film to full HD without changing timing", () => {
  const result = makeProduction(JSON.parse(readFileSync("data/growth/film.json", "utf8")));
  const film = project.parse(result.film);
  assert.equal(film.width, 1920);
  assert.equal(timeline(film).frames, 4320);
  assert.equal(result.production.height, 1080);
  assert.equal(result.production.minutes, 3);
  assert.equal(result.forecast.paid, false);
});
