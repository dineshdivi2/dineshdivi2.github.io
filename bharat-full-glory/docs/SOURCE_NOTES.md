# From historical records to visible decisions

[Back to the 33 tasks](RESTORATION_PLAN.md) · Review based on `9029a2f`

Start with the question a visitor could ask about the thing they just tapped. A passage can establish a procession's order without locating its path. A photograph can constrain a curve without settling the material beneath it. A later measured plan can locate surviving work while including additions from another period.

At this revision `node tools/check_evidence.mjs` passes for 23 Hampi and 11 Belur records, including one scan per site. It matches 70 festival and 22 other court quotations for Paes and 25 quotations for Narasimhachar. Repeated quotation checks do not count as independent witnesses. The check cannot settle a translation, date, building identity or interpretation.

| Example claim | Support | Treatment in the scene |
| --- | --- | --- |
| Hampi captains watched from low verandahs | Paes, festival, lines 18–20 and 86–90 | Seat them there. Treat the number, exact spacing and poses as design choices. |
| The surviving platform carried a particular roof in 1520 | Surviving column footings, ambiguous association with a textual building | Show the selected hypothesis with a visible qualification. Save alternatives in the evidence note. |
| Belur's main tower had a curved profile | KITLV 92157, subject identification to confirm | Fit the visible profile. Mark its concealed faces, precise dimensions and finish separately. |
| The court scene on Belur R1 depicts a named king | The 1919 author reports an attribution | Attribute the reading to the author and preserve uncertainty about the sitter. |

For each new claim save the site, object ID, claim, target period, source date, edition or photograph ID, page or crop coordinates, visible observation, inference, alternatives, rights, reviewer and status. Keep transcriptions untouched. Store normalised spellings, translations and corrections alongside them. Distinguish material used for comparison from material cleared for redistribution.

## Hampi

### What to test against the platform

