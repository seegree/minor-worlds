// worlds/registry.js — 10-Chapter Orthogonal MIDI Registry (32 Accessible Nocturne Worlds)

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
import { bathysphereTrimWorld } from './ch06_024_bathysphereTrim.js';

import { mesaPlankWorld } from './ch07_025_mesaPlank.js';
import { bullfrogCrossingWorld } from './ch07_026_bullfrogCrossing.js';
import { scissorJackPitWorld } from './ch07_028_scissorJackPit.js';

import { paperCraneWorld } from './ch08_029_paperCrane.js';
import { parlorDominoesWorld } from './ch08_030_parlorDominoes.js';

import { glassBlowerWorld } from './ch09_033_glassBlower.js';
import { pebbleHouseWorld } from './ch09_034_pebbleHouse.js';
import { tiledRooftopsWorld } from './ch09_035_tiledRooftops.js';
import { tinCanAlleyWorld } from './ch09_036_tinCanAlley.js';

import { lamplightersWalkWorld } from './ch10_037_lamplightersWalk.js';
import { emeraldNineBallWorld } from './ch10_038_emeraldNineBall.js';
import { palindromeClockWorld } from './ch10_040_palindromeClock.js';

import { stainedGlassRoseWorld } from './ch11_041_stainedGlassRose.js';
import { weathervaneKeeperWorld } from './ch11_043_weathervaneKeeper.js';

import { canalLocksWorld } from './ch12_045_canalLocks.js';
import { gondolaOarsmanWorld } from './ch12_047_gondolaOarsman.js';
import { counterweightKeepWorld } from './ch12_048_counterweightKeep.js';

export const SHOWCASE_CHAPTERS = [
  {
    chapter: 2,
    volume: 1,
    act: 'Volume I: Space & Span',
    name: 'CROSS-SECTION & DEPTH DRILL',
    mechanicSummary: 'Pick a spot across the keys, then step left or right to dig deeper',
    worlds: [strataDiggerWorld, expressLiftWorld, indigoDipWorksWorld, graniteVaultWorld],
  },
  {
    chapter: 4,
    volume: 1,
    act: 'Volume I: Space & Span',
    name: 'THE ISOMETRIC DIAMOND',
    mechanicSummary: 'Raised black keys hop up-left or up-right; white keys below hop down',
    worlds: [pyramidTilesWorld, kingsDraughtsWorld, obsidianRinkWorld, relativityStairwellWorld],
  },
  {
    chapter: 5,
    volume: 1,
    act: 'Volume I: Space & Span',
    name: 'THE EIGHT-KEY ROW',
    mechanicSummary: 'Eight neighboring white keys act as numbered columns 1 to 8',
    worlds: [celluloidFourWorld, alabasterRookWorld, gantryBay8World, calciteBenchWorld],
  },
  {
    chapter: 6,
    volume: 1,
    act: 'Volume I: Weight & Count',
    name: 'POLYPHONIC COUNTING',
    mechanicSummary: 'Hold multiple keys at once to weigh, draw, or balance buoyant air',
    worlds: [apothecaryBalanceWorld, crystalTwentyOneWorld, bathysphereTrimWorld],
  },
  {
    chapter: 7,
    volume: 1,
    act: 'Volume I: Weight & Count',
    name: 'THE KEYBED SPAN',
    mechanicSummary: 'Hold two keys to measure real distance, with black keys for half steps',
    worlds: [mesaPlankWorld, bullfrogCrossingWorld, scissorJackPitWorld],
  },
  {
    chapter: 8,
    volume: 2,
    act: 'Volume II: Mirror & Touch',
    name: 'THE MIRROR HANDS',
    mechanicSummary: 'Fold symmetrically across the glowing center line with both hands',
    worlds: [paperCraneWorld, parlorDominoesWorld],
  },
  {
    chapter: 9,
    volume: 2,
    act: 'Volume II: Mirror & Touch',
    name: 'THE TOUCH & WEIGHT',
    mechanicSummary: 'Press softly, medium, or hard to control puffs, throws, and leaps',
    worlds: [glassBlowerWorld, pebbleHouseWorld, tiledRooftopsWorld, tinCanAlleyWorld],
  },
  {
    chapter: 10,
    volume: 2,
    act: 'Volume II: Motion & Aim',
    name: 'THE LADDER & RUN',
    mechanicSummary: 'Step across neighbor keys, bank pocket shots, and flip melodic arrows',
    worlds: [lamplightersWalkWorld, emeraldNineBallWorld, palindromeClockWorld],
  },
  {
    chapter: 11,
    volume: 2,
    act: 'Volume II: Shapes',
    name: 'THE FINGER SHAPES',
    mechanicSummary: 'Press matching colored dot shapes anywhere along the keyboard',
    worlds: [stainedGlassRoseWorld, weathervaneKeeperWorld],
  },
  {
    chapter: 12,
    volume: 2,
    act: 'Volume II: Two Hands',
    name: 'THE TWO-HAND ENGINE',
    mechanicSummary: 'Hold left-hand switches while steering and acting with the right hand',
    worlds: [canalLocksWorld, gondolaOarsmanWorld, counterweightKeepWorld],
  },
];

export const ALL_WORLDS = SHOWCASE_CHAPTERS.flatMap((ch) => ch.worlds);
