# KEYWARE — 100-Game Design Catalog (Part 1: Chapters 01–13 • Games 001–052)

Every Chapter below defines **1 Foundational Keyboard Mechanic** and **4 Distinct Fullscreen Worlds**:
- **Game 1 (Onboarding World):** Teaches the physical keyboard mapping diegetically inside its own world with minimal, explicit copy (`≤ 16 words`).
- **Games 2 & 3 (Divergent Worlds):** Reimagine that exact hand mechanic across radically different genres, visual renderers, and pacing modes.
- **Game 4 (Twist World):** Introduces an undocumented, intuitive deduction twist on the Chapter's mechanic.

---

## ACT I: 1D & 2D SPATIAL GEOMETRY

### CHAPTER 01 — Horizontal Horizon (`1D Direct X-Mapping`)
- **Physical Mechanic:** Left-to-right position across the keyboard maps continuously (`0.0 → 1.0`) to horizontal `X` position on screen.
- **Normalization Mode:** `PROPORTIONAL_SPAN`

1. **#001 [Onboarding] — Raindrop Tin** *(Pastel Botanical Watercolor • Real-Time Gentle • 20s)*
   - **Diegetic Copy:** `"Touch any key from left to right to place the tin cup under the rain."`
   - **Gameplay:** Heavy clouds gather at 5 positions across a porch railing, swelling before dropping single silver raindrops. Touching any key glides a copper cup to that exact `X` coordinate to catch 6 drops across 2 brisk waves.
   - **Foley:** Hollow copper raindrop *plinks* rising in pitch as water fills the tin.
2. **#002 — Vault Breaker** *(Amber Phosphor Arcade CRT • Real-Time Reflex • 30s)*
   - **Gameplay:** A glowing ball ricochets inside a brick chamber with a narrow vault exit at the top. Touch keys along your span to snap the paddle directly beneath the falling ball's trajectory, angling rebounds to shatter the capstone.
   - **Foley:** Crisp 1980s analog square-wave paddle *bips* and resonant brick shatters.
3. **#003 — Rooftop Searchlight** *(1940s Ink-Noir Cityscape • Untimed Turn-Based / 6-Move Limit • 25s)*
   - **Gameplay:** Across 12 dark tenement windows, curtains rustle briefly before going dark. Press the exact horizontal key zone to shine a police searchlight beam; deduce the cat-burglar's movement (+1 window per turn) to catch them in 3 flashes.
   - **Foley:** Heavy carbon-arc lamp shutter *clack* + muted jazz upright-bass pluck per flash.
4. **#004 [Twist] — Sunken Lantern** *(Sumi-e Ink Wash Pond • Untimed Puzzle • 30s)*
   - **Gameplay:** Touching a key drops a pebble at `X`, sending circular surface ripples outward, while wooden pilings block direct drops over a sunken paper lantern.
   - **Undocumented Twist:** Dropping **two pebbles on opposite sides at the same moment** creates constructive wave interference where the two rings collide, lifting the lantern above water.
   - **Foley:** Liquid bamboo-water *bloops* + shimmering koto harmonic when two ripples constructively merge.

---

### CHAPTER 02 — Cross-Section & Depth Drill (`X-Position + Stepwise Descent`)
- **Physical Mechanic:** Touching a key selects a surface column (`X`); stepping **downward/leftward** across adjacent neighbor keys (`-1, -2, -3...`) carves vertically downward (`1 key step = 1 foot deeper`).
- **Normalization Mode:** `PROPORTIONAL_SPAN` (initial surface column) + `LOCAL_RELATIVE` (adjacent steps for depth)

5. **#005 [Onboarding] — Strata Digger** *(16-Bit Pixel Earth Cutaway • Untimed / Lava-Hazard Puzzle • 30s)*
   - **Diegetic Copy:** `"Tap a key to stand above the fossil. Step 3 neighbor keys left to dig 3ft down."`
   - **Gameplay:** Cross-section soil layers (`1ft topsoil`, `2ft clay`, `3ft limestone`, `4ft magma`) show buried trilobites and gems. Position your miner on the surface, then walk adjacent keys downward to excavate exact depths (`2ft`, `3ft`, `5ft`) across 3 rooms without digging 1 key too far into magma.
   - **Foley:** Crunchy bit-crushed shovel *chks* stepping down in pitch per foot + crystalline chime on fossil unearthing.