**Read** — ASI Hampi Circle, [Royal Enclosure booklet, structure 1](https://www.asihampicircle.in/wp-content/uploads/2025/06/Royal-Enclosure-Booklet.pdf#page=3). The description covers staggered construction, paired east stairs sharing a carved chamber, west stairs, the shorter south approach, later green facing on the lower west stages and footings above. The present `platform.js` only creates the western ascent. Survey all three approaches first. Deciding which phases belonged to the 1520s is a separate task.

**Conflict to keep open** — The ASI [Royal Enclosure overview](https://www.asihampicircle.in/royal-enclosure-area/) describes a seven-storey structure. Paes describes a one-storey House of Victory in the English translation. The booklet supports a pillared structure without settling this roof. The passage does not identify the platform by its modern name. Different structures, building phases or readings remain possible. Trace the archaeological basis of the taller proposal and check the Portuguese term `terrea` in context before selecting a new silhouette. The current 23 × 21 m hall and 43 pillars are model choices.

**Spatial test** — Compare the proposed entrance-to-hall route with the [scan notes](../sites/mahanavami-dibba/docs/REFERENCE.md) and an excavated plan. Place successive gates and the intervening open space first. Check the relative position of the audience hall, platform, arena, paired buildings, palace access and spectator verandahs. Document orientation conflicts. Do not mirror the plan solely to make the translated directions fit.

### Festival sequence

The line numbers below refer to [the repository's festival excerpt](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt), including its four header lines. The source is the account by Domingo Paes, c. 1520–22, translated in Robert Sewell, [A Forgotten Empire](https://www.gutenberg.org/cache/epub/3310/pg3310.txt), 1900. It is an eyewitness account transmitted through an edition and translation.

| Lines | What to show or check | Risk to avoid |
| --- | --- | --- |
| [9–29](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L9-L29) | Gate sequence, seated observers, open hall, elephant-shaped supports, terrace and stairs | A single gate and standing rows erase distinctions in the description. |
| [29–59](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L29-L59) | Eleven temporary timber stands, crimson and green hangings, two dancing circles, neighbouring buildings | The detailed ceiling and wall textiles belong to adjacent buildings in this passage. Extending them to the hall is analogy. |
| [60–83](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L60-L83) | Cloth enclosure, dais, throne, sacred figure among flowers, state jewels and the king's cushions | The throne and the king's seat have different occupants. |
| [84–135](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L84-L135) | Morning appearance and rose offering, eleven horses, four elephants, officiant and curtains | Select one instant. Keep subsequent actions distinct. |
| [140–221](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L140-L221) | Afternoon court, spectators and performances | Check whether a group should still be present in the evening. |
| [222–245](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L222-L245) | Illuminated boundary, entertainments and cars | Establish the arena lights before the moving lamps arrive. |
| [246–273](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L246-L273) | Decorated horses and state umbrellas, two circuits, five or six ranks and a ceremonial visit | The model's five rows of six are a staging decision. Keep room for a procession around them. |
| [275–313](../sites/mahanavami-dibba/sources/paes-festival-excerpt.txt#L275-L313) | Doorkeepers, attendants, musicians and porters precede roughly sixty lamp bearers with helpers. Three circuits, retirement, then departure of horses and the elephants' appearance | Avoid a perpetual two-abreast loop. Keep helpers visible and distinguish approximate counts from exact ones. |

**Use as analogy** — [Other passages from Paes](../sites/mahanavami-dibba/sources/paes-materials-excerpt.txt) describe other rooms, audiences or occasions. The [materials notes](../sites/mahanavami-dibba/docs/MATERIALS.md) also use Lepakshi paintings. Use these to test fabric construction and motif families. Record the date, place and occasion whenever a pattern crosses contexts.

**Acquire next** — Look for the Vijayanagara Research Project plans through [VMIS](https://vmis.in/vaa-maps/maps-category), excavation phase reports and A. L. Dallapiccola's work on the Great Platform reliefs. Locate the Portuguese narrative in David Lopes's edition of the chronicles of Bisnaga and check the hall, circulation and cloth terms. Compare earlier accounts such as Abd al-Razzaq separately. Check local dated inscriptions against their editions and findspots before placing readable text. These are research leads. No plan or original-language reading from this queue has been used as a measurement.

## Belur

### Control views and dating

The [repository credits](../sites/belur-chennakeshava/sources/CREDITS.md) identify the images, collections and rights. Keep the c. 1870 horizon even when using later documentation. A surviving carved detail is stronger evidence for shape than for its condition at that date.

| Material reviewed | Use | Limitation |
| --- | --- | --- |
| [KITLV 92157, c. 1870](../sites/belur-chennakeshava/sources/tower-c1870-kitlv-92157.jpg) | Register the rear silhouette against the base, attached shrine and eave. Compare row spacing, curvature, dome and terminal detail. | The repository infers the building identity from the base and attached shrine. The catalogue title is broad. A single camera cannot settle hidden geometry or colour. |
| [Tripe, gate, c. 1855](../sites/belur-chennakeshava/sources/gate-c1855-tripe.jpg) and [lamp pillar, 1854](../sites/belur-chennakeshava/sources/lamp-pillar-1854-tripe.jpg) | Fit the gateway and triangulate the pillar, hall and small tower using overlapping landmarks. | These views precede the target by about 15 years. Check for repairs. The pictured small tower's identity is open. |
| [Narasimhachar, Plate II](../sites/belur-chennakeshava/sources/plan-1919-narasimhachar-plate-ii.jpg) | Compare footprints and court dimensions against the printed scale and modern registration. | East is at the bottom. Correct scan distortion before measuring. Check each building for changes since c. 1870. |
| [Plate I](../sites/belur-chennakeshava/sources/south-view-1919-narasimhachar-plate-i.jpg) and [Plate III](../sites/belur-chennakeshava/sources/temple-south-view-1919-narasimhachar-plate-iii.jpg) | Check south elevation, roof turrets, eaves and pillar setting. | Later monochrome views give weak evidence for pigments and patina. |

**Measured drawings located** — [UNESCO nomination, Annexure 2, INTACH Bengaluru](https://whc.unesco.org/document/195266). The indexed Belur set includes A-01 site, A-03 roof, A-04 floor, A-06 site section, A-07 east elevation, A-08 longitudinal section, A-10 pillar types, A-11 door jamb and A-12 base details. The sheet list was checked. No dimensions have been extracted. Confirm the actual doorway on A-11 before applying its profile to the exterior. Modern drawings require a change history.

**Independent views to obtain** — British Library [Dixon, Photo 1000/24(2330)](https://searcharchives.bl.uk/catalog/041-003129359) describes the east façade with a tower behind it and points to another print, Mss Eur G91 (213). [Lyon, Photo 212/6(14)](https://searcharchives.bl.uk/catalog/041-003056758) describes an attached shrine and its friezes, 1867–68. Catalogue descriptions were checked. The images were unavailable for fitting. Use a distinct photograph for validation. Two prints of one exposure count once.

**Epigraphy to verify** — Check Belur 58 and 71 for foundation history, 24 for repairs and 63 for the finial against the Hassan inscription editions and the monograph appendix. Track the component and date each record addresses. A recorded finial in 1387 cannot prove the entire exterior was gilded in 1870. The current evidence establishes neither a precise demolition year nor the original 1117 tower shape.

### Ten carved screens

[R. Narasimhachar, The Kesava Temple at Belur, 1919](https://archive.org/details/in.ernet.dli.2015.189338) · [Local transcription, lines 114–215](../sites/belur-chennakeshava/sources/narasimhachar-1919-excerpt.txt#L114-L215)

The renderer reuses `belurScreenScenes` for ten different reliefs. Count outward from the east doorway on each side. R and L follow the author's terminology. The code reads right as north when facing the entrance. Verify this using fixed landmarks in Plates X–XV before locking positions. The names here are normalised from OCR and each identification remains subject to checking against the printed page.

| ID | Lines | Composition to draw and verify |
| --- | --- | --- |
| R1 | 123–134 | Kesava and attendants above a royal court attributed to Vishnuvardhana, with lions below. Check Plate XIII. |
| R3 | 136–158 | Bali's court and gift to Vamana, with the expanded Trivikrama episode. Preserve the narrative across registers. |
| R8 | 160–164 | Lakshminarayana, Krishna subduing Kaliya, then a group of musicians. |
| R9 | 165–170 | Four registers with Vishnu, Shiva on Nandi, directional guardians on mounts, then a battle. |
| R10 | 171–181 | Lakshminarayana above a Narasimha scene and repeated images of Prahlada. Check Plate XIV. |
| L1 | 183–191 | Yoga-Narasimha over a court attributed to Narasimha I, then lions. Compare the attendants with R1. Check Plate XV. |
| L4 | 197–199 | Seated Vishnu above the churning of the ocean of milk. |
| L7 | 200–206 | Vishnu, Krishna and Kamsa, elephant and wrestler episodes, then flute-playing with animals. |
| L9 | 207–209 | Ranganatha reclining on a carved serpent. Preserve the long horizontal composition. |
| L10 | 210–215 | Lakshminarayana above Hanuman and Garuda contesting an object split by a discus. Keep the author's uncertainty about the object. |

The remaining geometric positions by elimination are **R2, R4, R5, R6, R7, L2, L3, L5, L6 and L8**. Compare the pierced openings and borders against Plates X–XII. The text alone does not supply ten complete patterns.

**Bracket figures** — [Lines 217–230](../sites/belur-chennakeshava/sources/narasimhachar-1919-excerpt.txt#L217-L230) give 40 original figures and two missing when described. A later OCR number reads 88. Verify the printed number, 18 signatures and locations against Plates V, VI, XII, XIII, XV and XVI. A loss recorded by 1919 may have happened after 1870. Mark unknown positions pending earlier evidence.
