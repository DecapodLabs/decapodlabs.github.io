# Twelve Frames

The film uses Darkmatter v5.0.0 prerelease. The anonymous engineer, crystal optics and room-scale manipulation are an original visualization of the product direction. Desktop shots come from the unmodified local application in read-only mode.

## Reproduce the negative

Use Apple Silicon macOS with Metal, Xcode command-line tools, Node, FFmpeg with libx264 and ProRes, cwebp, Google Chrome, and Python 3.12 with NumPy, Pillow and Playwright. Run from this directory. The local film archive contains the source-only Git bundle. Its two commits come from the engine subtree of the two Decapod-checkpointed website commits. The bundle, author information, captured plates, product build, and raw input event log stay outside the public site.

```sh
export O="$(mktemp -d "$HOME/Movies/twelve.XXXXXX")"
export SOURCE="$O/Twelve-Frames"
git clone /path/to/Twelve-Frames.bundle "$SOURCE"
git -C "$SOURCE" diff HEAD^ HEAD -- timing/cue.mjs
```

Start the authorized Desktop prerelease built at e378f0a62e6c639552a365493633e2ac91ccd86c in a separate terminal with the same SOURCE value. Use a fresh browser profile. The local server must see only this source checkout.

```sh
darkmatter --repo "$SOURCE" --read-only --no-open --port 39217
```

Then run the following commands. Use an empty output directory for each new production. The render script builds both negatives, records the local v5 interaction and conforms the master. Inspect the new plates for personal metadata before distributing any re-render. The diff crop depends on the recorded viewport and build.

```sh
bash render.sh
python check.py
python check.py "$O/darkmatter-v5.0.0.mp4"
```

For playback verification after staging the versioned assets, run `python media/twelve/player_test.py` from the site root. This starts a temporary loopback server and uses Chrome desktop and mobile emulation.

## What runs where

* AArch64 implements integer sample timing, the camera keyframes and NEON interpolation, assembly coordinates, timing displacement, rotation, flare, cut list, oscillator bank, envelopes, instrument and event tables, stereo feedback and final dynamics. The clock is 48 kHz, 800 samples per frame, 24,000 per beat and 96,000 per bar.
* The JavaScript build modules each import the same timing source. They pass the cue in samples to the camera and note assemblers. These are the actual two imports visible in the one-hop Matrix. The desktop view makes no assertion about assembly symbols or a verified effect.
* Objective-C dispatches Metal, supplies the integer clock and streams pixels or PCM. Metal performs projection, procedural solid intersections, pose geometry, optical material and depth evaluation, reflections, filament integration, sampling and tone mapping. The compiled binary also depends on the Metal source, system frameworks and captured plates.
* Python drives real browser input, conforms selected app states to the recorded pointer path, handles title and comparison graphics and crops the evidence. FFmpeg encodes the result. The pointer is drawn downstream from recorded coordinates because screenshots omit it. The capture is an edited sequence of app frames.
* Look at the brightening and audio onset in the two original takes before drawing a causal conclusion. The two takes use the same shader and fixed rendering parameters. The earlier flash at 180 and revised flash at 192 are measured independently of their logs. The original and revised comparison strikes are sequenced in the score over an identical pulse.

## Cut and score

| Seconds | Picture | Music |
| --- | --- | --- |
| 0–4 | Select timing and cross the bevel | Scattered ticks, glass D |
| 4–10 | Follow the two strands | A and E answer |
| 10–16 | Reverse to the engineer | Rounded kick and bass |
| 16–22 | Isolate the immediate neighbors and turn the crystal | Call and response |
| 22–30 | Seven depth sections line up with the timing column | Percussion locks to the grid |
| 30–36 | Source, changed line, camera and note | Withdrawal and solo strike |
| 36–40 | Two measured renders on the same beat grid | Strikes at 37 and 39.2 seconds |
| 40–48 | Inspect the cue, return it home and close | F resolves the question, final D decays |

The alignment control at frame 1452 uses the moving camera approximately 11.7 degrees off the final axis. The camera locks at 1512. The broken marks are fixed on world-space sections. The chosen dissolve holds the column through the transition into the actual Matrix.
