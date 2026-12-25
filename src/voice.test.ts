import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { direct } from "./story";
import { cacheAudio, recordings, unpack } from "./recordings";
import { captions, estimate, prepare, voicePlan, type Clip } from "./voice";
import { project, timeline } from "./schema";
import input from "../research.json";

const temp = () => mkdtempSync(tmpdir() + "/voice-");
const story = () =>
  direct(
    input,
    {
      model: "simulation/documentary",
      maxTokens: 12000,
      inputCentsPerMillion: 0,
      outputCentsPerMillion: 0,
    },
    temp(),
  );

test("silent rehearsal aligns SRT and caption pages to frame starts", async () => {
  const source = await story();
  const p = voicePlan(source);
  assert.equal(
    p.cues.map((c) => c.text).join(" "),
    source.shots.map((s) => s.narration).join(" "),
  );
  assert.ok(
    p.cues.every(
      (c, i) =>
        c.text.length <= 45 &&
        c.endMs > c.startMs &&
        (!i || c.startMs >= p.cues[i - 1].endMs),
    ),
  );
  assert.match(p.srt, /^1\n00:00:00,000 -->/);
  const t = timeline(p.film);
  assert.equal(p.frames, t.frames);
  for (const shot of t.shots) {
    assert.equal(shot.scene.voice?.audioHash, undefined);
    assert.ok(
      p.cues.some(
        (c) => c.startMs === Math.round((1000 * shot.start) / p.film.fps),
      ),
    );
  }
  assert.equal(p.film.budgetCents, 0);
  assert.ok(
    p.requests[2].request.body.voice_settings.speed <
      p.requests[1].request.body.voice_settings.speed,
  );
});
test("character timing preserves pauses and rejects inconsistent text and times", () => {
  const a = {
    characters: ["H", "i", " ", "a"],
    character_start_times_seconds: [0.1, 0.2, 0.3, 1],
    character_end_times_seconds: [0.2, 0.3, 0.4, 1.2],
  };
  const c = captions("Hi a", 1300, a);
  assert.deepEqual(
    c.map((v) => [v.startMs, v.endMs]),
    [
      [100, 300],
      [1000, 1200],
    ],
  );
  assert.throws(() => captions("Hi b", 1300, a));
  assert.throws(() => captions("Hi a", 1199, a));
  assert.throws(() =>
    captions("Hi a", 1300, {
      ...a,
      character_start_times_seconds: [0.1, 0.1, 0.3, 1],
    }),
  );
  assert.throws(() => unpack({ audio_base64: "invalid!", alignment: a }));
});
test("imported durations supersede estimates and incomplete input fails closed", async () => {
  const s = await story();
  const clips = new Map<string, Clip>();
  const requests = s.shots.map(prepare);
  assert.throws(() => recordings(temp(), requests), /exactly one/);
  clips.set(requests[0].key, { hash: "a".repeat(64), durationMs: 3200 });
  assert.throws(() => voicePlan(s, clips), /Incomplete/);
  for (const r of requests)
    clips.set(r.key, { hash: "a".repeat(64), durationMs: 3200 });
  const p = voicePlan(s, clips);
  assert.equal(timeline(p.film).shots[0].duration, Math.ceil(3.85 * 24));
  assert.equal(p.film.scenes[0].voice?.audioHash, "a".repeat(64));
  p.film.scenes[0].voice!.cues[0].endMs = 99999;
  assert.throws(() => project.parse(p.film));
});
test("restores corrupted cached bytes on reimport", () => {
  const dir = temp(),
    bytes = Buffer.from("opaque cache test");
  const id = cacheAudio(dir, bytes);
  writeFileSync(dir + "/" + id + ".mp3", "corrupt");
  assert.equal(cacheAudio(dir, bytes), id);
  assert.deepEqual(readFileSync(dir + "/" + id + ".mp3"), bytes);
});
test("character quote rounds upward and rejects invalid rate", () => {
  assert.equal(estimate(["abc", "d"], 10).cents, 1);
  for (const rate of [NaN, -1, 0.5])
    assert.throws(() => estimate(["abc"], rate));
});
