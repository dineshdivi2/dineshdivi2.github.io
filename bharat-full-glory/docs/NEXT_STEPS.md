# Full Glory · Work remaining after v12

[Open the exhibition](https://full-glory-hampi-belur.dineshdivi377.chatgpt.site) · [Original 33 tasks and acceptance walk](RESTORATION_PLAN.md) · [Visual baseline](PHASE_0.md)

**Release review · 16 December 2026.** Implementation passes for phases 4, 3, 1 and 2 are in the project history. The checklist below retains open research and acceptance criteria. Physical-device profiling and independent historical verification remain outstanding.

The numbers in this plan are development phases. The P, H, B and F codes refer to the original backlog, where checkboxes track independent review. Several tasks already have working models. Inspect those first.

## Starting point · 15 December 2026

The [v12 implementation](https://github.com/dineshdivi2/hampi-full-glory/commit/9293f4f) added regional terrain, paths, drainage, planting, buildings, water features and sheltered spaces at both sites. The viewer has 30 distinct Hampi camera stops across morning and festival modes and 18 at Belur. Six of those stops are new. The field guide includes 18 updated images.

The v12 review covered desktop WebGL renders and phone-width field-guide navigation. All 13 automated suites passed using a Windows-compatible test copy. A physical Android performance run, independent historical review and continuous walkthrough inspection remain open.

## Phase 4 · People, animals and cloth

Related work in [Court materials and figures](COURT_LIFE.md) and [the festival sequence](SOURCE_NOTES.md). Covers H02, H08–H11 and B11.

- [ ] Capture matching v12 views at the verandah, rose offering, horse line, elephants, lamp procession and Belur doorway. Record camera and festival time. Measure phone cost before increasing detail.
- [ ] Model a seated captain bearing weight on the bench and an attendant holding an offering. Refine hands, face, feet, joints, hair and garment folds. Check silhouettes from the side and behind.
- [ ] Give one horse and elephant independent movement. Check shoulder and hip motion, hoof contact, trunk and ear timing, saddles, harnesses, rider balance and cloth clearance. Preserve the existing foot-contact tests.
- [ ] Vary Belur visitors by posture, clothing and activity. Keep the doorway and reliefs readable. Document which textiles, patterns and gestures have sources.
- [ ] Compare near, middle and far detail on a phone. Expand the approved figures to the crowd only after inspecting a complete horse circuit and lamp passage for sliding, clipping and synchronized repetition.

**Review point** — Save matching before-and-after frames and short motion clips for Hampi morning, festival night and Belur. Identify remaining contact errors and record frame times on the same device.

## Phase 3 · Hampi architecture and the unfinished Phase 5 surroundings

Use the [scan sections](HAMPI_REGISTRATION.md), [court hypotheses](HAMPI_COURT.md), [relief inventory](HAMPI_RELIEFS.md) and [terrain notes](GEOGRAPHY.md). Covers H01, H03–H07 and H13.

- [ ] Reconcile east and south offsets against measured sections. Recheck stair access, construction stages and stone courses. Preserve the west alignment and both House of Victory interpretations while the identification remains uncertain.
- [ ] Build one continuous route from a documented relief panel up the west stairs into the pavilion. Refine timber joints, decorated supports, elephant anatomy, roof framing, drainage, cloth hangings and the shrine. Check seated sightlines again.
- [ ] Map reliefs by face and course. Review every visible inscription, emblem and translation against a dated source. Mark gaps and proposed motifs explicitly.
- [ ] Check hall, boundary, chamber and tank positions against archaeological plans. Inspect the cross street, gutters, aqueduct and water levels at eye height. Fix floating edges, blocked steps, disconnected paths and repeated planting.
- [ ] Walk the hall aisle and chamber gallery, then compare the same precinct from above. Preserve separate confidence labels for surviving stone, inferred construction and artistic interiors.

**Review point** — Provide a registered plan, stair section and an uninterrupted walk from the west approach to the pavilion, with unresolved offsets shown.

## Phase 1 · Materials, light and atmosphere across both sites

Use the [material study](MATERIAL_STUDY.md). Covers H12 and F01–F03.

- [ ] Collect rights-cleared references with scale and lighting notes for granite, green schist, soapstone, timber, lime plaster, clay tile, metal and fabric. Compare sun and shade at matched exposure.
- [ ] Calibrate texture scale, roughness, normal detail, polished edges, block joints, stains and wear. Break visible repetition on roofs, paved courts, street fronts and hillsides.
- [ ] Improve contact shadows, reflected light and shaded faces. Check water ripples and reflections, distant haze, local lamp falloff, moving shadows and subtle smoke. Keep the Today scans unchanged.
- [ ] Test material detail at walking distance and overhead. Reduce distant geometry, texture memory and shadow cost where phone measurements show a problem.

**Review point** — Compare identical viewpoints at the Hampi stair, dais, tanks and night procession, plus Belur’s east approach, doorway and sheltered hall. Check shadow detail and texture repetition on a phone.

## Phase 2 · Belur architecture, carvings and settlement

Use the [tower fit](BELUR_FIT.md), [carving studies](BELUR_DETAIL.md) and [source register](SOURCE_NOTES.md). Covers B01–B11.

- [ ] Start archival requests early. Register Plate II, surviving landmarks and the scan. Recheck the star-shaped platform, temple envelope, east gateway and subsidiary buildings against period evidence.
- [ ] Solve the archival camera independently and cross-check the tier spacing, ribs, dome and finial. Keep unseen faces provisional.
- [x] Render the photographed east bay study from the front and at a grazing angle. Inspect the open tracery, stepped jambs and two selectable entrance brackets. The [depth bake](BELUR_DETAIL.md) has limited undercuts.
- [x] Check the gate axis through the hall to the east landing at 0.14 m intervals with the viewer's walk surfaces and obstacles. Test other approaches separately.
- [x] Compare the tower silhouette under five camera hypotheses against 40 visible samples in KITLV 92157. See [the fit table](BELUR_FIT.md). An independent camera solution remains open.
- [ ] Verify all 20 screen positions, inventory the 40 original bracket positions, and distinguish surviving, missing and relocated figures. Refine the mirror and parrot bearers, wall images, lintels, friezes and gate sculpture.
- [ ] Recheck the street, roof forms, drains, pond shelters, elephants, wedding hall and trees against dated photographs and descriptions. Keep invented plots and plantings visible as such in the evidence lens.

**Review point** — Deliver a measured plan overlay, tower comparison with uncertainty and a continuous gate-to-door walk with unique, inspectable carvings.

## Living scenes and release

- [ ] Complete the remaining experiential backlog. Add restrained daily activity, crowd reactions, animal idles, wind-driven cloth, time-of-day changes, environmental sound and ritual choreography. Test a full uninterrupted festival replay, pause, scrub and resume.
- [ ] Repeat [the five profiling presets](PROFILING.md) and [acceptance walk](RESTORATION_PLAN.md#acceptance-walk). Save 390 × 844 and 1440 × 900 captures. Check portrait framing, walking collisions, object picking, evidence links, guide fallback and same-camera scan comparisons.
- [ ] On a named physical Android device, record warmed 60-second walks. Target median ≥30 fps and 95th-percentile frame time below 50 ms. Repeat five mode switches and report crashes, lost controls, memory growth or missed targets.
- [ ] Make the test harness portable across Windows and Linux. Recheck module URLs, Python invocation and generated diagram line endings. Run all suites, check both scan assets, review image rights and refresh outdated field-guide frames and tour counts.
- [ ] Seek independent Vijayanagara and Hoysala review. Log disagreements, source gaps and decisions by feature. Keep historical confidence separate from visual quality.
- [ ] Verify the deployed version, both entry points and direct links after each approved release. Record the source commit, deployment version, test device and remaining exceptions.

Tabletop AR stays parked until the core walking and comparison experience passes review.
