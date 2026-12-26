# KEYWARE — 100-Game Design Catalog (Part 2: Chapters 14–25 • Games 053–100)

Continuation of the 25-Chapter Linear Curriculum: covering sustain physics, two-hand platforming, martial arts, trajectory ballistics, permutation puzzles, multi-finger block stamps, dual avatars, acoustic sonar, pulse duration, memory, cadence stealth, and grand synthesis.

---

## ACT III (CONTINUED): SUSTAIN & PLATFORMING

### CHAPTER 14 — Sustain & Anchor (`Held Keys = Active Bridges, Circuits & Pins`)
- **Physical Mechanic:** World elements stay active/closed **strictly while your finger physically holds the key down**; releasing `noteOff` immediately drops or unpowers that slot.
- **Normalization Mode:** `ANCHORED_OCTAVES` / `PROPORTIONAL_SPAN`

53. **#053 [Onboarding] — Canal Locks** *(Dutch Golden-Age Painted Waterway • Untimed Sequential • 30s)*
    - **Diegetic Copy:** `"Hold a lock's key down to keep water raised. Release only after the boat passes."`
    - **Gameplay:** Float a wooden tulip barge across 4 stepped canal locks left-to-right: hold Lock 1 to raise water, hold Lock 2 alongside it to equalize, release Lock 1 once past, and walk your fingers smoothly across (`legato` handoff).
    - **Foley:** Rushing sluice-gate water + creaking wooden lock doors.
54. **#054 — Copper Breadboard** *(Crisp Vintage Electronics Schematic • Untimed Logic • 35s)*
    - **Gameplay:** Six spring-loaded copper switches correspond to 6 keys; holding specific combinations routes battery current to light 3 green vacuum tubes while avoiding the red short-circuit fuse!
    - **Foley:** Snappy toggle clicks, warm 60Hz tube hum, and crisp relay latch.
55. **#055 — Granite Twister** *(3D Black-Crimp & White-Ledge Bouldering Wall • Untimed Finger-Twister • 35s)*
    - **Gameplay:** Climb a Yosemite granite face mapped 1:1 to one octave's flat White ledges and protruding raised Black overhang crimps—at least **two** limbs must remain physically pressed down at all times (`dropping below 2 held keys puffs chalk onto the crash-mat!`), requiring real thumb-under-palm bouldering moves.
    - **Foley:** Dry chalk *poofs*, granite shoe-rubber *scritches*, and carabiner *snap-ping*.
56. **#056 [Twist] — Counterweight Gate** *(Cutaway Stone Dungeon • Timing + Sustain Puzzle • 35s)*
    - **Gameplay:** Holding a key pulls a stone portcullis *up* into the ceiling so a heavy iron sphere can roll underneath—except the sphere then needs to cross an upper chasm right *above* that same portcullis!
    - **Undocumented Twist:** Deduce **releasing the held key right after the sphere passes underneath** so the falling portcullis slams shut in time for its flat top edge to serve as the upper bridge!
    - **Foley:** Rumbling granite roll, chain tautness, and thunderous stone-drop *thud*.

---

### CHAPTER 15 — Side-Scrolling Platformer (`Left Walk + Right Jump Arc`)
- **Physical Mechanic:** Two neighbor White keys on the **Left** = `Walk Left / Walk Right`; any key on the **Right** = `Jump` (**hold duration** controls jump height—tap for low hop, hold for high arc).
- **Normalization Mode:** `ANCHORED_OCTAVES` (Left hand any adjacent pair; Right hand jump trigger)

57. **#057 [Onboarding] — Brass Key Cavern** *(Crisp 8-Bit Underground Brick Room • Real-Time Platformer • 30s)*
    - **Diegetic Copy:** `"Left 2 neighbor keys walk ← / →. Right-side key jumps (hold longer to jump higher)."`
    - **Gameplay:** Classic single-screen platforming room: hop a narrow spike pit (`tap`), leap onto a high brick scaffold (`hold`), collect the brass key, and drop into the oak door.
    - **Foley:** Retro triangle-wave jump *boops*, brick footsteps, and shimmering 2-note coin/key pickup.
