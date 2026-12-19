# Walking the two sites

Open either reconstruction without a saved view. Drag to look, walk with WASD,
arrows or the touch stick. **Quick Highlights** lasts 37 seconds and
**Cinematic Journey** lasts 86 seconds at Hampi or 87 at Belur at 1×. Both
combine grounded walks with cuts to wider views and close-ups. Use **Next
landmark**, pause, the position slider or the 0.5×–4× selector to change pace.
Dragging takes over from the guide. **Detailed walk** keeps the continuous
grounded route and measures the slider in metres. Map projects distance
along the main approach axis. Select a stop, then open Map for its evidence
or compare it with the drone scan. Discover includes overhead views, mirror
and parrot studies, and the tower. The Hampi cinematic route ends at the
festival overlook. The festival clock remains independently controllable.
Share captures the viewpoint and period.

## Reading the reconstruction

* Hampi, around 1520. Paes describes the entries and enclosure in the
  site's Paes excerpt, lines 9–18. The western approach in this model conflicts
  with the east direction in Sewell's translation. Gates, waiting shades, the
  road, spectators, positions of animals, the timber grid and ceiling treatments
  are proposals. The secondary cloth canopy illustrates a possible hierarchy of
  spaces. It does not establish what was above the surviving platform.
* Belur, around 1870. See [the nomination plan](https://whc.unesco.org/document/195264#page=51)
  and [Narasimhachar](https://mdl.mandayamsabha.in/uploads/book/bk_1602063896.pdf),
  pp. 9–10 and plate II. The approach through the offset bay responds to the
  column grid. See the site's EVIDENCE.md for the hall section and shops.
  Twenty screens and forty original bracket positions do not establish the
  occupied positions in 1870. Two losses reported in 1919 do not date the
  losses. The two close-ups are interpretations. Hidden tower faces and the
  assumed historical camera remain provisional.
* The gaze turns, exact light direction, planting, gestures, animal markings,
  wrapped hems, dyes and polish are artistic choices. Daylight favours the
  west reliefs at Hampi and rakes across the east facade at Belur. The two
  lighting studies do not represent a synchronized time of day.
* [Virtual Angkor](https://sensilab.monash.edu/research/virtual-angkor/)
  informed the eye-level encounters. [Digital Giza](https://giza.fas.harvard.edu/about/)
  informed the links between a location and documentation. Neither supplies
  archaeological evidence for these sites.

## Scale and checks

The eye sits 1.60 m above the sampled surface with damped stair transitions.
The on-foot lens adapts to viewport shape. No automatic bobbing. Overhead
hall beams have a separate mesh so floor queries skip them. The doorway
test checks their clearance as well as tread rise. The route is a modern
visitor itinerary. Free walking still has limited collision coverage.

**Tabletop AR** starts with transparent surroundings. Select **Use life-size**
and tap the floor to align the near stair foot to that surface. Switching
scales requires fresh placement. Hold and drag **Glide** to move relative to
where the phone points. Precision, Walk, Explore and Fast run at 0.5, 1.5,
5 and 12 m/s at life size, and 4, 10, 32 and 60 model m/s on a tabletop.
Open **Landmarks and height** for named locations, height presets, ground
following at life size and rotation. **Reset travel** returns to the original
placement. **Place again** changes the anchor. Tap the model to inspect.

**Immersive World** fills the view with the historical setting and uses the
phone's tracked pose where WebXR allows the exit controls to stay on screen.
In the regular browser view, turn a supported phone or drag the scene to
look. Stay stationary and travel with the controls. Virtual glide can pass
through geometry. Transparent AR offers surface placement. Geographic
alignment and real-world occlusion are outside this implementation.
Physical phone tracking and device performance remain untested.

The original drone scan downloads when opening **Today** or **Compare**.
Both views share the decoded scan for the rest of the visit.

In Edge at 1024 × 640 with effects disabled for matched views, west stair
changed from 145 calls and 628,304 submitted triangles to 148 and 715,372.
Belur street changed from 129 and 1,058,601 to 131 and 1,190,142.
Estimated restoration texture allocation stayed at 67,653,824 and 61,592,917
bytes respectively. These figures exclude other GPU resources. The renders
are not mobile frame-rate measurements. The historic triangle target is deferred.
