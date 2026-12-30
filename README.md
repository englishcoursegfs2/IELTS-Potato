# English Potato IELTS Academy · Phase 5

Run Start Academy.cmd on Windows or node server.js with Node 26. Open http://localhost:8787/#Study%20Plan and sign in. On mobile, open Profile → Study Plan. The former chat feature is removed. Optional assessment of individual Writing and Speaking submissions remains separate.

## Student guide

- Use Goals to select Academic or General Training, daily time, level, a self-reported estimate, target, focus, strongest skill, reason, exam date and duration. Choose a preset or type 1–730 days. Save to anchor the plan. Existing accounts without saved Phase 5 preferences see a rolling 30-day preview.
- Take the optional eight-item strategy check. It uses text prompts including short transcripts and examples of speaking responses. It cannot assess listening comprehension from audio, spoken proficiency or an IELTS band.
- The first seven available dates appear as tabs. Use View another day to open other dates. Select Edit on a lesson to move it forward or skip it for that date. Undo reverses the change. Mark a lesson complete by answering correctly. Moved activities can exceed the daily budget. Future days are recalculated from activity and preferences. Revisiting material is possible.
- Recommendations use recent checks, the latest diagnostic, recorded test accuracy, teacher ratings, selected focus and strongest skill. Level and self-estimate help select material. Review dates help prioritise vocabulary. The exam date caps study days. Milestones are suggestions and never start a timed test automatically.
- My Progress shows 7-day and 30-day lesson and vocabulary accuracy including retries, based on the server calendar. Logging starts after migration. Earlier completion records remain separate. No estimated hours or historical accuracy are backfilled.

## Technical changes

Migration 007 adds goals, diagnostic_questions, diagnostics, calendar and learning_log. New server and UI logic is in planning.js and public/planning.js. Changes also affect the API, migration loader, student navigation, exam instructions, CSS, service worker and tests. No new API key or runtime dependency is needed.

POST /api/profile also accepts duration, restart, estimate, reason, strongest and level. POST /api/diagnostic takes answers as eight zero-based integers. POST /api/schedule takes lesson, day, action (skip, move, undo) and destination for moves. GET /api/state includes the signed-in student's plan. All new routes require the existing session and are unavailable during active exams.

Use npm test for backend checks. Run node tests/plan.cjs and node tests/browser.cjs with Edge and the optional Playwright setup described below. Use a backup before upgrading an existing database.

## Earlier releases

# English Potato IELTS Academy · Phase 4

Open Mock Tests after starting the application. Node 26 is required. Use Start Academy.cmd or run node server.js in the academy directory and visit http://localhost:8787/#Mock%20Tests. Students must sign in before starting. Only one attempt per student can run at a time. Use one tab, wait for Saved before closing and reload if a stale revision is rejected.

## Available tests

- Academic and General Training Reading each include three original sections with 40 questions across 60 minutes. Passages are shorter than official papers. These are independent practice sets.
- Academic and General Training Writing each include two tasks in 60 minutes. Word count is visible. Task 2 carries double weight.
- Speaking provides three short recorded responses in a 12-minute window. Use the one-minute preparation control in Part 2. Stop and save before time expires. Unfinished local recordings cannot be recovered. This is self-recorded practice without a live examiner or automatic follow-up.
- Four additional unpublished Listening templates named Mock contain ten questions each. No playable Listening recording is bundled. For each part go to Curriculum studio → Listening scripts → create a copy, record or upload a licensed WAV, then save the set. Keep it unpublished as practice material if it is reserved for tests. Staff audio is public by file URL. The once-only playback rule applies to the exam interface and is not DRM.
- Staff can combine one or more sections with Mock test builder. Listening is available only with a recorded set for each part. Choose all four skills and the desired track for a full sequence. Sections run in Listening, Reading, Writing and Speaking order, with no intermission. Listening has a 30-minute practice clock. Use digital answers. The app does not reproduce a paper answer-transfer period. Hide a published test to stop new starts without deleting history.

## Timing and review

The server owns deadlines and mark calculation. A periodic worker checks for expiration every five seconds and checks resume on access after downtime. Time continues when a tab closes. Unanswered items receive no marks. Submitting early starts the next section immediately. If offline at expiry, only the last server save counts. Active attempts block access to practice answers, AI and prior reviews through the authenticated student API. This is a learning app without proctoring. It cannot prevent use of other accounts or websites.

