import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import input from "../research.json";
import { direct } from "./story";
import { voicePlan } from "./voice";
import { visuals, select } from "./visuals";
import { falCandidate, pexelsCandidates, importAssets } from "./visual-sources";

const asset = {
  hash: "a".repeat(64),
  width: 1280,
  height: 720,
  seconds: 30,
  author: "Studio",
  license: "Original",
  source: "Test",
  tags: ["city", "resident population"],
  approved: true,
  costCents: 0,
};
const temp = () => mkdtempSync(tmpdir() + "/visual-");
test("skip short, paid, unauthorized, unrelated, reused and portrait footage", () => {
  for (const change of [
    { seconds: 9 },
    { costCents: 1 },
    { approved: false },
    { tags: ["irrelevant"] },
    { height: 1920 },
    { width: 800 },
  ])
    assert.equal(
      select([{ ...asset, ...change }], ["city"], 10, new Set()),
      undefined,
    );
  assert.equal(select([asset], ["city"], 10, new Set([asset.hash])), undefined);
  assert.equal(
    select(
      [{ ...asset, tags: ["city"], width: 3840 }, asset],
      asset.tags,
      10,
      new Set(),
    ),
    asset,
  );
});
test("visual direction preserves narration and charts and limits reuse", async () => {
  const story = await direct(
    input,
    {
      model: "simulation/example",
      inputCentsPerMillion: 0,
      outputCentsPerMillion: 0,
      maxTokens: 12000,
    },
    temp(),
  );
  const base = voicePlan(story).film;
  const result = visuals(story, base, [asset]);
  assert.equal(result.spentCents, 0);
  assert.equal(result.film.scenes.filter((s) => s.background?.clip).length, 1);
  assert.deepEqual(
    result.manifest.map((s) => s.art),
    ["city", "atlas", "grid", "ledger", "grid", "coast"],
  );
  assert.ok(result.manifest[0].proposals?.fal.blocked);
  assert.deepEqual(
    result.film.scenes.map((s) => s.voice),
    base.scenes.map((s) => s.voice),
  );
  assert.throws(() => visuals(story, base, [asset, asset]));
  assert.throws(() => visuals(story, base, [{ ...asset, license: "" }]));
});
test("simulated provider responses remain unapproved", () => {
  const link = "https://example.org/test.mp4";
  const videos = [
    {
      id: 1,
      url: link,
      duration: 12,
      user: { name: "Example" },
      video_files: [{ file_type: "video/mp4", width: 1280, height: 720, link }],
    },
  ];
  assert.equal(pexelsCandidates({ videos })[0].approved, false);
  assert.equal(falCandidate({ video: { url: link } }).approved, false);
  assert.throws(() => falCandidate({ video: { url: "file:///tmp/test" } }));
});
test("local ingestion probes real dimensions, repairs cache and rejects paths", () => {
  const root = temp(),
    catalog = root + "/catalog.json";
  const entry = {
    file: "test.mp4",
    author: "Studio",
    tags: ["city"],
    source: "FFmpeg",
    license: "Original",
    approved: true,
    costCents: 0,
  };
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=teal:s=1280x720:r=24",
    "-t",
    "1",
    "-c:v",
    "libx264",
    "-threads",
    "1",
    root + "/test.mp4",
  ]);
  writeFileSync(catalog, JSON.stringify([entry]));
  const a = importAssets(catalog, root)[0];
  assert.equal(a.width, 1280);
  assert.equal(a.seconds, 1);
  const file = root + "/" + a.hash + ".mp4";
  writeFileSync(file, "broken");
  importAssets(catalog, root);
  assert.deepEqual(readFileSync(file), readFileSync(root + "/test.mp4"));
  writeFileSync(catalog, JSON.stringify([{ ...entry, file: "../test.mp4" }]));
  assert.throws(() => importAssets(catalog, root));
});
