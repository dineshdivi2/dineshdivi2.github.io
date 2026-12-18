# Belur, Chennakeshava temple: evidence so far

Status on 2026-11-16: the scan is in and aligned, and a first model of the court about 1870 is built on its layout (`restoration/`). The scan is too soft to read at eye level, so the c. 1870 view replaces it with the model; the Today view still shows the scan.

## The scan

- "Chennakeshwara Temple Complex 3D - Drone video" by Perspectiv (nagaraj.bhat), CC BY 4.0, 324,708 triangles, made from drone video. The file name inside the model is `belur_chennakeshwara_droneview2`, and its Sketchfab tags include `belur`. (The same author also scanned the Chennakeshava temple at Aralaguppe; that is a different model.)
- Fetched from the Objaverse 1.0 mirror: `glbs/000-086/413169b595f846e1a5fd278f8c8a551d.glb`.
- Prepared by `tools/prepare_belur.py`: levelled on the courtyard floor; scaled and turned by matching the main temple's centre and the gate tower to OpenStreetMap. Results: 13.57 m per scan unit; gate tower top 26.6 m above the court; main temple about 33 m across; the tank lands 5.3 m from its mapped position. None of this is surveyed.
- Frame: origin at the main temple's centre on the courtyard floor, +Y up, +X along the enclosure axis towards the gate tower (10.4 degrees north of true east).

## What the 1919 monograph says

R. Narasimhachar, *The Kesava Temple at Belur*, Mysore Archaeological Series, 1919. Read through printed page 24 from the Internet Archive scan; the later pages and the inscription appendix are unread.

| Topic | What it says | Page |
| --- | --- | --- |
| Founding | King Vishnuvardhana set up the god Vijaya-Narayana in 1117 (inscription Belur 58; copper-plate duplicate Belur 71) | 2, 19, 21 |
| Court | 443 ft 6 in by 396 ft | 3 |
| Gate tower | The earlier one was dismantled and burnt by Ganga-Salar of Kalburga; Gunda, minister of Harihara II, rebuilt it with seven storeys in 1397 and set a gold finial on it | 18, 23 |
| Main tower, repairs | Woodwork rotted and fallen, fallen bricks restored, 1298 (Belur 24); gold finial fixed, 1387 (Belur 63); work redone in 1736 and 1774 | 16, 22 |
| Main tower, form | "It is said" to have been exactly like the Somanayaki shrine's tower, only much larger; the author and Fergusson call its style out of keeping with the temple | 16 |
| Main tower, loss | "has now disappeared altogether"; no date or reason given | 16 |
| Tank | Vasudeva-sarovara in the north-east corner, of Ballala II's time | 17 |

Not supported by what was read: that the tower was plated with gilded copper, and that it was taken down in 1879. Both come from the Karnataka temples portal and travel sites.

## Photographs taken before the tower came down

Copies are in `sources/` (see `sources/CREDITS.md`).

| File | What it shows | Use |
| --- | --- | --- |
| `tower-c1870-kitlv-92157.jpg` | The main temple from behind, about 1870, with its tower standing: curved sides rising in rows of small shrine-shapes to a ribbed dome and finial, on the star-shaped base, with a two-storey shrine built against it | Main evidence for the tower's shape. The identification as the main temple is my reading of the star base and attached shrine; the catalogue says only "Chennakeshava temple at Belur" |
| `gate-c1855-tripe.jpg` | The seven-storey gate tower from outside, about 1855 | The gate as it was before later repairs |
| `lamp-pillar-1854-tripe.jpg` | The lamp pillar, a pillared hall and a small domed tower, December 1854 | The small tower has the same form as the large one; which shrine it is has not been confirmed |

Also seen, not copied (rights not checked): A. C. B. Neill, "Temple, Belloor", 1856 (Sarmaya): the east entrance with a row of five niches above the eave.

## Open questions before any restoration

1. Which period to show. The photographs support the mid-19th century; the form of the 1117 tower is not recorded anywhere found so far.
2. What the last tower was made of, and whether anything on it was gilded apart from the finial.
3. When and why it was removed.
4. An architectural historian should confirm that the 1870 photograph shows the main temple.
5. It is a living temple: the inner shrine stays out of any restoration.

## The model of about 1870 (first pass, 2026-11-16)

