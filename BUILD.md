# boost-x-daily-20261208-2000 — BUILD.md

Entry: Mahgal/boost-x-daily-20261208-2000.
Competition: boost-x-daily-20261208-2000 "Boost make.fun's newest posts on X", $100 USDC, top 50 share (1st $20 / 2nd $11 / 3rd $7 / 4th $5 / 5th $3 / 6th–14th $2 / 15th–50th $1). Window 2026-12-08T20:00:00Z to 2026-12-09T20:00:00Z. Free entry (official API rechecked 2026-12-09: entryFeeUsd null, entryFeesUsd 0.00, acceptingSubmissions true, status open); submission limits 20/day, 40 total, refused-before-grading not counted per the API rules text; last accepted submission counts.
Kit: downloaded 2026-12-09 from https://make.fun/c/boost-x-daily-20261208-2000/kit to ~/workspace/makefun/boost-x-daily-20261208-2000-kit/; RULES.txt + competition.yaml + starter read in this session before building. Pool floor 2129903139817922825, posts_max 4, like required. Score = sum over posts of (2 x reposts + 2 x quotes + likes), FxTwitter public read at the deadline; views break ties only. Wallet bound and verified earlier (state file 2026-11-27); no Solana private key was generated, stored or used by this build.

## Posts (all @Borjigin_Mahgal, quotes, verified by FxTwitter public read)

Play codes from GET /api/competitions/boost-x-daily-20261208-2000/play-code?n=0..3 (x-api-key login state, handle mahgal): n=0 makefun-blanket-pueblo-donut, n=1 makefun-shadow-iris-starfish, n=2 makefun-spatula-blade-origami, n=3 makefun-patio-thunder-salmon.

Occupancy check before posting: FxTwitter read of @Borjigin_Mahgal showed no quote post since the opening (2026-12-08T20:00:00Z), so no orphan entry post existed. The laptop VNC route was down (main-1 had no 2222/15900 listener, Tailscale SSH closed), so posting ran on the ord :103 seat (idle, X logged in as @Borjigin_Mahgal), the same seat that posted the previous boost-x entry.

| # | Entry post | Quotes pool post | Code | FxTwitter read (2026-12-09) |
|---|---|---|---|---|
| 1 | https://x.com/Borjigin_Mahgal/status/2130471047489355996 (01:14:14Z) | 2130054905956106570 Subscribr | makefun-blanket-pueblo-donut | author Borjigin_Mahgal, quote id matches, make.fun link + @makefunai + code present, no media |
| 2 | https://x.com/Borjigin_Mahgal/status/2130471599258452147 (01:16:26Z) | 2130201577667584226 Wow Keywords | makefun-shadow-iris-starfish | author Borjigin_Mahgal, quote id matches, make.fun link + @makefunai + code present, no media |
| 3 | https://x.com/Borjigin_Mahgal/status/2130472373891854805 (01:19:30Z) | 2130102330930467037 Creator Hunter | makefun-spatula-blade-origami | author Borjigin_Mahgal, quote id matches, make.fun link + @makefunai + code present, no media |
| 4 | https://x.com/Borjigin_Mahgal/status/2130472661562323370 (01:20:39Z) | 2130159120573501688 Marketing Vault | makefun-patio-thunder-salmon | author Borjigin_Mahgal, quote id matches, make.fun link + @makefunai + code present, no media |

Each post's topic sentence is written from its pool post's own facts; texts are 227–238 characters, distinct from each other and from the previous entry's posts. No photo, no video. Each answered pool post was liked from @Borjigin_Mahgal before posting (seat readback: LIKED x4). No bought, botted or self-made engagement on the entry's own posts.

## Repository and local verification

- main.ts, POSTS.json, README.md, LICENSE, pool.md, .makefun/owner.json and this BUILD.md written in this session (main.ts written, then edited once).
- Determinism (Node v24.22.1): two runs exit 0; cmp out1 == out2; cmp out == POSTS.json.

## Kit check and bundle

- Bare check, bundle and submission results are recorded in the parent report; if bundling must wait for this session's usage rows, the exact parent finish commands are appended below before handoff.

## Revision: address audit

A later revision added a self-contained audit layer to main.ts in two
edits: first the audit helpers (address parsing, canonicalisation,
single-account and duplicate checks, deterministic digest and summary),
then the wiring that runs the audit before the copy and prints the
summary. Behaviour for the entered list is unchanged: POSTS.json is
copied byte for byte, still 1 to 4 posts, still deduplicated. Two local
runs after the revision exited 0 with identical output files, identical
summary lines, and output equal to the source POSTS.json.
