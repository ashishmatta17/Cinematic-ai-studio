import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";

export function digest(input: string | Buffer) {
  return createHash("sha256").update(input).digest("hex");
}
export function intact(path: string, expected?: string) {
  return (
    !!expected && existsSync(path) && digest(readFileSync(path)) === expected
  );
}
export function reserve(limit: number, spent: number, quote: number) {
  if (
    ![limit, spent, quote].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    spent + quote > limit
  )
    throw Error("Invalid cost or budget exceeded");
  return spent + quote;
}
export interface Provider<Input, Output> {
  id: string;
  quoteCents(input: Input): number;
  produce(input: Input, requestId: string): Output;
}
type State = {
  attempts: number;
  stage: "ready" | "running" | "failed" | "complete";
  outputHash?: string;
  spentCents: number;
};
export function checkpoint(
  path: string,
  retries: number,
  output: string,
  run: () => void,
) {
  const state: State = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8"))
    : { stage: "ready", attempts: 0, spentCents: 0 };
  if (state.stage === "complete" && intact(output, state.outputHash)) return;
  function save(stage: State["stage"]) {
    state.stage = stage;
    writeFileSync(path + ".tmp", JSON.stringify(state, null, 2));
    renameSync(path + ".tmp", path);
  }
  for (let i = 0; i <= retries; i++) {
    state.attempts++;
    save("running");
    try {
      run();
      state.outputHash = digest(readFileSync(output));
      save("complete");
      return;
    } catch (error) {
      save("failed");
      if (i === retries) throw error;
    }
  }
}
