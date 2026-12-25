import type { Caption } from "@remotion/captions";
import { z } from "zod";
import { digest, reserve } from "./jobs";
import type { direct } from "./story";
import { project, timeline } from "./schema";

type Story = Awaited<ReturnType<typeof direct>>;
type Shot = Story["shots"][number];
const direction = {
  hook: ["Curious and close. Let the question hang.", 0.94, 650],
  context: ["Calm and precise. Separate the places clearly.", 1, 350],
  reveal: ["Slow down for the figures. Stress the change.", 0.88, 550],
  turn: ["Lower the intensity. Pause before the contrast.", 0.93, 600],
  payoff: ["Resolve the question gently. Leave room at the end.", 0.91, 900],
} as const;

export function prepare(shot: Shot) {
  const [delivery, speed, pauseMs] = direction[shot.role];
  const body = {
    text: shot.narration,
    model_id: "eleven_multilingual_v2",
    voice_settings: { speed, stability: 0.55, similarity_boost: 0.75 },
  };
  return {
    scene: shot.scene,
    role: shot.role,
    delivery,
    pauseMs,
    key: digest(JSON.stringify(body)),
    request: {
      method: "POST",
      path: "/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
      body,
    },
  };
}
export function estimate(texts: string[], centsPerThousand: number) {
  reserve(Number.MAX_SAFE_INTEGER, 0, centsPerThousand);
  const characters = texts.reduce((s, t) => s + Array.from(t).length, 0);
  const cents = Math.ceil((characters * centsPerThousand) / 1000);
  reserve(Number.MAX_SAFE_INTEGER, 0, cents);
  return { characters, centsPerThousand, cents };
}
export const alignment = z.object({
  characters: z.array(z.string().min(1)),
  character_start_times_seconds: z.array(z.number().nonnegative()),
  character_end_times_seconds: z.array(z.number().nonnegative()),
});
export type Clip = {
  hash: string;
  durationMs: number;
  alignment?: z.infer<typeof alignment>;
};

export function captions(
  text: string,
  durationMs: number,
  timing?: Clip["alignment"],
): Caption[] {
  const words = [...text.matchAll(/\S+/gu)];
  const weights = words.map(([w]) =>
    /^\d/.test(w) ? Math.max(2, w.split(",").length * 3) : 1,
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  const spans: { start: number; end: number }[] = [];
  if (timing) {
    const a = alignment.parse(timing);
    const starts = a.character_start_times_seconds,
      ends = a.character_end_times_seconds;
    if (
      a.characters.join("") !== text ||
      starts.length !== a.characters.length ||
      ends.length !== starts.length
    )
      throw Error("Alignment does not match narration");
    a.characters.forEach((char, i) => {
      const start = Math.round(starts[i] * 1000),
        end = Math.round(ends[i] * 1000);
      if (start < cursor || end < start || end > durationMs)
        throw Error("Invalid character timestamps");
      cursor = end;
      for (let j = 0; j < char.length; j++) spans.push({ start, end });
    });
  }
  const tokens: Caption[] = [];
  let units = 0;
  words.forEach(({ 0: word, index }, i) => {
    const startMs = timing
      ? spans[index].start
      : Math.round((durationMs * units) / total);
    units += weights[i];
    const endMs = timing
      ? spans[index + word.length - 1].end
      : Math.round((durationMs * units) / total);
    tokens.push({
      text: word,
      startMs,
      endMs,
      timestampMs: null,
      confidence: null,
    });
  });
  // Choose balanced phrases globally so the last word is rarely orphaned.
  const costs = new Array<number>(tokens.length + 1).fill(Infinity);
  const next: number[] = [];
  costs[tokens.length] = 0;
  for (let i = tokens.length - 1; i >= 0; i--) {
    let length = 0;
    for (let j = i; j < tokens.length; j++) {
      const token = tokens[j];
      length += token.text.length + (i === j ? 0 : 1);
      if (j > i && (length > 45 || token.startMs - tokens[j - 1].endMs >= 500))
        break;
      const sentence =
        /[!?]$/.test(token.text) ||
        (/\.$/.test(token.text) && !/(?:[A-Z]\.){2,}$/.test(token.text));
      const duration = token.endMs - tokens[i].startMs;
      const cost =
        costs[j + 1] +
        (34 - length) ** 2 +
        Math.max(0, duration - 5000) / 6 +
        (i === j ? 900 : 0) +
        (sentence || j === tokens.length - 1 ? 0 : 150);
      if (cost < costs[i]) {
        costs[i] = cost;
        next[i] = j + 1;
      }
      if (sentence) break;
    }
  }
  const cues: Caption[] = [];
  for (let i = 0; i < tokens.length; i = next[i]) {
    const group = tokens.slice(i, next[i]);
    cues.push({
      ...group[0],
      text: group.map((t) => t.text).join(" "),
      endMs: group[group.length - 1].endMs,
    });
  }
  return cues;
}
function stamp(ms: number) {
  return new Date(ms).toISOString().slice(11, 23).replace(".", ",");
}
export function voicePlan(
  story: Story,
  clips: Map<string, Clip> = new Map(),
  slots?: number[],
) {
  if (
    slots &&
    (slots.length !== story.film.scenes.length ||
      slots.some((n) => !Number.isSafeInteger(n) || n <= 0))
  )
    throw Error("Provide a positive frame count for every scene");
  const requests = story.shots.map(prepare);
  const fps = story.film.fps;
  const scenes = story.film.scenes.map((s, i) => {
    const r = requests[i],
      clip = clips.get(r.key);
    if (clips.size && !clip) throw Error("Incomplete set of recordings");
    const ms =
      clip?.durationMs ??
      Math.ceil((1000 * s.seconds) / r.request.body.voice_settings.speed);
    const frames =
      slots?.[i] ?? Math.max(fps, Math.ceil(((ms + r.pauseMs) * fps) / 1000));
    const available = Math.floor((frames * 1000) / fps) - r.pauseMs;
    if (available <= 0 || (clip && clip.durationMs > available))
      throw Error("Narration exceeds scene slot");
    return {
      ...s,
      seconds: frames / fps,
      voice: {
        audioHash: clip?.hash,
        cues: captions(
          r.request.body.text,
          clip || !slots ? ms : available,
          clip?.alignment,
        ),
      },
    };
  });
  const film = project.parse({ ...story.film, scenes });
  const t = timeline(film);
  const cues = t.shots.flatMap(({ scene, start }) => {
    const offset = Math.round((start * 1000) / fps);
    return scene.voice!.cues.map((c) => ({
      ...c,
      startMs: c.startMs + offset,
      endMs: c.endMs + offset,
    }));
  });
  const srt = cues
    .map(
      (c, i) =>
        `${i + 1}\n${stamp(c.startMs)} --> ${stamp(c.endMs)}\n${c.text}\n`,
    )
    .join("\n");
  const guide = requests
    .map(
      (r, i) =>
        `Scene ${i + 1} · ${r.role} · ${(t.shots[i].start / fps).toFixed(2)}s\n${r.delivery} Pause ${r.pauseMs} ms after the line.\n${r.request.body.text}\nTiming — ${clips.get(r.key)?.alignment ? "character timestamps" : "estimated"}\n`,
    )
    .join("\n");
  return { requests, film, cues, srt, guide, frames: t.frames };
}
