import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { direct, mock, validateStory } from "./story";
import { request, simulate } from "./router";
import { digest } from "./jobs";
import input from "../research.json";
import { timeline } from "./schema";

const model = {
  model: "simulation/documentary",
  maxTokens: 12000,
  inputCentsPerMillion: 0,
  outputCentsPerMillion: 0,
};
const temp = () => mkdtempSync(tmpdir() + "/director-");

test("simulated story covers each scene with evidence and retimes the preview", async () => {
  const root = temp();
  const result = await direct(input, model, root);
  assert.deepEqual(
    result.shots.map((s) => s.role),
    ["hook", "context", "reveal", "turn", "reveal", "payoff"],
  );
  assert.equal(result.research[1].publication?.url, input.sources[0].url);
  assert.ok(result.flags.some((f) => f.includes("Single source")));
  const last = result.shots.at(-1)!;
  assert.equal(
    last.start + last.seconds,
    timeline(result.film).frames / result.film.fps,
  );
  assert.equal(result.request.body.model, model.model);
  assert.equal(result.request.body.response_format.type, "json_object");
  assert.deepEqual(
    await direct(input, model, root, async () => assert.fail("must use cache")),
    result,
  );
  const other = await direct(
    input,
    { ...model, model: "simulation/second" },
    root,
  );
  assert.notEqual(result.id, other.id);
});

test("invalid rates and cost above zero never call transport", async () => {
  let calls = 0;
  for (const price of [-1, 0.5, 1, Number.MAX_SAFE_INTEGER]) {
    await assert.rejects(
      direct(
        input,
        { ...model, inputCentsPerMillion: price },
        temp(),
        async () => {
          calls++;
        },
      ),
    );
  }
  assert.equal(calls, 0);
  assert.equal(
    request({ ...model, outputCentsPerMillion: 300 }, "", {}).estimateCents,
    4,
  );
});
test("reservation precedes dispatch and survives an uncertain outcome", async () => {
  const req = request(model, "", {}),
    root = temp();
  const path = root + "/" + digest(JSON.stringify(req));
  await assert.rejects(
    simulate(root, req, async () => {
      assert.ok(existsSync(path + "/reservation.json"));
      throw Error("timeout");
    }),
    /timeout/,
  );
  await assert.rejects(simulate(root, req, mock), /uncertain/);
  assert.ok(!existsSync(path + "/response.json"));
});
test("truncation, malformed JSON and wrong evidence fail closed", async () => {
  for (const body of [
    { choices: [] },
    { choices: [{ finish_reason: "length", message: { content: "{}" } }] },
    { choices: [{ finish_reason: "stop", message: { content: "invalid" } }] },
  ]) {
    await assert.rejects(direct(input, model, temp(), async () => body));
  }
  const root = temp();
  const r = await direct(input, model, root);
  const original = JSON.parse(
    readFileSync(root + "/" + r.id + "/response.json", "utf8"),
  );
  for (const patch of [
    { role: "payoff" },
    { evidence: [2] },
    { visual: "map" },
    { narration: original.scenes[2].narration.replace("rose", "fell") },
    { narration: original.scenes[2].narration.replace("7.4", "44") },
  ]) {
    const altered = structuredClone(original);
    Object.assign(altered.scenes[2], patch);
    assert.throws(() => validateStory(input, altered));
  }
  original.scenes[1].narration += " Growth was driven by jobs.";
  assert.ok(
    validateStory(input, original).flags.some((f) => f.includes("causation")),
  );
});

test("research conflicts and backwards years are rejected before dispatch", async () => {
  const n = input.notes[0];
  let calls = 0;
  for (const notes of [[n, n], [{ ...n, before: n.after, after: n.before }]]) {
    await assert.rejects(
      direct({ ...input, notes }, model, temp(), async () => {
        calls++;
      }),
    );
  }
  assert.equal(calls, 0);
});
test("a business story uses a document shot and identifies possible forecasts", async () => {
  const topic = "unit sales";
  const n = {
    ...input.notes[0],
    topic,
    subject: "Unit sales",
    after: { label: "2030", value: input.notes[0].after.value },
  };
  const result = await direct({ ...input, topic, notes: [n] }, model, temp());
  assert.equal(result.shots[1].visual, "footage");
  assert.ok(result.flags.some((f) => f.includes("projection")));
});
