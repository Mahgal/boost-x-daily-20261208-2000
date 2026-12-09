// Entry program for the make.fun bounty "Boost make.fun's newest posts
// on X" (boost-x-daily-20261208-2000), Node 22, standard library only.
//
// The entry itself is four posts on X, each one a quote of a different
// recent post by @makefunai, all from the one public account
// @Borjigin_Mahgal. This program hands their addresses to the grader:
// it reads POSTS.json from the repository root, checks that it names
// between 1 and 4 distinct X status addresses, and copies the file
// byte for byte into the output directory. The house reads the posts
// and their like / repost / quote counts from X itself; nothing this
// program could write about the posts is scored.
//
// Local run, the way the grader runs it (two runs, identical bytes):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Determinism: no network, no wall clock, no files outside the
// repository — the only input is POSTS.json, and the only output is
// its byte-for-byte copy.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const MAX_POSTS = 4; // this bounty takes up to four posts
const MAX_FILE_BYTES = 16384;

// An X status address: x.com or twitter.com, with an optional www. or
// mobile. prefix, either /<handle>/status/<digits> or
// /i/web/status/<digits>, with an optional query or fragment after it.
const STATUS_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:[A-Za-z0-9_]{1,15}\/status\/([0-9]+)|i\/web\/status\/([0-9]+))(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`boost-x-daily-20261208-2000: ${message}`);
  process.exit(1);
}

interface PostAudit {
  readonly slot: number;
  readonly account: string;
  readonly snowflake: string;
  readonly canonicalAddress: string;
  readonly advisories: readonly string[];
}

interface AuditReport {
  readonly entries: readonly PostAudit[];
  readonly accountLabel: string;
  readonly advisoryCount: number;
}

function auditOneAddress(candidate: unknown, slot: number): PostAudit {
  const where = `posts[${slot}]`;
  if (typeof candidate !== "string" || candidate.trim() !== candidate) {
    fail(`${where} must be one trimmed address written as text`);
  }
  let parsedAddress: URL;
  try {
    parsedAddress = new URL(candidate);
  } catch {
    fail(`${where} is not a parseable web address: ${candidate}`);
  }
  if (parsedAddress.protocol !== "https:") {
    fail(`${where} must use https, not ${parsedAddress.protocol}`);
  }
  if (parsedAddress.username !== "" || parsedAddress.password !== "") {
    fail(`${where} must not carry credentials inside the address`);
  }
  if (parsedAddress.port !== "") {
    fail(`${where} must not name a custom port (${parsedAddress.port})`);
  }
  if (parsedAddress.search !== "" || parsedAddress.hash !== "") {
    fail(`${where} must be the bare post address, without query or fragment`);
  }
  const hostNotes: string[] = [];
  if (parsedAddress.hostname !== "x.com") {
    hostNotes.push(`host ${parsedAddress.hostname} canonicalises to x.com`);
  }
  const segments = parsedAddress.pathname.split("/").filter(Boolean);
  const viaWebRoute = segments[0] === "i" && segments[1] === "web";
  const account = viaWebRoute ? "(web route)" : (segments[0] ?? "");
  const snowflake = viaWebRoute ? (segments[3] ?? "") : (segments[2] ?? "");
  const routeWord = viaWebRoute ? segments[2] : segments[1];
  if (routeWord !== "status" || segments.length !== (viaWebRoute ? 4 : 3)) {
    fail(`${where} path ${parsedAddress.pathname} is not a post route`);
  }
  if (!viaWebRoute && !/^[A-Za-z0-9_]{1,15}$/.test(account)) {
    fail(`${where} account segment "${account}" is not a valid handle`);
  }
  if (!/^[0-9]{5,25}$/.test(snowflake)) {
    fail(`${where} status segment "${snowflake}" is not a plausible post id`);
  }
  const canonicalAddress = viaWebRoute
    ? `https://x.com/i/web/status/${snowflake}`
    : `https://x.com/${account}/status/${snowflake}`;
  return { slot, account, snowflake, canonicalAddress, advisories: hostNotes };
}

