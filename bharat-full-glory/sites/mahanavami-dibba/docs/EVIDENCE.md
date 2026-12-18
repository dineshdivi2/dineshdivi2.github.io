# Evidence for the c.1520 restoration (version 3: surfaces)

This file records where each restored element comes from, where it was put
and why, and what is guessed. The machine-readable version is
`sites/mahanavami-dibba/evidence.json`; `tools/check_evidence.mjs` validates it, including that
every quote attributed to Paes occurs verbatim (whitespace-normalised) in
`sites/mahanavami-dibba/sources/paes-festival-excerpt.txt`, or, for quotes labelled "same
court", in `sites/mahanavami-dibba/sources/paes-materials-excerpt.txt`. The field data behind
all of this is `sites/mahanavami-dibba/docs/REFERENCE.md`; the surface data is `sites/mahanavami-dibba/docs/MATERIALS.md`.

## Sources actually opened

1. **Paes, c.1520-22**, in Robert Sewell, *A Forgotten Empire (Vijayanagar)*,
   1900, public domain. Festival passage: `sites/mahanavami-dibba/sources/paes-festival-excerpt.txt`
   (from <http://www.gutenberg.org/cache/epub/3310/pg3310.txt>); 64 quotes are
   checked against it by script. Same court, not this building (the king's
   dress at an audience, the review after the festival, the palace tour):
   `sites/mahanavami-dibba/sources/paes-materials-excerpt.txt`; 22 quotes, labelled "same
   court", are checked against it, and the checker refuses a same-court quote
   labelled as festival evidence or the reverse.
1a. **Photographs studied** (Wikimedia Commons, CC BY-SA): "Ceiling painting,
   lepakshi.JPG" and "Ceiling painting 2, Lepakshi.JPG" by రహ్మానుద్దీన్, plus
   the others listed in `MATERIALS.md`. Used only to read pattern geometry;
   nothing is copied and no photograph is a texture. In `evidence.json` they
   are sources of kind `photograph` with a `note`, `author` and `licence`
   instead of a quote (13 such entries).
2. **Sewell's own text**, same Gutenberg file, chapter 15 (sack of 1565):
   re-opened 2026-11-11 and the quote "They broke up the pavilions standing on
   the huge platform ..." confirmed.
3. **OpenStreetMap way 462664169** (<https://www.openstreetmap.org/way/462664169>),
   opened 2026-11-11: "Mahanavami Dibba", 21 nodes, `height = 6`. Source of
   scale and compass for the `scan` entry (via REFERENCE.md).
4. **Wikipedia, "Hampi"**, re-opened 2026-11-11; both quotes confirmed. It cites
   Fritz and Michell (2016), not opened.
5. **IIACD, "Interactive Plan of Lepakshi Veerabhadraswamy Temple Ceiling
   Paintings"** (<https://www.iiacd.org/South-Indian-Murals/Lepakshi/Veerabhadraswamy-temple/Natyamandapa/Ceiling/history.html>),
   opened 2026-11-11: names the kullayi among men's headgear; dates the
   paintings to the 16th century (citing Hanumantha Rao 2004).
6. **Sreenivasarao's blog, "The Legacy of Chitrasutra - Ten - Lepakshi"**
   (<https://sreenivasaraos.com/tag/kulavi/>), opened 2026-11-11: dhotis and
   saris "white with stripes or chequers". A secondary blog, used only for
   textile patterns.

Tried but not usable: MAP Academy's page on the kabayi and kullayi
(redirected to imp-art.org, HTTP 403) and the Indian Culture portal (empty
page). So **no opened page describes the kabayi tunic**; it rests on
REFERENCE.md's secondary summary of Wagoner and is treated as designed.

## Site frame and placement rules

Site frame from `sites/mahanavami-dibba/site.json`: origin at the centre of the platform top,
+Y up, metres; **north -Z, east +X, south +Z, west -X**. Scan geometry from
REFERENCE.md: top surface X -18..+17, Z -17..+17, y 0..0.6; lowest tier about
4 m out (west face near X = -22); two west stair projections reaching
X = -26 at Z = -5 and Z = +4; ground about y = -7.6 on the north, west and
east. `sites/mahanavami-dibba/restoration/layout.js` holds these numbers.

| Decision | Value used | Basis and uncertainty |
| --- | --- | --- |
| Hall front | open to the west (-X) | REFERENCE.md's reasoned guess: the main stairs are on the west. Paes's "left side of the north of this open space" does not settle it. |
| Hall size and place | about 23 m (E-W) x 21 m (N-S), centre (-2.5, Z -0.5), deck top y = +0.82 | Designed. Centred on the middle of the two west stairs; kept 3 m clear of the west edge and clear of the rubble near (+15, +3) and (+14, +15). Raised deck sits above the 0..0.6 m rise of the top. |
| Dais | in the nave, one bay in from the front, facing west; king's seat at about (-10.3, y 1.49, -0.5) | Paes: "opposite the staircase in the middle". Distance in from the front is designed. |
| "The staircase in the middle" | the gap between the two west stair projections, Z about -0.5 | Interpretation. The scan shows two projections, not three. |
| Arena | open ground west of the platform, X -27 to -45, Z -20 to +20, y = -7.6 | REFERENCE.md places the open ground to the west. Its true extent is unknown; it is cut to stay within about 45 m of the origin. The south side of the site drops to -9.6; nothing is placed on that slope. |
| Eleven scaffolds | one row along Z = -29, X -44 to -15, facing south | Paes: "on the right side of the open space". Read as the king's right when facing west, i.e. north. Could equally be the right of someone entering by the gates. Guess. |
| Gates and the two dance circles | far (west) side of the arena, at (-41.5, -13) and (-41.5, +12) | Paes: "Against the gates". Gate positions are unknown; placed opposite the platform. Guess. |
| Eleven morning horses | row at X = -29, Z -10.5 to +9.5, facing the platform | "on the ground, near the platform of the house". Row and spacing designed. |
| Four morning elephants | X = -35, behind the horses, facing the platform | "behind them". Spacing designed. |
| Night elephants | two on each long side: (-31/-38, Z -19) and (-31/-38, Z +17), facing in | "range themselves round the arena". Same 4 reused because no night count is given. |
| Guard | lines at Z -15.5 and +13.5, X -29.8 to -37.9, in front of the elephants | "on the ground around the arena in front of the elephants". |
| Wrestlers | two seated rows at X -23.4 and -24.5, Z -2.3 to +1.3 | "close to the staircase which is in the middle". Assumes ground level between the projections. |
| Captains | lines at Z -24 and +21, X -30.5 to -41 | "low verandahs" on both sides; verandahs not modelled, so they stand where the verandahs might be. Guess. |
| Night horse lines | 5 lines of 6 at X -32.6 to -43, Z -4.3 to +3.3; king's horse in front at X -30 | "in the middle of the arena in five or six lines ... all facing the king". |
| Procession | two abreast on a rounded-rectangle loop X -27.4 to -45, Z -7.5 to +6.5, walking at 0.45 m/s | "three times round the horses". Route and pace designed; the loop is animated. |
| Torches | 10 stands round the dais; 15 cloth flambeaux on the north, south and far sides of the arena | "the place where the king sits is all full of torches"; "placed about the arena". Numbers and spacing designed. |

## Sizes (assumptions from REFERENCE.md)

Adult 1.60 m (head top at about 1.58 m); kullayi and collae caps add about
0.30 m; horse 1.45 m at the withers; elephant 2.7 m at the shoulder; "a
span" 0.22 m; torch pole 2.2 m. Each affected element's caveat says so.
Other dimensions (hall, pillars 5.4 m, scaffolds 9 m, vessel about 0.3 m
across) are designed.

## Element table

| Element | Conf. | Modes | Count shown | Paes / source count | Find in excerpt |
| --- | --- | --- | --- | --- | --- |
| `scan` | scanned | all | - | - | `staircases of stone` |
| `timber-pavilion` | evidenced (existence; form designed) | glory, festival | 1 hall | - | `one-storeyed building` |
| `elephant-pillars` | evidenced | glory, festival | 43 pillars | none given | `pillars shaped like elephants` |
| `cloth-hangings` | artistic | glory, festival | 46 fans, 46 eave panels, 24 curtains, ceiling cloth | said of other buildings | `all hung with rich cloths` |
| `cloth-shrine-room` | evidenced | glory, festival | 1 | 1 | `room (CASA) made of cloth` |
| `throne-dais` | evidenced | glory, festival | throne, idol, head-dress, anklet | - | `throne of state made thus`; `as high as a span` |
| `velvet-scaffolds` | evidenced | glory, festival | 11 | 11 | `there are eleven of them` |
| `king-and-court` | evidenced | king both; kings and pages festival | 1 king, 4 kings, 4 pages | 1; "three or four"; none | `golden roses`; `three or four men` |
| `brahmans` | evidenced | glory, festival | 8 | "many" | `horsetail plumes` |
| `festival-horses` | evidenced | glory | 11 | 11 | `are eleven horses` |
| `festival-elephants` | evidenced | glory, festival (moved; riders night only) | 4 (+4 riders) | 4 morning; none at night | `four beautiful elephants`; `quilted tunics` |
| `wrestlers` | evidenced | festival | 10 | none | `wrestlers seat themselves` |
| `dancing-women` | evidenced | glory, festival | 24 (12 per circle) | "many" | `two circles in which were the dancing-women` |
| `captains` | evidenced | glory, festival | 16 | "many" | `low verandahs` |
| `guard` | evidenced | festival | 16 | none | `shields and spears` |
| `night-horse-lines` | evidenced | festival | 30 (5 x 6) | "many", "five or six lines" | `five or six lines` |
| `kings-horse` | evidenced | festival | 1 horse, 2 umbrellas, 1 equerry | 1, 2, 1 | `two state-umbrellas` |
| `palace-women-procession` | evidenced | festival | 30 doorkeepers, 20 porters | "twenty-five or thirty"; "some twenty" | `female doorkeepers`; `covered with silver` |
| `maids-of-honour-procession` | evidenced | festival | 60 | "perhaps sixty" | `call COLLAES`; `small cask` |
| `festival-torches` | evidenced | festival | 25 flames, 6 lights | none | `great flambeaux made of cloth` |

Counts: 1 scanned, 18 evidenced, 1 artistic. 198 people, 42 horses, 4 elephants.

**Morning versus night.** `glory` follows Paes's morning: the king and
Brahmans at the idol, dancing-girls on the square, captains in the
verandahs, eleven horses and four elephants. `festival` follows the
afternoon session as it runs into the night: kings of his race and pages,
wrestlers, guard, elephants round the arena with riders, the horse lines, the
procession and the torches. The app has no afternoon view, so afternoon-only
groups (wrestlers, guard) appear at night. The king is shown seated on the
dais in both.

## Textures and their basis

All 32 are generated in `src/restoration/textures.js` as `THREE.DataTexture`
(no DOM, canvas, files or network), deterministic (fixed seeds), built once
and cached. Each has a colour map (sRGB), a normal map from a height field,
and an ORM map (occlusion, roughness, metalness); all mipmapped, anisotropy
4. The kit writes UVs in metres, so `repeat = 1 / tile` puts each pattern at
its real size. Motifs are anti-aliased signed-distance shapes, redrawn from
the descriptions in `MATERIALS.md`. Evidence kinds: **F** = Paes at the
festival; **C** = Paes on the same court, by analogy; **L** = Lepakshi
pattern. Everything else (exact shades, the strengthened palette, pattern
placement) is designed and each element's caveat says so.

| Texture | Px | Tile | Maps / material | Basis | Used on |
| --- | --- | --- | --- | --- | --- |
| velvetCrimson, velvetGreen | 256 | 8 cm | pile + nap normal, sheen (MeshPhysical) | F | scaffold tops, cushions, elephant caparisons, king's horse, umbrellas |
| cottonPlain | 128 | 4 cm | plain weave | F (cotton) | tunics, pages, porters, Brahmans |
| cottonChequer | 256 | 16 cm (8 cm squares) | weave | F + L | ceiling cloth, shrine roof, scaffold drapes, doorkeepers |
| cottonLattice | 256 | 10 cm | weave | L | shrine walls, side curtains, scaffold drapes, wrestlers |
| cottonWavy | 256 | 12 cm | weave | L | eave panels, shrine door curtains, scaffold drapes, dancers |
| cottonDots | 256 | 8 cm | weave | L | eave panels, curtains, valance, scaffold drapes, guard |
| quilted | 256 | 12 cm | padded diamond stitching | F (stitch designed) | elephant riders |
| whiteGoldRoses | 256 | 20 cm (6 cm roses) | raised metallic embroidery | F | the king's garment |
| brocade | 256 | 6 x 8 cm | metallic weft floats | C (cap of brocade) + L (cap form) | king's, kings' and captains' caps |
| silk, silkPearl | 128 / 256 | 5 / 8 cm | lustre, sheen; pearl domes | F | maids' silk, caps with pearl rosettes; throne silk |
| festoon | 256 | decal | pleat relief, alpha scallops | L | fans along the eaves |
| borderRoundels | 256 | 24 cm | painted | L | outer beams, wall dado |
| borderCartouche | 256 x 128 | 60 x 30 cm | painted | L | wall frieze |
| gilding | 256 | 32 cm (8 cm leaves) | hammered leaf, metal | F (where Paes records gold) | throne, lions, idol, handles, bridles, vessels, jewellery, bells |
| gildingCarved | 256 | 20 cm | carved relief, gilt + red/blue | C | pillar capitals and brackets |
| limePlaster | 256 | 1.2 m | trowel marks | C | plinth, back wall, roof, parapet, kutas |
| paintedWall | 256 | 1 m | brushed | C + L (red ground) | back wall field |
| timber | 256 x 512 | 25 cm x 1 m | grain, pores | designed | deck, beams, pillars, scaffolds, stands, poles |
| copperGilt | 128 | 16 cm | worn gilt, metal | C | front stair nosings |
| silver | 128 | 8 cm | scratches, tarnish, metal | F (canes) | porters' canes, page's sword |
| damask | 256 | 24 cm | satin/twill roughness | C | horse trappings (tinted) |
| silkFringe | 256 x 128 | 16 x 12 cm | twisted cords, alpha | C | trapping, caparison fringes |
| caparisonCrimson, caparisonGreen | 256 | 25 cm | gold embroidery on velvet | C | elephant caparison bands |
| elephantFace | 128 | decal | painted | C (drawing designed) | elephants' foreheads |
| shieldBlack, shieldFlowers | 128 | decal | lacquer, metal flowers | C | guard and riders' shields |
| flambeau | 128 | 20 cm | wound cloth, soot | F | arena flambeaux |
| horsehair | 128 x 256 | 4 x 30 cm | strands | F | Brahmans' fans (tinted) |
| jewelledPlate | 128 | decal | gold, seed-pearls | F | throne plates |

Metals reflect a small designed environment (`textures.js`), turned down at
night so gold does not glow; their own `envMap` means the app's reflection
helper leaves them alone.

## What changed from version 1

- **Orientation.** Everything re-laid with the compass: the hall's open front
  faces west to the main stairs, and the arena is the open ground to the
  west. Version 1 had the front at -Z and the arena north.
- **Removed `gilded-ornament`.** Its only quote was Paes on a different palace
  building and is outside the excerpt; the gold is now only where Paes
  records it (throne and jewels).
- **Removed `pennants`.** No basis in the festival text.
- **Removed `state-umbrellas` from the dais.** Paes puts the two umbrellas
  with the king's horse at night, so they are now part of `kings-horse`.
- **`caparisoned-elephants` became `festival-elephants`.** The "velvet and
  gold" caparison came from the army review after the festival, outside the
  excerpt; cloth colours are now marked designed. The elephants move between
  morning and night positions and gain riders at night.
- **Torches are night-only** and moved from the platform edge and roof parapet
  (not in Paes) to round the dais and round the arena (in Paes).
- **Hall detail.** Cruciform bracket capitals, a two-layer beam grid, a sloping
  eave on exposed rafters, a lime-plastered roof and parapet with kutas, and
  gilt finials removed. Confidence stays `evidenced` for existence, with the
  form called designed.
- **Throne** gains the gold idol among roses, the span-high head-dress and the
  anklet (all in Paes).
- **New people and animals** (13 elements), textures, and the Paes verbatim
  check in `tools/check_evidence.mjs`.

## What changed in version 3 (surfaces)

- New texture library (above); every textured surface at real size.
- Geometry added only where a texture needs a surface: fan festoons and
  patterned panels along the eaves (replacing swags), border-band strips on
  the beams, a plastered back wall with a painted field, a dado and a frieze,
  copper-gilt step nosings, tent-curtain walls for the cloth room, fringes on
  horse trappings, caparison bands, fringes and bells and a painted face
  cloth on the elephants, shield faces, horsehair plume heads, and bare feet
  on every figure.
- No confidence level changed.

## Triangle budget

Measured by building the restoration in Node with three.js r170 (a scratch
copy of the module the app pins, not installed in the project):
**100,532 triangles**, under the 120k budget, 6 lights, 117 meshes,
37 materials.

| Group | Triangles |
| --- | --- |
| Hall, pillars, hangings, cloth room, dais | 23,188 (pillars 12,556) |
| Scaffolds | 3,476 |
| People (with props, feet and the dance galleries) | 55,328 (maids 24,000) |
| Horses (with umbrellas and the equerry) | 9,760 |
| Elephants and riders | 6,880 |
| Torches | 1,900 |

## What the texts and reference do not settle

- **Identification.** Paes never names or measures a stone platform. Equating
  the House of Victory with the Mahanavami Dibba is the scholarly reading; at
  least one scholar is reported to question it (not opened).
- **Which side was the front, where the gates, verandahs and scaffolds stood.**
  All placed by reasoning recorded above.
- **The hall's plan, height, roof, material and colours.**
- **Ground level.** REFERENCE.md measures about -7.6 on the north, west and
  east; `site.json` still carries `groundY = -7.88`. The restoration uses -7.6
  so feet meet the scanned ground.
- **Dress.** Only the king's white-and-gold, the maids' silk, collae, pearls
  and gold, the dancers' gold, the porters' silver canes and the riders'
  quilted tunics are recorded. Everything else about dress is designed.

## Added 2026-11-13: the platform as built, the arena, and remodelled figures

| Element | Confidence | What rests on evidence | What is designed |
| --- | --- | --- | --- |
| `rebuilt-platform` | evidenced | Tier outlines, ledge heights and the west stair are fitted to cross-sections measured on the scan: top X -18..17, Z -17..17; ledges at about -2.2, -4.8 and -6.3 m, stepping out 1.6, 2.8 and 4.0 m; a straight flight in the middle of the west side between two landings at about -4.6 m. Paes: "they go up to it by staircases of stone". | Clean edges, mouldings, parapets, cheek walls, block sizes; the frieze drawings (subjects from descriptions, drawings ours); granite and schist shades; bare stone (no source on plaster or paint). |
| `arena-enclosure` | evidenced | Paes names the wall, the battlements with lamps, the gate tower, the verandahs and the flagstone terrace. | Every size and position: enclosure 88 m by 70 m, wall 4.2 m, gate in the west wall, verandah depth, white plaster (by analogy with the palace courtyard). One gate is shown; Paes describes two. |

In the 1520 and festival views the scan is hidden and these two elements stand in its place. The Today view still shows the scan.

Figures were remodelled the same day (jointed limbs, faces, hair, draped dress, jewellery; horses and elephants with fuller anatomy and harness). This changes how they are drawn, not what is claimed: counts, places and recorded dress are as before. Body shapes, faces, hair, poses, the small differences in height and stance between figures, the sash on the tunics, the Brahmans' thread, and all harness beyond "bridles all gilded", flowers, trappings, fringes and bells are designed. The wrestlers now sit at the foot of the rebuilt middle staircase.

## Added 2026-11-14: hall objects in detail, and writing

Objects remodelled (what is claimed about them is unchanged; the forms are designed):

- `elephant-pillars`: moulded pedestal, the forequarters of a carved elephant about 1.1 m high standing out of the lower block, vase neck, eight-sided shaft with a gilt band, upper block with medallions, lotus capital, and bracket arms with hanging buds. Paes gives only "pillars shaped like elephants".
- `throne-dais`: moulded dais with two steps and a red cloth; throne with turned legs, an arched back with flame points ("round top"), seated gold lions, a small seated idol under an arch among roses, the head-dress and anklet on cushions, two censers and a bowl of offerings.
- `festival-torches`: turned brass lamp stands round the dais; arena flambeaux on round poles in stone sockets with iron baskets and cloth heads; teardrop flames.
- Courtiers' tall caps are now pale figured cloth; only the king's is brocade (Paes: "a cap of brocade"). Dancers' skirts are dotted cotton in designed colours.

### Writing (`inscriptions`, artistic)

Rules: nothing is written on the monument; only attested words are written out; every placing is invented and labelled so; lines that are only suggested are plain strokes, never made-up words; letters are the device's modern Kannada font, not the hand of 1520.

| Object | Text | Reading | Attested where | Invented |
| --- | --- | --- | --- | --- |
| Two banners before the hall | ಶ್ರೀ ವಿರೂಪಾಕ್ಷ | Śrī Virūpākṣa, "Holy Virupaksha" | The kings' sign-manual at the end of their copper-plate grants, in Kannada letters (Dikshit, Ep. Ind. 30, Sangli Museum plates of Krishnadevaraya, 25 September 1512) | That it was ever written on a banner; the banners themselves; the sun and moon device |
| Copper plates beside a scribe | ಶ್ರೀ ವಿರೂಪಾಕ್ಷ at the foot of the last plate | as above | Same record: five plates about 7 by 10 inches with rounded tops and a ring hole; body in Sanskrit verse, Nagari letters (not reproduced) | The scribe, the stand, and a grant being present at the festival |
| Stone by the gate | ಶಾಲಿವಾಹನ ಶಕ ವರ್ಷ ೧೪೩೦ ಪಟ್ಟಾಭಿಷೇಕೋತ್ಸವ ಪುಣ್ಯಕಾಲದಲು | "In the Shalivahana Shaka year 1430 ... at the holy time of the coronation festival" | Date line of Krishnadevaraya's coronation record at the Virupaksha temple, Hampi (Kielhorn's list no. 502, Ep. Ind. 7 appendix p. 85, citing Ep. Ind. I p. 363; year printed "1430 (for 1431)") | A stone here at all: the real one is at the temple. The Kannada spelling is back-transliterated from the Roman text and unchecked against the stone; the middle of the line is left out |

Not done: mason's marks (they would sit on the platform's own stone), and any copy of period letter shapes.

### Triangle count, measured 2026-11-14

The restoration draws about 528,000 triangles in total (`window.hampiDebug.budget()` with `?debug`). The largest groups: elephant pillars 100,600; night horse lines 95,300; maids of honour 77,800; palace women 52,900. The "Triangle budget" table above predates the remodelled figures and is out of date. Frame rate on a phone has not been measured at this count.

Measured again on 2026-11-15 after trimming: about 407,000 triangles in total. Limb segments lost their hidden end caps, and the large distant groups (night horse lines, both processions, captains, guard) use a lighter version of each figure. Largest groups now: elephant pillars 82,600; night horse lines 59,500; maids of honour 53,000; palace women 32,300. The daytime view draws about 225,000 of these (worked out from the per-group counts and which groups each view shows) and the night view about 380,000. Still not measured on a phone.