6. **#006 — Express Lift** *(Mid-Century Architectural Blueprint • Brisk Timed 35s)*
   - **Gameplay:** Three elevator shafts span left, center, and right. Anchor on a shaft's key, then step neighbor keys up and down (`Floors 1–6`) to pick up waiting blueprint figures and deliver them to matching floor numbers.
   - **Foley:** Brushed-brass relay clicks, cable hums, and crisp department-store floor bells.
7. **#007 — Indigo Dip-Works** *(Kyoto Midnight Silk Dye-House • Untimed Artisan Layering • 35s)*
   - **Gameplay:** Five-band raw *habutai* silk banners hang from a sliding bamboo pulley above sunken ceramic vats (`Indigo`, `Crimson`, `Ash Bleach`, `Saffron Glaze`, `Hot-Wax Resist`). Jump keys (`X`) to select a vat and step `1–5` neighbor keys left to submerge *only* the bottom `1–5` bands, layering stripes and shibori wax masks to match the target weave.
   - **Foley:** Warm liquid dye *dunks*, rising steam whispers, and pentatonic bamboo chimes.
8. **#008 [Twist] — Granite Vault Heist** *(Cutaway Bank Blueprint • Untimed Puzzle • 35s)*
   - **Gameplay:** An impenetrable slab of dark granite sits directly above the buried diamond vault, blocking vertical drilling over the target column.
   - **Undocumented Twist:** After stepping 3 keys *left* to dig 3ft down beside the slab, **reversing direction (stepping neighbor keys back to the right)** drills *horizontally* underground right beneath the granite!
   - **Foley:** Ratcheting tunnel-borer ticks + heavy steel vault-tumbler release.

---

### CHAPTER 03 — White/Black Elevation (`2-Lane Tactile Topography`)
- **Physical Mechanic:** Any flat **White Key** = Low / Ground / Submerge action; any raised **Black Key** = High / Air / Surface action. Pitch is ignored—pure eyes-free 3D touch.
- **Normalization Mode:** `TOPOLOGY_AGNOSTIC`

9. **#009 [Onboarding] — Chimney Runner** *(Crisp Sunset Silhouette Parkour • Real-Time • 25s)*
   - **Diegetic Copy:** `"Eyes on screen. Any raised BLACK key vaults high. Any flat WHITE key slides low."`
   - **Gameplay:** A courier sprints across Parisian mansard roofs. Vault brick chimneys (Black key) and slide beneath clothesline poles (White key) across two 10-second rooftops.
   - **Foley:** Slate roof footsteps, cloth *whoosh* on low slide, crisp wind-whistle on high vault.
10. **#010 — Canal Gatekeeper** *(Flemish Painted Woodcut • Untimed Sorting Logic • 30s)*
    - **Gameplay:** Ships approach a double-decker medieval lock one turn at a time: tall-masted galleons require raising the **upper portcullis (Black)**; low powder-barges require lowering the **underwater chain (White)**—except smugglers flying inverted flags, where you must do the opposite to trap them!
    - **Foley:** Heavy oak winch creaks, iron chain clanks, and harbor gull cries.
11. **#011 — Periscope Recon** *(Green-Tinted Brass Submarine Viewfinder • Real-Time • 30s)*
    - **Gameplay:** Cruising past an island fortress, pop the periscope above waves (Black key) to snap photos of 3 coastal radar towers while diving beneath sweeping searchlight beams and destroyer hulls (White key).
    - **Foley:** Pressurized air *hiss*, camera shutter *click-whir*, and muffled underwater hydrophone rumble.
12. **#012 [Twist] — Hollow Log Marsh** *(Pixel Wetland Cross-Section • Untimed / Hazard Puzzle • 30s)*
    - **Gameplay:** An otter faces hawks swooping through the air (kills high jumps) AND snapping turtles on the riverbed (kills deep dives), with only a narrow hollow log floating dead-center along the waterline.
    - **Undocumented Twist:** Pressing **1 White key + 1 Black key simultaneously** holds the otter right at `0` surface level to glide safely inside the hollow log!
    - **Foley:** Gentle marsh water ripples + warm wooden flute dyad when balanced at the waterline.

---

### CHAPTER 04 — The Isometric Diamond (`4-Way Diagonal Pad: C/D + C#/D#`)
- **Physical Mechanic:** Any pair of adjacent White keys (`Down-Left`, `Down-Right`) paired with the two raised Black keys sitting diagonally above them (`Up-Left`, `Up-Right`—such as `C, D` + `C#, D#` or `F, G` + `F#, G#`) act as a physical 3D isometric D-pad.
- **Normalization Mode:** `LOCAL_RELATIVE` / `ANCHORED_OCTAVES` (any `2`-black or `3`-black cluster works identically)

