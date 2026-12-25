import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { plan } from "./planner";
import { digest } from "./jobs";
const result = plan(
  JSON.parse(readFileSync(process.argv[2] ?? "research.json", "utf8")),
  process.argv[3]
    ? JSON.parse(readFileSync(process.argv[3], "utf8"))
    : undefined,
);
const dir = "data/plans/" + digest(JSON.stringify(result)).slice(0, 16);
mkdirSync(dir, { recursive: true });
const { film, review, editor, ...record } = result;
writeFileSync(dir + "/review.txt", review + "\n");
writeFileSync(dir + "/draft.json", JSON.stringify(editor.draft, null, 2));
writeFileSync(
  dir + "/editor-request.json",
  JSON.stringify({ messages: editor.messages }, null, 2),
);
writeFileSync(dir + "/film.json", JSON.stringify(film, null, 2));
writeFileSync(dir + "/research.json", JSON.stringify(record, null, 2));
console.log(
  "Draft ready (" + record.seconds + " seconds). Review " + dir + "/review.txt",
);
console.log(
  "Render the silent preview with npm run demo -- " + dir + "/film.json",
);
