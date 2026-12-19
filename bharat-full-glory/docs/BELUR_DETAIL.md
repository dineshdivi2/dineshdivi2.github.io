# Two figures at Belur’s east door

From the court, face the door and look up on your left. The nearer figure raises a mirror. The next carries a parrot. In the model these are L1a and L1b. They have their own meshes and keep separate selection IDs. Both the baked east portal and the procedural fallback use the same figures.

## What informed the sculpture

- [Narasimhachar, The Kesava Temple at Belur, 1919, p. 6 and Plate XVI](https://upload.wikimedia.org/wikipedia/commons/a/af/The_Kesava_Temple_At_Belur_Vol._1.pdf#page=50) describes the brackets projecting from the screen pillars. See [the local transcription](../sites/belur-chennakeshava/sources/narasimhachar-1919-excerpt.txt), lines 217–230. The account supports the bracket arrangement and records losses. It does not establish both sculptures’ positions in 1870.
- [YatrikaOne’s Darpana Sundari photograph and placement note](https://yatrikaone.com/belur-chennakeshava-temple-darpana-sundari/) guided the placement of the pair, tilted stance, flanking group, head ornament and mirror. [Another photograph on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:BelurCTM_01_Darpana_Sundari.jpg) identifies the raised hand as the figure’s left.
- [YatrikaOne’s Shuka Bhashini](https://yatrikaone.com/belur-chennakeshava-temple-madanike-shuka-bhasini/) informed the parrot and the three small companion figures. The [numbered photographic sequence](https://karnatakatravelogue.blogspot.com/2013/01/madanikas-of-belur-chennakeshava-temple.html) describes the bird perched on her right hand. No photograph is embedded or used as a texture.

## Limits of the reading

The two Blender bodies use individually posed leg, torso, shoulder and hand sections fused by voxel remeshing. The frontal studies follow the two YatrikaOne photographs linked above. For the parrot, the photograph and its caption place the bird on the viewer�s right, differing from the numbered sequence. The opposite wrist ends at the cuff as photographed. Its condition in 1870 remains unknown. The enlarged disc of hair, carved facial planes, girth of the limbs, finger positions and hanging ties are interpretations. The reverse surfaces are inferred. Run `blender -b -t 4 -P tools/belur_figures.py` from the repository root to regenerate the two runtime bodies. The faces, attributes and ornaments are generated in `madanika.js`. The foliage, ornaments, folds and attendants are simplified. The attendants’ offerings and the monkey described in the mirror group are unresolved. The design leaves out inscriptions because a reading and stone location have yet to be verified. Other bays retain repeated figure studies.

The portal cornice projects 1.32 m in this model. To leave the two silhouettes visible, five progressively projecting courses extend from each pillar beneath a turned pedestal. The rear support continues to a horizontal bearing block at the eave. The stone lengths, course breaks, projection and 117 mm shift of the L1a support along the screen to clear the portal are construction hypotheses. These dimensions have no survey status.

For a geometry check, run the picking and door checks described in the repository. From a camera at (21.94, 6.38, 3.30), look at (20.26, 6.84, 2.96) for the mirror group. Move south to z = 5.90 for the bird. The face, torso and hand-held attribute should each select the same bracket in each view.

## Carving interpretation

The turned wrists, open vine curls, asymmetric hem, coiled hair and details of the
mirror rim and bird feathers are modelled interpretations. The elbow and wrist
profiles run along curved axes. Each group remains one selectable stone figure.

The doorway study retains the existing clear opening. Two banded shafts and their architrave project on either side following the [modern east view](https://yatrikaone.com/wp-content/uploads/travel/destination/India/Karnataka/Belur/ChennaKeshava/Entrance/East/E_17_1_987_1_east_entrance_1_rs_wm.jpg). Section, projection, finish and the junction with the older carved relief are interpretations. The turned collars, splayed corbels and inset ceiling panels of the lost Naganaikan Mantapam are comparative design choices. Its footprint remains based on Plate II. The lower shrine registers repeat anonymous figure and elephant studies. Their mouldings, spacing and poses have no individual attribution. A deeper
throat behind the inner bead provides a physical return. The swept petals, wing
feathers, muzzle, mane tips and leaf channels are interpolations in the Blender
depth bake. Only the reveal and projecting courses model actual undercuts.
A single depth field cannot show the hidden backs of carved leaves. No new
measurement or attribution is implied.

## Positions and approach

The east axis separates two runs of ten screen bays. Facing the doorway from
outside, L1 through L10 run south and R1 through R10 north. Each has two
model addresses, a and b. The twenty bays generate forty bracket slots.
The two losses recorded in 1919 are an aggregate observation. The cited text
does not locate them or identify relocated pieces. Treat every slot's 1870
occupancy as unresolved, including the two studies based on modern photographs.
The remaining figures use repeated gestures. They cannot identify individuals.

The jagati follows the regularised Plate II envelope. The moulding offsets,
pavilion seats, screen thresholds and reflected light under the eave are
interpretations. The upper east pavilions sit back on the shoulders of the
platform, keeping both bases supported and the oblique sightline clear.
The hall stairs, gateway trim, subsidiary shrine bays, shelter and wedding
hall details, elephant forms and drain covers are inferred construction.
Street plots, roof offsets, visitors and tree crowns are artistic.

The doorway check samples x = 82 to 21.8 m at z = 1.2 m. It tests the axial
route up to the landing only. It does not establish historical circulation
or access to the interior.
