import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { constants, createBrotliCompress, createBrotliDecompress } from "node:zlib";
import { releaseId, releaseLockPath } from "./release";

const terminalFailure = /^(?:failure|failed|canceled|cancelled|skipped)$/i;
const driveFolder = "19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5";
const directory = ".backend-build/content-backups";
const quote = (value: string) => "'" + value.replaceAll("'", "''") + "'";

type TargetEnv = "production" | "preview";
type EnvConfig = {
  env: TargetEnv;
  project: string;
  liveUrl: string;
  deploymentUrl: RegExp;
  archivePrefix: string;
};

const ENV_CONFIGS: Record<TargetEnv, EnvConfig> = {
  production: {
    env: "production",
    project: "lovismind",
    liveUrl: "https://lovismind.top",
    deploymentUrl: /^https:\/\/[0-9a-f]{8}\.lovismind\.pages\.dev$/,
    archivePrefix: "lovismind-content",
  },
  preview: {
    env: "preview",
    project: "lovismind-preview",
    liveUrl: "https://codex-backend-auth.lovismind-preview.pages.dev",
    deploymentUrl: /^https:\/\/[0-9a-f]{8}\.lovismind-preview\.pages\.dev$/,
    archivePrefix: "lovismind-preview-content",
  },
};

let activeConfig: EnvConfig = ENV_CONFIGS.production;

type Version = { id: string; created_at: number; entries: number; bytes: number; sha256?: string };
type Entry = { key: string; json: string };
type Release = { commit: string; contentVersion: string; ready: boolean };
type Deployment = { Source: string; Deployment: string; Status: string };
type Plan = { format: 1; live: Release; previous: Release; versions: Version[]; abandonedCommit?: string };
type Receipt = { id: string; name: string; parent: string; size: number; sha256: string };

function wrangler(...args: string[]) {
  try {
    return execFileSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", ...args, "--json"], {
      encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 120_000, stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error(`Wrangler ${args[0]} ${args[1]} failed while processing ${activeConfig.env} content`);
  }
}

function query<T>(sql: string): T[] {
  const result = JSON.parse(wrangler("d1", "execute", "DB", "--remote", "--env", activeConfig.env, "--command", sql)) as { success: boolean; results: T[] }[];
  if (!result.length || result.some((part) => !part.success)) throw new Error(`${activeConfig.env} D1 query failed`);
  return result.flatMap((part) => part.results);
}

async function getRelease(url: string, attempts = 1, expectedCommit?: string): Promise<Release | undefined> {
  let latest: Release | undefined;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(`${url}/api/release?retention=${Date.now()}`, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000) });
      const release = await response.json() as Release;
      if (response.ok && release.ready === true && /^[0-9a-f]{40}$/.test(release.commit) && releaseId.test(release.contentVersion)) {
        latest = release;
        if (!expectedCommit || release.commit === expectedCommit) return release;
      }
    } catch { /* Historical deployments or fresh edge transitions may transiently fail. */ }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  return latest;
}

function inventory() {
  return query<Version>(`SELECT v.id, v.created_at, count(e.key) AS entries,
    coalesce(sum(length(CAST(e.json AS BLOB))),0) AS bytes
    FROM content_versions v LEFT JOIN content_entries e ON e.version_id=v.id
    GROUP BY v.id ORDER BY v.created_at DESC, v.id`).filter((version) => releaseId.test(version.id));
}

function listDeployments(): Deployment[] {
  // Wrangler returns one page without a continuation token. Never infer a prior
  // version from inventory order if either deployment is outside that window.
  const deployments = JSON.parse(wrangler("pages", "deployment", "list", "--project-name", activeConfig.project, "--environment", activeConfig.env));
  if (!Array.isArray(deployments) || !deployments.length) throw new Error("No Pages deployment history available");
  return deployments;
}

function deploymentCommit(source: string) {
  if (!/^[0-9a-f]{7,40}$/.test(source)) return;
  if (source.length === 40) return source;
  try {
    // Resolve Wrangler's abbreviated Source independently of the Worker.
    return execFileSync("git", ["rev-parse", "--verify", source + "^{commit}"], { encoding: "utf8", stdio: "pipe" }).trim();
  } catch { /* Missing or ambiguous Git objects cannot verify a deployment. */ }
}

