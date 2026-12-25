import { z } from "zod";
import { digest, reserve } from "./jobs";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from "node:fs";

const money = z.int().nonnegative();
const config = z.strictObject({
  model: z.string().regex(/^[a-zA-Z0-9_.:-]+\/[a-zA-Z0-9_.:-]+$/),
  maxTokens: z.int().min(1).max(32000),
  inputCentsPerMillion: money,
  outputCentsPerMillion: money,
});
export type Model = z.infer<typeof config>;
export function request(model: Model, instructions: string, context: unknown) {
  const m = config.parse(model);
  const body = {
    model: m.model,
    max_tokens: m.maxTokens,
    stream: false,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: JSON.stringify(context) },
    ],
  };
  // Conservative planning estimate, not a tokenizer or a live price quote.
  const inputAllowance = Buffer.byteLength(JSON.stringify(body)) + 256;
  const units =
    inputAllowance * m.inputCentsPerMillion +
    m.maxTokens * m.outputCentsPerMillion;
  if (!Number.isSafeInteger(units)) throw Error("Unsafe price");
  return {
    url: "https://openrouter.ai/api/v1/chat/completions",
    body,
    estimateCents: Math.ceil(units / 1_000_000),
  };
}
export type Request = ReturnType<typeof request>;
export type Transport = (req: Request) => Promise<unknown>;
const response = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.literal("stop"),
        message: z.object({ content: z.string().min(1).max(200000) }),
      }),
    )
    .length(1),
});

// One reservation per job. Never resubmit a request with an unknown outcome.
export async function simulate(
  root: string,
  req: Request,
  transport: Transport,
) {
  const id = digest(JSON.stringify(req));
  const dir = root + "/" + id;
  reserve(0, 0, req.estimateCents);
  mkdirSync(dir, { recursive: true });
  const result = dir + "/response.json";
  if (existsSync(result))
    return JSON.parse(readFileSync(result, "utf8")) as unknown;
  const ticket = dir + "/reservation.json";
  if (existsSync(ticket))
    throw Error(
      "Pending or uncertain request. Inspect the job before retrying.",
    );
  writeFileSync(
    ticket,
    JSON.stringify({ id, mode: "simulation", limitCents: 0, reservedCents: 0 }),
    { flag: "wx" },
  );
  const raw = response.parse(await transport(req));
  const value: unknown = JSON.parse(raw.choices[0].message.content);
  writeFileSync(result + ".tmp", JSON.stringify(value));
  renameSync(result + ".tmp", result);
  return value;
}
