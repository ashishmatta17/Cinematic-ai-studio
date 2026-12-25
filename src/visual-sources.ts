import { z } from "zod";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  lstatSync,
} from "node:fs";
import { digest, intact } from "./jobs";
import { catalog } from "./visuals";

const entry = catalog.element
  .omit({ width: true, height: true, seconds: true, hash: true })
  .extend({
    file: z.string().regex(/^[A-Za-z0-9_-]+\.mp4$/),
  });
const video = z.object({
  codec_name: z.literal("h264"),
  duration: z.coerce.number().positive(),
  width: z.int().positive(),
  height: z.int().positive(),
});
export function importAssets(path: string, dir = "data/visuals") {
  const list = z.array(entry).parse(JSON.parse(readFileSync(path, "utf8")));
  return list
    .filter((a) => a.approved && a.costCents === 0)
    .map(({ file, ...metadata }) => {
      const source = join(dirname(path), file);
      const stat = lstatSync(source);
      if (!stat.isFile() || stat.size > 150_000_000)
        throw Error("Expected a local MP4 up to 150 MB");
      const probe = execFileSync("ffprobe", [
        "-v",
        "error",
        "-f",
        "mov",
        "-protocol_whitelist",
        "file",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=codec_name,width,height,duration",
        "-of",
        "json",
        source,
      ]);
      const { duration, width, height } = video.parse(
        JSON.parse(probe.toString()).streams[0],
      );
      const bytes = readFileSync(source);
      const hash = digest(bytes);
      mkdirSync(dir, { recursive: true });
      const dest = join(dir, hash + ".mp4");
      if (!intact(dest, hash)) {
        const tmp = dest + "." + process.pid + ".tmp";
        writeFileSync(tmp, bytes);
        renameSync(tmp, dest);
      }
      return { ...metadata, hash, seconds: duration, width, height };
    });
}

// Offline provider response readers. Remote references never enter a render.
const https = z.url({ protocol: /^https$/ });
const rendition = z.object({
  file_type: z.string(),
  width: z.int().positive(),
  height: z.int().positive(),
  link: https,
});
export function pexelsCandidates(raw: unknown) {
  const response = z
    .object({
      videos: z.array(
        z.object({
          id: z.int().positive(),
          url: https,
          duration: z.number().positive(),
          user: z.object({ name: z.string().min(1) }),
          video_files: z.array(rendition),
        }),
      ),
    })
    .parse(raw);
  return response.videos.flatMap((v) =>
    v.video_files
      .filter((f) => f.file_type === "video/mp4" && f.width > f.height)
      .map((f) => ({
        provider: "pexels",
        id: v.id,
        source: v.url,
        author: v.user.name,
        seconds: v.duration,
        width: f.width,
        height: f.height,
        approved: false,
        license: null,
      })),
  );
}
export function falCandidate(raw: unknown) {
  const r = z.object({ video: z.object({ url: https }) }).parse(raw);
  return {
    provider: "fal",
    source: r.video.url,
    approved: false,
    license: null,
    costCents: null,
  };
}
