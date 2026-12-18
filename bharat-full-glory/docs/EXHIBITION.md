# Hampi and Belur • Exhibition notes

## Looking closely

Select **Play tour** to follow the stops in the active period. For a comparison, start at the whole site and drag the divider across the monument. The camera is shared. A discrepancy can reflect scan gaps or alignment error as well as historical change. At close range, a reconstructed object may have no surviving counterpart in the scan.

Hampi has 24 distinct views. Eight are shared, six are specific to morning and ten follow the night ceremony. That gives **14 morning stops and 18 festival stops**. Belur has **13 reconstruction stops**. Views greys out stops unavailable in the active period.

Choose a festival chapter manually to pause at its opening. **Play tour** follows the festival clock through the timed chapters. For example, the three lamp circuits start at 76, 112 and 148 seconds. Scrubbing takes control away from the tour. Resume from a point within a timed chapter to continue without replaying its opening.

Each view’s caption links to a record through its source key in `app.json`. Tap an object to inspect its own record. A detail can carry a different confidence rating from its surroundings. Exact gestures, lighting, ambient sounds, plantings and distant contours are interpretations.

## Walking

Drag to look around. Use the touch stick, arrow keys or WASD to move. Hold Shift for a faster pace. Starting near the ground preserves your position and direction where possible. From above, Walk tries a point near the subject. If there is no usable ground, choose another view or reset.

The eye is 1.6 m above the walking surface. The viewer samples the path at intervals of at most 14 cm. Missing ground, steps or drops over 50 cm and designated obstacles can block movement. Today follows the scan, including its gaps. Historical views use selected floor and obstacle meshes. People and animals allow passage. Thin barriers can escape these checks. Switching between Today and a reconstruction exits Walk.

## Comparing details

In historical Belur, choose the gate tower, lamp pillar, rear view or main tower and select **View period photograph**. The gate and pillar use Linnaeus Tripe’s photographs from about 1855 and 1854 respectively. The two tower views share the rear photograph from about 1870 (KITLV 92157). Each photograph sits beside a fixed render. Compare the outlines and projecting courses by eye. The images have no calibrated registration.

| Hampi · west landing | Belur · east entrance |
| --- | --- |
| ![Riders and dancers](../sites/mahanavami-dibba/frieze.webp) | ![Door surround and leaves](../sites/belur-chennakeshava/doors.webp) |

The carved procession reuses poses and profiles from the Blender figures. The [relief inventory](HAMPI_RELIEFS.md) assigns separate sequences to the stair cheeks, tier bands and east chamber. The south stair study follows selected subjects in a surviving carving. Select the carved procession to see why the design is marked artistic. No panel-by-panel alignment with an archaeological survey is implied. The screen and doorway sources are listed in [the source register](SOURCE_NOTES.md). The wooden petals, handle bosses and surface wear are designed. The rear camera approximates a historical photograph, without photogrammetric calibration.

## Rebuild the Hampi relief

Run from the repository root with Three r170, Blender and ImageMagick. Supply the path to three.module.js as THREE_MODULE. The intermediate triangles use little-endian float32 coordinates. The grayscale image encodes elevation. The renderer generates its normal, colour and roughness maps and displaces both stair cheeks. Without the image the viewer uses simpler drawn profiles.

```sh
node tools/procession.mjs "$THREE_MODULE" /tmp/court.f32
blender -b -t 4 --python-exit-code 1 -P tools/procession.py -- /tmp/court.f32 /tmp/strip.pgm
convert /tmp/strip.pgm -blur 0x0.68 -define webp:lossless=true sites/mahanavami-dibba/procession.webp
node tools/check_evidence.mjs
node tools/check_scenes.mjs "$THREE_MODULE"
```

## Runtime and remaining limits

The festival uses a six-second approach from 199 to 205 seconds. The feet and ankle rings follow the same phase offsets. The animals share a stride and the riders use simplified seated poses. The court still uses cuts between some groups. Belur’s prayer pose rotates above the waist. Reduced motion holds the clock unless playback is requested.

The guide loads without Three or the GLB. Historical 3D starts independently of the scan. The selected site’s scan starts downloading in parallel with the reconstruction. Today and Compare share the same request and can retry if it fails. A slow phone can reduce render resolution after sustained slow frames. The resolution recovers in steps. Software rendering checks interactions but cannot establish a physical phone’s frame rate or thermal limits. Full historical review, terrain survey and device sign-off remain open.

