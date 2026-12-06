# VICE-ISH / Palmetto After Dark

An original, compact coastal-city parody. This is not Grand Theft Auto VI, is not affiliated with Rockstar, and uses no assets from it. The finished browser game is in **docs/**. Unzip the package before uploading. It is a self-contained static site with no server code, accounts, or external asset requests.

## Play on iPhone

Turn the phone sideways, tap **Enter Palmetto**, and follow the yellow marker. Steer with the left pair of buttons. **Go** and **Back** move on foot; in a car they become **Gas** and **Brake** (hold to reverse once stopped). **Enter** takes a nearby parked car; **Exit** works at low speed. The pink coupe is next to the starting spot.

Desktop: W/A/S/D or arrows move and steer, E enters/exits, Space handbrakes, and Escape pauses. On foot, W/S walk forward/back and A/D turn. The minimap shows the current objective in yellow, parked cars and collectible tourist passes in teal, and the parking patrol in pink. Move along the marked streets to avoid solid buildings.

Complete three chapters: **Rush-hour apology**, **Municipal speed audit**, and **Local news emergency**. After that, keep exploring, collect tourist passes, or use **Pause → Replay story**. A timed lap can be retried after a timeout. **Pause → Return to street** gets you back to the starting area if you get stuck. Completed chapters, cash, collected passes and the best lap are stored in this browser, not across devices.

## Put it on GitHub Pages

1. On your Mac, unzip the file. In your GitHub repository, use **Add file → Upload files** to upload the extracted **docs** folder to `main`. Verify that `docs/index.html` exists. Do not upload the ZIP itself.
2. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/docs**, and save.
3. Once GitHub shows the Pages URL, open that URL in Safari and start the game. The GitHub repository’s code view is not the playable page.

[GitHub Pages publishing setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Graphics and performance

**Pause → Graphics** cycles Auto, Performance and High. Auto caps the render resolution and lowers it if frame times stay slow. The world only draws nearby city chunks; distant chunks keep building silhouettes but lose their small details. Repeated geometry such as windows, foliage and vehicle parts is batched. Shadows are cheap contact decals and the waterfront uses an animated shader instead of a reflection render pass. Movement runs at a fixed simulation step.

Requires a browser with WebGL 2. No Xcode is needed. The first ZIP is the entire game and is suitable for GitHub's browser uploader. Three.js is bundled locally; see `docs/vendor/THREE-LICENSE.txt`.
