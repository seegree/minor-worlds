// worlds/registry.js — 10-Chapter Orthogonal MIDI Registry (32 Accessible Nocturne Worlds)

import { strataDiggerWorld } from './ch02_005_strataDigger.js?v=2';
import { expressLiftWorld } from './ch02_006_expressLift.js?v=2';
import { indigoDipWorksWorld } from './ch02_007_indigoDipWorks.js?v=2';
import { graniteVaultWorld } from './ch02_008_graniteVault.js?v=2';

import { pyramidTilesWorld } from './ch04_013_pyramidTiles.js?v=2';
import { kingsDraughtsWorld } from './ch04_014_kingsDraughts.js?v=2';
import { obsidianRinkWorld } from './ch04_015_obsidianRink.js?v=2';
import { relativityStairwellWorld } from './ch04_016_relativityStairwell.js?v=2';

import { celluloidFourWorld } from './ch05_017_celluloidFour.js?v=2';
import { alabasterRookWorld } from './ch05_018_alabasterRook.js?v=2';
import { gantryBay8World } from './ch05_019_gantryBay8.js?v=2';
import { calciteBenchWorld } from './ch05_020_calciteBench.js?v=2';

import { apothecaryBalanceWorld } from './ch06_021_apothecaryBalance.js?v=2';
import { crystalTwentyOneWorld } from './ch06_022_crystalTwentyOne.js?v=2';
import { bathysphereTrimWorld } from './ch06_024_bathysphereTrim.js?v=2';

import { mesaPlankWorld } from './ch07_025_mesaPlank.js?v=2';
import { bullfrogCrossingWorld } from './ch07_026_bullfrogCrossing.js?v=2';
import { scissorJackPitWorld } from './ch07_028_scissorJackPit.js?v=2';

import { paperCraneWorld } from './ch08_029_paperCrane.js?v=2';
import { parlorDominoesWorld } from './ch08_030_parlorDominoes.js?v=2';

import { glassBlowerWorld } from './ch09_033_glassBlower.js?v=2';
import { pebbleHouseWorld } from './ch09_034_pebbleHouse.js?v=2';
import { tiledRooftopsWorld } from './ch09_035_tiledRooftops.js?v=2';
import { tinCanAlleyWorld } from './ch09_036_tinCanAlley.js?v=2';

import { lamplightersWalkWorld } from './ch10_037_lamplightersWalk.js?v=2';
import { emeraldNineBallWorld } from './ch10_038_emeraldNineBall.js?v=2';
import { palindromeClockWorld } from './ch10_040_palindromeClock.js?v=2';

import { stainedGlassRoseWorld } from './ch11_041_stainedGlassRose.js?v=2';
import { weathervaneKeeperWorld } from './ch11_043_weathervaneKeeper.js?v=2';

import { canalLocksWorld } from './ch12_045_canalLocks.js?v=2';
import { gondolaOarsmanWorld } from './ch12_047_gondolaOarsman.js?v=2';
import { counterweightKeepWorld } from './ch12_048_counterweightKeep.js?v=2';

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
