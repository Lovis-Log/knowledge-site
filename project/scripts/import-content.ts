import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { exportContent } from "./export-content";

export function importOptions(args: string[], knowledgeSiteDir?: string) {
  const remote = args.includes("--remote");
  const environment = args.find((arg) => arg.startsWith("--env="))?.slice("--env=".length);
  if (remote && !["preview", "production"].includes(environment ?? ""))
    throw new Error("Remote imports require --env=preview or --env=production");
  const production = remote && environment === "production";
  if (production && knowledgeSiteDir)
    throw new Error("Production imports require the committed content; unset KNOWLEDGE_SITE_DIR.");
  const stageOnly = args.includes("--stage") || (production && !args.includes("--allow-production-activate"));
  return { remote, environment, production, stageOnly };
}

async function main() {
  const { remote, environment, production, stageOnly } = importOptions(process.argv.slice(2), process.env.KNOWLEDGE_SITE_DIR);
  if (production && stageOnly)
    console.log("Staging production content only. npm run release activates the production pointer after deployment.");
  await exportContent();
  for (const file of [
    ".backend-build/content.sql",
    ...(stageOnly ? [] : [".backend-build/activate.sql"]),
  ]) {
    const args = [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "DB",
      remote ? "--remote" : "--local",
      "--file",
      file,
    ];
    if (remote) args.push("--env", environment!);
    const result = spawnSync(process.execPath, args, {
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    if (result.status !== 0) {
      console.error(
        result.stderr || "D1 import failed; active content was not switched.",
      );
      process.exit(result.status ?? 1);
    }
    console.log(
      file.endsWith("activate.sql")
        ? "Content version activated."
        : "Content entries imported successfully.",
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
