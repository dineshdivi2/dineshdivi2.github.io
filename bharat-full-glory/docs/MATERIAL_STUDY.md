# Belur and Hampi · Period material study

## Reusable production prompt

Continue the existing Full Glory reconstructions in the repository. Work like a conservation architect and a 3D environment artist. Begin with a matched camera and a dated source for the feature. Reconstruct a maintained, inhabited place at the chosen date. Identify visible fabric, textual evidence, later photographs and your own design decisions separately.

**Belur, circa 1870.** Work from the 1919 survey, inscriptions and earlier photographs. Establish the east doorway silhouette and the depth of the stepped jambs first. Preserve the hierarchy of the figures, pierced openings and undercuts. Give the soapstone a fine, subdued mineral grain. Let moisture and dust follow exposure, shelter and gravity. Let wear follow contact. Keep timber grain aligned with the boards. Treat specific colours, age of the wood and metal finishes as hypotheses.

**Hampi, circa 1520–22.** Use the surviving platform and Paes's account to distinguish permanent stonework from temporary festival architecture. Show warm dressed granite, layered grey-green schist where justified, discreet tool marks and continuous worked treads. Keep the later facing phase uncertain. Avoid projecting present ruin damage, pervasive moss or centuries of neglect onto an active court. Check the materials under morning sun and torchlight.

**Build and verify.** Use headless Blender for high-resolution relief and asset preparation. Keep silhouettes and deep openings in geometry. Bake shallow ornament and surface response at a consistent physical scale. Preserve Three.js navigation, evidence IDs, the unaltered scans and a useful fallback. Compare identical cameras before and after, inspect a grazing angle and disclose every unresolved attribution. A plausible render alone cannot date a feature.

## Phase 1 · daylight, firelight and surface response

This pass uses the evidence above and the [Hampi material register](../sites/mahanavami-dibba/docs/MATERIALS.md). Paes distinguishes materials and occasions. His account cannot calibrate the colour of a particular hanging or establish which building carried a gilded finish. The Belur survey postdates the 1870 setting. The finishes below are artistic interpretations. No evidence tier or source quotation changes.

**Hampi.** Grain and tool marks distinguish the warmer granite from the layered west facing. The later facing remains uncertain for 1520. The tread polish follows the four-metre flight across the joints in its slabs. Surface dust is concentrated at wall feet. The lime, oil on the boards, wear through the gilding, brass tarnish, cotton interlace and satin highlights represent a maintained court. Neither timber species nor pigment strength is known.

**Belur.** The door study derives dust on upward turns, high-point polish and shaded recesses from the existing relief depth. A contact zone at hand height and a damp band at grade are design choices. The street roofs use fired clay, with overlaps along the slope and individual firing variation. Their profile, 28 cm roll spacing, 34.5 cm course pitch, colour, timber age and street layout are illustrative. This treatment applies to the street roofs. The temple remains stone.

**Lighting.** Neutral tone mapping applies to the restorations. Today retains its original renderer settings and unlit photographs. The sun bearing for the east entrance, sky colour, exposure and all roughness values are uncalibrated. The existing shelter volume attenuates sky light and gives shaded soffits an indirect return. Desktop contact shading uses the existing 12 samples over a shorter 62 cm radius. The default coarse-pointer path omits that pass. The festival uses six real lights at most. Flame heat, 70 smoke points and the optional synthetic fire sound illustrate a possible atmosphere.

**Water and distance.** The three basins use two moving samples of the same ripple texture. A rough sky reflection varies with angle and distance to the bank. The edge is estimated from rectangular bounds, including at the irregular Belur cistern. Water is opaque. The effect does not trace buildings or simulate hydraulic flow. The aqueduct surface stays static. The soil and vegetation tints, air clarity and distant transition from the flat apron to the regional terrain are proposals.

### Matched camera checks

Local Edge, WebGL2, 1024 × 640, reduced motion and `fx=0`. The baseline is commit `4900262`. Calls and triangles are the renderer counters for a settled frame, including the visible scene. Compare the same view and period because the geometry changes with distance.

| View | Draw calls before / after | Triangles before / after |
| --- | ---: | ---: |
| Hampi west stair | 145 / 145 | 628,304 / 628,304 |
| Hampi offering | 108 / 108 | 527,331 / 527,331 |
| Hampi stepped tank | 46 / 46 | 253,423 / 253,423 |
| Belur east doors | 106 / 106 | 1,002,972 / 1,002,972 |
| Belur cistern | 41 / 41 | 298,514 / 298,514 |
| Hampi festival lamps | 192 / 193 | 666,200 / 666,200 |

The restoration texture estimate follows `src/app/profile.js`. Hampi stayed at 67,653,824 bytes. Belur fell from 62,291,968 to 61,592,917 bytes as the cistern stopped binding two maps. These are RGBA8 equivalents including mipmaps and the shelter volume. They exclude driver overhead, cached source buffers, environment maps and framebuffers. The shadow maps stay at 2048 for coarse pointers and 4096 otherwise. Smoke adds one point draw in the measured festival views. These observations do not establish frame times on a phone.

