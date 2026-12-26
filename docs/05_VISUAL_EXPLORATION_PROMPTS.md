# KEYWARE — Visual Art Direction Prompt Pack (For Visual-First Agents)

Use these prompts with your external visual-first / image / UI-exploration agents to explore **50+ non-derivative visual directions** that can scale cleanly across 100 distinct mini-games in a browser/WebGL/Canvas engine.

> **How to bring winners back:** Drop your favorite 2–5 generated images or style specs directly into our chat (like your earlier screenshot). We will extract the exact palette, pixel/grid resolution, dithering/lighting shader, and typography rules and build a shared rendering pipeline around them.

---

## Prompt 1: The "50 Divergent Visual Systems" Ideation & Styleframe Prompt
*(Best for visual-brainstorming agents that generate wide lateral directions + sample frames)*

```text
ROLE & BRIEF:
You are an avant-garde indie game art director and industrial graphic designer developing the visual identity for "KEYWARE" — a browser-based anthology of 100 bite-sized puzzle and action games controlled exclusively with a physical MIDI piano keyboard (treated as a mysterious spatial/tactile hardware controller, NEVER as a sheet-music or falling-note rhythm game).

THE VISUAL CHALLENGE:
Every mini-game in the anthology is a completely different game genre (e.g., a subterranean geological digger, an isometric 3D block-hopping puzzle, a checkers endgame board, a brass balance scale, a silhouette karate duel, a submarine sonar).
Yet ALL 100 games must clearly belong to ONE unmistakable, iconic, cohesive visual universe — AND every visual rule must be realistically implementable procedurally / via 2D sprites, tilemaps, vector geometry, or WebGL post-processing shaders at 60fps.

HARD BANS (DO NOT INCLUDE ANY OF THESE):
- NO floating dust motes, bokeh specks, or generic "indie atmosphere" particles.
- NO 1980s NES / UFO-50 8-bit retro console pastiche.
- NO WarioWare loud cartoon slapstick or mobile-game glossy UI.
- NO piano keyboards, musical notes, clefs, or glowing neon synthwave bars on screen (the viewport is 100% the game world with zero shared HUD).

TASK:
Propose 50 distinct, non-derivative Visual System Directions spanning industrial instrument displays (Teenage Engineering OP-1, Monome Norns, Braun, Elektron), printmaking & editorial systems (Swiss grid, Japanese woodblock, cyanotype, risograph, copperplate etching, punched-card brass), tactile tabletop materials (bakelite, anodized aluminum, e-ink, laser-cut ply), and modern WebGL shader aesthetics (stipple dithering, oscilloscope phosphor, isometric matte clay, high-contrast 2-tone + 1 spot color).

For each direction, specify:
1. Name & Physical Medium Anchor (1 line)
2. Strict Palette Rule (e.g., "Smoked obsidian #090A0E + bone #EDEAE2 + 1 per-chapter signal phosphor")
3. Grid / Rendering Spec (resolution, line weight, shading/dither method, typography)
4. How the SAME visual system renders 3 benchmark scenes side-by-side:
   - Scene A: "Strata Digger" (cross-section earth layers, miner, buried fossil, red magma pocket)
   - Scene B: "Pyramid Tiles" (isometric pyramid of 3D cubes flipping from unlit to gold)
   - Scene C: "Apothecary Balance" (two-pan mechanical balance scale with numbered gram weights)
```

---

## Prompt 2: Deep Visual Renders — "Boutique Synth OLED" *(OP-1 × Monome Norns × Braun)*
*(Best for image-generation or visual UI mockup agents)*

