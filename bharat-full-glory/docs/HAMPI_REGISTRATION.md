# Mahanavami Dibba • platform and approaches

[Plan and four sections](HAMPI_REGISTRATION.svg) · [Layout](../sites/mahanavami-dibba/restoration/layout.js) · [Approaches](../sites/mahanavami-dibba/restoration/platform.js)

![Model outlines and sampled scan sections](HAMPI_REGISTRATION.svg)

## How well does the model fit?

The west face is the closest match. The lower east and south faces sit considerably farther out than the first descent in the scan. A uniform scale or height correction would degrade other matches. Keep the simplified geometry provisional until a measured section distinguishes missing facing, sloped or damaged stone and scan smoothing.

Each row below gives median horizontal offsets in metres at the four course midpoints. Negative means the scan crosses the chosen height closer to the platform centre. Ground is a separate absolute elevation relative to the summit. Brackets give the sampled ground's middle half.

| Face | Upper | Middle | Lower | Base | Ground |
| --- | ---: | ---: | ---: | ---: | ---: |
| North | −0.20 | −0.57 | −0.33 | +0.33 | −7.49 [−7.58, −7.35] |
| East | −0.37 | −0.77 | −1.52 | +0.42 | −7.58 [−7.71, −7.29] |
| South | −0.24 | −1.27 | −2.06 | −0.45 | −9.45 [−9.70, −8.38] |
| West | −0.05 | +0.18 | +0.18 | −0.18 | −7.66 [−8.13, −7.58] |

The court at −7.60 m is within 12 cm of the north, east and west medians. The older −7.88 m estimate in [site.json](../sites/mahanavami-dibba/site.json) sits 28 cm lower. Neither flat plane follows the present southern slope. The reconstructed south approach starts about 1.85 m above the surrounding southern median. This difference describes the sampled strips, not a height correction for an individual step.

## Period decisions and walk checks

The [ASI Hampi Circle booklet, Royal Enclosure, structure 1](https://www.asihampicircle.in/wp-content/uploads/2025/06/Royal-Enclosure-Booklet.pdf#page=3) supports three architectural stages and differentiated stair access. The construction dates of the individual flights remain unresolved. The four model intervals represent three stages above a base course, not four historical phases. The base extends from −7.60 to −6.30 m, first stage to −4.80 m, second to −2.20 m and third to 0 m.

| Route retained in the c. 1520 interpretation | Model decision | Maximum change between tested floor samples |
| --- | --- | ---: |
| West | Central ascent between landing blocks to summit. Dark stone on stairs and lower west facing is a later treatment of uncertain date. | 0.200 m |
| East, both flights | Through the shared relief chamber to summit. Exact run, spacing and chamber are designed. | 0.195 m |
| South | Stop at first stage. The next stage blocks a straight continuation. Court level and riser count are model choices. | 0.187 m |

The first east descent test struck the chamber roof instead of the floor at X 27.4. The roof edge now ends beyond the first riser. Test routes in both directions use the viewer's surface and obstacle lists, a 3.5 m ray origin above the last floor, 0.5 m maximum step and sampling at most 0.10 m apart. These are centreline geometry checks. They do not validate every lateral move, head collision, touch input or the historic accessibility of a flight.

## West stair at eye level

In the morning view choose **Climb the west stair**. The 27-second route begins at the south landing of the west flight. It passes between the newels, climbs 38 risers on the existing axis, crosses the summit paving and takes the three shorter deck steps to the south of the offering. From inside the first bay the visitor looks back towards the gate. Drag to take control. Reduced motion goes directly to the final view.

The route illustrates access in plan A. Plan B still leaves the House of Victory unlocated. The relief order, tread joints and return caps are design choices. No new registration adjustment was applied to the east and south offsets above.

The registration check reads the actual camera stops, tests the path both ways against the viewer surfaces and obstacles, and compares its smoothed eye line to 1.60 m above each sampled floor. The allowance of 26 cm accommodates the discrete treads. The largest floor change was 20.9 cm at the deck transition. Moving people are outside the collision model.

## Phase 3 geometry

With Three r170, `tools/check_crowd.mjs` counts visible restoration geometry before frustum culling, multiplied by instance count. The Node fallback measures 436,834 triangles from the distant morning view and 636,448 near the horses. At festival second 116 the corresponding counts are 454,940 and 663,869. Compared with the [previous check](COURT_LIFE.md), both distant views save 39,406 triangles. The morning horse line now crosses a different detail threshold near the camera.

With the decoded relief atlas, the morning route sampled at its camera stops ranged from 581,999 to 679,555 triangles. The 120,000 target is still exceeded. These counts exclude the scan and do not predict phone frame rates.

## Reproduce

Run with Node and Three r170 from the repository root after preparing the model.

```sh
node tools/register_hampi.mjs /absolute/path/to/three.module.js assets/models/mahanavami-dibba.glb docs/HAMPI_REGISTRATION.svg
```

Omit the final argument for a read-only check. Output per distribution is count, lower quartile, median and upper quartile, using nearest sorted samples. The tool applies the prepared GLB root transform directly. North is −Z. For each face it casts vertical rays every 5 cm along 26 lines, at transverse coordinates ±9 through ±15 m at 0.5 m intervals to avoid central stairs. It takes the uppermost triangle hit, interpolates the first outward descent across each midpoint and compares against the masonry core without decorative projections. Ground uses nine samples per line, 5 to 9 m beyond the nominal summit edge. East base offsets span −2.24 to +0.51 m between quartiles, so a single offset there is especially unreliable.

The drone reconstruction also informed the model. This is an internal registration check and supplies no independent survey validation. The frame's approximate 5% scale check is not a precision guarantee. The scans do not identify summit sockets securely. A georeferenced archaeological plan and individual footing survey remain outstanding.

Derived from Perspectiv's [Mahanavami Dibba drone scan](https://zenodo.org/records/10230417), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), aligned, sampled and projected here. The current local prepared GLB used for the route check has SHA-256 `cdfce7bd03a7624a30229b72cf37dd7d3a7095f617b648d50aad7adb50ca6e40`. It reproduces the listed median offsets. The reason its checksum differs from the earlier file is unknown. Earlier prepared GLB SHA-256 `386f8e68c772337cd5a66c52be50fc0841abd6e2af972f312b7bb44ef3c06518`.
