// worlds/registry.js — 10-Chapter Orthogonal MIDI Registry (40 Nocturne Cinema Worlds)

import { strataDiggerWorld } from './ch02_005_strataDigger.js';
import { expressLiftWorld } from './ch02_006_expressLift.js';
import { indigoDipWorksWorld } from './ch02_007_indigoDipWorks.js';
import { graniteVaultWorld } from './ch02_008_graniteVault.js';

import { pyramidTilesWorld } from './ch04_013_pyramidTiles.js';
import { kingsDraughtsWorld } from './ch04_014_kingsDraughts.js';
import { obsidianRinkWorld } from './ch04_015_obsidianRink.js';
import { relativityStairwellWorld } from './ch04_016_relativityStairwell.js';

import { celluloidFourWorld } from './ch05_017_celluloidFour.js';
import { alabasterRookWorld } from './ch05_018_alabasterRook.js';
import { gantryBay8World } from './ch05_019_gantryBay8.js';
import { calciteBenchWorld } from './ch05_020_calciteBench.js';

import { apothecaryBalanceWorld } from './ch06_021_apothecaryBalance.js';
import { crystalTwentyOneWorld } from './ch06_022_crystalTwentyOne.js';
import { ferryWaterlineWorld } from './ch06_023_ferryWaterline.js';
import { bathysphereTrimWorld } from './ch06_024_bathysphereTrim.js';

import { mesaPlankWorld } from './ch07_025_mesaPlank.js';
import { bullfrogCrossingWorld } from './ch07_026_bullfrogCrossing.js';
import { vernierBotanistWorld } from './ch07_027_vernierBotanist.js';
import { scissorJackPitWorld } from './ch07_028_scissorJackPit.js';

import { paperCraneWorld } from './ch08_029_paperCrane.js';
import { parlorDominoesWorld } from './ch08_030_parlorDominoes.js';
import { butterflyTaxonomyWorld } from './ch08_031_butterflyTaxonomy.js';
import { shadowPuppetryWorld } from './ch08_032_shadowPuppetry.js';

import { glassBlowerWorld } from './ch09_033_glassBlower.js';
import { pebbleHouseWorld } from './ch09_034_pebbleHouse.js';
import { tiledRooftopsWorld } from './ch09_035_tiledRooftops.js';
import { tinCanAlleyWorld } from './ch09_036_tinCanAlley.js';

import { lamplightersWalkWorld } from './ch10_037_lamplightersWalk.js';
import { emeraldNineBallWorld } from './ch10_038_emeraldNineBall.js';
import { tightropeArpeggioWorld } from './ch10_039_tightropeArpeggio.js';
import { palindromeClockWorld } from './ch10_040_palindromeClock.js';

import { stainedGlassRoseWorld } from './ch11_041_stainedGlassRose.js';
import { solitaireHarmonyWorld } from './ch11_042_solitaireHarmony.js';
import { weathervaneKeeperWorld } from './ch11_043_weathervaneKeeper.js';
import { keysmithsInversionWorld } from './ch11_044_keysmithsInversion.js';

import { canalLocksWorld } from './ch12_045_canalLocks.js';
import { backgammonDuelWorld } from './ch12_046_backgammonDuel.js';
import { gondolaOarsmanWorld } from './ch12_047_gondolaOarsman.js';
import { counterweightKeepWorld } from './ch12_048_counterweightKeep.js';

export const SHOWCASE_CHAPTERS = [
  {
    chapter: 2,
    volume: 1,
    act: 'Volume I: Spatial Geometry',
    name: 'CROSS-SECTION & DEPTH DRILL',
    mechanicSummary: 'Pick a spot across the keyboard, then step left or right to dig deeper',
    worlds: [strataDiggerWorld, expressLiftWorld, indigoDipWorksWorld, graniteVaultWorld],
  },
  {
    chapter: 4,
    volume: 1,
    act: 'Volume I: Spatial Geometry',
    name: 'THE ISOMETRIC DIAMOND',
    mechanicSummary: 'Two black keys (C#, D#) jump up-left or up-right; white keys below jump down',
    worlds: [pyramidTilesWorld, kingsDraughtsWorld, obsidianRinkWorld, relativityStairwellWorld],
  },
  {
    chapter: 5,
    volume: 1,
    act: 'Volume I: Spatial Geometry',
    name: 'THE OCTAVE FILE',
    mechanicSummary: 'Eight neighboring white keys (C to C) act as columns 1 to 8',
    worlds: [celluloidFourWorld, alabasterRookWorld, gantryBay8World, calciteBenchWorld],
  },
  {
    chapter: 6,
    volume: 1,
    act: 'Volume I: Quantity & Weight',
    name: 'POLYPHONIC COUNTING',
    mechanicSummary: 'Hold any number of keys at once to add weights, draw cards, or sink cargo',
    worlds: [apothecaryBalanceWorld, crystalTwentyOneWorld, ferryWaterlineWorld, bathysphereTrimWorld],
  },
  {
    chapter: 7,
    volume: 1,
    act: 'Volume I: Quantity & Span',
    name: 'THE VERNIER HAND',
    mechanicSummary: 'Hold two keys to measure real keybed distance, with raised black keys for .5 precision',
    worlds: [mesaPlankWorld, bullfrogCrossingWorld, vernierBotanistWorld, scissorJackPitWorld],
  },
  {
    chapter: 8,
    volume: 2,
    act: 'Volume II: Mirror & Touch',
    name: 'THE MIRROR HANDS',
    mechanicSummary: 'Use center D as a folding line to mirror symmetric shapes with both hands',
    worlds: [paperCraneWorld, parlorDominoesWorld, butterflyTaxonomyWorld, shadowPuppetryWorld],
  },
  {
    chapter: 9,
    volume: 2,
    act: 'Volume II: Mirror & Touch',
    name: 'THE TOUCH & WEIGHT',
    mechanicSummary: 'Strike softly (p), medium (mf), or firmly (f) to shape puffs, throws, and leaps',
    worlds: [glassBlowerWorld, pebbleHouseWorld, tiledRooftopsWorld, tinCanAlleyWorld],
  },
  {
    chapter: 10,
    volume: 2,
    act: 'Volume II: Musical Motion',
    name: 'THE LADDER & RUN',
    mechanicSummary: 'Chain half steps, scale runs, arpeggio skips, and numbered pocket shots',
    worlds: [lamplightersWalkWorld, emeraldNineBallWorld, tightropeArpeggioWorld, palindromeClockWorld],
  },
  {
    chapter: 11,
    volume: 2,
    act: 'Volume II: Harmony',
    name: 'THE HARMONIC GRIP',
    mechanicSummary: 'Hold major, minor, fifth, and octave shapes anywhere on the keys to trigger effects',
    worlds: [stainedGlassRoseWorld, solitaireHarmonyWorld, weathervaneKeeperWorld, keysmithsInversionWorld],
  },
  {
    chapter: 12,
    volume: 2,
    act: 'Volume II: Two Hands',
    name: 'THE TWO-HAND ENGINE',
    mechanicSummary: 'Hold or toggle mechanisms with the left hand while the right hand steers and acts',
    worlds: [canalLocksWorld, backgammonDuelWorld, gondolaOarsmanWorld, counterweightKeepWorld],
  },
];

export const ALL_WORLDS = SHOWCASE_CHAPTERS.flatMap((ch) => ch.worlds);
