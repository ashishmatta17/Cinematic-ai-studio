import { z } from "zod";
const label = z.string().trim().min(1).max(42);
const point = z
  .object({
    name: label,
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  })
  .strict();
const cue = z.strictObject({
  text: z.string().min(1).max(80),
  startMs: z.int().nonnegative(),
  endMs: z.int().positive(),
  timestampMs: z.null(),
  confidence: z.null(),
});
export const background = z.strictObject({
  motion: z.enum(["push", "pull", "left", "right", "hold"]),
  art: z.enum(["city", "coast", "atlas", "ledger", "grid"]),
  clip: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
});
const common = {
  background: background.optional(),
  voice: z
    .strictObject({
      audioHash: z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .optional(),
      cues: z.array(cue).min(1),
    })
    .optional(),
  seconds: z.number().min(1).max(60),
  title: label,
  caption: z.string().trim().min(1).max(80),
};
const scene = z.discriminatedUnion("kind", [
  z.strictObject({
    ...common,
    kind: z.literal("title"),
    footage: z.string().regex(/^[\w-]+\.mp4$/),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("stat"),
    value: z.int().nonnegative(),
    unit: z.string().max(8),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("chart"),
    bars: z
      .array(z.object({ label: label.max(10), value: z.number().positive() }))
      .min(2)
      .max(6),
  }),
  z.strictObject({ ...common, kind: z.literal("map"), from: point, to: point }),
]);
export const project = z
  .object({
    credit: label.optional(),
    fps: z.int().min(24).max(60),
    width: z.int().min(640).max(3840).multipleOf(2),
    budgetCents: z.int().nonnegative(),
    retries: z.int().min(0).max(3),
    scenes: z.array(scene).min(1),
  })
  .strict()
  .refine(
    (p) =>
      p.scenes.every(
        (s) =>
          !s.voice ||
          s.voice.cues.every(
            (c, i, a) =>
              c.startMs >= (a[i - 1]?.endMs ?? 0) &&
              c.startMs < c.endMs &&
              c.endMs <= Math.round(s.seconds * 1000),
          ),
      ),
    "Invalid caption timing",
  )
  .refine((p) => p.width % 32 === 0, "Width must be a multiple of 32 for 16:9");
export type Project = z.infer<typeof project>;
export type Scene = Project["scenes"][number];
export function timeline(p: Project) {
  let frames = 0;
  const shots = p.scenes.map((s) => {
    const start = frames;
    frames += Math.round(s.seconds * p.fps);
    return { start, duration: frames - start, scene: s };
  });
  return { shots, frames };
}
