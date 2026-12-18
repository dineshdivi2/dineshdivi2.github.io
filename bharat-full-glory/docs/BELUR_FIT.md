# Belur · Measuring the lost tower in KITLV 92157

The photograph supplies **40 visible edge positions on 25 horizontal lines**. At the outer crown eaves the projected span is about 448 pixels, or 66% of the span at row 720. The visible left edge continues to widen below this reference. A projecting feature interrupts the right outline, so the lower ten rows deliberately have no right sample. Mirroring the left edge would turn an assumption about symmetry into an observation.

We used these image coordinates for a provisional silhouette fit. Independent camera registration is still outstanding. The camera, physical dimensions, orientation of the star points and form of the hidden faces remain open. Keep the current [tower parameters](../sites/belur-chennakeshava/restoration/layout.js) provisional. The [source notes](SOURCE_NOTES.md) explain why identifying the building is itself an inference.

## Repeat the measurements

Run from the repository root with Python 3 and Pillow. These tools are only for offline analysis. The viewer has no extra runtime dependency.

```sh
python tools/belur_fit.py --overlay /tmp/belur.svg > /tmp/belur.json
```

Open the SVG locally. Cyan dots mark the edge picks and the horizontal cyan strokes show their sensitivity to the choices below. The file embeds the [source photograph](../sites/belur-chennakeshava/sources/tower-c1870-kitlv-92157.jpg) for inspection. Keep the overlay local pending a rights check. The script verifies the JPEG by SHA-256 before measuring it.

Image coordinates count pixels from the top left, starting at zero. The table gives representative rows from the 1920 × 2231 image. Brackets show the observed minimum and maximum edge picks.

| Image row | Left x | Right x | Width / reference width |
|---:|---:|---:|---:|
| 200 | 936 [935–937] | 994 [993–995] | 0.086 |
| 240 | 875 [867–882] | 1047 [1037–1066] | 0.254 |
| 370 | 747 [746–749] | 1195 [1194–1195] | 0.662 |
| 480 | 709 [709–710] | 1215 [1215–1215] | 0.747 |
| 600 | 669 [668–671] | 1250 [1249–1255] | 0.858 |
| 720 | 622 [620–623] | 1299 [1297–1302] | 1.000 |
| 920 | 556 [555–557] | — | — |
| 1120 | 492 [490–493] | — | — |

The JSON retains each edge separately. Its dimensionless coordinates use the midpoint and span of the last unobstructed pair as the origin and unit. For this image, `u = (x − 960.5) / 677` and `v = (720 − y) / 677`. The reference line is partway up the body. **Do not substitute these projected widths for radii in the 3D builder.**

## How reliable are the picks?

Each manually selected window crosses from sky to structure. The tool averages five vertical pixels, then detects the first value below a brightness threshold. The background is darker on the right. The left threshold is 195 and the right is 185 on an 8-bit grayscale image. Each is varied by ±5 at rows offset by −2, 0 and +2 pixels. The median of nine detections gives the pick.

The range describes sensitivity to those settings only. It excludes camera uncertainty, print distortion and possible misidentification. A zero range still permits systematic error. The faint cap at row 240 varies by 29 pixels on the right and deserves less weight than the clearly separated eave at row 370. Check the overlay before reusing any point.

## Provisional fit of the lost tower

The [photograph](https://commons.wikimedia.org/wiki/File:KITLV_92157_-_Unknown_-_Chennakeshava_temple_at_Belur_in_India_-_Around_1870.tif) shows a narrow top ornament, a rounded pot, a folded cap and successive bands of projecting roofs. The earlier model spread too far into the sky on both sides. Its shallow cap also reached the finial too early. In [the revised mesh](../sites/belur-chennakeshava/restoration/tower.js), the 6.35 m layout radius now reaches the outer ledge and the plaster core is recessed. The five rows occupy three quarters of the provisional 13.85 m rise. We lowered the crown, folded its skirts at the recessed corners and separated the width of the pot from the height of the finial. We left the smaller Somanayaki tower unchanged.

Run the check with Node and the same Three r170 module as the viewer. The verbose rows show signed horizontal offsets for the central trial.

```sh
node tools/check_tower.mjs /absolute/path/to/three.module.js --verbose
```

The check intersects each sampled row with projected triangle edges, including every instanced roof. At each range it solves for pitch and focal length assuming a 1.6 m eye height, a principal point near the frame centre (965, 1115.5), the finial tip at row 138 and the front lip at row 1260. The latter two rows are approximate visual anchors. The nominal camera faces a projecting axis. The trial ranges explore perspective sensitivity and need not be physically accessible positions in the historical court.

In the central cluster the vertical spacing of projecting eaves decreases toward the crown. We model five courses with boundaries at 0, 22.16, 43.24, 63.24, 82.16 and 100 percent of the body height. This allows both perspective and the diminishing courses to contribute to the appearance. The diagonal rolls now return into the next bead continuously. We also reduced projection depth higher up, gave the drum a projecting lip, drew in the middle of the cap and broadened the finial pot. Course fractions, bead counts, hidden faces, finish and the form of the drum remain artistic choices.

| Assumed range | Azimuth | Mean (8b41b37), px | Mean (3edde45), px | Current mean, px | Current maximum, px |
|---:|---:|---:|---:|---:|---:|
| 65 m | 0° | 51.50 | 9.81 | 6.41 | 21.62 |
| 80 m | 0° | 44.68 | 8.45 | 6.09 | 18.53 |
| 100 m | 0° | 38.55 | 9.03 | 7.48 | 18.37 |
| 80 m | −4° | 44.69 | 8.70 | 6.55 | 24.34 |
| 80 m | +4° | 44.49 | 7.95 | 6.81 | 18.23 |

All columns use absolute horizontal offsets, identical cameras and the same 40 picks. The largest discrepancy at 80 m and 0° remains at the left edge of the cap, row 320. The main tower rose from 42,996 to 44,288 instanced triangles across four mesh batches. The test thresholds guard against regression in this fit. The very same photograph guided the adjustments, so these are **in-sample errors**. They cannot establish the tower’s historical height, the camera location, the profile of the hidden sides or the identification of the building.

## Test an independently registered model against the photograph

1. Estimate the camera from surviving features independent of the tower, such as verified corners of the shrine and returns of the stone cornice. Record the landmarks, pose, intrinsics and residuals on withheld landmarks. Check the historical construction phase of each correspondence.
2. Render only the proposed tower in that fixed camera at **1920 × 2231**, with white foreground on black, as an 8-bit grayscale PNG. Preserve the full photograph frame without cropping, translating or resizing the result.
3. Run the comparison.

```sh
python tools/belur_fit.py --mask /tmp/tower.png --overlay /tmp/comparison.svg > /tmp/comparison.json
```

Red rings show the candidate edges. Positive `dx_px` means the render is farther right than the photograph. Matching signs on both sides can indicate lateral misregistration. Opposite signs can indicate a width mismatch. An empty sampled row stops the run to prevent missing regions from improving the score. The summary weights each visible point equally. Inspect individual offsets alongside their sensitivity ranges.

Validate the result against a second exposure before revising historical claims. The [British Library Dixon catalogue entry](https://searcharchives.bl.uk/catalog/041-003129359) describes an east view with the tower. A second print of that same exposure would add no independent viewpoint.

The comparator was checked with synthetic masks reconstructed from the measured rows at shifts of 0, +15 and −12 pixels. The respective mean absolute errors were 0, 15 and 12 pixels. These tests verify coordinate handling. No matched-camera residual for the current 3D model has been established.
