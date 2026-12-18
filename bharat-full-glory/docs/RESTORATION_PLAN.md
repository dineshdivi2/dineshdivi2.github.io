# Full Glory • Reconstruction backlog

[Current action plan after v12](NEXT_STEPS.md) · Next up is Phase 4, people, animals and clothing.

[December reconstruction build and remaining evidence gaps](BUILD_NOTES.md)

**Goal** — A visitor on a phone can stand in the court, recognise the monument, understand what happened here and tell where the historical record ends. The same camera should make the difference between the scan and the reconstructed period legible.

| Experience | What the visitor should see | Where precision matters most |
| --- | --- | --- |
| Hampi, c. 1520–22, festival morning | From the terrace, see a flower offering to the horses and elephants, spectators seated in shade and an open pillared hall above the stairs. | Platform geometry, sightlines, court hierarchy, materials and the order of events |
| Hampi, festival night | From the edge of the arena, follow the state horse and then the lamp procession. See faces, cloth and stone change as the lights pass. | Procession order, movement, physical contact and local light |
| Belur, c. 1870 | Walk through the east gate, read the sculpture up close, round the star-shaped platform and look back at the lost tower. | Photographic silhouette, court proportions, depth of carving and distinct iconography |

These are reconstructions of particular moments. Belur's founding in 1117 is a different research question. Preserve the two Today scans, walking, matched period views and tap-to-investigate. Keep the inner shrine at living Belur outside the model. Leave AR, wider city building and a viewer redesign for later.

[Source register, historical conflicts and panel assignments](SOURCE_NOTES.md) · [Original prototype brief](../SPEC.md) · [Hampi evidence](../sites/mahanavami-dibba/docs/EVIDENCE.md) · [Belur evidence](../sites/belur-chennakeshava/docs/EVIDENCE.md)

## Start here

**First review** — Show three before/after pairs at phone size. A captain sits under the actual Hampi verandah with a view of the ceremony. Belur's first two carved screens either side of the east entrance can be told apart by their subjects. The Belur rear view can be compared directly with the old photograph, with unresolved edges marked. These tests expose placement, close detail and overall form early.

**Order of work** — Start P01–P03, H01 and B01 together. Get the archival requests in B02 moving early. Build H02 and B03 as small studies while geometry is under review. Finish H03–H05 and B04–B05 before repeating detail across either site. Review the studies on a phone before committing to full production.

### P0 · Make comparisons trustworthy

