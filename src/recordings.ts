import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { alignment, type Clip, prepare } from "./voice";
import { digest, intact } from "./jobs";

const response = z.object({ audio_base64: z.base64().min(4), alignment });
export function unpack(raw: unknown) {
  const parsed = response.parse(raw);
  return {
    bytes: Buffer.from(parsed.audio_base64, "base64"),
    timing: parsed.alignment,
  };
}
export function cacheAudio(dir: string, bytes: Buffer) {
  mkdirSync(dir, { recursive: true });
  const hash = digest(bytes),
    file = join(dir, hash + ".mp3");
  if (!intact(file, hash)) {
    const temp = file + "." + process.pid + ".tmp";
    writeFileSync(temp, bytes);
    renameSync(temp, file);
  }
  return hash;
}
export function recordings(
  folder: string,
  requests: ReturnType<typeof prepare>[],
) {
  const clips = new Map<string, Clip>();
  for (const r of requests) {
    const prefix = join(folder, r.key);
    const mp3 = existsSync(prefix + ".mp3"),
      json = existsSync(prefix + ".json");
    if (mp3 === json)
      throw Error(
        "Supply exactly one MP3 or timestamp response for scene " + r.scene,
      );
    const { bytes, timing } = mp3
      ? { bytes: readFileSync(prefix + ".mp3"), timing: undefined }
      : unpack(JSON.parse(readFileSync(prefix + ".json", "utf8")));
    // Explicit MP3 demuxer prevents interpreting an input as a playlist.
    const pcm = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-xerror",
        "-f",
        "mp3",
        "-i",
        "pipe:0",
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-f",
        "s16le",
        "pipe:1",
      ],
      { input: bytes, maxBuffer: 2000000 },
    );
    const durationMs = Math.ceil(pcm.length / 32);
    if (!durationMs || durationMs + r.pauseMs > 60000)
      throw Error("Expected a playable clip under one minute");
    clips.set(r.key, {
      hash: cacheAudio("data/audio", bytes),
      durationMs,
      alignment: timing,
    });
  }
  return clips;
}
