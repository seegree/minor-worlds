# KEYWARE — Master Engine & Cartridge Prompt Specification

> **Purpose:** Use this self-contained specification as the canonical system prompt and architectural contract whenever building the **KEYWARE** anthology engine or authoring individual Chapter / Pocket-Game modules.

---

## 1. Non-Negotiable Design Pillars

1. **Anthology of Distinct Worlds (NEVER a WarioWare Clone):**
   - Do **not** wrap games in a shared cartoon border, bomb fuse, or slapstick gag aesthetic.
   - **100% Fullscreen Chameleon Viewport:** Every mini-game (`#001`–`#100`) owns the entire canvas with its own genre aesthetic (e.g., 16-bit pixel earth cutaway, walnut tabletop board, amber phosphor CRT, botanical watercolor, paper-screen silhouette dojo, architectural blueprint), bespoke typography, and diegetic counters.
   - **Zero Persistent Piano UI:** Never render a piano roll or keyboard strip over gameplay.
2. **Rigorous Mechanic Spine (`25 Chapters × 4 Worlds = 100 Games`):**
   - Each Chapter isolates **one physical MIDI keyboard mechanic** (`Input Lens`) and explores it across **4 totally unrelated game genres** in strict *Kishōtenketsu* order:
     - **World 1 (`Onboarding`):** Calm Room 1 teaches the physical keyboard rule *diegetically inside World 1's own art style* using `≤ 16 words` of explicit plain-English copy (`which keys`, `physical motion`, `immediate cause-and-effect`). No separate dry piano-diagram tutorial screen.
     - **World 2 & World 3 (`Divergence`):** Two radically different genres/visual styles applying that exact physical mechanic to new spatial, tactical, mathematical, or action puzzles.
     - **World 4 (`Twist`):** Introduces an **undocumented, intuitive twist** on the Chapter's mechanic (e.g., two-hand combination, polarity inversion, release timing, localized sweep) that the player deduces through experimentation.
3. **Pacing & Zero-Friction Flow:**
   - Each pocket game lasts **15–45 seconds** (`1–3` bite-sized rooms/waves).
   - **Genre-Matched Pacing:** Puzzle, board, math, optics, and excavation games are **untimed or move-limited**; reflex, parkour, platforming, and martial-arts games run in **real time**.
   - **No "Game Over" Kickbacks:** Failure resets the current room cleanly in `< 0.4s`.
4. **Universal 25-to-88 Key Hardware Standard:**
   - Must play natively on any **25-key (2-octave) minimum MIDI controller** (`keys only`—never require sustain pedals, pitch bend, or mod wheels), scaling seamlessly up to 88 keys.
   - **HUD-Free Escape Gesture (`minNote + maxNote` Simultaneously):**
     - **Tap (`< 0.35s`):** Instant Room Retry.
     - **Hold (`1.0s`):** Renders a minimal corner radial ring while held, opening the **Campaign Map / Replay Chapter Onboarding** overlay.
   - **Silent QWERTY Fallback (ONLY when `0` MIDI inputs are connected):** `Z–M` + `Q–I` white keys, `S,D,G,H,J` + `2,3,5,6,7` black keys, `Space` = soft velocity (`30`), `Shift` = heavy velocity (`114`), `Backspace` = Retry, `Escape` = Map.
5. **Genre-Matched Musical Foley (Zero Music-Theory Gatekeeping):**
   - Never ask for note names (`C#`, `F4`) or sheet music.
   - Synthesize authentic genre sound effects via procedural WebAudio (shovel crunches, wooden board clacks, sonar pings, taiko hits, brass latches) subtly pitched/voiced to the player's physical keys, capped by a `1.5s` genre-specific **World Stinger** on clear.

---

## 2. Core Engine Architecture Contract

### A. `MidiControllerBus` (Hardware & Normalization API)
Exposes normalized, hardware-agnostic primitives to every pocket game according to the Chapter's declared `normalizationMode`:

