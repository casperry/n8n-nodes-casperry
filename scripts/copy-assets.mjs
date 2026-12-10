// Copies node icons into dist (tsc only emits .ts output).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const icons = [
  "nodes/Casperry/casperry.svg",
  "nodes/CasperryTrigger/casperry.svg",
  "credentials/casperry.svg",
];
for (const icon of icons) {
  const target = join(root, "dist", icon);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(join(root, icon), target);
}
console.log(`Copied ${icons.length} icons into dist/`);
