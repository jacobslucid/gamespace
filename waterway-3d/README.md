# Waterway 3D assembly viewer

Interactive reference for the 54 eyebrow pieces at 745 Waterway Dr. Rotate the model, select a part, isolate a run, or slide the pieces away from the stanchions. The A–D face marks are proposed. Verify dimensions in the field before cutting.

## GitHub Pages

Put the extracted files at the root of a dedicated repository, with index.html and app.js side by side. For an existing Pages site, put them together inside a new subfolder of the published directory to preserve your existing homepage. Keep three-LICENSE.txt with the viewer. No build or API key is required.

For a dedicated repository, open Settings → Pages, choose Deploy from a branch, select main and /(root), then save. Open the Pages URL after deployment. The original shop QR code still opens the original hosted site.

## Files

- index.html contains the controls, layout and styling.
- app.js is the bundled viewer with Three.js and three-csg-ts.
- three-LICENSE.txt contains the dependency licenses.
- source/viewer.js contains the editable model and interaction code.

## Optional rebuild

From the repository root, with Node.js and npm installed, run the following commands. The original bundle was built with Node 24.

```sh
cd source
npm ci --legacy-peer-deps
npm run build
```

This replaces app.js in the parent directory. Commit that file along with any source edits. HTML and CSS edits require no rebuild.
