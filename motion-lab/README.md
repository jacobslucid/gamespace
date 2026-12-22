# Motion Lab

A mobile-first 3D parkour gym with platform, castaway and street lanes.
This is the December 22, 2026 build (v34) with takeoff momentum, limited air steering,
smoother turns, planted landings, ragdoll recovery and wall flips.

## GitHub Pages

1. Extract the ZIP and upload its contents to the repository root. Keep index.html alongside lab.js and the other files. If updating a repository, replace the full set together.
2. Commit to main. In Settings → Pages, choose Deploy from a branch, select main and / (root), and save.
3. Open the published Pages address. For a repository called Motion-Lab, the usual address is https://YOUR-USERNAME.github.io/Motion-Lab/.

All game files use relative paths. No build step, package installation, external asset host or API key is required. A Pages deployment can make the game and source accessible to others. Check visibility before publishing.

## Play

Use the left stick to move and drag the open area to orbit. Hold a trick to charge it and release to launch. Aim before takeoff. Once airborne, small steering corrections are possible, and the stick sets up your next step.

Auto Flip selects moves while you steer. Parkour selects vaults, Normal uses basic moves and Master uses the full library. Open Moves to customize the buttons or build a line. The shirt button opens the outfit editor.

Desktop controls include WASD or arrow keys, Space to jump, Q and E for front and back flips, C for castaway, G for Auto Flip, V for camera and R to reset.

## Local testing

From this folder, run `python3 -m http.server 8000` and visit http://localhost:8000/ in a browser with WebGL 2. Opening the HTML directly may block JavaScript modules.

## Credits

Three.js and its license are included. Motion references include user-provided footage and Parkour Theory. Source comments identify reference moves. Reference videos are not bundled.
