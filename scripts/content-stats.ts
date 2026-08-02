import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";

async function countLines(filePath: string): Promise<number> {
  if (!existsSync(filePath)) return 0;
  let n = 0;
  const rl = createInterface({ input: createReadStream(filePath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.trim()) n++;
  }
  return n;
}

async function main() {
  const dir = path.resolve(__dirname, "..", "prisma", "data", "normalized");
  const words = await countLines(path.join(dir, "words.jsonl"));
  const exercises = await countLines(path.join(dir, "exercises.jsonl"));
  console.log(JSON.stringify({ words, exercises, dir }, null, 2));
}

main();
