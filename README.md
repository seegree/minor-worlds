# KEYWARE: An Anthology of MIDI Input Games

A fullscreen browser collection of short piano-controlled mini-games. Each world runs without a traditional HUD, reads physical gestures on a 25-to-88-key MIDI keyboard, and renders in dark line art (`engine/lineArt.js`).

## Playable chapters (40 games across 10 chapters)

### Volume I: Spatial Geometry, Quantity, and Span
1. **Chapter 02: Cross-Section & Depth Drill** (surface X position and neighbor steps)
   - `#005 Deep Bore`, `#006 Express Lift`, `#007 Indigo Dip-Works`, `#008 Granite Vault Heist` *(slot 4 twist)*
2. **Chapter 04: The Isometric Diamond** (black keys C#/D# for NW/NE, white keys C/D for SW/SE)
   - `#013 Sunken Sanctuary`, `#014 King's Draughts`, `#015 Obsidian Rink`, `#016 Relativity Stairwell` *(slot 4 twist)*
3. **Chapter 05: The Octave File** (8 neighboring white keys C to C' as columns 1 to 8)
   - `#017 Celluloid Four`, `#018 Alabaster Rook`, `#019 Gantry Bay 8`, `#020 Calcite Bench` *(slot 4 twist)*
4. **Chapter 06: Polyphonic Counting** (simultaneous held key count from 1 to 8)
   - `#021 Volatile Scale`, `#022 Crystal Twenty-One`, `#023 Ferry Waterline`, `#024 Bathysphere Trim` *(slot 4 twist)*
5. **Chapter 07: The Vernier Hand** (two-finger width plus 0.5 per raised black key)
   - `#025 Mesa Plank`, `#026 Bullfrog Crossing`, `#027 Vernier Botanist`, `#028 Scissor-Jack Pit` *(slot 4 twist)*

### Volume II: Mirror, Touch, Motion, Harmony, and Two Hands
6. **Chapter 08: The Mirror Hands** (mirror shapes symmetrically around center D)
   - `#029 Paper Crane`, `#030 Parlor Dominoes`, `#031 Butterfly Taxonomy`, `#032 Shadow Puppetry` *(slot 4 twist)*
7. **Chapter 09: The Touch & Weight** (soft `p`, medium `mf`, and firm `f` keystrike velocity)
   - `#033 Glass Blower`, `#034 Pebble House`, `#035 Tiled Rooftops`, `#036 Tin Can Alley` *(slot 4 twist)*
8. **Chapter 10: The Ladder & Run** (scale runs, ordered pocket shots, and arpeggio skips)
   - `#037 Lamplighter's Walk`, `#038 Emerald Nine-Ball`, `#039 Tightrope Arpeggio`, `#040 Palindrome Clock` *(slot 4 twist)*
9. **Chapter 11: The Harmonic Grip** (major, minor, open fifth, and octave shapes on any root)
   - `#041 Stained Glass Rose`, `#042 Solitaire Harmony`, `#043 Weathervane Keeper`, `#044 Keysmith's Inversion` *(slot 4 twist)*
10. **Chapter 12: The Two-Hand Engine** (hold left-hand valves or latches while steering with the right)
    - `#045 Canal Locks`, `#046 Backgammon Duel`, `#047 Gondola Oarsman`, `#048 Counterweight Keep` *(slot 4 twist)*

## Running locally

```bash
python3 -m http.server 8124 --bind 127.0.0.1 --directory /Users/chrisg/Documents/prompt-piano
```

- Play fullscreen anthology: http://localhost:8124
- 40-world live visual storyboard: http://localhost:8124/storyboard.html

### Controls (25 to 88 keys, or laptop QWERTY)
- Archive shelf: Play the lowest keys to move back and the highest keys to move forward. Hold 3 or more keys (or click, or press Enter) to open a game. Press Tab or click the Volume tabs to flip between Volume I and Volume II.
- Inside any game: Tap your lowest and highest keys together (or press Backspace) to retry the current room. Hold both for 0.85s (or press Escape) to return to the archive shelf. On QWERTY fallback, `Space` lowers velocity to `p` and `Shift` raises velocity to `f`.

## Design notes (/docs)
- [01_DESIGN_BIBLE.md](./docs/01_DESIGN_BIBLE.md): Core design rules, four-part chapter structure, normalization modes, and musical foley.
- [02_CATALOG_CHAPTERS_01_13.md](./docs/02_CATALOG_CHAPTERS_01_13.md): Catalog specs for Chapters 01 to 13 (`#001 to #052`).
- [03_CATALOG_CHAPTERS_14_25.md](./docs/03_CATALOG_CHAPTERS_14_25.md): Catalog specs for Chapters 14 to 25 (`#053 to #100`).
- [04_MASTER_PROMPT_SPEC.md](./docs/04_MASTER_PROMPT_SPEC.md): Portable engine and cartridge specification.
- [06_STUDIO_VETTED_ROADMAP.md](./docs/06_STUDIO_VETTED_ROADMAP.md): Studio roadmap across all 10 playable chapters and next-wave concepts.
