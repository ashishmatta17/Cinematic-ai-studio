import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { prototype } from "./growth";
import { timeline } from "./schema";
import { direct } from "./story";
import { prepare, voicePlan } from "./voice";
import input from "../growth.json";

test("three-minute offline edit retains evidence, timings and visual continuity", async () => {
  const root = mkdtempSync(tmpdir() + "/growth-");
  const p = await prototype(root);
  const t = timeline(p.film);
  assert.equal(t.frames, 4320);
  assert.equal(t.frames / p.film.fps, 180);
  assert.equal(p.spentCents, 0);
  assert.equal(p.shots.length, 18);
  assert.equal(p.shots.length, p.manifest.length);
  assert.equal(p.shots[0].role, "hook");
  assert.equal(p.shots.at(-1)?.role, "payoff");
  assert.equal(new Set(p.manifest.map((m) => m.art)).size, 5);
  for (const [i, shot] of p.shots.entries()) {
    const scene = t.shots[i];
    assert.equal(scene.start, p.film.fps * shot.start);
    assert.equal(scene.duration, p.film.fps * shot.seconds);
    assert.equal(
      scene.scene.voice!.cues.map((c) => c.text).join(" "),
      shot.narration,
    );
    assert.ok(shot.evidence.every((id) => p.notes.some((n) => n.id === id)));
  }
  assert.equal(p.voice.cues.length, 63);
  assert.ok(
    p.voice.cues.every(
      (c, i, a) => c.endMs <= 180000 && c.startMs >= (a[i - 1]?.endMs ?? 0),
    ),
  );
  assert.deepEqual((await prototype(root)).film, p.film);
});

test("headline claims agree with chart data and source table", async () => {
  const p = await prototype(mkdtempSync(tmpdir() + "/data-"));
  function bars(index: number) {
    const scene = p.film.scenes[index - 1];
    if (scene.kind !== "chart") throw Error("Expected chart");
    return Object.fromEntries(scene.bars.map((b) => [b.label, b.value]));
  }
  assert.deepEqual(bars(8), {
    Texas: 3999944,
    Florida: 2736877,
    California: 2284267,
  });
  assert.deepEqual(bars(13), { Utah: 18.4, Idaho: 17.3, Texas: 15.9 });
  assert.ok(bars(6).Texas > bars(5).Utah);
  assert.ok(bars(15).California > 8 * bars(15).Idaho);
});

test("fixed slots reject incomplete schedules and recordings that would be cut off", async () => {
  const draft = await direct(
    input,
    {
      model: "simulation/documentary",
      maxTokens: 12000,
      inputCentsPerMillion: 0,
      outputCentsPerMillion: 0,
    },
    mkdtempSync(tmpdir() + "/slots-"),
  );
  assert.throws(() => voicePlan(draft, new Map(), [24]), /every scene/);
  const clips = new Map([
    [prepare(draft.shots[0]).key, { hash: "f".repeat(64), durationMs: 2000 }],
  ]);
  assert.throws(
    () =>
      voicePlan(
        draft,
        clips,
        draft.shots.map(() => 24),
      ),
    /exceeds scene/,
  );
});