58. **#058 — Rope-Bridge Run** *(Lush Pixel Jungle Gorge • Real-Time Momentum • 30s)*
    - **Gameplay:** Rotten planks drop `0.3s` after your boots touch them—hold `Walk Right` at full sprint while stringing crisp short hops and long chasm leaps to reach the cliff temple.
    - **Foley:** Snapping hemp ropes, tumbling wood planks, and jungle percussion pulse.
59. **#059 — Foundry Seesaw** *(Industrial Pixel Puzzle-Platformer • Untimed • 40s)*
    - **Gameplay:** Walk against a heavy iron anvil to push it off an upper catwalk onto the left end of a giant seesaw—catapulting the right end up to form a ramp to the skylight exit.
    - **Foley:** Grinding iron push scrapes + heavy metallic seesaw *clang*.
60. **#060 [Twist] — Chimney Wall-Kick** *(Vertical Neon Shaft • Action-Puzzle • 35s)*
    - **Gameplay:** A narrow vertical shaft rises 4x higher than your maximum held jump, with zero ledges in between.
    - **Undocumented Twist:** Jump into the right wall, then **switch to holding Left Walk + tap Jump** (and alternate `Left ↔ Right` on each wall contact) to **wall-kick** all the way up the chimney!
    - **Foley:** Crisp rubber-sole wall *skids* ascending in pitch per kick.

---

## ACT IV: COMBAT, BALLISTICS, PERMUTATIONS & MULTI-TASKING

### CHAPTER 16 — Guard & Counter (`Left Stance Height + Right Strike Force`)
- **Physical Mechanic:** **Left Half** sets Guard Stance (`White held = Low Guard`, `Black held = High Guard`); **Right Half** executes Strikes (`Soft tap ≤ 55 = Fast Jab/Feint`, `Hard slam ≥ 90 = Heavy Finisher`).
- **Normalization Mode:** `PROPORTIONAL_SPAN` (`50/50` split) + `TOPOLOGY_AGNOSTIC`

61. **#061 [Onboarding] — Shoji Karate** *(Crimson Sunset Paper-Screen Silhouette • Real-Time Duel • 30s)*
    - **Diegetic Copy:** `"LEFT holds guard (Black=High, White=Low). RIGHT strikes (Soft=Jab, Hard=Kick)."`
    - **Gameplay:** An opposing silhouette bows, then telegraphs a high crescent kick (hold Left Black to parry!) and a low leg sweep (hold Left White to check!), leaving their guard open for a heavy Right-hand finishing kick (`Ippon!`).
    - **Foley:** Crisp gi cloth snaps, wooden *hyoshigi* clappers, and deep taiko drum hit on *Ippon*.
62. **#062 — Piste Foil** *(Minimalist White Olympic Fencing Strip • Tactical Reflex • 35s)*
    - **Gameplay:** Opponent automatically parries direct heavy lunges! Tap a **soft Right-hand feint** first to bait their blade high, parry their riposte on the Left, then slam the winning touch (`3 bouts`).
    - **Foley:** Metallic foil *clink-scrape* + electric scoring-vest buzz chime.
63. **#063 — Bladesmith's Anvil** *(Glowing Charcoal Forge • Craft Action • 35s)*
    - **Gameplay:** Hold glowing steel steady in the tongs (`Left White = Flat edge`, `Left Black = Bevel angle`) while striking 3 soft shaping taps followed by 1 heavy temper slam on the Right.
    - **Foley:** Bellows roar, bright rhythmic hammer *tings*, and dramatic quench steam *hiss*.
