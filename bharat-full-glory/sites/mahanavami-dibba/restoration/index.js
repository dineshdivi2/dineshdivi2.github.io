import { buildLandscape } from '../../../src/restoration/landscape.js';
// Restoration of the Mahanavami Dibba and its festival, c.1520.
// createRestoration(THREE, site, evidence) -> { group, elements, setMode,
// setEvidenceTint, update }. See SPEC.md, sites/mahanavami-dibba/docs/REFERENCE.md, sites/mahanavami-dibba/docs/EVIDENCE.md.
// The builders below are this site's; the shared engine
// (src/restoration/engine.js) assembles them. Synchronous, no fetch, no globals.

import { buildRoyalCentre } from './royal.js';
import { assembleRestoration } from '../../../src/restoration/engine.js';
import { festivalSequence } from './festival.js';
import { computeLayout } from './layout.js';
import {
  buildPavilion, buildElephantPillars, buildClothHangings, buildClothShrineRoom,
  buildThroneDais, buildVelvetScaffolds, buildTorches,
} from './architecture.js';
import { buildRebuiltPlatform, buildStairProcession, buildArenaEnclosure } from './platform.js';
import { buildInscriptions } from './inscriptions.js';
import {
  buildKingAndCourt, buildBrahmans, buildFestivalHorses, buildFestivalElephants,
  buildWrestlers, buildDancingWomen, buildCaptains, buildGuard,
  buildNightHorseLines, buildKingsHorse, buildPalaceWomen, buildMaidsOfHonour,
} from './people.js';

// Element id -> builder. Ids must match sites/mahanavami-dibba/evidence.json
// (tools/check_evidence.mjs reads this table). Which modes show each element
// comes from the evidence entry's "modes".
const BUILDERS = [
  ['landscape', buildLandscape],
  ['rebuilt-platform', buildRebuiltPlatform],
  ['stair-procession', buildStairProcession],
  ['arena-enclosure', buildArenaEnclosure],
  ['royal-centre', buildRoyalCentre],
  ['timber-pavilion', buildPavilion],
  ['elephant-pillars', buildElephantPillars],
  ['cloth-hangings', buildClothHangings],
  ['cloth-shrine-room', buildClothShrineRoom],
  ['throne-dais', buildThroneDais],
  ['velvet-scaffolds', buildVelvetScaffolds],
  ['king-and-court', buildKingAndCourt],
  ['brahmans', buildBrahmans],
  ['festival-horses', buildFestivalHorses],
  ['festival-elephants', buildFestivalElephants],
  ['wrestlers', buildWrestlers],
  ['dancing-women', buildDancingWomen],
  ['captains', buildCaptains],
  ['guard', buildGuard],
  ['night-horse-lines', buildNightHorseLines],
  ['kings-horse', buildKingsHorse],
  ['palace-women-procession', buildPalaceWomen],
  ['maids-of-honour-procession', buildMaidsOfHonour],
  ['festival-torches', buildTorches],
  ['inscriptions', buildInscriptions],
];

export async function prepare(){
  const image=new Image();
  image.src=new URL('../procession.webp'+(window.HAMPI_VERSION_QUERY||''),import.meta.url).href;
  await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  if(w!==1536||h!==192)throw Error('Invalid frieze size');
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  c.translate(0,h);
  c.scale(1,-1);
  c.drawImage(image,0,0);
  return c.getImageData(0,0,w,h).data;
}

export function createRestoration(THREE, site, evidence, relief) {
  return assembleRestoration(THREE, { builders: BUILDERS, layout: {...computeLayout(site || {}),relief}, evidence, sequence: festivalSequence });
}