```text
Fullscreen game screenshot of a minimalist puzzle game running on a high-end boutique hardware synthesizer OLED display (inspired by Teenage Engineering OP-1 Field, Monome Norns, and Dieter Rams Braun instruments).
Deep velvet matte black glass background (#090A0D), razor-sharp 480x270 crisp pixel-and-hairline geometric precision, subtle authentic OLED pixel glow, zero HUD clutter, custom micro-monospace technical numerals.
Strict 4-color palette only: matte obsidian black, warm bone white (#F0ECE1), precision amber (#FFB02E), and signal vermilion (#FF4532).
Show a 3-panel triptych in this exact unified display language:
Left panel: cross-section subterranean earth strata grid with a tiny geometric excavator drilling 3 steps down toward an amber ammonite fossil above a vermilion magma pocket.
Center panel: floating isometric pyramid of crisp wireframe-and-dithered cubes turning solid warm amber as a tiny geometric diamond marker hops diagonally.
Right panel: precision mechanical two-pan balance beam with numbered geometric weights settling into equilibrium.
Ultra-clean graphic design, zero floating particles, zero dust motes, no 1980s arcade nostalgia, flat orthographic screen capture.
```

---

## Prompt 3: Deep Visual Renders — "Crisp Modern Pixel Diorama" *(Non-80s, Architectural Lighting)*

```text
Fullscreen 2D indie puzzle game screenshot at 480x270 crisp integer pixel art resolution, contemporary architectural color theory (inspired by Into the Breach, FEZ, and Hyper Light Drifter — strictly NO 1980s NES retro look, NO CRT TV frame, NO floating dust motes or bokeh).
Rich unified 32-color master palette of deep slate indigos, terracotta ochre, muted sage, and warm brass gold, with crisp hard-edged cast pixel shadows and clean pixel-grid bitmap typography.
3-panel comparison showing cohesive art direction across 3 completely different game genres:
1) Geological cross-section digging puzzle with distinct textured rock strata, pixel miner with brass helmet, and glowing fossil.
2) Sunlit isometric stone cube pyramid suspended against a terracotta sky, cobalt-slate cubes turning gold.
3) Tactile walnut-and-brass checkers endgame board seen from a crisp 3/4 overhead pixel projection.
Impeccable pixel cluster craftsmanship, zero sub-pixel blur, zero UI chrome.
```

---

## Prompt 4: Deep Visual Renders — "Tactile E-Ink & Stipple Manual" *(Playdate × Obra Dinn × Print)*

```text
Fullscreen interactive puzzle game rendered like a living high-resolution e-ink & 2-color letterpress mechanical field manual on warm archival stone paper (#EDE8DC).
Crisp charcoal lamp-black ink (#16171A) using structured Bayer dithering, cross-hatching, and stipple patterns for all shading and depth, paired with a single rich spot ink (ochre gold #C8922A).
3-panel comparison in this exact unified print/e-ink aesthetic:
1) Cutaway subterranean geological strata chart with stippled soil depths (-1ft to -5ft) and an ochre fossil.
2) Escher-like isometric cube staircase with cross-hatched stone shadows and an ochre gravity-arch ring.
3) Leonardo-style toothed lock-wheel and iron pinion gear puzzle with crisp engraved numerals.
Sharp pixel-aligned ink, zero gradients, zero floating dust motes, timeless industrial print aesthetic.
```

---

## Prompt 5: Wildcard Deep Dive — "Tactile Tabletop Micro-Contraptions" *(20 Small Mazes × Braun Industrial)*

```text
Top-down orthographic photograph/render of miniature industrial puzzle contraptions resting on a dark matte architect's cutting mat under crisp studio key-lighting (inspired by Dieter Rams Braun hardware, 20 Small Mazes, and precision brass/bakelite pocket games — strictly NO floating dust motes, NO bokeh blur, NO piano keys in frame).
3-panel comparison showing how 3 completely different game genres exist as physical pocket mechanisms from the same product line:
1) A pocket glass-and-anodized-aluminum soil terrarium cassette with layered sand/clay/magma blocks and a tiny brass plumb-bob drill bit at -3ft depth.
2) A recessed matte-slate pocket tray holding isometric brass-and-slate cubes that mechanically flip face-up to gold as a magnetic ball bearing hops diagonally.
3) A precision pocket balance beam machined from matte black bakelite and brushed brass, with tiny stamped gram tiles.
Tactile physical shadows, unified micro-engraved monospace labels, museum-grade industrial design.
```
