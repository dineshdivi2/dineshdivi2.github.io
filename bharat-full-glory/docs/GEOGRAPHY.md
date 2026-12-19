# Ground and the Royal Enclosure

Modern elevations are local observations. Even where a surface survives, its condition today cannot establish the slope of a festival court in 1520 or the ground around Belur in 1870.

## Ground model

Run `python tools/ground.py assets/models` from the repository root with NumPy installed. The script applies the prepared GLB root matrices, filters by horizontal position and plausible ground height, then retains cells with at least 15 vertices and less than 45 cm of vertical scatter. It takes one median per cell. This is a low-relief surface estimate. Flat debris or paving can still bias a cell.

* Hampi has 188 retained cells on a 3 m grid. The reconstruction preserves its level walking court and blends the filtered heights into the margins outside the walls. Much of the scanned land remains inside the designed enclosure. The discrepancy at the southern platform base remains open. See [scan comparison](HAMPI_REGISTRATION.md).
* Belur has 208 retained cells on a 6 m grid. The court stays level. Beyond its wall the ground changes beneath the surrounding paths.
* The influence radius is 9 m at Hampi and 16 m at Belur. The weighted average fades out at gaps. The distant landscape now uses modern elevation samples. Local land cover is illustrative.

## Regional relief

Run `python tools/regional.py` with Pillow and network access. The generator reads [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) at zoom 12 in Terrarium format. SRTM terrain data courtesy of the U.S. Geological Survey. See [provider credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Each grid contains 35 by 35 bilinearly interpolated samples at 32 m spacing across 1,088 m, oriented with the site's approximate compass. Storage in decimetres does not imply decimetre accuracy.

The outer mesh begins about 174 m from the origin at Hampi and 172 m at Belur. The first rows blend in the height difference from the centre. Negative differences are compressed so that the flat ground sheet cannot hide lower terrain. Ground cover, individual outcrops, groves and street edges are designed. These modern heights do not establish ancient slopes, paths or drainage. The southern platform discrepancy is still open.

The height table adapts Perspectiv's [Hampi scan](https://sketchfab.com/3d-models/mahanavami-dibba-hampi-3d-scan-from-drone-9f2a30594cfc4141b8bd8ec94f6c85f5) and [Belur scan](https://sketchfab.com/3d-models/chennakeshwara-temple-complex-3d-drone-video-413169b595f846e1a5fd278f8c8a551d), both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The scans were aligned, scaled, filtered, sampled and interpolated.

## Royal Enclosure

The [ASI Hampi Circle booklet](https://www.asihampicircle.in/wp-content/uploads/2025/06/Royal-Enclosure-Booklet.pdf) describes the north-facing western hall, raised channel and structures 14–16. The model follows their relative arrangement. Distances below are designed offsets in metres from the Dibba in the viewer, with east positive X and south positive Z.

| Element | Model centre X, Z | Source constraint | Remaining choices |
| --- | --- | --- | --- |
| Western hall | −128, −4 | North approach and [hundred column bases](https://hampi360.com/34basement.html). [Square grid and alternative reading](https://commons.wikimedia.org/wiki/File:Hampi_si1308.jpg) | Plinth, roof, shaft heights, storeys and use |
| Stepped tank | −76, 82 | 22 m square, 7 m deep, five landings with 9, 7, 5, 3 and 1 stepped groups per side | Intermediate rises, colour and water level |
| Chamber | −56.75, 82 | North opening, surrounding columns and 2 m square schist platform | Brick finishes, size and height |
| Great Tank | −15, 82 | 67 by 22 m, platforms with four columns | Section, water level and platform widths |

The raised channel is a short fragment. Its junction, supports and reconstructed height are illustrative. The palace basements, other tanks, passages, exterior perimeter and individual palace roofs remain unresolved. These buildings share the scene with a hypothetical reading of Paes's arena. Their coexistence has yet to be demonstrated. Use the Royal Enclosure, Five landings and Hundred-column hall cameras to review the model. The walking area remains centred on the original arena.

### Precinct circulation and water

The western hall's north stair leads to a flush central band between the two middle files of posts. Two posts frame the north doorway of the chamber between the tanks. The chamber gallery remains open above the schist dais. Crossings interrupt the raised gutter edges at the gallery approaches. Palm groups, tread profiles, stone bands and timber bearings are design choices.

In the model the stepped tank water sits 5.34 m below the apron, just above the fourth landing. The Great Tank water sits 1.82 m below the apron. The sheets meet the risers at those heights. A 56 cm wide open channel turns toward the stepped tank. Its surface is static and its projected lip indicates the intended outlet. There is no surveyed hydraulic gradient or simulated flow.

At 10 cm sample spacing along the hall axis (X -128, Z -35 to 13), the largest rise was 16.8 cm. At the chamber (X -56.75, Z 68 to 81.8), the last rise onto the dais was 37 cm. The south approach to the stepped tank (X -76, Z 97 to 93.1) met the coping with a 7 cm rise. These checks sample the model's floor geometry, independent of the viewer's walking limits.

The updated precinct stills are captures of the morning viewer. The registration check also samples these three paths in both directions with the walking camera’s clearance rules. The lintel and gallery beams remain pickable but are excluded from floor hits.

## Settlement and survey references

The [Vijayanagara Archaeological Atlas](https://vmis.in/vaa-maps/view-maps) provides online access to surface archaeology from the Vijayanagara Research Project. Its 275 sheets cover nearly 25 km² at 1:400 and record topography and numbered remains. [Fritz and Michell’s Royal Centre plan](https://s3.us-east-1.amazonaws.com/media.archnet.org/system/publications/contents/4739/original/DPC1428.pdf#page=1) places the Royal Centre amid rocky enclosures, roads and cultivated land. These surveys inform broad landscape relationships. The historical districts, their rooflines and the locations of individual buildings remain illustrative. No atlas sheets are reproduced or redistributed. Seek separate rights before incorporating published map images or tracing them into distributable assets.

The existing Perspectiv downloads match the published complex scans in coverage and triangle count. The [KSCST terrestrial scan inventory](https://www.kscst.org.in/it/pdf/idh_hampi_progress_upto_Nov2016.pdf#page=2) specifically lists Mahanavami Dibba, Hazara Rama, the stepped well and the large public bath. The [Karnataka Digital Heritage programme](https://www.kscst.org.in/kdh.html) reports generating point clouds, meshes and engineering drawings. A public download and redistribution licence for the relevant assets could not be verified. For Belur, the [UNESCO interpretation proposal](https://whc.unesco.org/document/228343#page=7) identifies terrestrial and drone photogrammetry and LiDAR as planned documentation. The proposal does not supply a downloadable survey. Perspectiv’s [CC BY Belur wall scan](https://sketchfab.com/3d-models/belur-pathaleshwaraswamy-temple-wall-aac698c1c989458eba21db12c190a58f) covers the separate Pathaleshwaraswamy shrine and could serve as comparative material. Both existing Today scans are retained.
