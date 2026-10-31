# LC-IL project page

Static project page for *Language-Critique Imitation Learning from Suboptimal Demonstrations*.
Self-contained: no build step, no external CDN. Served at `https://chyang25.github.io/lcil/`.

## Adding the video

The page already has a player wired to `static/lcil_video.mp4`. Until that file exists, visitors
see a "Video coming soon" card.

**Option A — self-hosted (simplest).** Copy the MP4 to `lcil/static/lcil_video.mp4` and push.
Captions (`static/lcil_video.vtt`) and the poster frame are already there and will be picked up.

**Option B — YouTube.** In `index.html`, find the `VIDEO SLOT` comment. Replace `VIDEO_ID` in
the commented `<iframe>`, uncomment it, and delete the `<video>` element above it.

## Layout

```
lcil/
  index.html          the page (plain HTML; edit by hand)
  static/style.css    styles
  static/*.jpg/png    author photos, task images, figures, rollout frames, logos, QR code
  static/fonts/       DM Serif Text + Gelasio (bundled)
  static/lcil_video.vtt  captions for the video
```