- [ ] **P01 · Freeze five baselines.** Record both Today views, Hampi day and night and Belur c. 1870 at the reviewed revision. Store position, target, vertical field of view, aspect ratio, light settings, animation time, renderer quality and version beside each capture. Use the existing `?cam=x,y,z,tx,ty,tz` and `?clean` controls, then add a repeatable clock for moving shots. A reload must reproduce the framing and procession phase.
- [ ] **P02 · Separate claims within an object.** In each `evidence.json` distinguish presence, date, position, shape, surface and activity where support differs. Record a locator, basis (observed, text, analogy or design), alternative and reason for the chosen reading. Keep the current three confidence labels. Test a sourced hall with a conjectural roof and a photographed tower with uncertain colour. A tap must reveal each uncertainty even when the whole building is tinted as evidenced.
- [ ] **P03 · Establish the mobile budget.** Profile one fixed walk per historical mode on a named physical Android phone. Log frame times, draw calls, drawn triangles, texture memory estimate, load time and changes after warming up. Compare with the [geometry baseline](#performance-baseline). Choose near, middle and far detail budgets before adding further copies of a figure.
- [ ] **P04 · Make the source lens useful at arm's length.** In `src/app/picking.js`, `src/app/ui.js` and `src/restoration/engine.js` retain IDs through merging, instancing and detail changes. Show the photograph note, author, date, rights and link or the precise passage and edition. Tapping the first screen, its bracket and the neighbouring door must return three appropriate records. Extend `tools/check_evidence.mjs` to catch unmapped instances and missing locators.

## Hampi · Mahanavami Dibba

Work from [the platform](../sites/mahanavami-dibba/restoration/platform.js), [architecture](../sites/mahanavami-dibba/restoration/architecture.js), [people](../sites/mahanavami-dibba/restoration/people.js) and [Paes scene notes](SOURCE_NOTES.md#hampi). The first question is how the surviving platform and the described festival court relate.

### P1 · Establish the place and prove one view

- [ ] **H01 · Register the surviving fabric.** Overlay the scan, platform footprint and archaeological plans in the existing north = −Z frame. Plot risers, landings, facing changes, surviving sockets, top edges and ground contacts. Report error by side and reconcile the model floor at −7.6 m with the scan estimate near −7.9 m. Keep a dated phase layer for features that might postdate 1520.
- [ ] **H02 · Seat the captains.** `buildCaptains` still places 16 standing figures in open rows. Derive positions from the two existing verandah decks and make several seated poses facing the ritual. Test from the stair and from a seated spectator. Feet, cloth and bodies should meet the floor, clear posts and leave the view open. The count and arrangement remain illustrative.
- [ ] **H03 · Resolve stair access and facing.** After H01, compare ASI's three architectural stages with the four geometric height ranges. Keep the distinction between a course and a construction phase. Test paired east flights and their chamber, west ascent and south termination at the first stage. Check green schist extent by face. Walk each supported route, including the point where the south ascent stops. Publish the period decision for each flight.
- [ ] **H04 · Test the House of Victory identification.** Draw two plan overlays, one placing Paes's hall on the Dibba and one leaving the association open. Plot the two successive gates, forecourt, stairs, sightlines, verandahs, dance circles, eleven temporary stands and neighbouring buildings. Compare with surviving footings. Explain conflicts with the current west-facing arrangement. Retain a labelled interpretation wherever the plan cannot be fixed.
- [ ] **H05 · Finish one stair-to-hall view.** Once H03–H04 are reviewed, build one section from lower relief and tread edge to column foot, elephant support, beam joint, roof underside and cloth hanging. Show how the open front is supported. Test low and high roof silhouettes against evidence. Sign off the view from ground level and above before extending it. Record all chosen roof dimensions as estimates.

### P2 · Give the court a specific time and human scale

- [ ] **H06 · Carve the platform by face.** Inventory securely located relief panels by orientation, course and position using measured photographs or a relief catalogue. Build one continuous run with joints, depth, changing motifs and edge wear. Compare an oblique light crop against the reference. Repeat only where the pattern is supported.
- [ ] **H07 · Complete the court from H04.** Add the supported entrance sequence, paved terrace, temporary timber stands with visible bracing, drapery and believable access. Replace the empty perimeter with only documented enclosure features, terrain and distant landforms. Check the walk from gate to stair for scale, ground seams and invented skyline.
- [ ] **H08 · Stage a precise morning.** Pick the instant of the rose offering. Check 11 horses in front of four elephants, handlers, the king and officiant, baskets and flowers. Keep the throne's sacred figure distinct from the king's place on cushions. Check visibility from the spectators' side. Do not show the king seated and standing in the same moment.
- [ ] **H09 · Give people and animals weight.** Build a near-view seated spectator, attendant, horse and elephant before filling the crowd. Check anatomy, drape, scale, contact shadows and grounded gait in side view. Vary gaze, spacing, gesture and tack by role. Keep exact dress patterns derived from other contexts marked as analogies.
- [ ] **H10 · Separate afternoon from night.** Storyboard Paes's sequence and assign each present group to a time. Use separate cues for performances, cars, horses, officiant and lamps. Keep afternoon events outside the default lamp scene unless their continued presence is supported. Label any time compression.
- [ ] **H11 · Replace the endless procession with a replayable sequence.** After H09–H10, test two horse circuits, formation facing the king, ceremonial visit, ordered attendants and musicians, three circuits by lamp bearers and helpers, then departures. Preserve the state horse's two umbrellas. Log crossings at one fixed point, check for collisions and foot sliding, and provide a still pose for reduced motion.
- [ ] **H12 · Light the route.** Let fixed lights describe the battlements and moving pools reach hands, faces, hems and paving. Keep the current six real night lights as a starting ceiling and fake distant spill economically. Compare a lamp passing the same pillar at three times. Warm highlights should move, the flame should retain shape and the dark side of the court should stay readable.
- [ ] **H13 · Audit every visible word and emblem.** Check `inscriptions.js` against the original record, language, script, date and findspot. Move invented in-situ texts to explanatory notes or omit them. A genuine royal name alone cannot establish a banner, grant or carving in this court.

## Belur · Chennakeshava temple

Work from [layout](../sites/belur-chennakeshava/restoration/layout.js), [tower](../sites/belur-chennakeshava/restoration/tower.js), [temple](../sites/belur-chennakeshava/restoration/temple.js), [court](../sites/belur-chennakeshava/restoration/court.js) and the [screen assignments](SOURCE_NOTES.md#belur). Separate the distant silhouette from the close sculpture review.

### P1 · Recover the outline and prove one carved bay

- [ ] **B01 · Reconstruct the base plan.** Trace Plate II with its scale and east at the bottom. Register the scan and any obtained measured drawings independently. Use the gate and temple axis, hold back the tank and wall corners as checks. Report residuals in metres. Investigate the 4% discrepancy, 5.3 m tank offset and conflicting platform heights before changing scale. Trace the actual star turns and stair widths.
- [ ] **B02 · Match the lost tower photograph.** Fit the KITLV camera using surviving edges, eaves and attached shrine before changing the tower. Save a transparent overlay and error marks at shoulders, crown and finial. Seek a second dated angle and independently check which shrine is shown. Without that second view keep the hidden side explicitly provisional.
- [ ] **B03 · Make the east door a close-up test.** Obtain Plates XIII and XV or equivalent verified views. Build R1 and L1 with their distinct upper subjects, court groups and lower lions. Include a pierced neighbour, one bracket, jamb and deep eave. Review from 2 m head-on and obliquely. If plates are missing, use a labelled composition study and withhold likeness approval.
- [ ] **B04 · Rebuild the jagati and envelope.** After B01, replace coarse footprint shortcuts with the traced platform, recesses, steps, pavilions, parapet projections and roof profile. Walk the perimeter at eye height. Compare the south silhouette with Plates I and III and record changes possible between c. 1870 and 1919.
- [ ] **B05 · Fit the tower independently.** After B02 and B04, vary curvature, tier spacing, ribs, dome and finial against the fixed camera. Test the current 12 m, 16 ribs and 12 rows as assumptions. Make the main and subsidiary towers independently adjustable. Show the fit from a withheld angle if acquired. Avoid an all-gold finish and avoid implying a known removal year.

### P2 · Replace repetitions with documented differences

- [ ] **B06 · Complete all 20 screens.** Verify the direction of counting on site photographs. Use the [ten-panel worklist](SOURCE_NOTES.md#ten-carved-screens) for individual scene designs, then map the other ten geometric patterns. Check transparency, screen thickness and cast shadows at an angle. Each screen must have a stable ID and its own source note.
- [ ] **B07 · Map the brackets and wall images.** Make a numbered elevation with 40 original bracket positions and 80 wall-image slots. Check the missing pair and signed figures against plates and inscriptions. Record unknown occupancy for 1870. Separate the bracket, wall and gate sculpture families. Replace generic duplicates along the walk first and document unresolved identities.
- [ ] **B08 · Finish the entrance and friezes.** Model the door surround, lintel, crest, deep shadows and eight ordered parapet bands. Compare profiles, relative heights, corners and motif spacing against measured sections and photographs. Keep real silhouettes for projecting carving. Test remaining shallow relief under raking light.
- [ ] **B09 · Restore the arrival view.** Match Tripe's gate photograph to storey widths, openings, figures and roof ends. Match the other Tripe view to the lamp pillar, hall and background tower. Verify the small tower's identity before using it as a template. Show a readable passage through the gate without a flat black opening.
- [ ] **B10 · Date the rest of the court.** Give each subsidiary shrine, pavilion, wall, tank edge and later addition a row with earliest and latest support. Retain, adapt or omit each for c. 1870, explicitly flagging gaps. Resolve the front hall separately. Recheck the gate-to-temple sightline and south view.
- [ ] **B11 · Add restrained daily life.** Review the current 15 figures and seven trees against period views. Ground feet and roots, vary shade and gestures and keep the east approach readable. Label clothing, crowd density and planting as reconstructions unless documented. Keep visitors outside the inner shrine.

## P3 · Finish and release

- [ ] **F01 · Compare materials at real scale.** Build paired sun and shade crops of Hampi granite, green schist, timber, cotton and metal, and Belur soapstone, brick, plaster and paving. Tune grain size, roughness, edge highlights, seams, rain paths and contact shadows by material. Use chronology to decide wear. Reject obvious tiled repeats, equally glossy surfaces and ageing copied indiscriminately from Today.
- [ ] **F02 · Carry the quality across devices.** In `src/restoration/kit.js`, `textures.js` and `figures.js` reserve geometry for silhouettes, openings and nearby work. Use instancing and distance-based detail elsewhere. Test shadows with desktop ambient occlusion off. Preserve picking, avoid visible detail jumps and keep texture generation within the P03 budget. Try the procedural bay first. If it fails review, make a separate decision about locally prepared, rights-cleared relief assets.
- [ ] **F03 · Protect the scan comparison.** Check anchors when switching periods at the same pose. Keep holes, soft areas and ground boundaries identifiable as scan limitations. Prevent walking into a void or through new geometry. Test delayed or missing GLBs, restoration-only recovery, touch controls and return from a background tab.
- [ ] **F04 · Independent review.** Give a Vijayanagara historian and a Hoysala architecture or sculpture specialist the relevant plan, source crops, uncertainties and matched views. Ask each to mark the most misleading feature. Record feedback, corrections and unresolved disagreements. If review is unavailable, mark the release as awaiting review.
- [ ] **F05 · Run the acceptance walk below.** Validate the static build, licences, model files, versioned modules and source links. Run `node tools/check_evidence.mjs` and test the actual hosted copy on a phone. Keep the review packet beside the revision and flag remaining provisional work in the viewer.

## Acceptance walk

| Route | Shots to keep | Pass condition |
| --- | --- | --- |
| Hampi morning | Matched scan overlook, west stair at eye height, shaded spectator looking out, column and relief detail | Stair endpoints and ground line agree with the phase drawing. The flower offering and seat hierarchy read without captions. |
| Hampi night | Same stair, edge of arena, one uncut lamp passage and complete circuit count | Distinct phases, plausible moving shadows, no floating feet or jumps on replay. The crowd never blocks the whole procession. |
| Belur | Gate axis, east door, paired screen crops, south eaves, KITLV rear camera and independent angle if available | Main silhouette overlays the source. Different screened scenes and projecting brackets remain readable at phone size. Unseen surfaces stay qualified. |
| Both Today views | Same camera before and after switching, plus scan boundary | Surviving landmarks line up within the recorded fit error. No invented repairs appear in the scan. |

**Proposed release tests** — Save portrait 390 × 844 and landscape 1440 × 900 captures plus one physical Android recording. Aim for at least 30 fps median and 95th-percentile frame time under 50 ms during each warmed 60-second walk. Repeat five mode switches without a crash, lost controls or progressive memory growth. These are targets to test. Record any exceptions by device.

**Review packet per change** — Include a source ID and date, reference crop or link with rights, same-camera before and after, an oblique inspection, measurements with uncertainty, frame-time comparison and open objections. A visual study can pass its art review while its historical status remains conjectural.

## Performance baseline

At `9029a2f`, counting visible meshes in the restoration builders after one update, multiplying instances and excluding camera culling, shadows, the scan and postprocessing, gives the following. These counts describe geometry, not measured phone performance.

| Mode | Triangles | First places to investigate |
| --- | ---: | --- |
| Hampi day | 203,892 | Elephant pillars alone contribute 82,560 |
| Hampi night | 382,436 | Pillars, horse lines, maids and palace women together contribute 227,400 |
| Belur c. 1870 | 214,097 | Main temple 91,232, gate 35,568, other buildings 33,612, main tower 25,940 |

The original prototype's approximate 120k target and older pass summaries are useful context. Use actual drawn counts and measured phone frame times for decisions. The overall Hampi group includes mutually exclusive content. Its total is a poor estimate for a single view.
