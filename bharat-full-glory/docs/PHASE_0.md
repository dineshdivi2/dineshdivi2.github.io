# Full Glory v11 visual baseline

The reference build is d6b3b54. The review covers desktop stills. It does not establish historical accuracy, movement quality or performance on a phone.

## Capture method

Use Chrome with WebGL 2, Three.js r170, a 1280 × 800 viewport at 1× and reduced motion. Load the prepared local GLBs for Today. Open each site with `?site=<id>&clean#<mode>`, wait for `window.hampiDebug.ready` and select the quick views from each site's app.json in order. Include shared views and those matching the active period. Allow the camera to settle and retain the chapter time for each festival view. Use the opening camera for Today.

| Site | Mode | Frames | What stands out |
| --- | --- | ---: | --- |
| Hampi | glory | 17 | The stepped tank reads well. The hall and waterworks sit apart on a nearly uniform landscape. A large post competes with the subject in the verandah view. |
| Hampi | festival | 18 | Light draws the eye between the arena and the dais. The regular spacing and repeated poses stand out in the lamp circuits. The east stair chamber loses detail in shadow. |
| Belur | glory | 15 | The east doorway and rear silhouette are strong. Repeated relief panels and dark bracket figures stand out at close range. The setting beyond the court feels sparse. |
| Both | today | 2 | The opening poses match the corresponding historical overviews. Scan edges limit the comparison. |

All 52 frames were distinct. The local gallery passed image decoding, enlargement, wraparound navigation and dismissal checks. Keep the renders outside Git.

## Next comparisons in requested order

1. **Phase 5 — setting and secondary structures.** Start with Hampi site, royal, hundred and pushkarni, then Belur site, gatewalk and pillar. Check how the ground meets each structure, how paths connect and what is visible beyond the walls. Keep inferred terrain distinct from scan measurements. Resolve the reported southern alignment discrepancy before moving Hampi structures.
2. **Phase 4 — people and animals.** Compare horses, elephants, offering, lamps and pilgrims at eye level. Inspect hands, contact with the ground, clothing and pose repetition.
3. **Phase 3 — Hampi architecture.** Compare the west stair, south relief, pavilion and elephant supports with their cited references.
4. **Phase 1 — materials and light.** Match the daytime and festival viewpoints. Recover shadow detail while preserving local lamp contrast.
5. **Phase 2 — Belur architecture and sculpture.** Compare the doorway, paired screens, bracket figures and rear tower with the archival references.

## Checks

Ran all 13 tools/check_*.mjs suites with Node 24 and local Three.js r170. Ten passed directly. In a separate LF export, check_court passed with the original SVG line endings. For check_door and check_motion the temporary harness used file URLs for Windows module paths and the local Python executable for the doorway image. All three passed on retry. No assertions or renderer files changed.
