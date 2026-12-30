import { execFileSync } from "node:child_process";
import { mkdir, open, readFile, readdir, writeFile, unlink } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const base = "https://lovismind.top";
const wrangler = "node_modules/wrangler/bin/wrangler.js";
const databaseLimit = 500_000_000;
const databaseReserve = 30_000_000;
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
function run(file: string, args: string[], capture = false) {
  return execFileSync(file, args, { encoding: "utf8", stdio: capture ? "pipe" : "inherit" });
}
function npm(script: string, env = process.env) {
  if (!process.env.npm_execpath) throw new Error("Run through npm run release");
  execFileSync(process.execPath, [process.env.npm_execpath, "run", script], { env, stdio: "inherit" });
}
function d1(...args: string[]) {
  return run(process.execPath, [wrangler, "d1", ...args, "--remote", "--env", "production"]);
}
function queryProduction<T>(sql: string): T[] {
  const output = run(process.execPath, [wrangler, "d1", "execute", "DB", "--remote", "--env", "production", "--json", "--command", sql], true);
  const queries = JSON.parse(output) as { results: T[] }[];
  return queries.flatMap((query) => query.results);
}

export const releaseId = /^(?:[0-9a-f]{32}|[0-9a-f]{16}-[0-9a-f]{8})$/;
const originUrl = /^https:\/\/github\.com\/Lovis-Log\/knowledge-site(?:\.git)?$/;

export function releaseLockPath(cwd = process.cwd()) {
  try {
    const common = execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd, encoding: "utf8", stdio: "pipe" }).trim();
    if (common) return resolve(cwd, common, "lovismind-release.lock");
  } catch { /* Standalone exports without a Git checkout use the project-local lock. */ }
  return resolve(cwd, ".backend-build/release.lock");
}

export function fastForwardLocalMain(commit: string, runGit = git) {
  try {
    const main = runGit("rev-parse", "--verify", "--quiet", "refs/heads/main");
    if (!main || /^branch refs\/heads\/main\r?$/m.test(runGit("worktree", "list", "--porcelain"))) {
      console.warn("Skipping local main update: branch missing or checked out in a worktree.");
      return;
    }
    runGit("merge-base", "--is-ancestor", main, commit);
    // Compare-and-swap prevents overwriting a concurrent branch update.
    runGit("update-ref", "refs/heads/main", commit, main);
  } catch {
    console.warn("Skipping local main update: missing, diverged, or changed during release.");
  }
}

function checkOrigin() {
  if (!originUrl.test(git("remote", "get-url", "origin")) ||
      !originUrl.test(git("remote", "get-url", "--push", "--all", "origin")))
    throw new Error("Unexpected origin fetch or push URL; refusing production release.");
}

