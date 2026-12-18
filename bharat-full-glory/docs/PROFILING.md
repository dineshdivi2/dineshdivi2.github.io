# Repeatable views and phone measurements

Use these paths on the hosted viewer. Each preset uses the same camera for a site's surviving and restored views. The coordinates are model metres in the site's local frame. The night shot freezes both the procession clock and the flicker clock.

| View | Path | Camera → target | Seconds |
|---|---|---|---:|
| Hampi today | `/?site=mahanavami-dibba&profile=1#today` | −54,21,35 → −5,−1,0 | 0 |
| Hampi morning | `/?site=mahanavami-dibba&profile=1#glory` | −54,21,35 → −5,−1,0 | 8 |
| Hampi lamps | `/?site=mahanavami-dibba&profile=1#festival` | −54,21,35 → −5,−1,0 | 116 |
| Belur today | `/?site=belur-chennakeshava&profile=1#today` | −51,22,−29 → −5,7,1 | 0 |
| Belur c. 1870 | `/?site=belur-chennakeshava&profile=1#glory` | −51,22,−29 → −5,7,1 | 3 |

## Recording a baseline

Use the same viewport and orientation on every run. Add `&time=148` before the hash to freeze a different instant. Add `&fx=0` to compare direct rendering across devices. Capture after the background scan and shader warm-up have settled. Tap **Save PNG**, then **Save JSON**. The still excludes controls. JSON records its camera projection, actual pixel ratio and buffer size, version, lighting, requested post-processing and animation time. Pixel-identical results across GPUs are not assumed. **Exit** reopens the ordinary tour. The field guide cannot measure WebGL.

## Measuring a walk

On a named physical phone, note the model, browser version, orientation, battery state and cache state separately. Leave the page visible. Tap **Run 70 s** on each historical view. The first ten seconds warm up the renderer. Three repeated 20-second camera passes follow at eye height along the west approach, festival arena or southern court. These are performance test paths. They bypass manual walk collision checks. The festival advances from 94 to 154 seconds during recording, so crowd and lighting cost can differ between passes. Resizing, changing tabs or losing the context aborts a run.

**Save JSON** records uncapped intervals between frame completions on the main thread, draw calls and triangles accumulated across renderer passes, resolution changes and texture counts. It includes warm-up, each pass and combined statistics. The frame straddling warm-up is excluded. First frame time measures navigation to the first submitted draw. It does not include later background scan preparation or confirm GPU presentation. Estimated bytes count unique known texture objects as RGBA8, with a mip allowance. Compressed maps, shared allocations, render targets and driver overhead can change real GPU usage.

Use the roadmap targets of at least 30 FPS and p95 below 50 ms as initial review gates. Compare the last pass to the first alongside pixel ratio and texture count. Test the nearest, middle and distant detail thresholds on a real phone before setting triangle budgets. No device measurement or saved baseline image is implied by the presence of this tool. All downloads are local. The profiler sends no results.

Run `node tools/check_profile.mjs /absolute/path/to/three.module.js` with Three r170 to check mode coverage, repeatable routes, JSON and synthetic timing arithmetic.