64. **#064 [Twist] — Stone-Armor Sumo** *(Overhead Wood-Ring Dohyo • Tactical Twist • 35s)*
    - **Gameplay:** A giant challenger charges across the ring—any hard strike bounces harmlessly off his iron belly, and passive blocking pushes you toward the straw boundary!
    - **Undocumented Twist:** Hold matching Guard on the Left AND tap a **whisper-soft Right-hand touch at the exact instant of impact** to step aside and redirect his own momentum out of the ring!
    - **Foley:** Heavy foot-stomp *shiko* thuds + swift silk pivot *whoosh*.

---

### CHAPTER 17 — Trajectory Ballistics (`Left Angle + Right Impulse`)
- **Physical Mechanic:** Holding a key in the **Left Half** dials aim angle (`0°` flat to `85°` steep); striking a key in the **Right Half** fires with velocity-scaled power!
- **Normalization Mode:** `PROPORTIONAL_SPAN`

65. **#065 [Onboarding] — Siege Trebuchet** *(Leonardo Ink-on-Parchment Sketch • Turn-Based Physics • 35s)*
    - **Diegetic Copy:** `"Hold a LEFT key to aim angle. Strike a RIGHT key (soft to hard) to launch."`
    - **Gameplay:** Lob boulders across parchment hills to topple 3 timber watchtowers—using a low hard shot for a distant tower and a steep soft lob over a stone curtain wall.
    - **Foley:** Creaking timber arm, rope *whip*, and tumbling masonry blocks.
66. **#066 — Felt Bank-Shot** *(Overhead Emerald Billiards Table • Untimed Geometry • 35s)*
    - **Gameplay:** Cue ball sits blocked from the 9-ball by chalk obstacles; dial exact bank-angle off the top rail with your Left finger and tap soft/medium cue force on the Right to sink 2 trick shots without scratching!
    - **Foley:** Chalked leather tip *tock*, phenolic resin ball click, and leather pocket drop.
67. **#067 — Gravity Assist** *(Clean Vector Deep-Space Chart • Untimed Orbital Physics • 35s)*
    - **Gameplay:** Launch a tiny brass Voyager probe past two gas giants so their circular gravity wells sling its dotted path cleanly through the distant relay ring.
    - **Foley:** Warm analog synthesizer telemetry beeps + cosmic chord swell on orbit capture.
68. **#068 [Twist] — Headwind Boomerang** *(Twilight Ochre Ridge • Physics Deduction • 35s)*
    - **Gameplay:** Target clay pots sit tucked *behind* your own back on an elevated cliff overhang, while wind banners blow briskly right-to-left (`←`).
    - **Undocumented Twist:** Aim **steeply forward into the wind (`~75°`) and slam maximum Right-hand force** so aerodynamic lift + headwind arcs the boomerang up and *backward* over your head into the pots!
    - **Foley:** Whirring wooden airfoil *whoosh-whoosh-whoosh* + terracotta pot shatters.

---

### CHAPTER 18 — Permutation & Swaps (`Two-Key Tap = Tile Exchange`)
- **Physical Mechanic:** Tapping Slot `A` followed by Slot `B` along 6–8 discrete White keys **swaps** (or slides) the two items occupying those slots.
- **Normalization Mode:** `ANCHORED_OCTAVES` (`6` to `8` central white keys)

69. **#069 [Onboarding] — Roman Aqueduct** *(Terracotta Mosaic Tiles • Untimed Puzzle • 30s)*
    - **Diegetic Copy:** `"Tap two White keys in a row to swap their pipe tiles and connect the water."`
    - **Gameplay:** Six stone arch tiles sit scrambled (`curved`, `straight`, `stepped`); swap pairs in `≤ 3` exchanges so mountain spring water flows unbroken into the bathhouse basin.
    - **Foley:** Grinding limestone tile slides + sparkling fountain rush on completion.
