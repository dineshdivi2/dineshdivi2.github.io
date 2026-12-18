import { buildLandscape } from '../../../src/restoration/landscape.js';
// Restoration of the Chennakeshava temple court at Belur as it stood about
// 1870, before the main temple's tower came down.
// createRestoration(THREE, site, evidence) -> { group, elements, setMode,
// setEvidenceTint, update }. The builders below are this site's; the shared
// engine (src/restoration/engine.js) assembles them.

import { loadBay } from './bay.js';
export async function prepare(){
  return {bay:await loadBay()};
}
import { assembleRestoration } from '../../../src/restoration/engine.js';
import { computeLayout } from './layout.js';
import { buildCourt, buildTank, buildOtherBuildings, buildFrontHall, buildGateTower, buildLampPillar } from './court.js';
import { buildMainTemple, buildMainTower } from './temple.js';
import { buildStreet, buildArcadeFloor, buildArcade, buildPond } from './precinct.js';
import { buildPeople, buildTrees } from './life.js';

// Element id -> builder. Ids must match evidence.json
// (tools/check_evidence.mjs reads this table).
const BUILDERS = [
  ['landscape', buildLandscape],
  ['court-and-wall', buildCourt],
  ['east-street', buildStreet],
  ['tank', buildTank],
  ['pond-shelters', buildPond],
  ['arcade-floor', buildArcadeFloor],
  ['hall-ceiling', buildArcade],
  ['other-buildings', buildOtherBuildings],
  ['gate-tower', buildGateTower],
  ['front-hall', buildFrontHall],
  ['main-temple', buildMainTemple],
  ['main-tower', buildMainTower],
  ['lamp-pillar', buildLampPillar],
  ['people', buildPeople],
  ['trees', buildTrees],
];

export function createRestoration(THREE, site, evidence, assets) {
  return assembleRestoration(THREE, { builders: BUILDERS, layout: {...computeLayout(site || {}), bay:assets?.bay}, evidence });
}
