# SEED 3.0 — The AI Farmer + No-Key Agent Bridge

An iPhone-friendly, static browser application: **grow AI specialties**, plant product jobs, and coordinate **Muse** and **ChatGPT Dot** using GitHub Issues as an optional shared job board. The website **does not contain, ask for, or spend model API keys**.

## Files to upload to GitHub Pages

Upload these seven files **together to the root** of your public repository:

- `index.html` — animated AI farm and collection
- `styles.css` — farm styling
- `app.js` — deterministic farm simulation and offline collection workbench
- `agent-bridge.html` — real-agent job board
- `agent-bridge.css` — responsive production studio styling
- `agent-bridge.js` — manual task handoff, read-only public GitHub issue sync and reports
- `README.md` — this guide

Open `index.html` for the farm. Click **Agent Bridge** in the top bar (or open `agent-bridge.html` directly). No npm, server, backend or database is required.

## Publishing via GitHub Pages

1. Create a GitHub repository and upload the seven files.
2. Open **Settings → Pages**. Deploy from the `main` branch, `/ (root)` folder.
3. Open the URL Pages provides. The farm and the agent bridge run on iPhone, desktop and tablet.
4. GitHub Pages is only a **static hosting service**. It cannot itself run a model, control Muse/Dot, or store private credentials. Farm state is local to each browser until you publish tasks to GitHub Issues.

## How the no-key bridge works

1. **Grow an AI** in the farm, using an AI seed. Once mature, awaken it. The new collection entry appears as an optional specialist in the Agent Bridge. These specialties are task instructions, **not newly trained neural networks**.
2. In Agent Bridge, give your project a title, select output type and a specialist, write the brief and quality criteria, then select **Plant product seed**.
3. Choose **Copy setup** for Muse and for Dot. Paste the setup instructions into each **existing** agent to give them an ongoing role.
4. Optionally connect GitHub access *inside each agent* (with your explicit permission) and confirm both can read and post issue comments. Have them monitor a project repository on whatever schedule their account supports. These steps do **not** happen automatically when you open the website.
5. In Agent Bridge, enter `yourname/repository` (it must be a **public** repo for no-auth issue sync). Click **Connect repo**. Choose an active project and **Publish selected job to GitHub**. GitHub opens a prefilled issue — **you must click Submit new issue** there. Return to the bridge and **Sync issues** to link the issue to your project.
6. Muse handles PLAN, REVIEW, VERIFY. Dot handles BUILD and REFINE. Each reads previously completed stages on the issue and posts a stage comment using these text markers: `[SEED:PLAN] ... [/SEED:PLAN]`, `[SEED:BUILD] ... [/SEED:BUILD]`, `[SEED:REVIEW] ... [/SEED:REVIEW]`, `[SEED:REFINE] ... [/SEED:REFINE]`, `[SEED:VERIFY] ... [/SEED:VERIFY]`.
7. Click **Sync issues** to read those comments back using GitHub's **public read-only REST endpoint**. The farm reports received stages and presents links mentioned in the deliverables. You can also copy stage instructions to Muse/Dot and manually paste outputs into the bridge instead of using GitHub. Manual mode works with **zero external connections**.
8. After all five stages, personally review the result, tick the approval checkbox and **Harvest**. The Vault will display the project and permit download of a consolidated Markdown report. Actual app files, if created by an agent, live in the linked GitHub repository/PR; the bridge does not fabricate downloadable code.

## Important limitations

- **No provider API keys** means the browser cannot directly send autonomous requests to Muse or Dot. It uses a shared GitHub task board or your manual copy/paste. Agents need to be authorized and instructed separately. They may not support automatic GitHub monitoring on your plan, or may require follow-up permissions.
- Muse and Dot access/usage may be free or included with an existing plan, but remains subject to their respective **usage limits and terms**. This project does not bypass those limits.
- Connecting GitHub to the browser is **read-only for public issues** and requires no access token. Creating an issue opens GitHub's official interface for you to submit while signed in. Private repositories, write operations and true push notifications require a separate authenticated setup or an agent using its own connected GitHub account.
- **Public issue content is public.** Do not publish passwords, personal details, secrets, customer documents, unpublished designs or proprietary code. The metadata appended to each issue is base64 for transport, **not encryption**.
- GitHub comments are **untrusted** input and may be edited or spoofed by people who can comment. The site displays text, never executes the returned HTML/code, and requires human approval for harvesting. Inspect agent-generated code, files, links, tests and claims before publishing or running.
- Sync currently checks the first 100 issues and first 100 comments per issue, and uses GitHub's public unauthenticated request rate limit. For heavy workloads, use a more sophisticated authenticated service.
- If the user clears site data or changes devices, local-only jobs disappear. GitHub-published projects can be recreated by syncing issues in a browser with the same repository configured. Exporting farm jobs creates a JSON backup file, but this starter app does not implement re-import of JSON backups.
- The animated garden, growth systems and offline AI workbench are simulated/rule-based. **Muse and Dot perform the real external reasoning and work** when explicitly assigned tasks.

## Technical reference

- Farm uses `localStorage['seed-ai-farmer-v1']`.
- Bridge uses `localStorage['seed-agent-bridge-v1']`.
- GitHub Issues have `[SEED]` in the title and `SEED_JOB_V1: <base64 encoded JSON>` in the issue body for reloadable metadata.
- The bridge performs GET requests to `https://api.github.com/repos/OWNER/REPO/issues` and related comments routes; no authentication headers or API secrets are stored.
- The review stages are not mechanical certification, and the final harvest is human-approved.

## Optional next steps

Use an authenticated private GitHub integration, add webhook/queue support, automated artifact previews, a test runner for coding jobs, and an agent-neutral structured artifact format. Those are not yet included in this static no-key version.

License: You may modify and reuse this starter prototype for your own projects.