70. **#070 — Split-Flap Anagram** *(Vintage Brass Railway Departure Board • Move-Limited • 35s)*
    - **Gameplay:** Scrambled 5- and 6-letter words (`L - I - S - T - E - N` → `S - I - L - E - N - T`, or `R - E - S - C - U - E`) sit across 6 slots with `2` or `3` swaps allowed to spell the clued target word!
    - **Foley:** Rapid mechanical split-flap clatter + stationmaster whistle.
71. **#071 — Switchyard Shunt** *(Overhead Painted Wooden Toy Train Yard • Untimed Logic • 40s)*
    - **Gameplay:** Only swaps involving the **1 empty turntable slot** are legal! Slide freight cars and the red steam engine into `[Engine][Coal][Caboose]` order in `≤ 6` slides.
    - **Foley:** Brass coupling *clinks*, steam puffs, and wooden track clicks.
72. **#072 [Twist] — Linked Runes** *(Obsidian & Gold Alchemist Slab • Untimed Deduction • 40s)*
    - **Gameplay:** Five sun tiles sit on the lower row (White keys) and four moon tiles sit on the upper row—swapping two White keys mysteriously flips the moon tile bridged *between* them!
    - **Undocumented Twist:** Deduce using a **redundant back-and-forth swap** (or 3-cycle) on already-sorted sun tiles specifically to invert the final upside-down moon rune!
    - **Foley:** Chiseled obsidian slides + resonant bronze bell harmonic.

---

### CHAPTER 19 — Chord Footprints (`Multi-Finger Shapes as Physical Stamps`)
- **Physical Mechanic:** Pressing `2–4` keys simultaneously stamps your **exact spatial finger spacing** (`e.g., [■][ ][■][ ][ ][■]`) onto locks, stencils, or packing grids!
- **Normalization Mode:** `ANCHORED_OCTAVES` (`8` consecutive keys mapped 1:1 to teeth/grid slots)

73. **#073 [Onboarding] — Pin-Tumbler Lock** *(Cutaway Brass Padlock Interior • Untimed Spatial • 30s)*
    - **Diegetic Copy:** `"8 White keys = 8 lock pins. Press all notched pin slots at once to turn the lock."`
    - **Gameplay:** Cutaway brass cylinder reveals 8 spring pins where 3 pins (`e.g., Slots 1, 3, 6`, then `Slots 2, 5, 7, 8`) show gold shear-lines. Stamp that exact multi-finger chord shape cleanly to rotate the plug!
    - **Foley:** Crisp brass pin compressions + heavy shackle *ka-chunk* pop.
74. **#074 — Tangram Tray** *(Inlaid Urushi & Rosewood Gravity Tray • Move-Limited Chord Packing • 35s)*
    - **Gameplay:** Your simultaneous multi-finger chord footprint IS the wooden block shape dropped down 8 columns: **spaced fingers** (`[1 . 4]`) drop independent `1×1` pegs into deep pockets, whereas **adjacent held fingers** (`[2, 3, 4]`) fuse into a rigid `3×1` beam that bridges cleanly over fragile blown-glass scarabs!
    - **Foley:** Turned hardwood *thocks* and resonant marimba fusion clacks.
75. **#075 — Cargo Packing** *(Crisp Isometric Crate Hold • Untimed Spatial • 35s)*
    - **Gameplay:** Conveyor shows upcoming crate shapes (`2-wide`, `gap-bridge`, `3-tooth`); place your fingers in matching spaced slots along the hold so all 3 pieces pack flush into a solid 8-unit row!
    - **Foley:** Hollow plywood crate thuds + ratchet-strap cinch.
76. **#076 [Twist] — Twin-Lamp Shadows** *(Candlelit Linen Shadow Theater • Untimed Deduction • 40s)*
    - **Gameplay:** Target silhouette on the cloth screen requires **5 lit shadow blocks**, yet a mechanical limiter breaks if you press more than **3 keys** at once!
    - **Undocumented Twist:** Notice two candles sit angled left and right behind the stage—pressing a single key casts **two** offset shadows! Deduce the exact **2- or 3-finger chord** whose *overlapping dual shadows* form the 5-block crown!
    - **Foley:** Flickering candle crackle + warm cello harmonic on silhouette match.