13. **#013 [Onboarding] — Pyramid Tiles** *(Vibrant Geometric Isometric Blocks • Untimed Spatial • 30s)*
    - **Diegetic Copy:** `"Place fingers on 2 White keys + the 2 Black keys above them to hop diagonally."`
    - **Gameplay:** Hop a tiny geometric stone idol diagonally (`UL, UR, DL, DR`) across a 6-cube, then 10-cube pyramid to flip every top face from cobalt to gold without hopping off into empty space.
    - **Foley:** Hollow ceramic tile *clocks* ascending in warm marimba harmonics as tiles turn gold.
14. **#014 — King's Draughts** *(Tactile Walnut & Ivory Checkers Board • Untimed Puzzle • 35s)*
    - **Gameplay:** Overhead-tilted 8×8 wooden board set mid-endgame. Use the 4 diagonal keys to chain a mandatory triple-jump capture sequence and crown your piece on the far rank in a single turn.
    - **Foley:** Turned-wood piece slides, crisp capture *snaps*, and a double-stacked crown *thock*.
15. **#015 — Obsidian Rink** *(Nordic Aurora Basalt Ice-Sanctum • Untimed Isometric Sokoban • 35s)*
    - **Gameplay:** Walk your crampon-shod keeper 1 step at a time on the 4-way diamond (`C#/D#` + `C/D`) to shove heavy glacial-quartz rune obelisks across frictionless volcanic ice—parking one obelisk against a hexagonal basalt column to serve as a mid-ice physical backstop for the second!
    - **Foley:** Spiked crampon *ticks*, crystalline ice *scrapes*, and boreal harmonic lock chimes.
16. **#016 [Twist] — Relativity Stairwell** *(Monochrome Lithograph Optical Architecture • Untimed Puzzle • 40s)*
    - **Gameplay:** Inspired by impossible architectural engravings, walking off an upper landing flips your character onto the *underside* of the ceiling stairs.
    - **Undocumented Twist:** While upside-down on ceiling stairs, gravity—and therefore your `Black (Up)` vs `White (Down)` isometric diamond—is **vertically inverted** until you reach the next gravity arch!
    - **Foley:** Harpsichord-like dry plucked wood steps that invert timbre when upside-down.

---

