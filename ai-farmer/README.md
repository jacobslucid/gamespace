# SEED. — The AI Farmer

A self-contained browser game / concept prototype for cultivating **AI seeds and real-world plant seeds**. The player hands a seed to a farmer; the farmer walks to an empty garden plot, and four autonomous workers tend its unique growth requirements.

## Run it

Open `index.html` in a modern browser (Safari, Chrome, Firefox) or upload this whole folder to a GitHub repository. It uses no bundler, server, paid API, or package installation.

### Publish with GitHub Pages

1. Create a public GitHub repository (e.g. `seed-ai-farm`).
2. Upload `index.html`, `styles.css`, and `app.js` **to the repository root**.
3. Go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Open the Pages URL GitHub provides. Works on iPhones and desktop browsers.

## How to play

1. Choose **AI seed** or **Nature seed**.
2. Type a name or description, e.g. `An AI that learns parkour`, `AI artist`, `Tomato`, `Basil`, `Oak`, or an entirely original idea.
3. Check the seed blueprint, then tap **Give seed to farmer**.
4. The farmer delivers the seed to an empty plot. Four workers independently choose jobs according to the seed's requirements:
   - **Terra:** tends soil quality
   - **Dew:** waters plants/AI seedlings
   - **Sol:** maintains light
   - **Sage:** teaches developing AI seeds
5. Tap a plot to inspect progress and growth conditions. Use **1× / 2× / 4×** to accelerate growth.
6. Harvest mature plants, or **Awaken & release AI** to let an AI seed become a wandering creature in the farm. The plot becomes available again.
7. The farm autosaves to the current browser with `localStorage`. **Save farm** also exports a JSON backup. **Start over** resets the farm.

## How seed interpretation works

The prototype identifies seed families via keywords (Explorer, Creator, Builder, Guardian, Mover, Analyst / Sunflower, Tomato, Mushroom, Herb, Berry, Tree). Every name is accepted; unknown descriptions are deterministically assigned a base family with a small custom variation. Each family has distinct water, soil, sunlight, and (for AI seeds) learning targets. Growth slows when the workers cannot keep conditions near the seed's needs.

## Honest technical scope

- This is a **simulated AI farmer**, with autonomous rule-based characters and adaptive scheduling; it does **not** train language models or general neural networks. "AI seeds" become animated agents, not usable downloadable LLMs.
- The app is entirely offline; no user input is sent to an AI service.
- A true future version could connect the farmer to an LLM agent, train small models for different tasks using a remote compute backend, and track datasets, tests, evaluations, model versions, and compute budgets.

## Files

- `index.html` — interface
- `styles.css` — responsive style
- `app.js` — simulation, seed rules, renderer, and persistence

License: You may modify and reuse this prototype for your own projects.
