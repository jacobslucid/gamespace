# Motion Lab Desktop

Rooftop parkour playground with three training lanes, Auto Flip, Line Builder, outfit customization and hold-to-sprint controls.

## Publish on GitHub Pages

1. Extract the ZIP. Use a separate repository such as Motion-Lab-Desktop if you want to keep an existing mobile version online.
2. Upload the extracted files together. Keep index.html at the repository root alongside lab.js, three.js, desktop.css and the other files. Commit to main.
3. Under Settings → Pages, choose Deploy from a branch, select main and / (root), then save.
4. Open the address shown in Pages after deployment. Check visibility before publishing, since the site and its source may be public.

[GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Play locally

Use a browser with WebGL 2 and hardware acceleration. From the extracted folder on Windows with Python installed, run `py -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/ in your browser. Opening index.html directly can block JavaScript modules.

All runtime files are bundled. No build step, API keys or package installation are required.

## Desktop controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Hold either Shift key | Sprint |
| Mouse drag / wheel | Orbit / zoom |
| Space | Jump |
| Q / E | Charge front flip / backflip, release to launch |
| C | Castaway |
| H / Z | Cycle Webster variants / perform selected variant |
| G | Toggle Auto Flip |
| L | Change starting lane or platform |
| F | Toggle facing movement direction |
| T | Throw |
| V / X | Camera view / simulation speed |
| I | Hide or show interface |
| R | Reset |

Open Moves to edit the manual pad, select a mode or build a line. Use the shirt icon to change your outfit. Preferences are stored in the browser and may need to be set again on a new domain.

## Credits

Includes Three.js and rounded geometry. See THREE-license.txt. Movement references include user-provided clips and Parkour Theory. No reference footage is packaged.
