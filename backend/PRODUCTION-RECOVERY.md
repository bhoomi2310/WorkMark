# WorkMark production recovery

## Challenge catalog

Use the Atlas database already configured for the Render backend as the target. Confirm its exact database name in Render or Atlas without sharing the connection string. Launch the script from a trusted operator workstation. Render Free web services do not provide shell access.

| Collection | Proposed operation |
| --- | --- |
| `users` | Read the six existing evaluator owners and verify their roles. |
| `tasks` | Read matching titles and statuses. With explicit approval and `--apply`, insert only missing catalog titles. |

The migration imports the source definitions in `backend/scripts/`.

| Count | Source |
| --- | --- |
| 3 | `coreChallengeCatalog.js`, extracted from the original demo seed |
| 4 | `seedAiMlChallenges.js` |
| 4 | `seedHtmlSystemDesignChallenges.js` |
| 3 | `seedDebuggingChallenges.js` |
| 6 | `seedStarterChallenges.js` |

Run `node backend/scripts/migrateChallenges.js --catalog` to list all 20 titles, source files and owner keys without any database connection. The six keys below describe the original ownership groups. Map them to the corresponding **existing** evaluator IDs in the target database. The source fixture emails serve as keys only. The migration does not create user accounts.

```sh
export EXPECTED_DB_NAME='<confirmed Atlas database name>'
export CHALLENGE_PROVIDER_IDS='{
  "evaluator@demo.com": "<core evaluator ObjectId>",
  "evaluator.vertex@demo.com": "<Vertex evaluator ObjectId>",
  "evaluator.lattice@demo.com": "<Lattice evaluator ObjectId>",
  "evaluator.pixelcraft@demo.com": "<PixelCraft evaluator ObjectId>",
  "evaluator.signalgrid@demo.com": "<SignalGrid evaluator ObjectId>",
  "evaluator.northstar@demo.com": "<Northstar evaluator ObjectId>"
}'
node backend/scripts/migrateChallenges.js
# After reviewing the dry-run output and obtaining explicit write approval
node backend/scripts/migrateChallenges.js --apply
node backend/scripts/migrateChallenges.js
```

Supply `MONGODB_URI` via a secure environment variable. Do not put it in command history or paste it into logs. The script does not load a local dotenv file or fall back to a default database. Approve the Atlas connection before running even the dry run. For the dry run use a database user with read access to the two collections. To apply, use a scoped user that can also perform insert-only upserts on `tasks`. Coordinate so no other publisher is creating these same titles concurrently.

The script skips exact-title matches and records with its deterministic catalog IDs. This also preserves previously imported records that were renamed, including their publication status. The dry run does not create collections or indexes. Review closed or draft matches separately. Newly inserted challenges get fresh deadlines using the original durations and zero submissions. Existing records and relationships are preserved. The source stores evaluation rubrics and test requirements as text under `evaluationCriteria` and `instructions`.

Verify that the public `GET /api/tasks` lists the intended active challenges and that the unfiltered Challenge Directory shows them. Check a challenge's instructions, rubric, and evaluator name against its catalog definition.

## GitHub profiles

### Render and Vercel settings

- In the Render service, confirm the deployed revision contains the current profile connector and retry handling. Confirm `/api/health` returns HTTP 200 with `database: "connected"` before testing sync.
- Check `GITHUB_TOKEN` on the **Render backend** at runtime, including any inherited environment group. Leave it unset for anonymous public REST access, or set a valid least-privilege token with public repository metadata access. Replace expired or revoked values and remove placeholders. Enter the token itself without quotes or an authorization prefix. Never put it in a Vercel `VITE_*` variable.
- If the service uses an outbound proxy, check `HTTPS_PROXY`, `HTTP_PROXY`, and `NO_PROXY` (including lowercase variants) for a routing rule that blocks `api.github.com`. Allow for a Render cold start. If the previous failure involved a shared anonymous GitHub quota, the Render service can be throttled while a workstation on a different network succeeds.
- Set the production frontend's `VITE_API_URL` to `https://workmark-backend-kkf8.onrender.com/api`, or verify that its same-origin API rewrite resolves to that backend. For the demo frontend, use its separate backend instead. Confirm the actual request destination in the browser's Network panel.

### One production verification pass after release approval

1. Sign in to the production frontend as a student with permission to update that account. Use a known public GitHub profile such as `https://github.com/octocat` on a designated verification account.
2. Connect it with **Add a profile**. If it is already connected, use **Sync now** after the displayed cooldown. The browser should send `PUT /api/profiles/me/github` or `POST /api/profiles/me/github/refresh` to Render.
3. Check the response in the browser. Success has a fresh `profile.lastSyncedAt`, `profile.status: "connected"`, no `profile.lastSyncErrorCode`, and real public metrics. Confirm the same metrics remain after a dashboard reload and the successful cooldown lasts about five minutes. A saved link or HTTP 200 alone does not prove sync succeeded.
4. If it fails, collect the timestamp, HTTP status, and `profile.lastSyncErrorCode` plus the matching sanitized `[GitHub profiles]` log. A token rejection at 401 or 403 calls for checking token validity and permissions. `RATE_LIMITED` calls for waiting until the displayed retry time. `UNAVAILABLE` with a 5xx or no upstream status calls for checking GitHub availability and Render egress. Do not share request headers, cookies, full request bodies or token values.

The connector uses public REST user, repository and event endpoints. Language counts use repository primary languages, with up to three pages each of repository and event results. The exact cause of the previous Render failure requires production diagnostics.

`PROFILE_SYNC_INTERVAL_HOURS` controls the in-process timer (one hour by default). The timer only runs while the Render instance is active. Use manual sync on Render Free. If scheduled sync becomes operationally required, run it on a persistent worker or managed scheduler with appropriate API budget controls.

## Demo deployment

Keep `WORKMARK_DEMO_MODE` disabled on the normal deployment. Use a separate backend and frontend configured to call that backend, a dedicated MongoDB database named `workmark_demo` with no production data, a database user restricted to that database, and a distinct `JWT_SECRET`. Scope the demo service’s database credentials so they have no access to production collections, and keep normal-production credentials out of the demo service. Do not supply production mail credentials. Public registration and OAuth sign-in are disabled in demo mode.

Set `WORKMARK_DEMO_MODE=true` and supply the isolated `MONGODB_URI` to both the demo backend and a trusted workstation used for provisioning. From the repository root on that workstation, run `node backend/scripts/provisionDemoAccounts.js`. It creates the three missing accounts through the normal password-hashing model and leaves verified existing accounts in place. Rerun the same command to check idempotency. Use the provisioning script for demo sign-in and the challenge migration for catalog data.

Verify `GET /api/auth/providers` reports `demo: false` on production and `demo: true` on the demo backend. Use the login buttons only on the demo frontend. Test Student, Evaluator, and Admin and verify the production backend rejects a demo session. If legacy public demo accounts exist in production, review their history and access with the application owner.