---

### CHAPTER 20 — Cooperative Dual Agents (`Left Avatar + Right Avatar`)
- **Physical Mechanic:** **Left Half** controls Character A; **Right Half** controls Character B independently at the same time.
- **Normalization Mode:** `PROPORTIONAL_SPAN` (Left `0.0..0.48` = Agent A; Right `0.52..1.0` = Agent B)

77. **#077 [Onboarding] — Crosscut Timber** *(Pacific Northwest Woodcut • Rhythmic Coordination • 30s)*
    - **Diegetic Copy:** `"Alternate pulling LEFT-side keys, then RIGHT-side keys, to saw smoothly."`
    - **Gameplay:** Two lumberjacks man a 6-foot crosscut saw: pull Left, release & pull Right in smooth rhythm (`pushing both at once buckles the steel blade!`) to fell 2 giant pines.
    - **Foley:**Crisp rhythmic saw-tooth *ziiiip — zaaaap* + cracking timber fall.
78. **#078 — Torch & Switch** *(Overhead Stone Crypt • Untimed Co-op Puzzle • 40s)*
    - **Gameplay:** Explorer A (Left half position) and Explorer B (Right half position) navigate twin corridors separated by an iron grate: hold A on a floor plate so B crosses spikes, then hold B on a mirror switch so A reaches the twin exit!
    - **Foley:** Stone pressure-plate *clunks*, crackling torchlight, and iron grate slides.
79. **#079 — Dual Runways** *(Phosphor Green ATC Radar • Real-Time Multitasking • 35s)*
    - **Gameplay:** Guide approaching blips on the West sector (`Left keys`) into Runway `27L` while simultaneously lining up East sector blips (`Right keys`) into Runway `09R` across 4 landings.
    - **Foley:** Soft radar sweep *beeps*, VHF radio clicks, and tire chirp touchdowns.
80. **#080 [Twist] — Rope Belay** *(Stark Alpine Ice-Wall • Co-op Physics Puzzle • 40s)*
    - **Gameplay:** Climber A and Climber B are roped together across an overhang where Climber B's exit ledge sits unreachable across a wide ice gap.
    - **Undocumented Twist:** **Hold Climber A firmly anchored** on a Left key while sweeping/tapping Climber B on the Right to swing B like a **pendulum** on the taut rope across the gap!
    - **Foley:** Creaking nylon dynamic rope, ice-axe *picks*, and alpine wind.

---

## ACT V: SONIC, TEMPORAL & GRAND SYNTHESIS

### CHAPTER 21 — Acoustic Sonar (`Hot/Cold Ear Radar — Zero Music Theory`)
- **Physical Mechanic:** Visual targets are concealed beneath sand, steel, or darkness; tapping keys emits an echo whose **ping rate, brightness, and shimmer** tell your ears how close (`cold → warm → dead-on!`) your finger is!
- **Normalization Mode:** `PROPORTIONAL_SPAN`

81. **#081 [Onboarding] — Beachcomber Coil** *(Sunlit Overhead Sandbar • Untimed Exploration • 30s)*
    - **Diegetic Copy:** `"Tap keys to sweep your detector. Fast bright pings = HOT. Slam hard to dig!"`
    - **Gameplay:** Sweep gentle taps (`≤ 65`) across peaceful sand dunes, listening as dull slow clicks sharpen into rapid bright *chirps* right over buried Spanish doubloons—then strike **hard (`≥ 92`)** on that exact key to unearth 2 treasures!
    - **Foley:** Authentic induction coil *bips*, ocean surf, and jingling gold coins.
