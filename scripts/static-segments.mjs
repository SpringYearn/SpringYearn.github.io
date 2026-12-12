import { copyFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// On Windows, Next's static exporter can leave backslashes in nested RSC
// segment names. Give the client the same dotted URLs as the Linux Pages build.
if (process.platform === "win32") {
  const out = fileURLToPath(new URL("../out/", import.meta.url));
  for (const file of readdirSync(out, { recursive: true })) {
    if (!file.endsWith(".txt")) continue;
    const segments = file.split(path.sep);
    const prefix = segments.findIndex(part => part.startsWith("__next."));
    if (prefix < 0 || prefix === segments.length - 1) continue;
    const urlFile = path.join(out, ...segments.slice(0, prefix), segments.slice(prefix).join("."));
    if (!existsSync(urlFile)) copyFileSync(path.join(out, file), urlFile);
  }
}