async function main() {
  process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
  const args = process.argv.slice(2);
  if (args.some((arg) => !["--check", "--resume"].includes(arg)))
    throw new Error("Usage: npm run release [-- --check|--resume]");
  const checkOnly = args.includes("--check");
  const resume = args.includes("--resume");
  if (checkOnly && resume) throw new Error("Choose --check or --resume");
  await mkdir(".backend-build/releases", { recursive: true });
  const lockPath = releaseLockPath();
  const lock = await open(lockPath, "wx");
  let record: Record<string, unknown> = { startedAt: new Date().toISOString(), status: "checking" };
  let recordPath = "";
  async function save(status: string) {
    record = { ...record, status, updatedAt: new Date().toISOString() };
    if (recordPath) await writeFile(recordPath, JSON.stringify(record, null, 2));
  }
  try {
    if (!checkOnly) {
      if (git("status", "--porcelain")) throw new Error("Commit task files first; release requires a clean working tree.");
      if (process.env.KNOWLEDGE_SITE_DIR) throw new Error("Production release uses the committed Knowledge Site directory; unset KNOWLEDGE_SITE_DIR.");
      checkOrigin();
      git("fetch", "origin");
      if (resume) {
        if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main"))
          throw new Error("Resume requires HEAD to match origin/main; do not rebuild a different commit.");
      } else {
        git("merge", "--no-edit", "origin/main");
      }
    }
    const commit = git("rev-parse", "HEAD");
    // Build only after merging: HTML, Worker and D1 payload must share the same source.
    for (const script of ["updates:prepare", "types:backend", "build", "typecheck", "typecheck:backend", "verify", "verify:content", "test:auth", "test:release"])
      npm(script);
    if (checkOnly) {
      console.log("Release checks passed; no Git push or remote database write performed.");
    } else {
      const manifest = JSON.parse(await readFile(".backend-build/content-manifest.json", "utf8"));
      if (!releaseId.test(manifest.version) || !Number.isSafeInteger(manifest.entries) || manifest.entries < 2)
        throw new Error("Invalid content manifest.");
      if (git("status", "--porcelain") || git("rev-parse", "HEAD") !== commit)
        throw new Error("Sources changed during build; no content staged.");
      recordPath = `.backend-build/releases/${commit}.json`;
      record = { ...record, commit, contentVersion: manifest.version, entries: manifest.entries };
      await save("preparing-content");
      // Check Pages read access before importing or pushing anything.
      run(process.execPath, [wrangler, "pages", "deployment", "list", "--project-name", "lovismind", "--environment", "production", "--json"], true);
      // Require migrations before staging content or pushing a new Worker.
      const required = (await readdir("backend/migrations")).filter((file) => file.endsWith(".sql")).sort();
      const applied = new Set(queryProduction<{ name: string }>("SELECT name FROM d1_migrations").map((row) => row.name));
      const missing = required.filter((name) => !applied.has(name));
      if (missing.length)
        throw new Error(`Production D1 is missing migrations: ${missing.join(", ")}. Apply the migrations before publishing.`);

      function contentCounts() {
        return queryProduction<{ total: number; valid: number }>(
          `SELECT count(*) AS total,sum(json_valid(json)) AS valid FROM content_entries WHERE version_id='${manifest.version}'`,
        )[0];
      }
      let counts = contentCounts();
      if (counts?.total !== manifest.entries || counts.valid !== manifest.entries) {
        const historical = queryProduction<{ id: string }>("SELECT id FROM content_versions")
          .filter(({ id }) => releaseId.test(id) && id !== manifest.version);
        if (historical.length > 2)
          throw new Error("Back up and prune older production content versions before staging a new snapshot. See RELEASING.md.");
        const { database_size: databaseSize } = JSON.parse(run(process.execPath, [wrangler, "d1", "info", "lovismind-auth-production", "--json"], true)) as { database_size: number };
        if (!Number.isSafeInteger(databaseSize) || !Number.isSafeInteger(manifest.bytes) || databaseSize + Math.ceil(manifest.bytes * 1.15) + databaseReserve > databaseLimit)
          throw new Error("Production D1 has insufficient room for the content snapshot and application writes; no import was attempted.");
        d1("execute", "DB", "--file", ".backend-build/content.sql");
        counts = contentCounts();
      } else console.log("Matching content is already complete; skipping database import.");
      if (counts?.total !== manifest.entries || counts.valid !== manifest.entries)
        throw new Error("Staged content is incomplete; no push performed.");
      if (git("status", "--porcelain") || git("rev-parse", "HEAD") !== commit)
        throw new Error("Sources changed during release; commit and start again.");
      await save("content-staged");
      if (!resume) {
        checkOrigin();
        execFileSync("git", ["push", "origin", "HEAD:main"], {
          stdio: "inherit", env: { ...process.env, LOVISMIND_RELEASE_PIPELINE: "1" },
        });
      }
      await save("waiting-for-deployment");
      const deadline = Date.now() + 20 * 60_000;
      let deployed = false;
      while (Date.now() < deadline) {
        const deployments = JSON.parse(run(process.execPath, [wrangler, "pages", "deployment", "list", "--project-name", "lovismind", "--environment", "production", "--json"], true)) as { Id: string; Status: string; Source: string; Deployment: string }[];
        // Wrangler's table uses a short commit in Source; the health check below requires the full SHA.
        const deployment = deployments.find((d) => d.Source && commit.startsWith(d.Source));
        if (deployment) {
          record.deploymentId = deployment.Id;
          record.deploymentUrl = deployment.Deployment;
          if (/fail|cancel|skip/i.test(deployment.Status)) throw new Error(`Pages deployment ${deployment.Status}`);
        }
        try {
          const response = await fetch(`${base}/api/release?commit=${commit}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
          const health = await response.json() as { commit?: string; contentVersion?: string; ready?: boolean; entries?: number };
          if (response.ok && health.commit === commit && health.contentVersion === manifest.version && health.ready === true
              && (health.entries === undefined || (Number.isSafeInteger(health.entries) && health.entries >= manifest.entries))) {
            deployed = true;
            break;
          }
        } catch { /* A deployment switch or temporary network failure can be polled again. */ }
        console.log("Waiting for the production build and matching content…");
        await new Promise((r) => setTimeout(r, 10_000));
      }
      if (!deployed) throw new Error("Production confirmation timed out; inspect Pages, then use --resume with the same commit.");
      git("fetch", "origin");
      if (git("rev-parse", "origin/main") !== commit)
        throw new Error("Another release updated main; refusing to activate a stale content pointer.");
      // This pointer remains for historical deployments; new Workers read their own pinned version.
      d1("execute", "DB", "--file", ".backend-build/activate.sql");
      for (const path of ["/", "/login/", "/register/"]) {
        const response = await fetch(base + path, { signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error(`Production smoke check failed: ${path}`);
      }
      // A local static server bypasses Worker authorization. Verify every actual
      // homepage image anonymously against the deployed bytes before declaring success.
      const homepage = await fetch(base + "/", { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      const homepageHtml = await homepage.text();
      const imagePaths = new Set([...homepageHtml.matchAll(/<img\b[^>]*\bsrc="(\/[^"?#]+(?:\?v=[a-f0-9]{12})?)"/g)].map((match) => match[1]));
      if (!imagePaths.size) throw new Error("No production homepage images found to verify.");
      for (const path of imagePaths) {
        const image = await fetch(base + path, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
        if (!image.ok || !image.headers.get("content-type")?.startsWith("image/"))
          throw new Error(`Anonymous production image failed: ${path} (${image.status})`);
        const bytes = Buffer.from(await image.arrayBuffer());
        if (!bytes.length || !bytes.equals(await readFile("out" + path.split("?")[0])))
          throw new Error(`Production image does not match the built asset: ${path}`);
      }
      console.log(`Anonymous production images verified: ${imagePaths.size} real assets.`);
      const protectedPage = await fetch(base + "/library/", { headers: { Accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(15_000) });
      if (protectedPage.status !== 303 || !protectedPage.headers.get("location")?.startsWith("/login/"))
        throw new Error("Anonymous library access did not redirect to login.");
      await save("success");
      fastForwardLocalMain(commit);
      console.log(`Production release verified: ${commit}; content ${manifest.version}; record ${recordPath}`);
      npm("content:retention:prepare", {
        ...process.env,
        LOVISMIND_RELEASE_LOCK_HELD: "1",
        LOVISMIND_RELEASE_COMMIT: commit,
      });
    }
  } catch (error) {
    if (record.status === "success") {
      console.error("Production is live, but backup preparation failed. Retry content:retention:prepare.");
      throw error;
    }
    record.error = error instanceof Error ? error.message : "Release failed";
    await save("failed");
    throw error;
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