82. **#082 — Combination Vault** *(Macro Brushed-Chrome Dial • Untimed Tactile Listening • 35s)*
    - **Gameplay:** Step softly across keys while watching a giant chrome dial spin; every wrong key makes a light *tick*, while the secret tumbler key drops with a deep, unmistakable mechanical **KER-CLUNK**! Lock 3 tumblers in sequence.
    - **Foley:** Precision Swiss watch ticks + deep oiled-steel tumbler drop.
83. **#083 — Echo Cavern** *(Pitch-Black Vector Cave • Real-Time Navigation • 35s)*
    - **Gameplay:** A tiny bat flies forward in total darkness—each key you tap emits a circular sound-ring from that `X` position that briefly illuminates nearby stalactite outlines in white vector ink, letting you steer through 4 narrow rock arches!
    - **Foley:** Crisp ultrasonic-inspired *clicks* + spacious cave-wall slapback echo.
84. **#084 [Twist] — Foghorn Shoals** *(Moody Charcoal Lighthouse Fog • Auditory Deduction • 35s)*
    - **Gameplay:** Thick fog hides 1 safe harbor and 2 jagged shipwrecks; tapping near *all three* spots produces loud pings of identical volume!
    - **Undocumented Twist:** Wrecks echo with a **harsh, buzzing metallic rattle**, whereas the true harbor echoes with a **pure, warm bell ring**—deduce listening to *texture/smoothness* rather than loudness before slamming anchor!
    - **Foley:** Foghorn drones, rattling iron buoys vs pure bronze harbor bell.

---

### CHAPTER 22 — Pulse & Telegraph (`Hold Duration: Short Dot vs. Long Dash`)
- **Physical Mechanic:** **Duration between `noteOn` and `noteOff`** distinguishes two discrete commands: **Crisp Tap (`< 0.22s` = Dot / Spark)** vs **Sustained Hold (`≥ 0.42s` = Dash / Weld)**.
- **Normalization Mode:** `TOPOLOGY_AGNOSTIC` / `PROPORTIONAL_SPAN`

85. **#085 [Onboarding] — Harbor Aldis Lamp** *(Stormy Night Pier Silhouette • Untimed Signal • 30s)*
    - **Diegetic Copy:** `"Tap briefly for a SHORT flash (•). Hold longer for a LONG beam (—)."`
    - **Gameplay:** Ships on the horizon request entry codes shown on brass plaques (`• • —`, `— • —`, `• — — •`); flash your shutter lamp cleanly on any key to guide all 3 vessels safely past the breakwater.
    - **Foley:** Brass lamp shutter *clack-clack* + warm ship horn reply from across the bay.
86. **#086 — Rivet & Weld** *(Industrial Steel Girder Blueprint • Brisk Craft • 35s)*
    - **Gameplay:** Move left-to-right across a bridge seam: pin-holes (`•`) burst if overheated and require a **quick spark tap**, while wide plates (`━━`) require a **sustained arc weld** until the seam glows gold!
    - **Foley:** Crisp electric spark *snaps* vs sizzling continuous arc-weld *bzzzz*.
87. **#087 — Espresso Pull** *(Warm Chrome Italian Bar • Real-Time Multitasking • 35s)*
    - **Gameplay:** Three cafe cups slide onto the brass drip tray showing order tickets (`Short Ristretto •`, `Long Lungo —`, `Double • •`) across Left, Mid, and Right group-heads!
    - **Foley:** Steam-wand hiss, vibratory pump hum, ceramic cup clinks.
88. **#088 [Twist] — Dead-Man's Fuse** *(1960s Spy Attache Case • Tension Deduction • 35s)*
    - **Gameplay:** A glowing red capacitor wire shows `[HOLD — ... RELEASE IN GREEN WINDOW]`, while a sweeping oscilloscope needle passes through red zones and one tiny green gap.
    - **Undocumented Twist:** It's not just *holding long*—deduce **pressing down to arm the wire clamp, holding past the red sweep, and timing your `KEY RELEASE (noteOff)` inside the exact silent green gap**!
    - **Foley:** Analog oscilloscope sweep tone + crisp wire-snip *tick* on clean release.

