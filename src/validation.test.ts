import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { checkpoint } from "./jobs";
import { project, timeline } from "./schema";
import workflow from "../n8n.json";
import minute from "../minute.json";

test("full HD minute at zero cost", () => {
  const film = project.parse(minute);
  assert.equal(film.width, 1920);
  assert.equal(film.budgetCents, 0);
  assert.equal(timeline(film).frames, 60 * film.fps);
});

test("a stopped worker restarts the unfinished stage", () => {
  const path = mkdtempSync(tmpdir() + "/restart-") + "/job.json";
  const output = path + ".mp4";
  writeFileSync(
    path,
    JSON.stringify({ attempts: 1, stage: "running", spentCents: 0 }),
  );
  checkpoint(path, 0, output, () => writeFileSync(output, "complete"));
  const state = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(state.attempts, 2);
  assert.equal(state.stage, "complete");
});

test("manual workflow targets only the configured render command", () => {
  assert.equal(workflow.active, false);
  const edge = workflow.connections.Start.main[0][0];
  const target = workflow.nodes.find((node) => node.name === edge.node);
  assert.equal(target?.type, "n8n-nodes-base.ssh");
  assert.equal(
    target?.parameters.command,
    "cd /opt/cinematic-ai-studio && npm run demo",
  );
});