| Element | Confidence | Rests on | Designed |
| --- | --- | --- | --- |
| `court-and-wall` | evidenced | Wall outline from OpenStreetMap; height 4.2 m from the scan | Paving, coping, plain wall faces |
| `tank` | evidenced | Outline from OpenStreetMap; depth from the scan | Number of steps, water level |
| `other-buildings` | evidenced | Footprints and heights from the scan | Everything else: they are plain blocks, not yet identified one by one |
| `gate-tower` | evidenced | Seven storeys and a gold finial (1397 record); plan from OpenStreetMap; 26.6 m from the scan; Tripe's photograph for the outline | Storey proportions, niches, corner pavilions, roof, colour; no figure sculpture |
| `main-temple` | evidenced | Outline of temple and platform from OpenStreetMap; platform 1.6 m and roof 8.6 m from the scan; small shrines by the steps from Neill's photograph | Mouldings, banded lower wall, pillars, doors, eave, parapet. The carved bands reuse the Hampi drawings as a stand-in |
| `main-tower` | evidenced | Shape and proportions from the photograph of about 1870; gold finial (record of 1387) | Height (12 m, from proportions), sixteen ribs, nine rows, colour |
| `lamp-pillar` | artistic | The pillar itself (Tripe, 1854) | Its position (on a round platform mapped south-east of the temple), its height (12.8 m, unchecked) |

About 23,000 triangles. Not modelled: the wall sculpture and bracket figures the temple is known for, the inner shrine (left out on purpose), people, and any building's interior.

## Second pass, 2026-11-16: detail

Added to the model, all as suggestions of where things are and not copies of them:

- `main-temple`: pierced screens between the hall's pillars (a plain lattice stands in for the real designs); a bracket figure under the eave above each pillar and a framed image on each face of the sanctum (one repeated generic figure; counts follow the model, not the real sculpture); five small niched shrine-fronts on the roof edge over each door (seen over the east entrance in Neill's 1856 photograph; assumed for the other two); a third course on the lower wall.
- `main-tower`: twelve rows on the sixteen main ribs and smaller shrine-shapes on the ribs between, so the bands read as continuous, as in the photograph.
- `gate-tower`: horseshoe ends on the roof.
- `other-buildings`: a doorway and porch each, facing the main temple (not checked).
- `people` (artistic): fifteen figures for scale. `trees` (artistic): seven shade trees, placed loosely where the scan shows tall masses today.
- The c. 1870 period is lit more evenly than the Dibba's, so shaded stone can be read.

About 105,000 triangles. Checked in headless Edge: walking through the gate passage and up the east steps works; the evidence lens colours every part; no console errors. Not checked: a phone.

## Third pass, 2026-11-16: built from the measured plan and the full description

The whole 1919 monograph has now been read, and its plan and plates studied. The descriptive pages are kept as `sources/narasimhachar-1919-excerpt.txt`, and `tools/check_evidence.mjs` checks every quotation from it word for word (25 at this date).

### What the plan fixed

Plate II is a measured plan of the court with a scale of feet (`sources/plan-1919-narasimhachar-plate-ii.jpg`; east is at the bottom). It was laid over the scan's frame by matching the main temple's platform, the gate and the north and south walls. That fit needs the plan shrunk by about 4 per cent, so **this frame may be about 4 per cent small against the 1919 survey**. The frame has not been rescaled; the disagreement is recorded here and on the cards.

From the plan, with the text's names:

| Building | Where | Note |
| --- | --- | --- |
| Kappe-Chennigaraya temple | south | "124' by 105'"; set up by queen Santale |
| Vira-Narayana temple | west | "70' by 56'" |
| Somanayaki temple, with a tower over its sanctum | south-west | The tower is the small twin of the lost main tower; the scan reaches about 13 m here |
| Andal temple | north-west | |
| Granary | north-west corner | 1180; does not show in the scan today |
| Vahana-mantapa (vehicle hall) | south of the Vira-Narayana temple | |
| Kalyana-mantapa (wedding hall) | south-east | 1638 to 1659; does not show in the scan today |
| Naganayaka's hall | before the east steps | There before 1667; **gone today**. Its own element, `front-hall` |
| Storehouse, kitchen and fire-hall | inside the east wall, south of the gate | |
| Elephant's Gate | east wall, south end | A second gate, without a tower |
| Shrines of Jiyar, the Alvars, Narasimha and Rama | in a line east of the Kappe-Chennigaraya temple | |
| Tall four-pillared pavilion | south of the south door | Seen in Plates I and III |
| Lamp pillar | south-east | See below |

### The lamp pillar's place

Set up in 1414 (inscription Belur 14). Three things fix it: a stepped square on the plan south-east of the temple; Plate I, which looks north and has the pillar to the right of the four-pillared pavilion on a round railed platform; and Tripe's photograph of December 1854, with the pillar left of the wedding hall and a small tower (the Somanayaki tower) between them. The earlier guess, a round platform mapped in OpenStreetMap, was wrong: that is a small star-shaped shrine on the plan.

### The main temple, by the description's counts