export function assertAbandonedDeployment(deployments: Deployment[], live: Release, remote: string) {
  const active = deployments.findIndex(({ Source }) => deploymentCommit(Source) === live.commit);
  const newer = deployments.slice(0, active);
  if (active <= 0 || deploymentCommit(newer[0].Source) !== remote ||
      newer.some(({ Status }) => !terminalFailure.test(Status)))
    throw new Error("Cannot recover while a newer deployment is pending, successful or unverified");
}

async function assertActive(live: Release, recover = false, expectedRemote?: string) {
  const deployed = await getRelease(activeConfig.liveUrl, 6, live.commit);
  if (deployed?.commit !== live.commit || deployed.contentVersion !== live.contentVersion)
    throw new Error("Active deployment changed or is unhealthy; verify the release before pruning");
  if (activeConfig.env !== "production") return;
  const remote = execFileSync("git", ["ls-remote", "--exit-code", "origin", "refs/heads/main"], { encoding: "utf8", timeout: 15000 }).split(/\s/)[0];
  const [pointer] = query<{ version_id: string }>("SELECT version_id FROM content_current WHERE id=1");
  if (pointer?.version_id !== live.contentVersion || !/^[0-9a-f]{40}$/.test(remote) ||
      (expectedRemote && remote !== expectedRemote))
    throw new Error("Production, origin/main or the D1 content pointer changed; stop retention");
  if (remote === live.commit) {
    if (recover) throw new Error("Production matches origin/main; use normal retention without --recover-abandoned");
    return;
  }
  if (!recover) throw new Error("Production and origin/main differ; finish the release or verify a failed build before --recover-abandoned");
  assertAbandonedDeployment(listDeployments(), live, remote);
  return remote;
}

async function findPrevious(live: Release, url?: string, recover = false) {
  if (url) {
    if (!activeConfig.deploymentUrl.test(url)) throw new Error("Supply a Pages deployment URL for the prior release");
    const previous = await getRelease(url);
    if (!previous || previous.commit === live.commit || previous.contentVersion === live.contentVersion)
      throw new Error("Prior deployment must be healthy and use different content");
    return previous;
  }
  const deployments = listDeployments();
  const active = deployments.findIndex(({ Source }) => deploymentCommit(Source) === live.commit);
  if (active < 0) throw new Error("Active commit not found in Pages history; pass the verified prior deployment URL");
  for (const deployment of deployments.slice(active + 1)) {
    if (terminalFailure.test(deployment.Status)) continue;
    const previous = activeConfig.deploymentUrl.test(deployment.Deployment) ? await getRelease(deployment.Deployment) : undefined;
    if (!previous) {
      if (recover) throw new Error("Unable to verify historical deployment during recovery");
      continue;
    }
    if (previous.commit !== deploymentCommit(deployment.Source))
      throw new Error("Could not verify the prior deployment's full commit; check Git history and the Pages URL");
    if (previous.contentVersion !== live.contentVersion) return previous;
  }
  throw new Error("No healthy prior content version found on this page; pass its verified deployment URL");
}

async function digest(path: string) {
  const hash = createHash("sha256");
  let size = 0;
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
    size += chunk.length;
  }
  return { sha256: hash.digest("hex"), size };
}

function validatePlan(plan: Plan) {
  if (plan.format !== 1 || ![plan.live, plan.previous].every((release) => releaseId.test(release.contentVersion) && /^[0-9a-f]{40}$/.test(release.commit)) || plan.live.contentVersion === plan.previous.contentVersion)
    throw new Error("Unsupported content backup plan");
  if (plan.abandonedCommit !== undefined && (!/^[0-9a-f]{40}$/.test(plan.abandonedCommit) || plan.abandonedCommit === plan.live.commit))
    throw new Error("Invalid abandoned commit in backup plan");
  const ids = new Set([plan.live.contentVersion, plan.previous.contentVersion]);
  for (const version of plan.versions) {
    if (!releaseId.test(version.id) || ids.has(version.id) || ![version.created_at, version.entries, version.bytes].every((value) => Number.isSafeInteger(value) && value >= 0))
      throw new Error("Invalid or duplicate content version in backup plan");
    if (version.sha256 !== undefined && (typeof version.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(version.sha256)))
      throw new Error("Invalid version digest in backup plan");
    ids.add(version.id);
  }
}

