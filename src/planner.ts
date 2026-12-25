import { editorialRequest, applyRevision } from "./editor";
import { z } from "zod";
import { project, timeline } from "./schema";
import { type Provider, reserve } from "./jobs";

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\r\n]+$/);
const count = z.strictObject({
  label: text(10),
  value: z.int().positive().max(999999999),
});
const note = z.strictObject({
  source: text(40),
  topic: text(80),
  heading: text(42),
  subject: text(40),
  context: text(80),
  excerpt: text(1200),
  before: count,
  after: count,
});
export const brief = z.strictObject({
  title: text(42),
  question: text(80),
  topic: text(80),
  wordsPerMinute: z.int().min(90).max(180),
  sources: z
    .array(
      z.strictObject({
        id: text(40),
        publisher: text(100),
        date: z.iso.date(),
        url: z.url({ protocol: /^https$/ }),
      }),
    )
    .min(1),
  notes: z.array(note).min(1).max(20),
});
type Brief = z.infer<typeof brief>;
type Note = z.infer<typeof note>;
type Beat = {
  title: string;
  caption: string;
  narration: string;
  refs: string[];
  bars?: Note["before"][];
};

function research(input: Brief) {
  const ids = new Set(input.sources.map((s) => s.id));
  if (ids.size !== input.sources.length) throw Error("Duplicate source ID");
  for (const n of input.notes) {
    if (!ids.has(n.source)) throw Error("Missing source for " + n.heading);
    const figures = (
      n.excerpt.match(/[+-]?\d+(?:,\d{3})*(?:\.\d+)?%?/g) ?? []
    ).map((v) => Number(v.replaceAll(",", "")));
    for (const point of [n.before, n.after]) {
      if (!figures.includes(point.value))
        throw Error("Missing count in source excerpt for " + n.heading);
    }
    if (n.before.label === n.after.label)
      throw Error("Use two distinct periods");
  }
  const selected = input.notes.filter(
    (n) => n.topic.toLowerCase() === input.topic.toLowerCase(),
  );
  if (!selected.length) throw Error("No local evidence for this topic");
  const first = selected[0];
  if (
    selected.some(
      (n) =>
        n.before.label !== first.before.label ||
        n.after.label !== first.after.label,
    )
  )
    throw Error("Periods must match across comparisons");
  return selected;
}

function write(input: Brief, notes: Note[]): Beat[] {
  const refs = [...new Set(notes.map((n) => n.source))];
  const beats: Beat[] = [
    {
      title: input.title,
      caption: input.question,
      narration: input.question,
      refs,
    },
  ];
  const changes = notes.map(
    (n) => (100 * (n.after.value - n.before.value)) / n.before.value,
  );
  notes.forEach((n, i) => {
    const a = n.before,
      b = n.after;
    const diff = b.value - a.value;
    const pct = Math.abs(changes[i]);
    const rate = pct < 0.05 ? "less than 0.1%" : pct.toFixed(1) + "%";
    const direction = diff > 0 ? "rose" : "fell";
    const summary = diff === 0 ? "was unchanged" : direction + " by " + rate;
    const values =
      a.value.toLocaleString("en-US") +
      " in " +
      a.label +
      " to " +
      b.value.toLocaleString("en-US") +
      " in " +
      b.label;
    beats.push({
      title: n.heading,
      caption: n.context,
      narration: n.context,
      refs: [n.source],
    });
    beats.push({
      title: n.heading,
      caption: n.subject + " " + summary + ".",
      narration: n.subject + " " + summary + ", from " + values + ".",
      refs: [n.source],
      bars: [a, b],
    });
  });
  if (notes.length > 1) {
    const mixed = changes.some((v) => v > 0) && changes.some((v) => v < 0);
    const line = mixed
      ? "Over the same period, one count rose while another fell."
      : "The starting count sets the scale for each percentage change.";
    beats.push({
      title: "Reading the numbers",
      caption: line,
      narration: line,
      refs,
    });
  }
  return beats;
}

const local: Provider<Brief, { beats: Beat[]; evidence: Note[] }> = {
  id: "local-counts-v1",
  quoteCents: () => 0,
  produce(input) {
    const evidence = research(input);
    return { evidence, beats: write(input, evidence) };
  },
};
export function plan(raw: unknown, revision?: unknown) {
  const input = brief.parse(raw);
  reserve(0, 0, local.quoteCents(input));
  const { beats: original, evidence } = local.produce(input, local.id);
  const editor = editorialRequest(original, evidence);
  const beats =
    revision === undefined
      ? original
      : applyRevision(original, editor.draft.draftId, revision);
  const sources = input.sources.filter((s) =>
    evidence.some((n) => n.source === s.id),
  );
  const film = project.parse({
    credit:
      sources.length === 1 && sources[0].publisher.length <= 32
        ? "SOURCE  " + sources[0].publisher
        : "SOURCES IN REVIEW NOTES",
    width: 1280,
    fps: 24,
    budgetCents: 0,
    retries: 1,
    scenes: beats.map((b) => {
      // Allow extra time for speaking long numbers.
      const words = b.narration
        .split(/\s+/)
        .reduce(
          (sum, w) =>
            sum + (/^\d{1,3}(,\d{3})+/.test(w) ? w.split(",").length * 3 : 1),
          0,
        );
      const seconds = Math.max(
        4,
        Math.ceil((words * 60) / input.wordsPerMinute),
      );
      return {
        seconds,
        title: b.title,
        caption: b.caption,
        ...(b.bars
          ? { kind: "chart", bars: b.bars }
          : { kind: "title", footage: "grain.mp4" }),
      };
    }),
  });
  const { shots, frames } = timeline(film);
  const script = beats.map((b, i) => ({
    start: shots[i].start / film.fps,
    seconds: film.scenes[i].seconds,
    narration: b.narration,
    sources: b.refs,
  }));
  const review = [
    input.title,
    "DRAFT — Review against original sources before recording.",
    ...script.map(
      (b, i) =>
        `\n${b.start}s–${b.start + b.seconds}s  ${film.scenes[i].title}  [${b.sources.join(", ")}]\n${b.narration}`,
    ),
    "\nCalculation checks",
    ...evidence.map(
      (n) =>
        `${n.heading}  (${n.after.value} − ${n.before.value}) / ${n.before.value} × 100 = ${((100 * (n.after.value - n.before.value)) / n.before.value).toFixed(4)}%`,
    ),
    "\nEvidence to verify",
    ...evidence.map((n) => `[${n.source}] ${n.heading} — ${n.excerpt}`),
    "\nSources",
    ...sources.map((s) => `[${s.id}] ${s.publisher} (${s.date}) ${s.url}`),
  ].join("\n");
  return {
    film,
    review,
    script,
    sources,
    evidence,
    seconds: frames / film.fps,
    provider: local.id,
    editor,
    revised: revision !== undefined,
  };
}
