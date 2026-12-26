# KEYWARE — Master Game Design Bible

## 1. Core Thesis: The Piano as an Unknown Controller

Most MIDI games fail their premise in one of two ways: either they disguise a music-theory flashcard drill behind falling bars, or they remap four arrow keys onto `C-D-E-F` and call it novelty.

**KEYWARE** starts from a radically different premise:

> A 25-to-88 key velocity-sensitive, polyphonic, three-dimensional black-and-white keyboard is one of the richest physical input devices ever invented—**when treated as a mysterious analog/spatial controller for non-musical worlds.**

The unifying spine of the entire anthology is **not** a uniform cartoon wrapper, a ticking bomb fuse, or a meta-story gimmick. Instead, the architecture rests on two strict laws:

1. **A Rigorous Foundation of Physical Keyboard Mechanics (25 Chapters):** Each Chapter isolates *one* fundamental way human hands can express space, depth, elevation, diagonal geometry, quantity, interval distance, force, momentum, sustain, coordination, or acoustic listening on a piano keybed.
2. **Total World Autonomy Within Each Mechanic (4 Worlds per Chapter = 100 Games):** Inside any single mechanic, **every mini-game is designed from the ground up as its own genuine, self-contained pocket game**—with its own genre, bespoke visual renderer, color palette, pacing, UI typography, and genre-matched soundscape. One world is a subterranean pixel digger; the next is a brushed-steel safe dial; the next is an isometric pyramid hopper; the next is a walnut-wood checkers puzzle, a silhouette karate duel, an apothecary balance scale, or a 1970s split-flap trivia stage.

---

## 2. Campaign & Chapter Structure (*Kishōtenketsu*)

Players progress through a **Guided Linear Journey** from **Chapter 01 to Chapter 25** (`100` pocket games total), gradually layering physical fluency on the instrument. Clearing any game permanently unlocks it in the **Free-Select Anthology Grid**.

Every Chapter follows classic 4-part **Kishōtenketsu** design (`Introduction → Development → Divergence → Twist`):

| Slot | Role in Chapter | Onboarding & Mystery Rules |
| :--- | :--- | :--- |
| **Game 1** | **Diegetic Onboarding World** (*Ki*) | **No separate keyboard-diagram lab screen.** Opens in a calm, untimed Room 1 *inside Game 1's own bespoke art style* with a minimal, crystal-clear 1–2 line in-world prompt (`≤ 16 words`) stating **exact physical key rules** + immediate visual/sonic cause-and-effect on first touch. |
| **Game 2** | **Divergent Genre World A** (*Shō*) | Transports the *exact same physical keyboard mechanic* into a completely different game genre, art style, and pacing mode. Zero control tutorial needed—only a crisp 2–5 word world goal if non-obvious. |
| **Game 3** | **Divergent Genre World B** (*Ten-Prep*) | Deepens spatial/tactical mastery in a third unrelated genre (e.g., shifting from real-time reflex to untimed board/math logic, or vice versa). |
| **Game 4** | **The Deduction Twist** (*Ten / Ketsu*) | Introduces a clever **undocumented twist** on the Chapter's mechanic (combining two hands, inverting polarity, discovering mid-air release, or using negative space) that the player deduces organically to solve the puzzle. |

---

## 3. Pacing, Duration & Failure Philosophy

- **Session Length per Pocket Game:** **15 to 45 seconds** (`1 to 3` bite-sized rooms, waves, or board states per game—substantial enough to feel like a real handcrafted game, brisk enough to maintain anthology momentum).
- **Genre-Matched Pacing (Never Blanket Panic):**
  - **Untimed / Move-Limited Worlds:** Excavation puzzles, chess/checkers tactics, math scales, sliding tiles, optics, lockpicking, trivia deduction. Thinking *is* the gameplay.
  - **Real-Time / Cadence Worlds:** Karate parries, rooftop parkour, side-scrolling platformers, arcade paddles, synchronized diving, laser stealth.
- **Zero "Game Over" Kickbacks:** Failing a puzzle move limit or getting hit in an action room triggers a snappy `< 0.4s` in-world reset of the current room/game—keeping the player's hands on the keys and mind in the puzzle until solved.

---

## 4. Fullscreen Purity & Hardware Standard (`25` to `88` Keys)

### A. 100% HUD-Free Chameleon Fullscreen
During gameplay, **100% of the viewport belongs to the current pocket game**. There is **no** shared persistent piano ribbon, **no** global score bar, and **no** uniform border chrome. Every game renders its own diegetic counters (e.g., etched stone notches, split-flap digits, brass pressure dials, chalk tally marks).

