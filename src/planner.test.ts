import { test } from "node:test";
import assert from "node:assert/strict";
import input from "../research.json";
import { plan } from "./planner";
import { timeline } from "./schema";

test("census story aligns citations, calculations and timing", () => {
  const p = plan(input);
  assert.equal(p.film.budgetCents, 0);
  assert.equal(p.seconds * 24, timeline(p.film).frames);
  assert.match(p.review, /rose by 7.4%/);
  assert.match(p.review, /fell by 11.8%/);
  assert.equal(p.script.length, p.film.scenes.length);
  assert.ok(p.script.every((l) => l.sources.includes("census")));
  assert.deepEqual(plan(input), p);
});
test("missing evidence, duplicate IDs, unsupported spend and mismatched periods fail", () => {
  for (const change of [
    { topic: "sales" },
    { sources: [...input.sources, ...input.sources] },
    { budgetCents: 10 },
    { notes: [{ ...input.notes[0], source: "missing" }] },
    {
      notes: [
        input.notes[0],
        { ...input.notes[1], before: { label: "1990", value: 42 } },
      ],
    },
  ]) {
    assert.throws(() => plan({ ...input, ...change }));
  }
});
test("edits retime scenes but cannot replace numbers, omit lines or cross drafts", () => {
  const p = plan(input),
    d = p.editor.draft;
  const edit = structuredClone(d);
  edit.narration[0] += " Let’s take a closer look at the two counts.";
  const revised = plan(input, edit);
  assert.ok(revised.seconds > p.seconds);
  assert.deepEqual(revised.film.scenes[2], p.film.scenes[2]);
  assert.throws(() => plan(input, { ...edit, draftId: "stale" }));
  assert.throws(() => plan(input, { ...edit, narration: [] }));
  edit.narration[2] = edit.narration[2].replace("7.4%", "70%");
  assert.throws(() => plan(input, edit), /Numbers changed/);
});
test("only matching notes enter the draft and equal values have no direction", () => {
  const n = input.notes[0];
  const p = plan({
    ...input,
    notes: [
      { ...n, after: { ...n.after, value: n.before.value } },
      { ...input.notes[1], topic: "other" },
    ],
  });
  assert.match(p.review, /unchanged/);
  assert.equal(p.evidence.length, 1);
});
test("a partial number or a percentage is insufficient evidence for a count", () => {
  const item = {
    ...input.notes[0],
    before: { label: "2010", value: 10 },
    excerpt: "2010 to 2020, 10% and 331,449,281",
  };
  assert.throws(() => plan({ ...input, notes: [item] }), /Missing count/);
});
