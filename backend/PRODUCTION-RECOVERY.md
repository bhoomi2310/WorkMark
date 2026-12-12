# WorkMark production recovery

## Challenge catalog

Use the Atlas database already configured for the Render backend as the target. Confirm its exact database name in Render or Atlas without sharing the connection string. Launch the script from a trusted operator workstation. Render Free web services do not provide shell access.

| Collection | Proposed operation |
| --- | --- |
| `users` | Read the six existing evaluator owners and verify their roles. |
| `tasks` | Read matching titles and statuses. With explicit approval and `--apply`, insert only missing catalog titles. |

The source contains three original challenges, four AI/ML challenges, four HTML/CSS and system design challenges, three debugging challenges, and six starter challenges. The six keys below describe the original ownership groups. Map them to the corresponding **existing** evaluator IDs in the target database. The source fixture emails serve as keys only. The migration does not create user accounts.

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

The script keeps existing titles exactly as found, including their publication status. Review closed or draft matches separately. Newly inserted challenges get fresh deadlines using the original durations and zero submissions. Existing records and relationships are preserved. The source stores evaluation rubrics and test requirements as text under `evaluationCriteria` and `instructions`.

Verify that the public `GET /api/tasks` lists the intended active challenges and that the unfiltered Challenge Directory shows them. Check a challenge's instructions, rubric, and evaluator name against its catalog definition.

## GitHub profiles

Set a least-privilege token for public data in Render's `GITHUB_TOKEN` environment variable if unauthenticated GitHub limits are too restrictive. Keep the token server-side. Profile sync uses REST only. The integration reads public user details, recent public events, and public repository metadata. Displayed languages are repository primary languages. Repository and event pagination is capped at three pages each.

After an approved release, sign in as a student and connect a public GitHub profile. Check that the profile row shows actual metrics and a five-minute successful cooldown. Review sanitized `[GitHub profiles]` logs for rejected tokens, rate limits or upstream failures. Use the profile's retry time after a failure. Cached metrics from the same handle remain visible. A local GitHub request cannot establish which HTTP response Render received.

The hourly in-process timer only runs while the Render instance is active. Use manual sync on Render Free. If scheduled sync becomes operationally required, run it on a persistent worker or managed scheduler with appropriate API budget controls.

## Demo deployment

Keep `WORKMARK_DEMO_MODE` disabled on the normal deployment. Use a separate backend and frontend configured to call that backend, a dedicated MongoDB database named `workmark_demo` with no production data, a database user restricted to that database, and a distinct JWT signing secret. Do not supply production mail credentials. Public registration and OAuth sign-in are disabled in demo mode.

Set `WORKMARK_DEMO_MODE=true` and supply the isolated database URI in the environment. Run `node backend/scripts/provisionDemoAccounts.js` against that isolated deployment. It creates the three missing accounts through the normal password-hashing model and leaves verified existing accounts in place. Rerun the same command to check idempotency. Use the provisioning script for demo sign-in and the challenge migration for catalog data.

Verify `GET /api/auth/providers` reports `demo: false` on production and `demo: true` on the demo backend. Use the login buttons only on the demo frontend. Test Student, Evaluator, and Admin and verify the production backend rejects a demo session. If legacy public demo accounts exist in production, review their history and access with the application owner.