### B. Hardware Floor & Universal Escape Gesture
- **Minimum Hardware Floor:** **25-Key (2-Octave) MIDI Controller** (`15` white keys, `10` black keys, velocity-sensitive Note On/Off). Zero sustain pedals, pitch wheels, or mod wheels are ever required.
- **Boot Calibration (`"WAKE THE ENDS"`):** Auto-detects named 25/32/37/49/61/88-key controllers or asks the player once at boot to strike their **Lowest Key** (`minNote`) and **Highest Key** (`maxNote`).
- **Invisible Fullscreen Escape Gesture (`Both Extreme Ends` — `minNote + maxNote`):**
  - **Quick Simultaneous Tap (`< 0.35s`):** Instant Room Retry.
  - **Sustained Hold (`1.0s`):** Draws a minimal corner radial ring while held, opening the **Campaign Map / Replay Game 1 Onboarding** overlay.
  - *(Silent Developer Fallback: When `0` hardware MIDI inputs are connected, QWERTY maps `Z–M` + `Q–I` white keys and `S,D,G,H,J` + `2,3,5,6,7` black keys, with `Space` = soft velocity and `Shift` = heavy velocity, plus `Backspace` = Retry and `Escape` = Map.)*

### C. The 4 Keyboard Normalization Modes
Because a 25-key controller has 15 white keys while an 88-key grand has 52, every Chapter explicitly declares one of **four normalization modes** in the engine so every game feels native regardless of keyboard size:

1. **`PROPORTIONAL_SPAN` (`0.0` to `1.0`):** Maps `[minNote .. maxNote]` continuously across the world's width (ideal for *Raindrop Catcher*, *Brick Paddle*, *Metal Detector*, *Catapult Angle*).
2. **`ANCHORED_OCTAVES` (Discrete Slot Grid):** Maps consecutive white/chromatic keys around the keyboard's center (`C3–C5`) to exact discrete columns (`1..8` or `1..15`), repeating cleanly per octave or highlighting active columns in-world (ideal for *Rook's Checkmate*, *Falling Four*, *Aqueduct Pipes*).
3. **`LOCAL_RELATIVE` (Start Anywhere, Move Relative):** Your first key strike sets a local anchor, and subsequent steps (`-1, -2, -3` or diagonal diamond `C/D + C#/D#`) act *relative* to where your hand naturally rests (ideal for *Pyramid Painter*, *Strata Digger* depth steps, *Handcar* trills).
4. **`TOPOLOGY_AGNOSTIC` (Global Property Only):** Evaluates key count (`polyphony`), black-vs-white surface, strike force (`velocity`), or hold duration anywhere on the keybed (ideal for *Apothecary Scale*, *Rooftop Runner*, *Curling Stone*, *Lighthouse Signal*).

---

## 5. Audio Direction: Genre-Matched Musical Foley

Every world synthesizes **authentic genre sound effects** via procedural WebAudio—**subtly pitched, filtered, or voiced to the keys touched** so physical play always sounds tactile, alive, and cohesive without ever sounding like piano practice:

- **Pixel Excavation / Platforming:** Crunchy bit-crushed noise bursts + square/triangle sub-thuds descending in pitch with depth (`1ft → 2ft → 3ft`).
- **Tabletop / Chess / Woodblock Logic:** Crisp resonant rosewood/marimba clacks, felt slides, and brass mechanical latches tuned to warm pentatonic intervals.
- **Dojo / Action:** Breath wind-sweeps, taut taiko skin impacts, bamboo cracks, and wooden clappers.
- **Sonar / CRT / Sci-Fi:** Filtered sine radar pings, Geiger clicks, warm analog pulse-width hums, and relay snaps.
- **Completion Payoff:** Clearing a pocket game triggers a **bespoke 1.5-second World Stinger** in *that game's own sonic palette* (an 8-bit treasure jingle, a resonant gong & shakuhachi resolve, a brass vault-bolt unlock chord, or a broadcast studio chime).

---

## 6. The 5-Act Curriculum Overview (25 Chapters / 100 Games)

| Act | Chapters | Core Cognitive & Physical Progression |
| :--- | :--- | :--- |
| **Act I: Spatial Geometry** | **Ch. 01 – 05** *(Games 001–020)* | 1D horizontal mapping, cross-section + stepwise depth drilling, White/Black 2-lane elevation, Isometric 4-way diamond (`C/D + C#/D#`), and 8-column discrete board grids. |
| **Act II: Quantity, Distance & Math** | **Ch. 06 – 10** *(Games 021–040)* | Polyphonic integer counting, 2-key interval rulers, tactile trivia/logic clusters, two-hand arithmetic/ratios, and bilateral mirror symmetry. |
| **Act III: Force, Motion & Physics** | **Ch. 11 – 15** *(Games 041–060)* | Continuous strike velocity (weight/stealth), 2-key kinetic alternation (RPM/hover), directional sweeps (wind/slicing), sustain/hold circuits, and two-hand platforming physics. |
| **Act IV: Tactics, Shapes & Split-Brain** | **Ch. 16 – 20** *(Games 061–080)* | Guard-and-counter martial arts, angle + power ballistics, adjacent-key tile swaps, multi-finger chord footprints (stencils/locks), and cooperative dual avatars. |
| **Act V: Sonic, Temporal & Synthesis** | **Ch. 21 – 25** *(Games 081–100)* | Acoustic hot/cold sonar, short-vs-long pulse telegraphy, spatial memory/pattern completion, world-cadence stealth, and multi-lens grand synthesis worlds. |
