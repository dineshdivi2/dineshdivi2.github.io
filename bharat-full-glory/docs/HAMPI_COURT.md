# Hampi · Where was the House of Victory?

**Keep the summit hall as one interpretation.** The west stair and the open face of the model hall meet on a useful axis. That alignment follows from our choice to centre the hall on the stair. It cannot independently identify the building described by Paes.

[Plan A · summit attribution](HAMPI_COURT_A.svg) · [Plan B · unresolved attribution](HAMPI_COURT_B.svg)

![Model plan showing the assigned hall, western gates and sightlines](HAMPI_COURT_A.svg)

![Control plan leaving the named hall unlocated](HAMPI_COURT_B.svg)

## How to read the two plans

Both use the [site frame](../sites/mahanavami-dibba/site.json). The origin is near the centre of the summit, X points east and negative Z points north. The scale bar measures model metres. The site's OpenStreetMap cross-check has a roughly 5% tolerance. The diagrams share a crop, orientation and arena so that only the proposed identification changes. B withholds the hall and its supports. It makes no claim that the summit was empty.

| Test | What the source supports | Consequence for the model |
| --- | --- | --- |
| Approach | [Paes, lines 9–20](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L9-L20) describes a gate, an intervening space and another gate. | The gate centres at X −75 and −58 are 17 model metres apart. Paes gives no such distance. Both gates sit west of the platform. |
| Orientation | [Lines 21–28](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L21-L28) use ambiguous northern wording. [Lines 38–51](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L38-L51) refer to an eastern gate and two comparable buildings. | A places the hall east of the arena, facing west. Neither the observer's orientation nor which gate is meant can be established here. Neither plan locates the two comparable buildings. Mirroring only the gates would break the existing approach to the west stair. |
| Temporary structures | [Lines 29–38](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L29-L38) describe eleven stands to the right and two circles near gates. | The viewer takes right from a west-facing ruler's viewpoint. The row at Z −29, both timber stages and all dimensions are interpretations. Both circles are inside the inner gate. They are not one circle per successive gate. |
| Supports | The [ASI Royal Enclosure booklet, structure 1](https://www.asihampicircle.in/wp-content/uploads/2025/06/Royal-Enclosure-Booklet.pdf#page=3) describes summit footings. | A plots 43 design centres from the actual model. B omits them. Neither plots measured sockets. Do not import the neighbouring audience hall's grid. |
| Spectators | [Lines 18–20](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L18-L20) and [85–92](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L85-L92) place seated observers under low verandahs. | The count, cross-legged poses, hands, clothing and exact positions are artistic choices. The sightline test below verifies that the fixed scenery permits this arrangement. |

**Next discriminating evidence.** Register a dated excavation plan on surviving stair corners and summit edges, keeping a separate set of corners for validation. Match measured socket centres to A's post centres, reporting unmatched sockets, unmatched posts and residuals in metres. Reject the grid if discrepancies exceed the joint plan and registration uncertainty. A plausible grid would still leave the building's name open. The drone mesh alone does not supply a dated socket inventory.

## Reproduce the checks

Run from the repository root with Node and Three r170. Add `--write` to regenerate both SVGs after an intentional scene change.

```sh
node tools/check_court.mjs /absolute/path/to/three.module.js
```

The check reads support, spectator, stage and stand instance matrices from the assembled morning scene. The wall, gate and stair outlines use the corresponding model layout and dimensions from [platform.js](../sites/mahanavami-dibba/restoration/platform.js). Teal rays start at a seated eye proxy and terminate 1.4 m above the arena at X −30, Z −0.5. They test the enclosure and scaffolds. Passing these rays does not establish an unobstructed view past moving people, animals or other ceremonies.

The 16 figures use three seated arm poses. Their feet and garments touch the verandah deck, each tested separately by downward raycast. Bounds also check roof height, deck depth and clearance from the front posts. The two-sided seating shares 12 instanced batches. Use the west stair and verandah camera stops to inspect composition.

## Construction at eye level

[Paes, lines 21–26](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L21-L26) describes an open front, elephant supports, stone stairs and a flagstone terrace. The viewer carries stone up to the three short steps at the timber deck. Their number, staggered joints and dressed treads are design decisions. The gilt nosings borrow a detail from [another room, lines 123–124](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L123-L124). The surrounding terrace and the planked interior are distinct surfaces. The deck boards rest on a continuous bed with alternating end joints. No surviving timber floor plan is assumed.

Look up along the aisle from the west stair. Six transverse beams cross the 7 m opening between post axes. A thickened centre, short diagonal haunches and paired wooden pins repeat wherever the central support is omitted. The rear row has a centre post. This is a proposed load path, with no structural analysis or evidence for these specific connections. The figured and chequered canopy hangs in six strips over the central aisle with a model drop of 68–110 mm. The side bays expose short joists, longitudinal girders, end tenons and bearing blocks over the carved post heads. Footing profiles, painted bosses, panelled gateway jambs, corbels, threshold paving and west stair nosings are design choices. The [palace passage](../sites/mahanavami-dibba/sources/paes-materials-excerpt.txt) mentions roses and lotuses on cross-timbers elsewhere. That comparison informs the floral vocabulary only. The cloth on the ceiling borrows from the descriptions of [other nearby buildings, lines 38–45](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L38-L45).

[Lines 60–62](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L60-L62) describe a cloth room with a closed door. The model gives the two door leaves a 120 mm overlap. Four posts and a cross beam carry a short crown prop, with four sloping members below the cloth. Each textile panel falls slightly between those supports. The frame, roof profile, pleats and position south of the aisle are illustrative. Paes supplies no measured section for this room.