// Sort keys, not the payloads. Preserve the exact UTF-8 JSON bytes to detect
// same-size edits while keeping only one small digest per entry in memory.
class VersionDigest {
  private readonly hashes = new Map<string, string>();

  add({ key, json }: Entry) {
    if (typeof key !== "string" || typeof json !== "string" || this.hashes.has(key))
      throw new Error("Invalid or duplicate content row");
    try { JSON.parse(json); } catch { throw new Error("Invalid content row JSON"); }
    this.hashes.set(key, createHash("sha256").update(json).digest("hex"));
  }

  hex() {
    const hash = createHash("sha256");
    for (const key of [...this.hashes.keys()].sort())
      hash.update(JSON.stringify([key, this.hashes.get(key)]) + "\n");
    return hash.digest("hex");
  }

  get size() { return this.hashes.size; }
}

export async function readArchive(path: string, onRow?: (id: string, entry: Entry) => void) {
  const decoder = createBrotliDecompress();
  const source = createReadStream(path).on("error", (error) => decoder.destroy(error));
  const lines = createInterface({ input: source.pipe(decoder), crlfDelay: Infinity });
  let plan: Plan | undefined;
  const totals = new Map<string, { digest: VersionDigest; bytes: number }>();
  for await (const line of lines) {
    if (!plan) {
      plan = JSON.parse(line) as Plan;
      validatePlan(plan);
      for (const version of plan.versions) totals.set(version.id, { digest: new VersionDigest(), bytes: 0 });
      continue;
    }
    const row = JSON.parse(line);
    if (!Array.isArray(row) || row.length !== 3) throw new Error("Invalid archived content row");
    const [id, key, json] = row;
    const total = totals.get(id);
    if (!total) throw new Error("Unexpected archived version");
    total.digest.add({ key, json });
    total.bytes += Buffer.byteLength(json);
    onRow?.(id, { key, json });
  }
  if (!plan || plan.versions.some((version) => {
    const total = totals.get(version.id)!;
    if (version.sha256 !== undefined && total.digest.hex() !== version.sha256)
      throw new Error("Backup version digest mismatch");
    return total.digest.size !== version.entries || total.bytes !== version.bytes;
  })) throw new Error("Backup does not match the D1 inventory");
  return plan;
}

function* versionRows(version: Version) {
  const limit = version.bytes <= 16_000_000 ? version.entries : 8;
  let last = "";
  for (let exported = 0; exported < version.entries;) {
    const entries = query<Entry>(`SELECT key,json FROM content_entries WHERE version_id=${quote(version.id)} AND key>${quote(last)} ORDER BY key LIMIT ${limit}`);
    if (!entries.length) throw new Error(`Incomplete content export for ${version.id}`);
    yield* entries;
    last = entries.at(-1)!.key;
    exported += entries.length;
  }
}

async function prepare(previousUrl?: string, recover = false) {
  const expectedCommit = process.env.LOVISMIND_RELEASE_COMMIT;
  const live = await getRelease(activeConfig.liveUrl, expectedCommit ? 6 : 3, expectedCommit);
  if (!live) throw new Error(`Could not verify the active ${activeConfig.env} release`);
  const abandonedCommit = await assertActive(live, recover);
  const all = inventory();
  if (all.length <= 2) {
    console.log(`${activeConfig.env} already retains at most two content release versions`);
    return;
  }
  const previous = await findPrevious(live, previousUrl, recover);
  const versions = all.filter(({ id }) => id !== live.contentVersion && id !== previous.contentVersion);
  const plan: Plan = { format: 1, live, previous, versions, abandonedCommit };
  validatePlan(plan);
  const base = `${live.commit.slice(0, 8)}-${createHash("sha256").update(JSON.stringify(plan)).digest("hex").slice(0, 16)}`;
  const working = join(directory, `${base}.part`);
  try {
    await writeArchive(working, plan, versionRows);
    const file = await digest(working);
    const path = join(directory, `${activeConfig.archivePrefix}-${base}-${file.sha256.slice(0, 16)}.jsonl.br`);
    await rename(working, path);
    console.log(JSON.stringify({ path, ...file, versions: versions.length, retained: [live.contentVersion, previous.contentVersion], driveFolder }));
  } finally {
    await unlink(working).catch(() => {});
  }
}

