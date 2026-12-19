# Mahanavami Dibba relief inventory

The [platform builder](../sites/mahanavami-dibba/restoration/platform.js) assigns a [separate sequence](../sites/mahanavami-dibba/restoration/reliefs.js) to each wall and register. All panels retain the **Artistic** evidence label. The inventory describes the viewer's choices. Counting its slots cannot establish the number, date or original order of the carved stones.

## South staircase study

[UC Berkeley ORIAS, Mahanavami Dibba](https://orias.berkeley.edu/mahanavami-dibba), annotations 9–10 and 13–14, identifies four stacked subjects beside the south stair. The [annotated photograph](https://orias.berkeley.edu/sites/default/files/day2-2b-turkish_dancers-with_numbers.jpg?timestamp=1685407351) is credited there to G41rn8, Wikimedia Commons, CC BY-SA 4.0. We consulted the image and did not import its pixels. The source shows the surviving wall. It does not date each panel to c. 1520.

The 3D view **South stair relief** shows a 2.15 m wide study immediately to the west of the stair. It has a dedicated evidence card and four carved registers. Read them downward from elephants to performers with camels, horses with people, then a hunter with two dogs. The first two are on the lower stage, and the last two are on the projecting base course. Joint offsets and changes of subject follow the photograph qualitatively. Framing, depth, wear, scale and exact placement are model choices. The adjacent bands still repeat illustrative motifs. The study does not establish that the depicted stones were in these positions in 1520.

### Visual checks against the surviving panel

The [unmarked south stair photograph](https://orias.berkeley.edu/sites/default/files/general/day2-2b-turkish_dancers.jpg?timestamp=1683328399) gives a clearer view of the poses. The model uses the right edge as the stair side. The table describes the interpretation in this view. Neither the figure counts nor the dimensions are survey data.

| Register from top | Reference cues | Interpretation in this model |
| --- | --- | --- |
| 1 | Elephant procession above the musicians | Two elephants with riders, attendants, saddle cloth edges and ankle bands |
| 2 | Musicians in pointed hats to the left of camels | Five performers with raised hands or drums, then two camels. Drum shapes and specific poses are conjectural |
| 3 | People on foot, two mounted horses and horses alongside people | Two riders seated against the backs, two more horses with handlers. The model leaves the figures' ranks unspecified |
| 4 | Royal hunter, hair gathered behind the head, short lower garment and two dogs | One figure with a bun and a pleated wrap followed in the composition by two running hounds. The right end remains uncarved where the subject is uncertain |

The renderer keeps the four courses in one 31,616-triangle batch. A 609 × 420 tangent normal texture adds small details under moving light. The sculpt shares the same height field with the geometry, while a separate UV set preserves metric stone grain. The extra atlas takes about 1.30 MiB including mipmaps. The mesh's second UV attribute adds 0.72 MiB. The [regression check](../tools/check_reliefs.mjs) covers motif regions, UV alignment, joint order and projected depths with and without the baked procession texture. The check cannot establish a match to a historical phase.

## Other surfaces

| Inventory prefix | Source scope | Representation |
| --- | --- | --- |
| `chamberNorth`, `chamberSouth` | [ASI Hampi Circle, Royal Enclosure, structure 1](https://www.asihampicircle.in/wp-content/uploads/2025/06/Royal-Enclosure-Booklet.pdf#page=3) records reliefs in the shared east chamber. The [site overview](https://www.asihampicircle.in/royal-enclosure-area/) describes animals and human figures | Three separate compositions on each interior wall. The specific scenes and their placement are unresolved |
| `landingNorth`, `landingSouth` | ASI describes the later dark facing on the west side | A sculpted front and a flatter side return on each landing. All subjects are illustrative |
| `north`, `east`, `west`, `south` | ASI discusses broad themes across the monument | Each register has a designed sequence. No claim about the order on a particular wall |

## Reading the inventory

The `stair-procession` group's `userData.reliefInventory` contains the bands. Positions are in the site frame, with +X east, +Z south and +Y up. Each entry stores the centre of its top edge (`x`, `top`, `z`), yaw in radians, width and height in metres, source scope, known omissions within the row and panel records. Rows run from the top down. Panel numbers increase to the right when looking directly at each face. A side suffix distinguishes the two sides of the new study.

A panel key, for instance `landingNorth-1-003`, identifies a slot in this model revision. The `subject` and `slot` fields describe the displayed motif and atlas index. The procedural fallback remaps the second horse and solo dancer because its corresponding slots depict a warrior and hunting scene. The repeated bands and framing use two merged meshes. `parapetNorth` and `parapetSouth` are smaller illustrative riders above the landings. The separate south study mesh holds the four courses in userData.courses and has independent picking.

To promote any slot to a documented replica, first record the original photograph or survey ID, rights, face, course, landmark offsets and crop. Then test the reconstructed outline against a second view, distinguish surviving from restored detail and review the c. 1520 phase before changing the confidence label.

## Reading the west approach

The two landing fronts carry the model's most deeply cut procession. The northern run starts with an elephant and two horses. The southern run opens with performers and turns to mounted animals. The riders, tack and poses are original studies informed by the ORIAS photographs. The side returns and the five bands behind the stair use shallower texture detail. Neither the procession order nor the date of the dark facing can be established from the recorded wall themes.

The inventory records each band's register number and course. Upper and middle stages each carry two rows on the west face, followed by one lower row. Landing fronts and returns have separate entries. The six bands beside the south study are marked as illustrative extensions. The subject at the right of the hunter remains unknown. An empty field here records the limit of the reconstruction, without implying that the original stone was blank.

The west fronts sample 69 intervals in each direction and omit redundant vertices across flat stretches. The stone bed recedes by up to 8 mm inside the frame. The current baked band mesh contains 78,516 triangles across all faces. The south study uses the existing carved geometry with grain and recess shading in place of the wall texture. This keeps false mortar joints out of the figures. The [current bake](../tools/hampi_carvings.py) replaces the former Blender projection with an original relief sculpted as overlapping rounded sections in a single continuous elevation field. The raised elbow, high hat, turned knee, mounted figures and cloth edges take cues from the ORIAS south-stair photograph above. Poses, musicians’ instruments and placement on the west front are interpretations. The field cannot render truly detached undercuts. Run `python tools/hampi_carvings.py` with Pillow and NumPy to regenerate the lossless height map. The relief check accepts its vertically flipped RGBA pixels.

## Dated comparisons for the optional inscription study

The [writing register](../sites/mahanavami-dibba/docs/EVIDENCE.md#writing-inscriptions-artistic) traces the sign-manual to the fifth Sangli plate dated 25 September 1512. Kielhorn no. 502 prints the coronation year as 1430 with a correction to 1431. The study retains the printed digits, leaves a gap for omitted words and uses modern Kannada lettering. The local excerpts do not establish a sun and moon device on these objects. The study therefore omits it. No dated inscription in the register places the banners, copied stone or plates in this court.