---

### CHAPTER 23 — Spatial Memory & Pattern Completion (`Observe → Deduce → Replay`)
- **Physical Mechanic:** Watch a visual/spatial sequence unfold across discrete world landmarks mapped across your keys, then **complete, mirror, or repair** the sequence.
- **Normalization Mode:** `ANCHORED_OCTAVES` (`5` to `8` clean landmark slots)

89. **#089 [Onboarding] — Firefly Reeds** *(Twilight Cattail Marsh • Calm Memory • 30s)*
    - **Diegetic Copy:** `"5 White keys = 5 reed stalks. Replay the order the fireflies light up."`
    - **Gameplay:** Fireflies glow across 3 reeds, then 4, then 5 left-to-right stalks with gentle bell tones; replay their exact spatial path to coax the marsh lantern out.
    - **Foley:** Crickets, soft kalimba tine plucks, and night breeze.
90. **#090 — Andean Loom** *(Vibrant Woven Textile Grid • Untimed Pattern Logic • 35s)*
    - **Gameplay:** Instead of rote repetition, look at 3 woven rows of a geometric cloth (`e.g., Row 1: 1-5, Row 2: 2-4, Row 3: 3, Row 4: ?`) and **deduce the next logical row (`2-4`, then `1-5`!)** to finish the diamond weave!
    - **Foley:** Wooden shuttle *thwacks* and taut wool thread plucks.
91. **#091 — Inverted Hourglass** *(Alchemist's Glassware Shelf • Memory Twist • 35s)*
    - **Gameplay:** Colored sand drops from 4 apothecary vials (`Slots 1..6`) into a flask, then the hourglass **flips `180°` upside-down**—tap the sequence in **exact reverse order** (`Last → First`) to distill gold!
    - **Foley:** Pouring sand *shhh*, bubbling glass retorts, and crystalline chime.
92. **#092 [Twist] — Counterfeit Bell** *( Monastery Bell-Tower • Observation Deduction • 35s)*
    - **Gameplay:** Six bronze bells swing in a visibly symmetrical cascade (`1 → 2 → 3 → 4 → 3 → 2 → 1`), EXCEPT one bell (`Slot 4` or `Slot 2`) cracks out of turn with a dull lead thud!
    - **Undocumented Twist:** Do **NOT** replay the whole 7-note melody—deduce tapping **ONLY the single defective bell slot once** to mark it for the bell-founder!
    - **Foley:** Rich cast-bronze carillon chimes + one comical dull lead *clonk*.

---

### CHAPTER 24 — World Cadence & Camouflage (`Acting Inside Environmental Rhythm`)
- **Physical Mechanic:** The environment runs on a physical mechanical/natural cycle—act **strictly masked by** (or cleanly **between**) world pulses.
- **Normalization Mode:** `LOCAL_RELATIVE` / `PROPORTIONAL_SPAN`

93. **#093 [Onboarding] — Clocktower Heist** *(Sleek Isometric Art-Deco Gallery • Cadence Stealth • 35s)*
    - **Diegetic Copy:** `"Step right one key ONLY when the giant clock chimes to mask your footsteps."`
    - **Gameplay:** Every 3rd beat, a brass pendulum strikes `BONG!` while the guard glances at his pocket watch. Step across 6 marble tiles strictly inside those chime windows (`stepping in the quiet beats echoes and alerts the guard!`).
    - **Foley:** Clicking heels on marble masked by deep grandfather-clock chimes.
94. **#094 — Hydraulic Forge** *(Heavy Industrial Stamping Line • Off-Beat Action • 35s)*
    - **Gameplay:** Three giant steam hammers slam down on beats `1` and `3`; tap adjacent keys to feed copper ingots across all 3 dies strictly on the **open off-beats (`2` and `4`)** without getting flattened!
    - **Foley:** Earth-shaking steam-piston *KRA-THOOM* + pneumatic hiss on off-beats.
