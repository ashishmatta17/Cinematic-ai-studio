import input from "../growth.json";
import { direct } from "./story";
import { project, type Scene } from "./schema";
import { recordings } from "./recordings";
import { importAssets } from "./visual-sources";
import { prepare, voicePlan } from "./voice";
import { visuals } from "./visuals";

type Story = Awaited<ReturnType<typeof direct>>;
type Beat = Story["shots"][number];
type Name = "Texas" | "Utah" | "California" | "Florida" | "Idaho";
type Metric = "before" | "after" | "gain" | "rate";
type Cut = [
  number,
  Beat["role"],
  string,
  Name[],
  string,
  Metric | Beat["visual"],
];
const cut: Cut[] = [
  [
    9,
    "hook",
    "Who won the growth race?",
    ["Texas", "Utah"],
    "Ask which state grew the most in a decade. Two people can give different answers and both be right.",
    "title",
  ],
  [
    10,
    "context",
    "A new address",
    ["Texas", "Utah"],
    "Imagine you run a chain of grocery stores. You have enough money for one more location. Where would you look?",
    "footage",
  ],
  [
    10,
    "context",
    "Two census days",
    ["Texas", "Utah"],
    "Start with the US Census. Compare the people living in each state in April 2010 with the count in April 2020.",
    "map",
  ],
  [
    10,
    "reveal",
    "Texas and Utah in 2010",
    ["Texas", "Utah"],
    "Texas began the decade with more than 25 million residents. Utah had fewer than three million. Keep that gap in mind.",
    "before",
  ],
  [
    11,
    "reveal",
    "Texas and Utah in 2020",
    ["Texas", "Utah"],
    "Ten years later, both states had grown. Subtract the earlier population from the later one to see how many residents each gained.",
    "after",
  ],
  [
    10,
    "reveal",
    "Residents added",
    ["Texas", "Utah"],
    "Texas gained almost four million residents. Utah gained just over half a million. By this measure Texas was far ahead.",
    "gain",
  ],
  [
    10,
    "turn",
    "A remarkable margin",
    ["Texas", "Utah"],
    "Consider the scale. Texas added more people in a decade than the entire population of Utah at the end of it.",
    "title",
  ],
  [
    10,
    "context",
    "The national leaderboard",
    ["Texas", "Florida", "California"],
    "Compare the three biggest gains in the country. Florida came second and California third. Neither came close to Texas.",
    "gain",
  ],
  [
    10,
    "turn",
    "Change the question",
    ["Texas", "Utah"],
    "Now imagine running a small town. A thousand new residents might fill the local school. In a big city the same increase could barely register.",
    "footage",
  ],
  [
    10,
    "context",
    "The starting line",
    ["Texas", "Utah"],
    "To compare the pace of growth, divide each gain by the population at the start. Multiply by a hundred to get a percentage.",
    "before",
  ],
  [
    10,
    "reveal",
    "Growth rate in percent",
    ["Texas", "Utah"],
    "Texas grew by 15.9 percent. Utah grew by 18.4 percent. The smaller state now leads the comparison.",
    "rate",
  ],
  [
    10,
    "turn",
    "Another challenger",
    ["Idaho", "Texas"],
    "Look at Idaho. Its population grew by just over a quarter of a million people. That gain looks modest next to Texas.",
    "gain",
  ],
  [
    10,
    "reveal",
    "The fastest growth in percent",
    ["Utah", "Idaho", "Texas"],
    "Yet Idaho grew by 17.3 percent. Utah took first place nationally, Idaho second and Texas third.",
    "rate",
  ],
  [
    10,
    "context",
    "Back to the store",
    ["California", "Idaho"],
    "Return to the grocery chain. If you chose by growth rate alone, Idaho would beat California by a wide margin.",
    "rate",
  ],
  [
    10,
    "reveal",
    "New residents over ten years",
    ["California", "Idaho"],
    "Switch to the number of residents added. California gained more than eight times as many people as Idaho.",
    "gain",
  ],
  [
    10,
    "turn",
    "Beyond the state line",
    ["California", "Idaho"],
    "Neither chart tells you how many people live within a short drive of a particular store. You still need local evidence.",
    "map",
  ],
  [
    10,
    "context",
    "What the counts can tell us",
    ["Texas", "Utah"],
    "A population change also leaves the cause open. Births, deaths and migration can all affect the total. Two snapshots cannot separate them.",
    "footage",
  ],
  [
    10,
    "payoff",
    "Two different winners",
    ["Texas", "Utah"],
    "Texas added the most residents. Utah grew fastest. The next time a headline says growth, ask what the writer measured.",
    "title",
  ],
];
export async function prototype(
  root: string,
  catalogPath?: string,
  recordingsPath?: string,
) {
  const draft = await direct(
    input,
    {
      model: "simulation/documentary",
      maxTokens: 12000,
      inputCentsPerMillion: 0,
      outputCentsPerMillion: 0,
    },
    root,
  );
  let start = 0;
  const shots: Beat[] = [];
  const scenes: Scene[] = cut.map(
    ([seconds, role, title, names, narration, kind], i) => {
      const notes = names.map((name) => {
        const note = draft.research.find((n) => n.heading === name);
        if (!note) throw Error("Missing evidence for " + name);
        return note;
      });
      const common = { seconds, title, caption: title };
      const chart =
        kind === "before" ||
        kind === "after" ||
        kind === "rate" ||
        kind === "gain";
      const visual = chart ? "chart" : kind;
      const roleModel = draft.shots.find((s) => s.role === role);
      if (!roleModel) throw Error("No direction for " + role);
      shots.push({
        retention: roleModel.retention,
        direction: chart
          ? "Draw " + title + " from zero for " + names.join(" and ") + "."
          : visual === "map"
            ? "Move across a schematic globe."
            : visual === "footage" || (visual === "title" && role === "turn")
              ? "Track a highlighted ledger row."
              : role === "payoff"
                ? "Pull away from the coast."
                : "Push toward a city skyline.",
        scene: i + 1,
        role,
        visual,
        preview: chart ? "chart" : "title",
        seconds,
        start,
        narration,
        evidence: notes.map((n) => n.id),
      });
      start += seconds;
      if (!chart) return { ...common, kind: "title", footage: "grain.mp4" };
      return {
        ...common,
        kind: "chart",
        bars: notes.map((n) => {
          const gain = n.after.value - n.before.value;
          return {
            label: n.heading,
            value:
              kind === "gain"
                ? gain
                : kind === "rate"
                  ? Number(((100 * gain) / n.before.value).toFixed(1))
                  : n[kind].value,
          };
        }),
      };
    },
  );
  if (start !== 180) throw Error("Expected three minutes");
  const film = project.parse({ ...draft.film, scenes });
  const story = { ...draft, shots, film };
  const voice = voicePlan(
    story,
    recordingsPath ? recordings(recordingsPath, shots.map(prepare)) : new Map(),
    scenes.map((s) => s.seconds * film.fps),
  );
  const result = visuals(
    story,
    voice.film,
    catalogPath ? importAssets(catalogPath) : [],
  );
  return { ...result, voice, notes: draft.research, shots };
}