### CHAPTER 05 — The Octave File (`8-Column Discrete White-Key Board Coordinates`)
- **Physical Mechanic:** 8 consecutive White keys (`C` through next `C`) map 1:1 to discrete board Columns `1` through `8`—subconsciously anchored by the piano's tactile `E|F` (`3|4`) and `B|C` (`7|8`) black-less seams.
- **Normalization Mode:** `ANCHORED_OCTAVES` (any octave's `C..C'` 8-white-key span maps cleanly)

17. **#017 [Onboarding] — Celluloid Four** *(Parisian Café Art-Nouveau Bakelite Rack • Turn-Based vs Automaton • 30s)*
    - **Diegetic Copy:** `"Eight neighbor White keys (C to C) are Columns 1–8. Drop to connect four."`
    - **Gameplay:** Mid-game tactical drop puzzles against a deterministic Clockwork Automaton: drop turned pearl-ivory medallions into exact columns `1–8` to construct unstoppable double-threat Connect-4 forks.
    - **Foley:** Rattling celluloid medallion drops + brass parlor-bell arpeggio on 4-in-a-row.
18. **#018 — Alabaster Rook** *(Foreshortened Gothic Cloister Nave • Move-Limited Chess Endgame • 35s)*
    - **Gameplay:** Zero-menu 1-tap Rook tactics: tap *another* column (`1–8`) to slide horizontally along your rank; tap your Rook's **own** column to charge vertically up that open file—culminating in Morphy's quiet waiting-move *Zugzwang* Checkmate in 2!
    - **Foley:** Weighted marble-on-malachite glides + solemn tubular-bell checkmate cadence.
19. **#019 — Gantry Bay 8** *(Midnight Panamax Container Port • Move-Limited Hanoi Logistics • 35s)*
    - **Gameplay:** Tap source berth `1–8` then destination berth `1–8` to magnet-hoist corrugated containers onto Bay 8's outbound freighter—navigating creaky `MAX [2]` timber piers that refuse heavy `Size [3+]` reefers.
    - **Foley:** Hammerhead trolley motors, electromagnet *clangs*, and two-tone freighter foghorn.
20. **#020 [Twist] — Calcite Bench** *(1972 Bell Labs Ruby Laser Table • Untimed Birefringent Optics • 35s)*
    - **Gameplay:** Tapping Column `1–8` monophonically rotates that track's `45°` mirror (`/` ↔ `\`) to steer a 632.8nm ruby HeNe beam, yet multiple spring-loaded perimeter sensors must be illuminated simultaneously.
    - **Undocumented Twist:** **Holding two columns down simultaneously** lowers smoky-cyan **50/50 Iceland Spar Calcite Beam-Splitters** into both held tracks, splitting and transmitting the laser across multiple sensors at once!
    - **Foley:** Micrometer stage *snicks* and shimmering crystal-synth harmonics when sensors lock.

---

## ACT II: QUANTITY, DISTANCE & MATHEMATICS

### CHAPTER 06 — Polyphonic Counting (`Simultaneous Keys = Integer Value`)
- **Physical Mechanic:** Pitch and position are completely ignored—**the exact count of keys held down simultaneously (`1` to `8`) IS your integer input**.
- **Normalization Mode:** `TOPOLOGY_AGNOSTIC`

21. **#021 [Onboarding] — Apothecary Balance** *(Engraved Copper & Brass Scale • Untimed Math • 25s)*
    - **Diegetic Copy:** `"Pitch doesn't matter. How many keys you hold down at once = your weight."`
    - **Gameplay:** Iron weights stamped `3`, `6`, then `4 + 3` land on the left pan while partial weights sit on the right. Hold the exact missing key count (`e.g., 5 keys` to turn `2` into `7`) for `0.6s` to steady the brass needle at dead center.
    - **Foley:** Clinking brass gram-weights + warm harmonium chord swelling cleanly when balanced.
22. **#022 — Crystal Twenty-One** *(1920s Monte Carlo Speakeasy Salon • Untimed Card-Shark Blackjack • 35s)*
    - **Gameplay:** Classic Blackjack (`21`) reinvented with a slanted, transparent cut-crystal card shoe revealing the next 6 cards in exact order. Hold `1–6` simultaneous keys to sweep `N` cards onto the emerald baize in one batch—leveraging Soft Ace pivots (`11 → 1`) and swallowing low cards to force the Dealer into busting!
    - **Foley:** Crisp card-shoe riffles, clay casino *jeton* clinks, and warm parlor vibraphone chords.
23. **#023 — Ferry Waterline** *(Minimalist Pixel River Crossing • Brisk Timed 30s)*
    - **Gameplay:** Waves of hikers (`weight 2`, `weight 5`) step onto a flat-bottomed punt with a `Max Load: 8` Plimsoll mark. Hold down the exact number of counter-buoyancy barrels needed each wave so the deck stays dry.
    - **Foley:** Sloshing river water, creaking timber planks, and brass ship's bell.
24. **#024 [Twist] — Bathysphere Trim** *(Deep-Ocean Pressure Gauge • Untimed Signed-Integer Puzzle • 35s)*
    - **Gameplay:** Your submersible starts drifting at `+3 UP` or `-4 DOWN` currents and must stabilize at `0 NEUTRAL` trim.
    - **Undocumented Twist:** **White keys add `+1` heavy lead ballast (sinks)** while **Black keys release `-1` buoyant air (rises)**—deduce combining White and Black counts (`e.g., 4 White + 1 Black = +3`) to cancel currents or hit fractional trim!
    - **Foley:** Deep hull creaks, bubbling air-valve hisses, and calm sonar lock tone.

---

### CHAPTER 07 — The Vernier Hand (`2-Finger Physical Width + 0.5 Black Half-Notches`)
- **Physical Mechanic:** Hold **2 keys simultaneously**—their position-invariant **physical white-key width (`1.0` per white key, `+0.5` when slipping one finger onto a raised Black key!)** sets exact gangplank, leap, or vernier caliper span.
- **Normalization Mode:** `LOCAL_RELATIVE` (`0.5`-unit physical keybed coordinates)

25. **#025 [Onboarding] — Mesa Plank** *(Moonlit Monument Valley Sandstone Chasms • Untimed Spatial • 30s)*
    - **Diegetic Copy:** `"Hold two White keys to size your plank. Release both to bridge."`
    - **Gameplay:** Sandstone chasms marked with chiseled rim notches (`Width 2` to `Width 7`) separate moonlit mesas. Hold two keys to extend a timber-and-iron truss gangplank live to exact width; release both fingers to drop flush across the gorge.
    - **Foley:** Carpenter's folding-rule *ticks*, cedar plank *slaps*, and canyon wind resonance.
26. **#026 — Bullfrog Crossing** *(Edo Nocturne Woodblock Lotus Pond • Move-Limited Hopper • 35s)*
    - **Gameplay:** Hold 2 keys to crouch and project a silver parabolic jump arc (`+1` to `+7` pads) across lotus pads, downstream cedar drift-logs (`+2` current slide), and lurking vermilion pikes; release to leap to the blooming rose lotus in `≤ 3` hops.
    - **Foley:** Upright-bass *boings* scaled to span, water *plops*, and bamboo drift-log knocks.
27. **#027 — Vernier Botanist** *(Trans-Illuminated Herbarium Lightbox • Untimed `.5` Precision • 35s)*
    - **Gameplay:** Slide a blued-steel & brass Vernier Caliper across delicate translucent specimens without pinching fragile moth wings—culminating in Plate III (`3.5` Ghost Orchid, `4.5` Glasswing Cicada), where your fingertip naturally discovers **raised Black keys (`C + F# = 3.5`)** for half-notch precision!
    - **Foley:** Oiled brass vernier *zips*, thumbscrew detent *snicks*, and chamber pizzicato.
28. **#028 [Twist] — Scissor-Jack Pit** *(Locomotive Roundhouse Hydraulic Pit • Untimed Mechanical Twist • 35s)*
    - **Gameplay:** A multi-ton steam locomotive axle rests atop a wide, collapsed diamond pantograph scissor-jack (`Span 6.0`).
    - **Undocumented Twist:** Grab **wide (`Span ≥ 6.0`)** to latch both brass lead-screw collars onto the outer knuckles, then **walk your held fingers INWARD step-by-step**—squeezing the horizontal span narrower mechanically cranks the vertical scissor-jack **UPWARD** (including a 2-stage mid-shaft ratchet regrip)!
    - **Foley:** Greased-iron ratchet *ka-chinks* rising in tension with each inward step.

---

### CHAPTER 08 — Discrete Clusters (`Multiple-Choice, Deduction & Trivia`)
- **Physical Mechanic:** Four clearly separated key-count or octave-cluster inputs (`Hold 1, 2, 3, or 4 keys`—or tap the 4 distinct visual pillars mapped across 4 keyboard quartiles) lock Choices `A, B, C, D` eyes-free.
- **Normalization Mode:** `PROPORTIONAL_SPAN` (4 clean quartile zones `A | B | C | D`, reinforced by distinct 1–4 chime pitches)

29. **#029 [Onboarding] — Split-Flap Quiz** *(1970s Studio Split-Flap Board • Generous 20s Clock per Card • 40s)*
    - **Diegetic Copy:** `"Your keyboard splits into 4 zones left-to-right: [A] [B] [C] [D]. Strike your answer."`
    - **Gameplay:** Three rapid-fire public-domain general-knowledge, science, and wordplay cards clatter onto a mechanical split-flap board (`e.g., "Which metal is liquid at room temperature?" [A] Tin [B] Mercury [C] Cobalt [D] Zinc`).
    - **Foley:** Authentic fluttering plastic split-flap *clatter* + warm broadcast vibraphone ding.
30. **#030 — Odd Polyhedron** *(Crisp Bauhaus Isometric Cards • Untimed Spatial Logic • 30s)*
    - **Gameplay:** Cards `A, B, C, D` show 3D L-block structures turned at different angles; 3 are identical rotations and 1 is a chiral mirror-twin. Deduce and strike the odd card out across 2 rounds.
    - **Foley:** Crisp card-stock snaps and dry woodblock confirmations.
31. **#031 — Tumbler Code** *(Brushed-Steel Mastermind Lock • 6-Guess Deduction • 45s)*
    - **Gameplay:** Crack a secret 3-symbol code drawn from `[A, B, C, D]`. Each 3-tap guess reveals solid brass pins (right zone, right slot) and hollow silver pins (right zone, wrong slot).
    - **Foley:** Precision steel pin-clicks and heavy vault latch release.
32. **#032 [Twist] — Twin-Truth Tablet** *(Carved Limestone Temple Door • Untimed Logic Puzzle • 35s)*
    - **Gameplay:** Inscriptions pose logical riddles over 4 carved stone reliefs (`[A] Prime`, `[B] Even`, `[C] Multiple of 3`, `[D] Square` above the number **`2`**!).
    - **Undocumented Twist:** Two reliefs (`[A] Prime` AND `[B] Even`) are simultaneously true—deduce **holding both Zone A and Zone B at the exact same time** to retract both stone bolts!
    - **Foley:** Grinding sandstone blocks + deep resonant dual-stone thud.

---

### CHAPTER 09 — Two-Hand Operands (`Left Hand vs. Right Hand Math & Ratios`)
- **Physical Mechanic:** Keys held on the **Left Half** (`< 0.5`) = Operand `L`; keys held on the **Right Half** (`≥ 0.5`) = Operand `R`.
- **Normalization Mode:** `PROPORTIONAL_SPAN` (clean `50/50` split) + `TOPOLOGY_AGNOSTIC` (key counts per half)

33. **#033 [Onboarding] — Twin-Paddle Canoe** *(Top-Down Painted Birchbark River • Real-Time Gentle • 30s)*
    - **Diegetic Copy:** `"Left-side keys = Left oar power. Right-side keys = Right oar power."`
    - **Gameplay:** Hold equal key counts (`2 Left + 2 Right`) to glide straight through narrow canyon gates, and imbalance (`3 Left + 1 Right`) to bank smoothly around river bends.
    - **Foley:** Crisp wooden paddle dips in rushing water.
34. **#034 — Factor Kiln** *(Terracotta Number-Tile Furnace • Untimed Math • 35s)*
    - **Gameplay:** Target product tiles (`12`, `15`, `24`) drop into a `L × R` multiplication mold (where `1 ≤ L, R ≤ 6`). Hold `L` keys in your left hand and `R` keys in your right hand (`e.g., 3 × 4 = 12` or `2 × 6 = 12`) to fire the glaze!
    - **Foley:** Ceramic tile clinks and roaring kiln bellows bloom.
35. **#035 — Velodrome Gearshift** *(Clean Mid-Century Cycling Poster • Real-Time Cadence • 35s)*
    - **Gameplay:** Climb a 3-grade Alpine profile (`Flat 1:3`, `Hill 1:1`, `Steep Wall 3:1`) by matching your Left Front Ring (`1–3` keys) to your Right Rear Cog (`1–4` keys) so rider cadence stays inside the green power band.
    - **Foley:** Whirring freehub ratchet ticks + crisp derailleur *ka-chunk* shifts.
36. **#036 [Twist] — Pie-Shop Fractions** *(Overhead French Patisserie Counter • Untimed Math • 35s)*
    - **Gameplay:** Customers point to sliced berry tarts requesting `1/3`, `3/4`, and `2/5` portions, with an unlabelled `L / R` brass slicer over the tin.
    - **Undocumented Twist:** Deduce that **Right Hand sets total equal slices (`Denominator`)** while **Left Hand selects shaded slices (`Numerator`)**—and even equivalent fractions (`2 Left / 6 Right` for `1/3`) slice the exact right wedge!
    - **Foley:** Crisp pastry-cutter *snips* and café counter bell.

---

### CHAPTER 10 — Bilateral Symmetry (`Mirror Reflection Around Center`)
- **Physical Mechanic:** The center of the calibrated keyboard acts as a mirror plane (`x = 0.5`); left positions (`0.5 − d`) reflect to symmetric right positions (`0.5 + d`).
- **Normalization Mode:** `ANCHORED_OCTAVES` (symmetric around `D4`—where piano black/white geometry itself forms a natural physical mirror!)

37. **#037 [Onboarding] — Washi Origami** *(Textured Paper-Craft Overhead • Untimed Spatial • 30s)*
    - **Diegetic Copy:** `"Around your middle key (D), piano keys mirror each other! Match left pins on the right."`
    - **Gameplay:** Wait—on a real piano, `D` sits dead-center between `C#` and `D#`, making the entire keyboard **100% physically mirror-symmetric around `D`** (`C# ↔ D#`, `C ↔ E`, `B ↔ F`, `A# ↔ F#`, `A ↔ G`, `G# ↔ G#`)! Glowing brass pins appear on the left wing of a paper butterfly; press their exact physical mirror twins on the right to fold the crease!
    - **Foley:** Crisp paper-folding *creases* and delicate bamboo wind-chimes.
38. **#038 — Rose Window** *(Gothic Stained-Glass Cathedral Frame • Untimed Puzzle • 35s)*
    - **Gameplay:** Shards are missing on alternating left and right sides of a circular stained-glass mandala; hold all symmetric pairs simultaneously to seal the lead came frame and flood the floor with light.
    - **Foley:** Glass chime harmonics and deep cathedral pipe-organ swell on seal.
39. **#039 — Twin Acrobats** *(1930s Circus Trapeze Poster • Real-Time • 30s)*
    - **Gameplay:** Guide two trapeze flyers outward and inward in mirror unison through symmetrically drifting flaming hoops.
    - **Foley:** Snare drumrolls, canvas rope *whooshes*, and brass fanfare stabs.
40. **#040 [Twist] — Negative Mirror** *(Stark Black-and-White Shadow Room • Untimed Puzzle • 35s)*
    - **Gameplay:** A white avatar on the left and a black shadow avatar on the right approach a central mirror gate that repels identical key types.
    - **Undocumented Twist:** Deduce **inverted-color symmetry**—whenever the left avatar stands on a White key slot, hold the nearest **Black key** at the mirrored distance on the right (`Yin-Yang inversion`) to merge them through the glass!
    - **Foley:** Bowed glass-armonica shimmer resolving on merge.

---

## ACT III: FORCE, MOTION & PHYSICS

### CHAPTER 11 — Analog Force (`Strike Velocity = Weight, Impulse & Stealth`)
- **Physical Mechanic:** Continuous keystrike velocity (`1–127`) maps directly to physical impulse, hammer force, or footstep noise (`Soft 1–48`, `Medium 49–92`, `Hard 93–127`).
- **Normalization Mode:** `PROPORTIONAL_SPAN` / `TOPOLOGY_AGNOSTIC`

41. **#041 [Onboarding] — Ice Curling** *(Crisp Overhead Pebble-Ice Sheet • Turn-Based Physics • 30s)*
    - **Diegetic Copy:** `"Strike softly for a gentle slide, firmly for a long slide. Park inside the red rings."`
    - **Gameplay:** Three granite stones to slide down an ice sheet onto the painted bullseye house—Round 2 adds a guard stone you must either feather-curl past (`soft`) or knock out (`hard`)!
    - **Foley:** Low rumbling granite-on-ice *roar* + heavy granite *clack* on stone collision.
42. **#042 — Glass & Anvil** *(Split Workshop Conveyor • Real-Time Sorting • 30s)*
    - **Gameplay:** Items roll into 3 stamping stations (`Left, Mid, Right`): delicate Venetian glass bulbs require a **soft cork press (`≤ 50`)**, while red-hot iron rivets require a **heavy hammer slam (`≥ 92`)**!
    - **Foley:** Delicate crystal *tings* on cork press vs thunderous iron anvil *clangs* on rivets.
43. **#043 — Floorboard Heist** *(Top-Down Candlelit Manor • Untimed Stealth-Puzzle • 35s)*
    - **Gameplay:** Step across 8 floorboards past snoozing hounds: **soft key steps** advance 1 silent tile, while **hard slams** leap 2 tiles across missing-floor pits *at the cost of waking any hound within 2 tiles*! Plan where to whisper and where to leap.
    - **Foley:** Soft felt slippers, creaking pine boards, and distant snoring hounds.
44. **#044 [Twist] — Skill-Shot Pinball** *(Vintage Wood-Rail Electromechanical Playfield • Physics • 35s)*
    - **Gameplay:** Plunge a steel ball up a curved shooter lane into a `5000 PT` rollover nest, then watch it bounce down toward a wide center drain.
    - **Undocumented Twist:** While the ball is rolling freely (no plunger active), a sharp **`slam` (`≥ 95`) on Left or Right keys physically NUDGES the pinball cabinet** sideways to save the ball from draining (slam twice too hard and `TILT!` locks flippers!).
    - **Foley:** Mechanical coil *ker-chunk*, spring plunger *twang*, EM score-reel chimes, and cabinet nudge thump.

---

### CHAPTER 12 — Kinetic Alternation (`2-Key Trill = RPM, Pumping & Hover`)
- **Physical Mechanic:** Alternating any two neighbor keys (`1–3` semitones) generates continuous rotational speed / upward thrust proportional to alternation rate (`RPM`).
- **Normalization Mode:** `LOCAL_RELATIVE`

45. **#045 [Onboarding] — Trestle Handcar** *(1920s Ink-Line Desert Railroad • Real-Time Physics • 30s)*
    - **Diegetic Copy:** `"Alternate any 2 neighbor keys back-and-forth to pump the rail handcar uphill."`
    - **Gameplay:** Pump briskly to climb a steep wooden canyon trestle, then ease off so momentum coasts your handcar gently onto the water-tower platform without crashing through the bumper!
    - **Foley:** Rhythmic iron see-saw *chug-a-chug* accelerating and coasting on steel rails.
46. **#046 — Nectar Hover** *(Botanical Field-Guide Watercolor • Real-Time Precision • 30s)*
    - **Gameplay:** Regulate a hummingbird's wingbeat speed (`slow trill = descend`, `medium trill = hover steady`, `fast trill = climb`) to drink for `1.5s` from 3 blossoms swaying at different heights.
    - **Foley:** Soft fluttering wing-hum rising and falling smoothly with trill tempo.
47. **#047 — Potter's Wheel** *(Warm Terracotta Studio • Real-Time Craft • 35s)*
    - **Gameplay:** Keep the kick-wheel spinning inside the green RPM band by trilling quietly with one hand—too slow and the clay slumps; spin too frantically and centrifugal force flings wet clay across the room!
    - **Foley:** Wooden flywheel hum + wet ceramic slip *shhh* sound.
48. **#048 [Twist] — Clockwork Automaton** *(Brass Toymaker's Workbench • Untimed Puzzle • 35s)*
    - **Gameplay:** A tin wind-up knight stands 5 tiles from a floor switch, with a bottomless edge at tile 7. Each neighbor-pair wiggle clicks `+1` turn on its back key.
    - **Undocumented Twist:** Deduce **counting exact alternation clicks (`5 clicks = 5 steps`) and stopping completely**—releasing the keys lets the wound spring unwind and march the knight *exactly* 5 tiles onto the switch!
    - **Foley:** Crisp brass ratchet *wind-clicks*, pause, then tinny *tick-tock* footsteps.

---

### CHAPTER 13 — Directional Sweeps (`Glissando / Key-Run = Wind, Waves & Blades`)
- **Physical Mechanic:** Sweeping across `4+` consecutive keys triggers a directional physical vector (`Left→Right` or `Right→Left`) whose force scales with sweep length and speed.
- **Normalization Mode:** `PROPORTIONAL_SPAN` / `LOCAL_RELATIVE`

49. **#049 [Onboarding] — Origami Regatta** *(Clean Paper-Craft Pond • Gentle Physics • 30s)*
    - **Diegetic Copy:** `"Swipe across 4+ keys left-to-right or right-to-left to blow gusts of wind."`
    - **Gameplay:** Blow gentle or wide gusts rightward and leftward to steer a folded paper sailboat through stone lantern gates into the boathouse.
    - **Foley:** Airy breath-flute wind gusts + rippling water wakes.
50. **#050 — Tatami Slice** *(Stark Sumi-e Dojo Screen • Real-Time Action • 30s)*
    - **Gameplay:** Rolled bamboo targets toss upward displaying red grain arrows (`→` or `←`)—and steel iron bars toss up with `✕`! Rip clean directional sweeps matching the grain while holding completely still on iron bars.
    - **Foley:** Razor-sharp katana air *shing* + crisp bamboo split.
51. **#051 — Margin Bell** *(1950s Mechanical Typewriter Paper View • Rhythmic Craft • 30s)*
    - **Gameplay:** Tap individual keys to type ink characters across a sheet until the brass `*DING!*` margin bell rings at 85% width—then rip a crisp **Right-to-Left (`←`) sweep** to slam the carriage return for 3 lines without overtyping off the page!
    - **Foley:** Snappy steel typebar *clacks*, bright brass *DING!*, and zipping carriage-return ratchet.
52. **#052 [Twist] — Domino Architect** *(Isometric Wooden Tabletop • Untimed Puzzle • 35s)*
    - **Gameplay:** Two parallel rows of dominoes stand on the table—Row Left leads to the victory bell, while Row Right leads to a glass inkwell that must NOT spill. A full-keyboard sweep knocks over *both* rows!
    - **Undocumented Twist:** Deduce performing a **short, localized 4-key sweep strictly on the far-left third of your keyboard** so the localized breeze tips *only* the bell chain!
    - **Foley:** Cascading ivory domino *clatter* culminating in a clear desk bell.