95. **#095 — Varsity Eight** *(Crisp Overhead River Regatta • Cadence Flow • 35s)*
    - **Gameplay:** Match the coxswain's accelerating stroke call (`...Catch! ...Catch! ...Sprint!`)—striking smoothly in phase builds boat glide to overtake the rival shell by half a canvas at the finish flags.
    - **Foley:** Synchronized oarlock *clicks*, water puddle *rips*, and megaphone ticks.
96. **#096 [Twist] — Escapement Jam** *(Surreal Giant Watch Interior • Puzzle + Cadence Twist • 40s)*
    - **Gameplay:** Two laser-sharp gear teeth scissor shut with zero safe gap to cross—timing alone is physically impossible!
    - **Undocumented Twist:** Notice a 3-prong brass escapement fork at the bottom—**holding down any 3 keys simultaneously wedges the escapement and FREEZES time** inside the watch while held, letting a 4th finger step safely across!
    - **Foley:** Crisp escapement *tick-tock-tick* abruptly straining to a frozen metallic hum when wedged.

---

### CHAPTER 25 — Grand Synthesis (`Multi-Mechanic Capstone Worlds`)
- **Physical Mechanic:** Weaves together spatial X-mapping, stepwise depth, force velocity, sustain anchors, and polyphony across 4 celebratory, self-contained capstone worlds.
- **Normalization Mode:** Hybrid per world

97. **#097 [Onboarding] — Automaton Theater** *(Cutaway Painted Wooden Stage • Multi-Step Toybox • 45s)*
    - **Diegetic Copy:** `"Use everything you know: position, depth steps, soft/hard force, and held bridges."`
    - **Gameplay:** Bring a dormant clockwork diorama to life in 4 seamless acts: slide the sun into place (`X-span`), wind the river wheel (`2-key alternation`), raise the drawbridge (`hold`), and ring the town-square bell (`hard strike`).
    - **Foley:** Music-box celesta pins, wooden gears, and miniature town cheers.
98. **#098 — Mantle Rover** *(Epic Planetary Crust Cross-Section • Untimed Expedition • 45s)*
    - **Gameplay:** Pilot a subterranean drill-pod to Earth's crystalline core: select shaft (`X`), step down keys (`depth`), tap **whisper-soft** past unstable magma chambers, and hold a **2-key interval plank** across a subterranean chasm!
    - **Foley:** Deep seismic rumbles, drill whirs, and crystalline cavern resonance.
99. **#099 — Da Vinci Cryptex** *(Intricate Multi-Face Wooden & Brass Puzzle Box • Untimed Logic • 45s)*
    - **Gameplay:** Three rotating faces on one artifact: balance the `7g` brass scale (`hold 7 keys`), swap 2 mosaic pipes (`tile swap`), and stamp the 4-pin skeleton chord (`footprint`) to pop the lid.
    - **Foley:** Layered walnut slides, brass tumblers, and lush string-quartet harmonic bloom.
100. **#100 [Grand Finale Twist] — Horizon Parting** *(Minimalist Monochrome Ocean & Sky • Discovery Finale • 45s)*
     - **Gameplay:** A tiny figure stands before an endless silver sea with no boat, no bridge, and no text prompt—every single key you touch raises a shimmering basalt pillar out of the waves at that exact coordinate, sinking back when released.
     - **Undocumented Finale Twist:** Deduce **sweeping a continuous upward horizon all the way from your Lowest Key to your Highest Key**—each pillar locks permanently in golden light as the sweep passes, parting the entire ocean into a causeway as the anthology credits roll across the sky!
     - **Foley:** Rising orchestral wave building from deep sub-bass surge to a radiant full-spectrum harmonic horizon.