```ts
type NormalizationMode =
  | 'PROPORTIONAL_SPAN'   // Maps [minNote..maxNote] -> continuous x in [0.0 .. 1.0]
  | 'ANCHORED_OCTAVES'    // Maps central discrete White keys (1..8 or 1..15) + Black keys
  | 'LOCAL_RELATIVE'      // First touch sets anchor; tracks signed key steps & 4-way diamond
  | 'TOPOLOGY_AGNOSTIC';  // Evaluates count, surface (black/white), velocity, or hold duration

interface EnrichedMidiFrame {
  minNote: number;
  maxNote: number;
  heldNotes: Map<number, { velocity: number; downAt: number; normX: number; isBlack: boolean }>;
  heldCount: number;               // Polyphonic integer count (Ch. 06)
  leftCount: number;               // Held keys with normX < 0.5 (Ch. 09)
  rightCount: number;              // Held keys with normX >= 0.5 (Ch. 09)
  intervalSpan: number | null;     // Step distance when >= 2 keys held (Ch. 07)
  trillRPM: number;                // Live 2-neighbor alternation speed 0..1 (Ch. 12)
  whiteSlotIndex(note: number, numSlots?: number): number; // 0..(numSlots-1) discrete column (Ch. 05/18/19)
  diamondDir(note: number): 'UL' | 'UR' | 'DL' | 'DR' | null; // Isometric 4-way pad (Ch. 04)
  mirrorTwin(note: number): number; // Symmetric reflection around center D-axis (Ch. 10)
}
```

### B. `PocketWorld` Cartridge Interface
Every one of the 100 games is a self-contained ES module with zero DOM side-effects outside `(ctx, audio)`:

```ts
interface PocketWorld {
  id: string;                      // e.g. '005_strata_digger'
  number: number;                  // 1..100
  chapter: number;                 // 1..25
  slotInChapter: 1 | 2 | 3 | 4;    // 1 = Onboarding, 2-3 = Divergent, 4 = Twist
  title: string;
  normalizationMode: NormalizationMode;
  pacing: 'untimed' | 'move_limited' | 'realtime';

  create(): {
    init(env: { width: number; height: number; midi: MidiControllerBus; foley: FoleySynth }): void;
    onInput(evt: MidiInputEvent, frame: EnrichedMidiFrame): void;
    resetRoom(): void;             // Triggered on mistake or minNote+maxNote tap (<0.35s)
    update(dt: number, frame: EnrichedMidiFrame): null | { cleared: boolean };
    render(ctx: CanvasRenderingContext2D, width: number, height: number, frame: EnrichedMidiFrame): void;
    destroy(): void;
  };
}
```

---

## 3. Cartridge Authoring Checklist (Quality Gate for Every Game)

Before marking any `PocketWorld` complete, verify all 6 checks:
1. **Visual Distinctness Test:** If you take screenshots of Worlds 1, 2, 3, and 4 inside the same Chapter, do they look like **4 completely different indie/retro games** from different genres, palettes, and eras?
2. **Zero-HUD Fullscreen Test:** Are there zero shared UI bars, zero piano strips, and zero WarioWare bomb fuses on screen? Are move limits/counters rendered *diegetically* inside the world (carved stone notches, brass dials, chalk marks, split-flap tiles)?
3. **15-Second Clarity Test (World 1):** Can a brand-new player sitting at a 25-key or 88-key MIDI controller read World 1's `≤ 16-word` diegetic prompt, touch any key, see instant cause-and-effect, and understand **which keys**, **what motion**, and **whether timing matters** with zero ambiguity?
4. **World 4 "Aha!" Twist Test:** Can World 4 be solved purely by experimenting with the Chapter's established physical mechanic in a clever new way—without any text spoiler giving away the twist?
5. **25-Key & 88-Key Parity Test:** Does the game play effortlessly on both a `[48..72]` 25-key mini-controller and a `[21..108]` 88-key piano?
6. **Genre Foley Test:** Does pressing keys produce crisp, satisfying genre-authentic sound design (not raw default piano notes) that still feels subtly musical and responsive?