export async function writeArchive(working: string, plan: Plan, readRows: (version: Version) => Iterable<Entry>) {
  const { versions } = plan;
  // Spool once so the header can contain all digests without a second D1 export.
  const spool = working + ".rows";
  function* rows() {
    for (const [index, version] of versions.entries()) {
      console.log(`Reading historical version ${index + 1}/${versions.length}`);
      const digest = new VersionDigest();
      for (const entry of readRows(version)) {
        digest.add(entry);
        yield JSON.stringify([version.id, entry.key, entry.json]) + "\n";
      }
      version.sha256 = digest.hex();
    }
  }
  async function* archive() {
    yield JSON.stringify(plan) + "\n";
    yield* createReadStream(spool);
  }
  try {
    await pipeline(Readable.from(rows()), createWriteStream(spool, { mode: 0o600 }));
    await pipeline(Readable.from(archive()), createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 7, [constants.BROTLI_PARAM_LGWIN]: 24 } }), createWriteStream(working));
    await readArchive(working);
  } finally {
    await unlink(spool).catch(() => {});
  }
}

async function prune(path: string, receiptPath: string, recover = false) {
  const receipt = JSON.parse(await readFile(receiptPath, "utf8")) as Receipt;
  const file = await digest(path);
  if (!/^[\w-]{10,}$/.test(receipt.id) || receipt.parent !== driveFolder || receipt.name !== basename(path) || receipt.size !== file.size || receipt.sha256 !== file.sha256)
    throw new Error("Google Drive readback does not match this backup");
  const plan = await readArchive(path);
  if (recover !== !!plan.abandonedCommit)
    throw new Error("Recovery requires a backup prepared for the same abandoned build and --recover-abandoned");
  await assertActive(plan.live, recover, plan.abandonedCommit);
  if (recover) {
    const previous = await findPrevious(plan.live, undefined, true);
    if (previous.commit !== plan.previous.commit || previous.contentVersion !== plan.previous.contentVersion)
      throw new Error("Prior deployment changed since recovery backup");
  }
  const before = inventory();
  const retained = [plan.live.contentVersion, plan.previous.contentVersion];
  if (!retained.every((id) => before.some((version) => version.id === id && version.entries > 0))) throw new Error("A retained version is missing from D1");
  if (activeConfig.env === "preview") {
    // Keep preview's legacy content_current pointer on the active live version before deleting older rows.
    query(`INSERT INTO content_current(id,version_id) VALUES(1,${quote(plan.live.contentVersion)}) ON CONFLICT(id) DO UPDATE SET version_id=excluded.version_id`);
  }
  const pending = before.filter((version) => plan.versions.some((archived) => archived.id === version.id));
  if (pending.some((version) => !plan.versions.some((archived) => archived.id === version.id && archived.created_at === version.created_at && archived.entries === version.entries && archived.bytes === version.bytes)))
    throw new Error("A historical version changed after it was backed up");
  for (let i = 0; i < pending.length; i += 6) {
    const batch = pending.slice(i, i + 6);
    for (const version of batch) {
      const archived = plan.versions.find(({ id }) => id === version.id)!;
      if (archived.sha256) {
        const digest = new VersionDigest();
        for (const entry of versionRows(version)) digest.add(entry);
        if (digest.hex() !== archived.sha256) throw new Error("D1 content changed since backup");
      }
    }
    await assertActive(plan.live, recover, plan.abandonedCommit);
    const pointerGuard = activeConfig.env === "production"
      ? ` AND (SELECT version_id FROM content_current WHERE id=1)=${quote(plan.live.contentVersion)}`
      : "";
    const removed = query<{ id: string }>(batch.map((version) => `DELETE FROM content_versions
      WHERE id=${quote(version.id)} AND created_at=${version.created_at}${pointerGuard}
      AND NOT EXISTS (SELECT 1 FROM content_current WHERE version_id=${quote(version.id)})
      AND (SELECT count(*) FROM content_entries WHERE version_id=${quote(version.id)})=${version.entries}
      AND (SELECT coalesce(sum(length(CAST(json AS BLOB))),0) FROM content_entries WHERE version_id=${quote(version.id)})=${version.bytes}
      RETURNING id`).join(";"));
    if (removed.length !== batch.length) throw new Error(`D1 changed while pruning; rerun with the verified backup after checking ${activeConfig.env}`);
    console.log(`Removed ${Math.min(i + batch.length, pending.length)}/${pending.length} archived versions`);
  }
  await assertActive(plan.live, recover, plan.abandonedCommit);
  const remaining = inventory();
  if (remaining.length !== retained.length || !retained.every((id) => remaining.some((version) => version.id === id && version.entries > 0)))
    throw new Error("Unexpected content versions remain; prepare another backup before pruning them");
  console.log(JSON.stringify({ removed: pending.length, retained, driveFile: receipt.id }));
}

