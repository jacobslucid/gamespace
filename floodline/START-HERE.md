# Floodline for GitHub Pages

This folder contains the **built browser game**. It runs on the device opening the site; it is not a live stream or a remote browser session.

## Publish from your Mac using GitHub in a browser

1. Unzip the download. In a GitHub repository, choose **Add file → Upload files**. Drag in the extracted **docs** folder and commit the files to **main**. Check the repo shows **docs/index.html** and **docs/index.wasm.gz**. Do not upload the ZIP itself. Free accounts can use Pages with a public repo; only put files in a public repo that you are comfortable sharing.
2. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, then choose **main** and **/docs**. Save.
3. Once GitHub shows the site URL under Pages, open it in Safari, rotate your iPhone to landscape, and tap **Enter the bay**.

All files are under GitHub’s 25 MiB browser-upload limit. No Mac build, Xcode, API key, custom server headers, or special web hosting configuration is needed for this edition. Keep the files together and leave their names unchanged.

**Alternative:** If the GitHub upload picker won't take a folder, drag the *contents* of `docs` into the repository root and choose **/(root)** as the publish folder instead. Confirm `index.html` and `index.wasm.gz` are side by side at the level you selected in Pages. Don't also upload the native Godot ZIP as the site.

## Controls

Use landscape. Drag or tap to move the crane. When the ring turns amber, press **Lift cargo**. Move it to the raft or the raised pad and drop it. **Flood bay** and **Drain bay** change the water level; **Salvage** challenges you to move all three amber relays to the dry pad. On desktop, WASD moves the crane, Space lifts/drops, F controls the flood and R resets.

## Notes

The single-threaded WebGL 2 export runs without cross-origin isolation. The WebAssembly engine is stored as a gzip file to keep browser uploads small. The first launch downloads roughly 10 MB. iPhone Safari performance depends on the device and browser; there is no phone frame-rate guarantee. If a browser says WebGL 2 is unavailable, try an updated browser. If a browser shows raw files or a 404, use the **Pages** address, not the GitHub repository address.

- [GitHub Pages publishing setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub’s browser upload instructions](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [Godot Web export notes](https://docs.godotengine.org/en/4.7/tutorials/export/exporting_for_web.html)

The original Mac/iPhone Godot project is a separate package. Engine and decompressor notices are included with the exported game.