To repeat, select the named quick views under the same settings. The oblique door camera is given below. For the sheltered aisle use `?site=belur-chennakeshava&cam=24.3,2.21,17.42,37.7,2.06,17.2&fx=0#glory`. For the street roofs use `?site=belur-chennakeshava&cam=108,10.1,1,99,2.7,11&fx=0#glory`. An additional check with desktop occlusion on compared the Hampi tank at animation times 0 and 4.8 seconds.

## Earlier doorway study

| Previous east entrance | Updated east entrance |
| --- | --- |
| ![Previous entrance](studies/belur-before.webp) | ![Carved entrance](../sites/belur-chennakeshava/doors.webp) |

Both views use the same 940 × 780 framing with effects off. The numbered screen reliefs at the edges remain schematic.

| East doorway at an angle | West stair at Hampi |
| --- | --- |
| ![Oblique doorway](studies/belur-angle.webp) | ![Hampi west stair](../sites/mahanavami-dibba/west.webp) |

### Evidence and decisions

- [Narasimhachar, 1919, entrance description and Plate VII](https://upload.wikimedia.org/wikipedia/commons/a/af/The_Kesava_Temple_At_Belur_Vol._1.pdf#page=35) and [the transcription](../sites/belur-chennakeshava/sources/narasimhachar-1919-excerpt.txt#L77-L83) identify Manmatha and Rati, Garuda, Narasimha and flanking makaras. The [discussion of Belur 72](../sites/belur-chennakeshava/sources/narasimhachar-1919-excerpt.txt#L357-L365) distinguishes the frames and screens from the founding phase. This later record does not settle their appearance in 1870.
- The jamb figures, scrolls, flower count, transverse figure, metal studs, rings, timber panels, hue, dust and polish are designed. The relief is a simplified frontal study. Reverse surfaces, the freestanding crest and deep undercuts remain unresolved. The adjacent sculptures need separate modelling.
- [Hampi evidence](../sites/mahanavami-dibba/evidence.json) associates the darker facing with a later phase of the west side. Extending it to the stair for 1520 is tentative. The schist and granite have separate grain, joint and roughness treatments. Each tread uses an unjointed material. There is no claim that the steps were all monolithic.

### Reproduction

Run from the repository root with Blender 4.3, NumPy and Pillow with WebP support in its Python environment.

```sh
blender -b -t 4 --python-exit-code 1 -P tools/belur_bay.py
node tools/check_evidence.mjs
node tools/check_scenes.mjs /absolute/path/to/three.module.js
```

The [Blender source](../tools/belur_bay.py) assembles 140,496 procedural faces and casts orthographic rays. The [832 × 1296 lossless depth map](../sites/belur-chennakeshava/east-relief.webp) encodes millimetres of model depth. These dimensions describe the artwork. They are not measured archaeological depths. The [viewer](../sites/belur-chennakeshava/restoration/bay.js) smooths the displacement, scales it to 80% and projects the Garuda block by up to 82 mm and derives object-space normals, ambient occlusion, colour and roughness. The front surface adds 57,120 triangles before subtracting the replaced portal. The jamb returns and projecting courses add another 252 triangles. The original procedural version remains available if the bake cannot load. A browser without WebGL can use the still views and source cards.

Open the viewer with `?site=belur-chennakeshava&view=doors#glory` or `?site=mahanavami-dibba&view=west#glory`. For the oblique view use `?site=belur-chennakeshava&cam=25.1,3.15,4.3,20,3.85,1.2&fx=0#glory`.

## Close viewing

Inspect the doorway from the side as well as head on. The inner stone profile turns back under the beads, with mitred corners under the lintel. The 1919 survey identifies a projecting panel. Its dimensions and the mouldings here are interpretive. The main relief still uses a height field, so free-standing figures and hidden surfaces remain outside this study.

The stone shader treats dressed granite, layered schist and soapstone separately. Fine crystals, bedding and mineral threads fade as they become too small to resolve. These are visual studies of the materials. Their grain scale, roughness, exposure and colour have no calibrated historical reference. The portal keeps its own baked material.

The revised Hampi supports use 8,574 triangles per near carving and 874 per distant carving, including gilding. At normal zoom the detailed mesh enters within 9.5 model metres and remains until the camera moves beyond 11 metres. Each pillar changes independently. Both batches together submit up to four draws for the carvings. The distance thresholds are tuning choices. Physical Android timing remains to be measured.

## Craft follow-up after `f27867f`

The horse and elephant musculature and markings, the sculpted Belur bracket faces, the timber knee joints and market counter goods, the court fill light, the cloud and planting layout, and the festival lamp proxies are conjectural. They illustrate one possible appearance for these places and their inhabitants. The existing evidence classifications and source quotations still apply.

## Living districts and light

Hampi's dry skyline and Belur's more humid outlook use separate cloud density and atmospheric colour settings. The Hampi festival uses emissive window openings in the illustrative districts. The reconstruction still caps active festival lamps at six real lights. In Belur's front hall, the stone shader reduces overhead fill and approximates reflected light from paving outside the openings. Soapstone polish, atmospheric conditions, the timing and placement of distant lights and the strength of these reflections are artistic choices.