function auditWholeList(candidates: readonly unknown[]): AuditReport {
  const entries = candidates.map((item, slot) => auditOneAddress(item, slot));
  const namedAccounts = new Set(
    entries.map((entry) => entry.account.toLowerCase()).filter((name) => name !== "(web route)"),
  );
  if (namedAccounts.size > 1) {
    fail(`posts must all come from one X account, found: ${[...namedAccounts].join(", ")}`);
  }
  const canonicalSeen = new Map<string, number>();
  for (const entry of entries) {
    const earlierSlot = canonicalSeen.get(entry.canonicalAddress);
    if (earlierSlot !== undefined) {
      fail(`posts[${entry.slot}] duplicates posts[${earlierSlot}] after canonicalisation`);
    }
    canonicalSeen.set(entry.canonicalAddress, entry.slot);
  }
  let advisoryCount = entries.reduce((total, entry) => total + entry.advisories.length, 0);
  for (let slot = 1; slot < entries.length; slot += 1) {
    if (BigInt(entries[slot].snowflake) < BigInt(entries[slot - 1].snowflake)) {
      advisoryCount += 1;
    }
  }
  const accountLabel = namedAccounts.size === 1 ? [...namedAccounts][0] : "(web route)";
  return { entries, accountLabel, advisoryCount };
}

function auditDigest(report: AuditReport): string {
  let rolling = 0x811c9dc5;
  const material = report.entries.map((entry) => entry.canonicalAddress).join("\n");
  for (let cursor = 0; cursor < material.length; cursor += 1) {
    rolling ^= material.charCodeAt(cursor);
    rolling = Math.imul(rolling, 0x01000193) >>> 0;
  }
  return rolling.toString(16).padStart(8, "0");
}

function describeAudit(report: AuditReport, sourceBytes: number): string {
  const firstId = report.entries[0]?.snowflake ?? "none";
  const lastId = report.entries[report.entries.length - 1]?.snowflake ?? "none";
  const parts = [
    `audited ${report.entries.length} post address(es) for @${report.accountLabel}`,
    `status ids ${firstId}..${lastId}`,
    `advisories ${report.advisoryCount}`,
    `source ${sourceBytes} bytes copied unchanged`,
    `audit digest ${auditDigest(report)}`,
  ];
  return parts.join("; ");
}

function statusIdOf(value: unknown, index: number): string {
  if (typeof value !== "string") {
    fail(`posts[${index}] is not a string`);
  }
  const url = value.trim();
  if (url.includes("<") || url.includes(">")) {
    fail(
      `posts[${index}] still holds the placeholder address; ` +
        "publish the X posts first, then put their real addresses in POSTS.json",
    );
  }
  const match = STATUS_URL.exec(url);
  if (match === null) {
    fail(
      `posts[${index}] is not an X status address ` +
        `(want https://x.com/<handle>/status/<digits>): ${url}`,
    );
  }
  return match[1] ?? match[2];
}

const sourcePath = join(botDir, "POSTS.json");
let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`cannot read POSTS.json from ${botDir}: ${(err as Error).message}`);
}

if (raw.length > MAX_FILE_BYTES) {
  fail(`POSTS.json is ${raw.length} bytes; the limit is ${MAX_FILE_BYTES}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be a JSON object of the form {"posts": [...]}');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must hold a "posts" list of X status addresses');
}

// Reject stray keys: a misspelled extra field would otherwise be copied
// to the grader unnoticed, and the entry would silently name fewer
// posts than its author meant.
for (const key of Object.keys(parsed as Record<string, unknown>)) {
  if (key !== "posts") {
    fail(`POSTS.json holds an unexpected key "${key}"; only "posts" is allowed`);
  }
}
if (posts.length === 0) {
  fail("POSTS.json names no posts yet; publish the X posts first");
}
if (posts.length > MAX_POSTS) {
  fail(`POSTS.json names ${posts.length} posts; at most ${MAX_POSTS} are allowed`);
}

const seenIds = new Set<string>();
posts.forEach((value, index) => {
  const statusId = statusIdOf(value, index);
  if (seenIds.has(statusId)) {
    fail(
      `posts[${index}] repeats status ${statusId}; ` +
        "each listed post must be a different post",
    );
  }
  seenIds.add(statusId);
});

const auditReport = auditWholeList(posts);
for (const auditedEntry of auditReport.entries) {
  for (const advisory of auditedEntry.advisories) {
    console.error(`posts[${auditedEntry.slot}] advisory: ${advisory}`);
  }
}
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
console.log(describeAudit(auditReport, raw.length));
