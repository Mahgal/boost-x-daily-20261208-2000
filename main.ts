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

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
