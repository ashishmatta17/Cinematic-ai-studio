import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import demo from "../demo.json";
import { project, timeline } from "./schema";
import { reserve, checkpoint } from "./jobs";

test("exact timeline and invalid inputs", () => {
  project.parse(demo);
  const scene = {
    kind: "title",
    title: "A",
    caption: "B",
    footage: "test.mp4",
  };
  const plan = {
    ...demo,
    fps: 24,
    scenes: [
      { ...scene, seconds: 1.1 },
      { ...scene, seconds: 2 },
    ],
  };
  const t = timeline(project.parse(plan));
  assert.deepEqual(
    t.shots.map((s) => s.start),
    [0, 26],
  );
  assert.equal(t.frames, 74);
  for (const change of [
    { seconds: 0 },
    { footage: "../secret.mp4" },
    { kind: "unknown" },
  ])
    assert.throws(() =>
      project.parse({ ...demo, scenes: [{ ...scene, seconds: 3, ...change }] }),
    );
});
test("costs fail closed", () => {
  assert.equal(reserve(10, 4, 6), 10);
  for (const cost of [-1, 1, NaN, 0.5])
    assert.throws(() => reserve(0, 0, cost));
});
test("retry, resume, cache hit and damage recovery", () => {
  const p = mkdtempSync(tmpdir() + "/film-") + "/state";
  const out = p + ".mp4";
  let calls = 0;
  const run = () =>
    checkpoint(p, 1, out, () => {
      if (++calls < 4) throw Error("offline");
      writeFileSync(out, "valid");
    });
  assert.throws(run);
  assert.equal(JSON.parse(readFileSync(p, "utf8")).stage, "failed");
  run();
  run();
  assert.equal(calls, 4);
  writeFileSync(out, "broken");
  run();
  assert.equal(calls, 5);
});