## Elephant pillars

Open `?site=mahanavami-dibba&view=pillar#glory` to inspect a column. Paes attests the elephant motif. The carved timber, profile, folds, painted surface, jewellery and repeated placement are interpretive. The relief shares the same instance transforms as the hall columns. Rebuild both detail levels from the repository root with `blender -b -t 4 --python-exit-code 1 -P tools/elephant_pillar.py`. The generator bakes occlusion and packs the positions, pigment indices and local shading into two JavaScript modules.

Run `node tools/check_surfaces.mjs /path/to/three.module.js` with Three r170 to check for large overlapping, upward-facing triangles at matching elevations. The test includes opaque instances, both daytime scenes and a Hampi festival sample. Use `--self-test` for synthetic checks or `--all` to inspect smaller candidates above 0.05 m². Candidates within 1 mm require visual review. Overlaps above 0.5 m² fail the check. It cannot detect every small seam, depth precision issue or scan artefact.

## Reading the evidence

Open **How we know** on a supported evidence card for the basis of individual features. The same breakdown appears in the field guide. When a detail shows information about its parent, the heading names the parent. Each optional `properties` entry requires a unique label, value, basis and short source reference. The validator checks the structure. Human review must establish whether the cited evidence supports the claim.

- **Observed** records a visible feature in a scan or image.
- **Documented** reports a written source.
- **Inferred** connects evidence to a proposed interpretation.
- **Design choice** identifies an authored feature of the model.
- **Disputed** flags competing interpretations.

For the lost tower see the [Belur photograph measurements](BELUR_FIT.md). These image coordinates do not settle its height or camera pose.

## Checking the close views

Use Three r170 with Node and Python 3 with Pillow. From the project root, point THREE_MODULE at an absolute path to three.module.js.

```sh
node tools/check_scenes.mjs "$THREE_MODULE"
node tools/check_reliefs.mjs "$THREE_MODULE"
node tools/check_door.mjs "$THREE_MODULE"
node tools/check_surfaces.mjs "$THREE_MODULE" --self-test
node tools/check_surfaces.mjs "$THREE_MODULE" --all
```

The scene test checks that all 43 pillar carvings remain present exactly once, with matching gilt and painted transforms while approaching and leaving the hall. The relief test uses a synthetic depth atlas by default. For the real bake, pass a second path to raw RGBA pixels decoded from procession.webp (1536 × 192, 8 bits per channel). The door test decodes east-relief.webp directly, checks the turned-back jamb geometry and verifies that the central panel projects from the lintel.

At Hampi, compare the west stair, roof parapet and gateway returns at a low angle. At Belur, inspect the side of the east door and the projecting miniature roofs from the rear. Horizontal face checks cannot detect all shimmer, inadequate shadow resolution or a missing joint. The western stair and entrance finishes are model interpretations. See the [material study](MATERIAL_STUDY.md).

## Interpreting a visit

The violet **Mixed** label identifies a sourced feature with an inferred, disputed or designed property. It is derived from the property records. The historic description and model decisions can then be read separately. The unaltered source register retains its original three confidence categories. Shared meshes may represent several details. Inspect a detail for its individual record.

The scenery beyond each monument is an illustrative setting. Ridge shapes, trees and rocky outcrops are generated, without a surveyed horizon. The figures at Belur illustrate scale and use of the courtyard. Garments and gestures are artistic choices.

Run `node tools/check_motion.mjs "$THREE_MODULE"` from the project root to sample hoof height, planted feet during the lamp procession and rider poses after scrubbing. The test measures contact in the model. It cannot verify historical choreography or realistic anatomy.

## Hampi studies and verification

Open a platform or hall evidence card to inspect the [scan sections](HAMPI_REGISTRATION.md), [court hypotheses](HAMPI_COURT.md) and [construction section](HAMPI_SECTION.svg). The southern relief is a 3D-only stop. The evidence panel distinguishes the selected reading and alternatives. The roof and siting remain provisional.

The [five fixed cameras and benchmark](PROFILING.md) capture local measurements only. Run the picking, section, court and profile checks with Three r170. To reproduce the measured offsets supply the aligned drone model as described in the registration notes.
