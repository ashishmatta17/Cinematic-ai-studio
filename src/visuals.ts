import { z } from "zod";
import { project, type Scene } from "./schema";
import { reserve } from "./jobs";
import type { direct } from "./story";
type Story = Awaited<ReturnType<typeof direct>>;
type Shot = Story["shots"][number];
type Background = NonNullable<Scene["background"]>;
const label = z.string().trim().min(1).max(160);
export const catalog = z.array(
  z.strictObject({
    hash: z.string().regex(/^[a-f0-9]{64}$/),
    tags: z.array(label).min(1),
    seconds: z.number().positive(),
    width: z.int().positive(),
    height: z.int().positive(),
    author: label,
    source: label,
    license: label,
    approved: z.boolean(),
    costCents: z.int().nonnegative(),
  }),
);
export type Asset = z.infer<typeof catalog>[number];

function style(s: Shot): Background {
  if (s.visual === "chart") return { art: "grid", motion: "hold" };
  if (s.visual === "map") return { art: "atlas", motion: "left" };
  if (s.role === "hook") return { art: "city", motion: "push" };
  if (s.role === "payoff") return { art: "coast", motion: "pull" };
  return { art: "ledger", motion: "right" };
}
export function select(
  assets: Asset[],
  tags: string[],
  seconds: number,
  used: Set<string>,
) {
  const query = new Set(tags.map((t) => t.toLowerCase()));
  return assets
    .filter(
      (a) =>
        a.approved &&
        a.costCents === 0 &&
        a.width >= 1280 &&
        a.height >= 720 &&
        a.width > a.height &&
        a.seconds >= seconds &&
        !used.has(a.hash),
    )
    .map((a) => ({
      asset: a,
      score: [...new Set(a.tags.map((t) => t.toLowerCase()))].filter((t) =>
        query.has(t),
      ).length,
    }))
    .filter((a) => a.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.asset.width - a.asset.width ||
        a.asset.hash.localeCompare(b.asset.hash),
    )[0]?.asset;
}

export function visuals(story: Story, base: unknown, raw: unknown = []) {
  const assets = catalog.parse(raw);
  if (new Set(assets.map((a) => a.hash)).size !== assets.length)
    throw Error("Conflicting asset records");
  const film = project.parse(base);
  if (film.scenes.length !== story.shots.length)
    throw Error("Scene count mismatch");
  const used = new Set<string>();
  const manifest = story.shots.map((shot, i) => {
    const scene = film.scenes[i];
    const spec = style(shot);
    const topics = shot.evidence.map((id) => story.research[id - 1].topic);
    const tags = [spec.art, shot.visual, ...new Set(topics), scene.title];
    const match =
      spec.art === "grid"
        ? undefined
        : select(assets, tags, scene.seconds, used);
    if (match) {
      reserve(0, 0, match.costCents);
      used.add(match.hash);
      spec.clip = match.hash;
    }
    scene.background = spec;
    return {
      scene: i + 1,
      seconds: scene.seconds,
      art: spec.art,
      motion: spec.motion,
      asset: match ?? {
        author: "Cinematic AI Studio",
        source: "Procedural SVG",
        license: "Project artwork",
        costCents: 0,
      },
      proposals:
        spec.art === "grid"
          ? null
          : {
              pexels: {
                method: "GET",
                path: "/videos/search",
                query: {
                  query: tags.slice(0, 3).join(" "),
                  orientation: "landscape",
                  size: "large",
                  per_page: 8,
                },
              },
              fal: {
                prompt: `Illustrative documentary B-roll, ${spec.art}, ${topics.join(", ")}. ${shot.direction} Twilight teal shadows, amber light, restrained camera, no text, no logos. Do not fabricate documentary evidence.`,
                aspect_ratio: "16:9",
                motion: spec.motion,
                quoteCents: null,
                blocked: true,
              },
            },
    };
  });
  return { film: project.parse(film), manifest, spentCents: 0 };
}