| Item | The description | The model |
| --- | --- | --- |
| Platform | "about 3 feet high" | 0.95 m (the scan reads 1.6 m and is not trusted here) |
| Railed parapet | eight bands: elephants; cornice with bead work and lions' heads; scroll work with figures; cornice; small figures in niches; figures between pilasters; eaves with a creeper and turrets; a rail of panels between double columns | Eight bands in that order and roughly those proportions; the carving is a stand-in |
| Screens | 20, ten each side of the east door as far as the north and south doors; ten carved with scenes, ten geometric; added by Ballala II (1173 to 1220) | 20, in those positions; all a plain lattice |
| Bracket figures | once 40, 38 standing in 1919 | 40, one generic figure |
| Large wall images | 80, standing apart | 80, one generic figure, shared out by wall length |
| Niches against the sanctum | three, two storeys, each storey with a railed parapet | three, simplified |
| Pavilions | two on the platform and two below at each door; three more below opposite the niches | built so (fifteen in all) |
| Roof turrets | five over the east door (Neill 1856), five over the south (Plates I and III) | five over each of the three doors; the north is assumed |

Not modelled: the doorway sculpture and pediments in detail, the Hoysala crest beside each door, the two later structures built over wall images, every interior.

### Still open

1. Whether to rescale the frame by 4 per cent to the 1919 survey.
2. The temple's true star outline: the OpenStreetMap outline used here is coarse; the plan could be traced instead.
3. Belur's own carved bands, screens and figures, in place of the stand-ins.
4. Which buildings on the 1919 plan stood unchanged about 1870.
5. When the front hall, and the main tower, were taken down.

About 180,000 triangles after this pass.

## Fourth pass, 2026-11-16: surfaces

Belur now has its own textures (`src/restoration/textures.js`, the Belur section), generated in the page like the Dibba's:

| Texture | What it shows | Basis |
| --- | --- | --- |
| `soapstone` | Grey-green stone in fine courses with rain streaks and lichen | The standing temple is soapstone; colour, coursing and weathering designed |
| `stucco` | Plaster over brick, rain-stained, brick showing in a few places | The 1298 record speaks of the tower's fallen bricks; weathering designed |
| `belurElephants`, `belurBead`, `belurScroll`, `belurNiches`, `belurPilasters`, `belurEave`, `belurRail` | The eight bands of the railed parapet, each with its recorded subject (the bead cornice is used twice) | Subjects and order from the 1919 description, pp. 3-4; the drawings are simple low-relief shapes made for this model |
| `belurScreenScenes` | A screen carved in three panels: a god between attendants, a seated king with his court, lions | The description's first screens either side of the east door; one generic drawing used for all ten carved screens |
| `belurScreenStar`, `belurScreenLattice` | Two geometric pierced patterns | "decorated with geometrical designs"; patterns designed |

The ten carved screens stand where the description puts them: counting from the east door, the 1st, 3rd, 8th, 9th and 10th on the north side and the 1st, 4th, 7th, 9th and 10th on the south. Which side the description means by "right" and "left" of the door is read as seen facing the temple (right = north).

Also in this pass: a plaster figure in every niche of the gate tower (Tripe's photograph shows it covered with figures; one generic figure repeated).

Still stand-ins: every figure in the round (bracket figures, wall images, niche figures) is one generic model.


### The walk from the market to the temple

Narasimhachar, *The Kesava Temple at Belur* (1919), pp. 9–10, describes the
later bali-mantapa and the 1667 grant (Belur 28). Plate II anchors the plan.
The model gives the hall a plausible stone bearing system with square bases,
faceted shafts, corbels, crossing beams and jointed covers. No measured
section of the lost hall was available for this pass. Its sections, joints,
material and slab pattern remain interpretations.

Tripe's gate view (about 1855, archived above) informed the stronger
projection of the plaster tiers. Niche hoods and their spacing are designed.
The two entrance studies include modelled subsidiary figures, jewellery
and flared upper bearings. Their poses and details are artistic readings.
The allocation of the bracket figures remains unresolved. The east street
pottery tables, buyers, vendors and cloth awnings are illustrative. No trading
location or individual shop is identified in the historical record used here.

### Construction and carving studies

Tripe's gate view (c.1855, sources/gate-c1855-tripe.jpg) informs the stepped
masses, shadowed niches and roof crest. The dressed pier bond, hood profiles,
number of barrel ribs, storefront plans, clay tile noses and rafter seats are
interpretations. The house in the archival foreground is not identified with
a specific shop. For the screened bays see Narasimhachar (1919), p. 6 and
plate XVI, plus the photographs cited in docs/BELUR_DETAIL.md. The carved
foliage, pleats and jewellery are free studies. Existing location uncertainties
and confidence categories still apply.