async function restore(path: string, versionId: string, output: string) {
  const statements: string[] = [];
  const plan = await readArchive(path, (id, entry) => {
    if (id !== versionId) return;
    const key = quote(entry.key);
    statements.push(`INSERT OR IGNORE INTO content_entries(version_id,key,json) VALUES(${quote(id)},${key},'');`);
    const chars = Array.from(entry.json);
    for (let offset = 0; offset < chars.length; offset += 6000) {
      statements.push(`UPDATE content_entries SET json=json||${quote(chars.slice(offset, offset + 6000).join(""))} WHERE version_id=${quote(id)} AND key=${key} AND length(json)=${offset};`);
    }
  });
  const version = plan.versions.find(({ id }) => id === versionId);
  if (!version) throw new Error("Requested content version is not in the archive");
  await writeFile(output, [`INSERT OR IGNORE INTO content_versions(id,created_at) VALUES(${quote(version.id)},${version.created_at});`, ...statements].join("\n"), { flag: "wx" });
  console.log(`Wrote ${version.entries} archived rows to ${output}`);
}

async function main() {
  const rawArgs = process.argv.slice(2);
  let targetEnv: TargetEnv = "production";
  const positional: string[] = [];
  let recover = false;
  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i];
    if (arg === "--recover-abandoned") recover = true;
    else if (arg === "--env" && rawArgs[i + 1]) {
      const value = rawArgs[++i];
      if (value !== "production" && value !== "preview") throw new Error(`Unsupported --env value: ${value}`);
      targetEnv = value;
    } else if (arg.startsWith("--env=")) {
      const value = arg.slice("--env=".length);
      if (value !== "production" && value !== "preview") throw new Error(`Unsupported --env value: ${value}`);
      targetEnv = value;
    } else {
      positional.push(arg);
    }
  }
  activeConfig = ENV_CONFIGS[targetEnv];

  const [command, ...args] = positional;
  if (recover && (targetEnv !== "production" || !["prepare", "prune"].includes(command) || (command === "prepare" && args.length)))
    throw new Error("--recover-abandoned requires production prepare (automatic previous deployment) or prune");
  if (command === "restore" && args.length === 3) return restore(args[0], args[1], args[2]);
  if (!((command === "prepare" && args.length <= 1) || (command === "prune" && args.length === 2)))
    throw new Error("Usage: content:retention -- [--env=production|preview] [--recover-abandoned] prepare [previous-deployment-url] | prune <archive> <drive-receipt.json> | restore <archive> <version> <output.sql>");
  await mkdir(directory, { recursive: true });
  const lockPath = releaseLockPath();
  const inherited = process.env.LOVISMIND_RELEASE_LOCK_HELD === "1" && command === "prepare" && !recover;
  const lock = inherited ? undefined : await open(lockPath, "wx");
  try {
    if (command === "prepare") await prepare(args[0], recover);
    else await prune(args[0], args[1], recover);
  } finally {
    if (lock) {
      await lock.close();
      await unlink(lockPath);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