Review results under Mock Tests or My Progress. Writing and Speaking responses appear in the staff submission inbox. For estimates return all four numeric ratings for every task. Speaking averages the three task means. Writing uses one part Task 1 and two parts Task 2. These are internal practice calculations. Reading and Listening estimates use linear interpolation only between published average raw-score reference points, rounded to half bands. Outside those ranges the app shows the raw score without extrapolation. Overall requires four available estimates and rounds their mean to the nearest half band. No result is official.

Reference checks include [IELTS scoring](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail), [Academic format](https://ielts.org/take-a-test/test-types/ielts-academic-test) and [General Training format](https://ielts.org/take-a-test/test-types/ielts-general-training-test).

## Implementation and verification

Migration 006 adds exam_sets, exams, sittings, exam_sections, exam_voice and exam_links plus Listening drafts. Changed files include db.js, api.js, server.js, responses.js, package.json, public/app.js, public/index.html, public/style.css, public/sw.js and tests/browser.cjs. New modules are exams.js, public/exams.js and exams.test.js. Use the existing database when upgrading. Keep a backup outside the public folder.

POST /api/mock-start accepts test id and recording consent for Speaking. GET /api/state returns scoped test summaries or the active sitting. POST /api/mock-save and mock-finish take sitting id, stage, revision, answers keyed by zero-based index and flags. A Speaking save can include index and base64 WAV audio. POST /api/mock-play takes the same identity and playback index. POST /api/mock-report takes the completed sitting id. POST /api/mock-build accepts staff test definitions or a toggle id. Test creation is limited to staff. All writes require same-origin JSON and an authenticated session.

Run npm test and the optional Edge suite described below. Tests cover both 40-item keys, forbidden assistance, stale writes, late submission, automatic section transitions, one-play authorization, combined tests with fixture data, manual review links, reload recovery and scoring. No real four-part audio session, physical phone or proctored test has been validated. No external API is needed for exams. Adaptive recommendations, richer reporting and official-length materials remain future work.

## Previous release notes

# English Potato IELTS Academy · Phase 3

## Student workflow

Run Start Academy.cmd on Windows with Node 26 or use node server.js. Visit http://localhost:8787 and sign in as a student. Choose Practice → Writing studio or Speaking studio. The dashboard skill cards also open these studios.

Writing includes six tasks across Academic Task 1, General Training Task 1 and shared Task 2. The editor saves to the current account after 650 ms of inactivity. Wait for Draft saved before changing devices. The timer is advisory and resets when reopened. A stale draft version cannot overwrite a newer one. To revise a response, open My Progress → My submissions, choose Revise response and submit again. A new attempt preserves the earlier one.

Speaking offers four short prompts across Parts 1, 2 and 3. The optional question reader uses the device speech service. Part 2 includes a preparation minute and notes. A microphone requires localhost or HTTPS. Recording is local until explicit submission and consent. Choose Record, Stop recording and listen to the preview. Enter a transcript manually if text feedback is wanted. Close to discard, or submit to store a mono 16 kHz WAV in SQLite. No student audio is served from the public directory. The public Listening uploader is solely for licensed teaching material.

My Progress lists student submissions and teacher decisions. A student may delete their own response, audio and feedback. Retained backups may contain older data. Protect the database, logs and backups with operating-system access controls and encrypted storage. No at-rest encryption is added by the application.

## Teacher workflow

After registering accounts, use the operator role commands below to promote the designated accounts. Assign students through Admin Studio. Teachers see only current assignments. Admins see all submissions. Use Submission inbox to search by student, title or status. Open a response, review it and enter feedback with optional ratings in half-band increments. Choose Return feedback or Request revision. A new review replaces the current teacher review and creates an audit event.

Returned Writing tasks with all four teacher criteria rated contribute to the unofficial Writing estimate. The app takes the most recent fully rated Task 1 for the profile test type and Task 2, weighting Task 2 twice before rounding to a half band. A short Speaking answer is not an overall test score.

## AI integration

Optional. No provider or credentials ship with the project. To enable, configure AI_URL with the full HTTPS chat completions endpoint, AI_KEY with a server-only bearer credential, AI_MODEL with a model supporting JSON object responses and AI_QUOTA with a daily request limit (default 5). Start with node --env-file=.env server.js from the academy directory. The Windows launcher runs without loading a .env file. Keep credentials outside public/. Set the provider only after reviewing consent, data retention and school privacy requirements.

A student must opt in per submission. Only the prompt and submitted text are sent. The student recording, account profile and grades are excluded. Transcript feedback covers language and idea organisation only. No automated audio transcription, pronunciation or acoustic fluency assessment. AI estimates remain separate from teacher ratings. A failed request counts towards quota. If the server crashes mid-request an operator may need to clear a stale ai_reviews row with a null result. Provider tests use an isolated stub. Real provider performance has not been evaluated.

## New files, schema and API

Migration 005 adds prompts, response_drafts, submissions, feedback, ai_reviews and ai_usage. New modules include responses.js, assessment.js, public/responses.js and assessment.test.js. Updated files include api.js, server.js, db.js, public/app.js, public/tools.js, index.html, CSS, service worker, configuration and tests.

All new endpoints are same-origin authenticated POST requests with JSON. GET /api/state supplies prompts and scoped summaries.

| Route | Fields |
|---|---|
| /api/write | prompt id as id, body, version (0 for new) |
| /api/submit | prompt id as id, body, version, unique request UUID, and for Speaking consent=true plus base64 audio |
| /api/response | submission id as id |
| /api/review | id, comments, ratings (four numbers or nulls), status Returned or Revise |
| /api/assess | id, consent=true |
| /api/withdraw | id |

Submission limit 40 per student per rolling day. Submission JSON limit 5.4 MB. Writing and review JSON limit 100 KB. Run npm test for HTTP and AI contract tests. Run node tests/browser.cjs after installing the optional test dependency below. The browser suite uses a simulated microphone and isolated in-memory database.

## Validation and remaining work

HTTP integration, role boundaries, stale draft rejection, repeat submission handling, weighted scoring, simulated provider consent and quota checks, Edge draft recovery, recording playback and staff review passed. The existing database passed a trial migration with record comparisons and integrity checks.

This is practice mode. Timed practice is described in the Phase 4 section above. Automatic transcription, additional visual prompt types, in-text correction highlighting, side-by-side revision comparison, live AI validation and physical phone microphone testing remain open. The earlier phase notes below describe historical features.

# English Potato IELTS Academy

Small Steps. Big Dreams. Your Journey to Band 9.

## Phase 2.1 update

Migration 004 adds four Reading sets and three Listening scripts. Practice now includes six Reading sets with 30 questions. The four Listening parts each have a separate unpublished script. These are short classroom exercises. No finished speech recordings are included.

In Curriculum studio, expand Listening scripts, choose a template, and use Record a listening track or select a licensed WAV. Allow access only if you want to record. Stop, play the preview, tick Publish to students and save. The browser converts up to 230 seconds to 16 kHz mono PCM. Saving uploads the file to public storage, even for a draft. Never use private speech. Unpublishing hides the set but does not delete its URL.

Vocabulary → Word workout includes spelling, gap completion and matching. POST /api/recall accepts id, word and record. Server-side scoring updates spaced review for signed-in users. For custom vocabulary use the format “word · noun — definition. Example containing the word.” Short sets use only published entries matching this format.

Changed files include migrations/004.sql, db.js, api.js, platform.js, public/index.html, public/learning.js, public/tools.js, public/style.css, public/sw.js and both test suites. Browser recording tests use a simulated device. Use HTTPS or localhost for the microphone.

## Phase 2 learning platform

Learn includes 15 short strategy lessons across four pathways. Vocabulary contains 16 entries. Open Practice for Academic or General Training Reading, tap paragraphs to highlight, add notes, flag questions and submit to see evidence. The timer measures elapsed practice time. Signed-in users have autosave after a short pause. Check the Saved indicator before leaving. My Progress shows up to 100 recent practice results. Vocabulary recall checks schedule missed items after ten minutes and successful items after one day, doubling on subsequent due reviews up to 60 days.

Teachers can create their own lessons and sets in Curriculum studio. Administrators can also edit the shared starter content. Use a blank choices field for typed answers and separate accepted variants with |. Choose a Listening part and attach an original or licensed PCM WAV up to 8 MB. Uploaded files are public by URL, including drafts. Never upload confidential recordings. Editing a set starts a new revision and makes previous drafts incompatible.

Listening playback requires a staff recording. River centre walk is one of the four scripts. The Sound recording could not be saved locally. No playable audio is bundled. No full exam mode, advanced question formats such as diagrams, bulk import, pronunciation audio or complete vocabulary game suite yet.

Migration 003.sql adds pathway, chapter and ownership fields and tables for drills, questions, drafts, attempts and vocabulary reviews. platform.js implements grading and studio access. public/learning.js implements study screens. Existing accounts and completions are retained. Back up before upgrading. Start from the existing installation directory with its data folder.

Additional POST endpoints include draft and grade (id, rev, answers, flags, marks, notes, record), course (lesson fields, zero-based answer and published boolean) and bank (title, track, passage, items, published, optional base64 WAV file). Drafts require login. Grading supports guests. Authoring requires staff permission. The bank payload limit is 11 MB, draft and grade 64 KB, remaining POST routes 16 KB.

Validation covered HTTP roles, draft storage, scoring, version conflicts, vocabulary scheduling, staff editing and Edge student flows. Audio playback and real mobile devices remain unverified.

## Installation

Use Node.js 26.13 or later in the 26 series. Extract the entire archive before starting. No npm install, external accounts or API keys are needed to run the app. From the academy directory run `node server.js` or double-click **Start Academy.cmd** on Windows. Open http://localhost:8787 and keep the process running. Use Ctrl+C to stop it.

Use Sign in → Create account. Choose a focus skill, daily time, test type, target and date. Answer a lesson correctly, refresh and check My Progress. Each lesson counts once. Guests can read and answer without recording progress. Profile → Profile & goals edits the settings. The dashboard uses local calendar days and the first completion of each lesson. It never converts short checks to band estimates.

### Staff and recovery

Register separate accounts first. From a trusted operator terminal in this directory, substitute the registered lowercase email address.

```sh
node manage.js role owner@example.org admin
node manage.js role instructor@example.org teacher
node manage.js reset learner@example.org
```

Role changes invalidate sessions and clear assignments involving that user. Sign back in. The admin role is the super administrator for Phase 1. Admins assign a teacher to each student, review real counts and publish or withdraw starter lessons. Teachers see their roster and completion totals. Role changes are restricted to operators with server access.

Verify the account holder out of band before running reset. Deliver the one-time code privately and have them use Sign in → Forgot password within 15 minutes. Never record the terminal or include the code in support tickets. Successful reset revokes all sessions. There is no email delivery service.

### Development fixtures and tests

Run `node --test test.js` on a machine allowing loopback connections on 18787. The HTTP suite uses an in-memory database. For the optional browser suite, install Microsoft Edge and run `npm install --no-save --package-lock=false playwright-core@1.66.1` followed by `node tests/browser.cjs`. It uses port 18987 and writes home.png and mobile.png in the current directory.

For three development-only accounts in PowerShell:

```powershell
$env:DB_FILE='data/dev.sqlite'
node manage.js seed
node manage.js reset admin@example.test
node server.js
```

The other addresses are teacher@example.test and student@example.test. Each starts with an unknown random password. Use the same operator reset flow. Remove the environment variable or close this shell before starting the normal database. The original lessons are product content. No student history or rankings are seeded.

## Architecture and files

- server.js serves allowlisted file types from public/ and same-origin JSON over loopback. api.js performs validation, throttling, role checks and lesson evaluation. auth.js uses salted scrypt and random opaque sessions whose digests are stored in SQLite.
- db.js runs ordered migrations transactionally using SQLite user_version. migrations/001.sql defines roles, users, profiles, sessions, enrolments, lessons, saved words, completions and audit events. 002.sql adds short original exercises, including text-based listening strategies. manage.js supplies operator commands.
- public/index.html, app.js and style.css implement the browser application with native forms, dialogs and responsive navigation. public/campus.svg and potato.svg are original vector artwork. App icons are PNG. app.webmanifest, sw.js and offline.html provide the installation foundation. Only offline fallback assets are cached. Increment the service worker cache version when changing them. Close all tabs to activate an update.
- Bundled Lucide 1.96.0 and Plus Jakarta Sans from Fontsource Variable 5.3.1 have licenses alongside this file. Node SQLite and browser JavaScript keep runtime installation dependency-free. This is a single-server implementation. Workers and D1 require different storage, HTTP and password-hashing adapters.
- test.js contains integration tests. .env.example shows configuration. Use `node --env-file=.env server.js` if you copy the example to .env. Apply the same environment to operator commands.

## Deployment and recovery

Use a private pilot host with persistent storage and Node 26. Run under an unprivileged service account with the academy directory as its working directory. Set PORT to the loopback port, DB_FILE to a private persistent file and ORIGIN to the exact browser-facing HTTPS origin with no trailing slash. Forward requests from a TLS reverse proxy to 127.0.0.1:PORT preserving the public Host. Serve only through the Node process. Never expose the project root, data directory or backups. HTTPS origins enable Secure cookies. Keep one process per database.

For backup run `node manage.js backup` with the same DB_FILE. Store the timestamped file from data/ encrypted with restricted access. For restore, stop the service and retain the current database and WAL files. Copy the backup to a new clean filename, run SQLite PRAGMA integrity_check and PRAGMA foreign_key_check on that file, clear sessions, then point DB_FILE at the checked copy and restart. Verify accounts and counts before retiring the old database. Rehearse on a separate host first.

For a public launch, complete the security and privacy review, add email ownership verification and recovery delivery, configure trusted proxy rate limiting and monitoring, and test restore and accessibility. The in-memory IP limiter sees a reverse proxy as one client and resets on restart. Do not expose this build to public registrations without those changes.

## API

GET /api/state returns the public lesson catalog without keys, current user or null, personal saved IDs and completions for signed-in users, plus role-scoped staff data. Responses use no-store. All other routes are POST under /api/ with JSON, matching Origin and a same-site HttpOnly cookie after login. Sessions last seven days. See route limits above. Success is JSON. Errors include an error message with 400, 401, 403, 404, 409, 429 or 500 status.

| Route | JSON fields | Access |
|---|---|---|
| register | name, email, password (12–128 characters) | public, always student |
| login | email, password | public |
| logout | empty object | current session |
| reset | code, password | one-time code |
| profile | name, track, focus, minutes, target, exam | self |
| answer | id, answer (zero-based integer), record (require session if true) | public practice, saves only when signed in |
| save | id, save (boolean) | self, vocabulary only |
| assign | student, teacher (integer IDs, teacher 0 clears) | admin |
| publish | id, published (boolean) | admin |

## Implementation checklist

- [x] Phase 1 foundation, account lifecycle, roles, student dashboard, responsive design, basic staff studio, original assets and PWA shell.
- [x] Starter lesson checks, goal-based ordering, word saving, completion history and basic streak. No automated band prediction.
- [ ] Remaining Phase 2 scope includes expanded pathways, chapter and question authoring, audio and passage workspaces, spaced repetition and richer analytics.
- [x] Phase 3 core practice, private database recordings, consent, teacher review and configurable AI adapter. See limitations above.
- [x] Phase 4 timed mocks, server-side attempts, scoring and review. Listening requires staff recordings.
- [x] Phase 5 study plans and strategy diagnostic.
- [ ] Phase 6 XP ledger, badges, fair opt-in podium and optional moderated community.
- [ ] Phase 7 offline downloads and sync, data export and deletion workflows, complete admin tools, security review, physical device and accessibility tests, deployment.

Future modules need additional migrations. The leaderboard is planned for Phase 6.

## Reference checks

Official [Academic](https://ielts.org/take-a-test/test-types/ielts-academic-test) and [General Training](https://ielts.org/take-a-test/test-types/ielts-general-training-test) formats, [scoring](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail), [Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing) and [Speaking](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking) criteria. Recheck before releasing exams. Password settings follow the [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

English Potato is an independent preparation platform and has no official affiliation with IELTS or its test owners. No outcome is guaranteed.
