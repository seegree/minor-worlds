# Minor Worlds: An Anthology of MIDI Input Games

A fullscreen browser collection of short piano-controlled mini-games. Every world renders in dark line art (`engine/lineArt.js`), pairs with a live mini-piano strip showing shapes, directions, distances, and active keys, and works on either a 25-to-88-key MIDI keyboard or laptop QWERTY without requiring note names or music theory.

- **Play online:** https://seegree.github.io/minor-worlds/
- **32-world live storyboard:** https://seegree.github.io/minor-worlds/storyboard.html

## Playable chapters (32 games across 10 chapters)

### Volume I: Space, Weight, and Span (18 worlds)
1. **Chapter 02: Cross-Section & Depth Drill** (pick a position, then step left or right to dig)
   - `#005 Deep Bore`, `#006 Express Lift`, `#007 Indigo Dip-Works`, `#008 Granite Vault Heist`
2. **Chapter 04: The Isometric Diamond** (raised black keys hop up-left/up-right; white keys below hop down)
   - `#013 Sunken Sanctuary`, `#014 King's Draughts`, `#015 Obsidian Rink`, `#016 Relativity Stairwell`
3. **Chapter 05: The Eight-Key Row** (eight neighboring white keys act as columns 1 to 8)
   - `#017 Celluloid Four`, `#018 Alabaster Rook`, `#019 Gantry Bay 8`, `#020 Calcite Bench`
4. **Chapter 06: Polyphonic Counting** (hold multiple keys together to weigh, draw, or trim buoyancy)
   - `#021 Volatile Scale`, `#022 Crystal Twenty-One`, `#024 Bathysphere Trim`
5. **Chapter 07: The Keybed Span** (hold two keys to measure real distance, using black keys for half steps)
   - `#025 Mesa Plank`, `#026 Bullfrog Crossing`, `#028 Scissor-Jack Pit`

### Volume II: Mirror, Touch, Motion, Shapes, and Two Hands (14 worlds)
6. **Chapter 08: The Mirror Hands** (fold symmetrically across the glowing center line)
   - `#029 Paper Crane`, `#030 Parlor Dominoes`
7. **Chapter 09: The Touch & Weight** (soft, medium, and hard presses control puffs, throws, and leaps)
   - `#033 Glass Blower`, `#034 Pebble House`, `#035 Tiled Rooftops`, `#036 Tin Can Alley`
8. **Chapter 10: The Ladder & Run** (neighbor steps, numbered billiard runs with bank shots, and melodic arrows)
   - `#037 Lamplighter's Walk`, `#038 Emerald Nine-Ball`, `#040 Palindrome Clock`
9. **Chapter 11: The Finger Shapes** (press matching colored dot shapes anywhere on the keyboard)
   - `#041 Stained Glass Rose`, `#043 Weathervane Keeper`
10. **Chapter 12: The Two-Hand Engine** (hold left-hand switches while steering and acting with the right)
    - `#045 Canal Locks`, `#047 Gondola Oarsman`, `#048 Counterweight Keep`

## Running locally

```bash
python3 -m http.server 8124 --bind 127.0.0.1 --directory /Users/chrisg/Documents/prompt-piano
```

- Play fullscreen anthology: http://localhost:8124
- 32-world live visual storyboard: http://localhost:8124/storyboard.html

### Controls (25 to 88 keys, or laptop QWERTY)
- **Live piano strip (`K`):** Shows active keys, shapes, arrows, zones, and QWERTY keycaps (only in QWERTY mode). Press `K` or click `HIDE [K]` to hide or show it.
- **Hold-Latch mode (`L`):** Press `L` or click `LATCH [L]` so tapping a key keeps it held down until tapped again (great for laptops or players who prefer sequential input). Press `P` or `/` to release all latched keys.
- **Archive shelf:** Play the lowest keys to move back, highest keys to move forward, hold 3 keys (or click, or press `Enter`) to open a game. Press `Tab` or click the Volume tabs to flip between Volume I and Volume II.
- **Inside any game:** Tap your lowest and highest keys together (or press `Backspace`) to retry the current room. Hold both for 0.85s (or press `Esc`) to return to the archive shelf. On QWERTY fallback, hold `Space` for soft touches and `Shift` for hard touches.
