# Court materials and figures

The two earlier study frames below use the same morning offering camera. The costumes, faces, surface colours, grain and folds are visual interpretations. The evidence cards describe the underlying historical claims. The recorded present-day meshes are unchanged.

| Previous | Revised |
| --- | --- |
| ![Offering before](studies/offering-before.webp) | ![Offering now](../sites/mahanavami-dibba/offering.webp) |

From the repository root, regenerate the shared meshes with `blender -b -t 4 --python-exit-code 1 -P tools/court_life.py`. Blender joins the principal volumes and simplifies them for the viewer. The browser expands the baked data and reuses meshes, adds costume and tack, and keeps moving horse legs separate. The elephant gait uses weighted leg deformation during the final approach. See [the exhibition notes](EXHIBITION.md). Small figures and reliefs still use simplified geometry.

## Phase 4 review

The morning verandah has 16 seated captains. The new captain view shows the folded legs and a bordered shoulder cloth up close. The rose bearer supports the basket with both hands. Seven imagined visitors gather under the outer porticoes. Belur has 22 visitors, including a bowing pair, four stationary mid-stride poses and flower bearers. Their activities and costumes are interpretations. See the two evidence registers for the limits of each claim.

Hampi keeps the 214-second festival. One rider travels with the horse ranks. The led state horse remains unmounted. Four elephants have independent ear, trunk, tail and leg phases. Reins and cloth are approximated, with no contact solver for loose fabric. The change from circuits to ranks is a staged cut. The Blender generator bakes the shared animal volumes and simplified portraits. The close human face and torso still use anatomy.js.

## Geometry measurements

Run `node tools/check_crowd.mjs` with Three.js r170 or pass its module file URL as the first argument. The test counts visible triangles multiplied by instance count before frustum culling, using the Node restoration builders and their fallback assets. It excludes the scan, sky, shadows and postprocessing. At 45 degrees the camera selects full, intermediate and distant geometry by nearest instance in each batch, with hysteresis. The variants share animated vertex buffers. The test returns to the far camera and checks that the original count is restored.

| Mode | Far figures | Near figures | Far scene | Near scene |
| --- | ---: | ---: | ---: | ---: |
| Hampi morning | 102,640 | 285,736 | 476,240 | 659,336 |
| Hampi festival at 116 s | 105,432 | 314,361 | 494,346 | 703,275 |
| Belur | 5,413 | 25,522 | 932,135 | 952,244 |

The 120,000-triangle whole-site target remains unmet even without figures. These figures are geometry counts, not device frame rates. A physical phone test and independent review of costume and anatomy remain open.

Use the glory period with the horses, elephants and offering views at Hampi and pilgrims at Belur. Inspect the cloth, skin, wood and stone in daylight, then switch to Hampi festival night to check reflections and shadow detail. The still guide uses captures of the same scenes. Its lighting and poses are fixed.
