# Orbit Shift

## Play on iPhone

1. Unzip on a Mac. Upload the contents to the root of a GitHub Pages repository. Keep the wasm directory intact. The index.html file should be at the top level.
2. In the repository, open Settings → Pages. Choose Deploy from a branch, main and / (root). Save and wait for the published link.
3. Open that HTTPS link directly in Safari. A local file or embedded preview may block the camera. Hold the phone upright in portrait on a stable stand.
4. Select Face for close play or Body for a wider view. Tap Enable camera and allow access. Hold still in the middle until the countdown begins. Move sideways in your own left/right direction. Use Pause to recalibrate. Touch mode works without a camera.

Survive 60 seconds on three hearts. Collect aqua diamonds. Every four consecutive gems increases the multiplier up to 5×. A missed gem or hit breaks the chain. Red rocks cost one heart, with a brief grace period after impact.

Use even lighting and keep other people out of frame. If tracking drops, the round freezes and counts down again once you return. If Body feels slow, try Face. For a blocked camera, check the site's camera permission in Safari and reload.

## Privacy and hosting

The game requests video only. Detection runs in your browser. No images are recorded or sent. The camera stays active during a manual pause and stops on return to menu, round end or switching apps. The high score is saved locally. Hosting serves static files, with no API keys or build step.

## Third-party components

Google MediaPipe Tasks Vision 0.10.14 (JS and WebAssembly), BlazeFace short-range float16 v1 and Pose Landmarker Lite float16 v1. See LICENSE.txt for the Apache 2.0 license.

- https://github.com/google-ai-edge/mediapipe
- https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite
- https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
