# Full Glory · December 2026 build

[Blender doorway study, matched renders and material brief](MATERIAL_STUDY.md)

The [plan](RESTORATION_PLAN.md) tracks work through independent sign-off. This build implements visual studies for phases 1–5. Phase 6 remains open. The Today models have not changed.

## Explore

Choose a site from the title, then step through the numbered views or select a destination in Views. Switch periods at the same camera. Tap geometry for the supporting record. Sound starts muted. The synthesized wind, birds, bell tones and festival pulse are creative choices. Browsers without WebGL 2 get still renders with field notes and source links. See [the current tour and asset notes](EXHIBITION.md).

## Camera continuity (P0)

Today and the historical periods now use the same opening pose at each site. Switching periods keeps the camera in place. After the controls load, the projection stays fixed until the viewport changes size, even if captions wrap differently. Explicit views clear residual orbit motion. Removing the 84° polar limit lets an eye-level camera look up at a roof. The orbit guard still keeps the camera at least 0.6 m above the nominal ground. The backdrop floor sits below the scan bounds so it does not cover low areas such as the Belur tank.

For a regression check, frame the Belur doorway from below, switch to Today and back, then drag the Compare divider. Check the framing against a surviving edge of the doorway. Repeat after a drag with reduced motion enabled and in portrait orientation. A shared projection alone cannot establish historical alignment.

## Hampi

The morning offering, seated captains, paired east flights, southern approach, western facing, gate sequence and distant terrain extend the previous reconstruction. Unsupported lettering is omitted by default. See the [source register](SOURCE_NOTES.md) for the status of the House of Victory. The hall identification, intermediate gate, roof and exact extent of the eastern chamber remain conjectural.

The gate and hall records flag a directional conflict. Sewell’s translation of Paes places a gate on the east side and uses an ambiguous northern reference for the hall. The model places both gates to the west and the hall on the east side of the arena. The repeated relief has its own artistic record, `stair-procession`, separate from the platform geometry.

In the local frame, sampled scan heights around the west, north and east approaches are about −7.70, −7.39 and −7.80 m. Southern samples near z = 24 range from −9.6 to −10.2 m. The reconstruction keeps a nominal −7.6 m court. Its southern ground contact needs a terrain survey. The architectural phases and the geometric tiers are separate questions.

The 214-second night sequence compresses the account. The cars enter at 6 s. Two horse circuits start at 16 and 38 s, followed by ranks at 60 s and the officiants at 64 s. The three lamp circuits begin at 76, 112 and 148 s. The departure starts at 184 s. Group arrangements use cuts. The horses use separate leg pivots. The elephants use a four-beat stride with weighted deformation. Foot contact, crowd spacing, tack and poses still need close work. Use `?site=mahanavami-dibba&time=104#festival` for a repeatable pause.

The offering study revises the king’s reach, the priest’s basket and the petal paths. Shared figures use revised hands and a Blender study of the face and torso. Rebuild `src/restoration/anatomy.js` with `blender -b -t 4 --python-exit-code 1 -P tools/portrait.py`. These features are invented. At night, light patches follow the moving lamps and suggest torchlight between the scene lights. The procession audio follows the festival clock and selected moving subjects. Pausing leaves the ambient background audible when sound is on.

## Belur

The [1919 survey](https://upload.wikimedia.org/wikipedia/commons/a/af/The_Kesava_Temple_At_Belur_Vol._1.pdf) informs the footprint and screen compositions. Plate II was traced at 1050 px wide with east downward. The approximate map in metres is x = (v − 558)/7.44, z = (625 − u)/7.44. The gate is an alignment point. Against the existing model, the lamp pillar differs by about 3.2 m and the tank centre by roughly 7.8 m. Retain the uncertainty rather than stretching the entire plan to fit the tank.

Compare R1 and L1 with Plates XIII and XV. The ten figural screens use the survey’s subjects, with layered figures and attributes. The ten geometric positions are inferred and their patterns invented. The twenty records give left and right as seen facing the east doorway. Each cites a line range in the local transcription. The revised main tower has a broader ledge, a tapering five-tier body and a low scalloped cap. These proportions are a visual reading of KITLV 92157. The printed description gives 38 surviving brackets and 18 signed figures. Forty modeled slots and 80 wall positions do not establish individual occupancy in 1870. The rear view and tower are provisional pending calibrated photographic overlays and another dated angle. The sanctum interior remains outside scope.

## Engineering checks and next asset study

Run `node tools/check_evidence.mjs` from the repository root. It checks the evidence schema, builder IDs, all twenty screen keys and quoted text against registered excerpts, including supplied line ranges. A reference note can pass a range check without a verbatim quotation. The check cannot validate an interpretation or identify a figure on the model.

Run `node tools/check_scenes.mjs /absolute/path/to/three.module.js` with Three r170 for current scene estimates. The Node run counts visible instances before culling and uses procedural fallbacks. It excludes scans and extra render passes. Browser-loaded relief and shadows can change the actual cost. See [the exhibition notes](EXHIBITION.md) for the surface check and remaining device tests.

Start with one Belur doorway bay. Preserve the screen openings, deep undercuts, figures and jamb silhouettes as geometry. Sculpt from the plates and bake fine relief and local occlusion into textures. Export a small GLB with stable detail IDs. Compare front and oblique views at equal exposure against the procedural version. Reject a change that loses openings, merges evidence targets or adds detail unsupported by references. For Hampi, prioritize a seated spectator and rigged horse before duplicating the crowd.
