// main.js — Minor Worlds Dark-Vector Micro-Story Archive & Fullscreen Director
// Pure Retina High-DPI (#040507 obsidian + crisp Chalk/Cyan/Magenta/Amber linework).

import { MidiControllerBus } from './engine/midiBus.js?v=2';
import { FoleySynth } from './engine/foleySynth.js?v=2';
import { INK, strokeInk, drawRelicDiamond, drawPianoDock, buildDefaultPianoSpec } from './engine/lineArt.js?v=2';
import { SHOWCASE_CHAPTERS, ALL_WORLDS } from './worlds/registry.js?v=2';

const PROGRESS_STORAGE_KEY = 'keyware_anthology_progress_v2';

class KeywareAnthologyDirector {
  constructor() {
    this.canvas = document.getElementById('world-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.bootGate = document.getElementById('boot-gate');
    this.bootBtn = document.getElementById('boot-unlock-btn');

    this.midi = new MidiControllerBus();
    this.foley = new FoleySynth();

    this.state = 'BOOT';
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.lastTs = performance.now();
    this.time = 0;

    this.clearedIds = this._loadProgress();
    this.selectedIndex = 0;
    this.archiveVolume = 1; // 1 = Chapters 02-07 (#005-#028), 2 = Chapters 08-12 (#029-#048)

    this.calib = {
      step: 0,
      firstNote: null,
      lockHold: 0,
      hint: '1. Strike your LOWEST key on the far left',
    };

    this.cardTimer = 0;
    this.activeWorldDef = null;
    this.activeWorld = null;
    this._lastShelfChordAt = -9999;

    this._bindResize();
    this._bindBoot();
    this._bindArchivePointer();
    this.midi.subscribe((evt, frame) => this._onMidi(evt, frame));

    requestAnimationFrame((ts) => this._loop(ts));
  }

  _loadProgress() {
    try {
      const validIds = new Set(ALL_WORLDS.map((w) => w.id));
      const raw = JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '[]');
      if (!Array.isArray(raw)) return new Set();
      return new Set(raw.filter((id) => validIds.has(id)));
    } catch {
      return new Set();
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify([...this.clearedIds]));
    } catch {
      // ignore storage errors
    }
  }

  _bindResize() {
    const onResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', onResize);
    onResize();
  }

  _bindArchivePointer() {
    this._shelfHitRects = [];
    this._volumeTabRects = [];
    this._dockHitRects = null;
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state !== 'SHELF') return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hit = this._shelfHitRects.find(
        (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
      );
      if (hit && hit.idx !== this.selectedIndex) {
        this.selectedIndex = hit.idx;
        this.foley.playMenuMove();
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (this.state === 'WORLD' && this._dockHitRects) {
        const hitRect = (r) => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
        if (hitRect(this._dockHitRects.latchRect)) {
          this.midi.toggleLatch();
          return;
        }
        if (hitRect(this._dockHitRects.clearRect)) {
          this.midi.clearLatched();
          return;
        }
        if (hitRect(this._dockHitRects.toggleRect)) {
          this.midi.togglePianoGuide();
          return;
        }
        if (hitRect(this._dockHitRects.touchRect)) {
          this.midi.cycleQwertyTouch();
          return;
        }
      }

      if (this.state !== 'SHELF') return;

      const volHit = this._volumeTabRects.find(
        (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
      );
      if (volHit) {
        this._switchArchiveVolume(volHit.volume);
        return;
      }

      const hit = this._shelfHitRects.find(
        (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
      );
      if (hit) {
        this._launchWorldByIndex(hit.idx);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.state !== 'SHELF') return;
      if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
        e.preventDefault();
        this._moveSelection(1);
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
        e.preventDefault();
        this._moveSelection(-1);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this._switchArchiveVolume(this.archiveVolume === 1 ? 2 : 1);
      }
    });
  }

  _switchArchiveVolume(vol) {
    this.archiveVolume = vol === 2 ? 2 : 1;
    const firstIdx = ALL_WORLDS.findIndex((w) =>
      this.archiveVolume === 1 ? w.chapter <= 7 : w.chapter >= 8
    );
    if (firstIdx >= 0) {
      const curWorld = ALL_WORLDS[this.selectedIndex];
      const curVol = curWorld && curWorld.chapter >= 8 ? 2 : 1;
      if (curVol !== this.archiveVolume) {
        this.selectedIndex = firstIdx;
      }
    }
    this.foley.playMenuMove();
  }

  _moveSelection(delta) {
    this.selectedIndex = (this.selectedIndex + delta + ALL_WORLDS.length) % ALL_WORLDS.length;
    const w = ALL_WORLDS[this.selectedIndex];
    if (w) this.archiveVolume = w.chapter >= 8 ? 2 : 1;
    this.foley.playMenuMove();
  }

  _bindBoot() {
    this.bootBtn.addEventListener('click', async () => {
      if (this.state !== 'BOOT') return;
      await this.foley.unlock();
      const info = await this.midi.init();

      this.bootGate.classList.add('hidden');
      document.body.classList.add('hands-only');
      this.midi.gateInput(300);

      if (info.hasHardwareMidi && !info.autoDetectedKeys) {
        this._enterCalibration();
      } else {
        const queryWorld = new URLSearchParams(window.location.search).get('world');
        const targetIdx = queryWorld
          ? ALL_WORLDS.findIndex(
              (w) => w.id === queryWorld || String(w.number) === String(Number(queryWorld))
            )
          : -1;
        if (targetIdx >= 0) {
          this._launchWorldByIndex(targetIdx);
        } else {
          this.foley.playWorldStinger('blueprint');
          this._enterShelf();
        }
      }
    });
  }

  _enterCalibration() {
    this.state = 'CALIBRATE';
    this.calib = {
      step: 0,
      firstNote: null,
      lockHold: 0,
      hint: '1. Strike your LOWEST key on the far left',
    };
    this.midi.gateInput(260);
  }

  _enterShelf() {
    if (this.activeWorld) {
      this.activeWorld.destroy?.();
      this.activeWorld = null;
    }
    this.state = 'SHELF';
    this.midi.gateInput(300);
  }

  _launchWorldByIndex(idx) {
    this.selectedIndex = (idx + ALL_WORLDS.length) % ALL_WORLDS.length;
    this.activeWorldDef = ALL_WORLDS[this.selectedIndex];
    if (this.activeWorldDef) {
      this.archiveVolume = this.activeWorldDef.chapter >= 8 ? 2 : 1;
    }
    this.state = 'TITLE_CARD';
    this.cardTimer = 0;
    this.midi.gateInput(350);
    this.foley.playElevatorBell(false);
  }

  _startActiveWorld() {
    this.state = 'WORLD';
    this.midi.setLatchScope(this.activeWorldDef?.chapter === 12 ? 'left' : 'all');
    this.midi.clearLatched();
    this.midi.gateInput(220);
    this.activeWorld = this.activeWorldDef.create();
    const dockH = this.midi.showPianoGuide ? 74 : 0;
    this.activeWorld.init({
      width: this.width,
      height: Math.max(260, this.height - dockH),
      midi: this.midi,
      foley: this.foley,
    });
  }

  _onMidi(evt, frame) {
    if (this.state === 'BOOT') return;

    if (this.state === 'WORLD') {
      if (evt.type === 'escapeRetry') {
        this.midi.clearLatched();
        this.activeWorld?.resetRoom();
        return;
      }
      if (evt.type === 'escapeMenu') {
        this.midi.setLatchScope('all');
        this.midi.clearLatched();
        this.foley.playResetSoft();
        this._enterShelf();
        return;
      }
      this.activeWorld?.onInput(evt, frame);
      return;
    }

    if (this.state === 'CALIBRATE') {
      this._handleCalibrationInput(evt, frame);
      return;
    }

    if (this.state === 'SHELF') {
      if (evt.type === 'escapeRetry') {
        this.foley.playMenuMove();
        this._enterCalibration();
        return;
      }
      if (evt.type === 'menuConfirm') {
        this._launchWorldByIndex(this.selectedIndex);
        return;
      }
      if (evt.type !== 'noteOn') return;

      const now = performance.now();
      if (frame.heldCount >= 3 && now - this._lastShelfChordAt > 450) {
        this._lastShelfChordAt = now;
        this._launchWorldByIndex(this.selectedIndex);
        return;
      }

      if (frame.heldCount === 1) {
        if (evt.note <= frame.minNote + 2) {
          this._moveSelection(-1);
        } else if (evt.note >= frame.maxNote - 2) {
          this._moveSelection(1);
        }
      }
    }
  }

  _handleCalibrationInput(evt, frame) {
    if (this.calib.step === 2) return;
    if (evt.type === 'noteOn' && frame.heldCount >= 3 && this.calib.step === 0) {
      this.foley.playElevatorBell(true);
      this._enterShelf();
      return;
    }
    if (evt.type !== 'noteOn') return;

    if (this.calib.step === 0) {
      this.calib.firstNote = evt.note;
      this.calib.step = 1;
      this.calib.hint = '2. Now strike your HIGHEST key on the far right';
      this.foley.playMenuMove();
    } else if (this.calib.step === 1) {
      if (Math.abs(evt.note - this.calib.firstNote) < 11) {
        this.calib.hint = 'Reach all the way to the opposite end of your keyboard';
        this.foley.playResetSoft();
        return;
      }
      this.midi.setCalibration(this.calib.firstNote, evt.note);
      this.calib.step = 2;
      this.calib.lockHold = 0;
      const count = this.midi.maxNote - this.midi.minNote + 1;
      this.calib.hint = `Calibrated ${count}-key span`;
      this.foley.playWorldStinger('blueprint');
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.time += dt;

    this.midi.update(dt);
    const frame = this.midi.getFrame();

    if (this.state === 'CALIBRATE' && this.calib.step === 2) {
      this.calib.lockHold += dt;
      if (this.calib.lockHold >= 0.85) this._enterShelf();
    } else if (this.state === 'TITLE_CARD') {
      this.cardTimer += dt;
      if (this.cardTimer >= 1.25) this._startActiveWorld();
    } else if (this.state === 'WORLD' && this.activeWorld) {
      const res = this.activeWorld.update(dt, frame);
      if (res?.cleared) {
        this.clearedIds.add(this.activeWorldDef.id);
        this._saveProgress();
        this.activeWorld.destroy?.();
        this.activeWorld = null;

        if (this.selectedIndex + 1 < ALL_WORLDS.length) {
          this._launchWorldByIndex(this.selectedIndex + 1);
        } else {
          this._enterShelf();
        }
      }
    }

    this._render(frame);
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _render(frame) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    if (this.state === 'WORLD' && this.activeWorld) {
      if (frame.showPianoGuide) {
        const dockH = 74;
        const worldH = Math.max(260, h - dockH);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, worldH);
        ctx.clip();
        this.activeWorld.render(ctx, w, worldH, frame);
        ctx.restore();

        const spec =
          this.activeWorld.getPianoSpec?.(frame) ||
          buildDefaultPianoSpec(this.activeWorldDef, frame);
        this._dockHitRects = drawPianoDock(ctx, w, h, dockH, frame, spec);
      } else {
        this.activeWorld.render(ctx, w, h, frame);
        const toggleRect = { x: w - 122, y: h - 30, w: 108, h: 20 };
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(toggleRect.x, toggleRect.y, toggleRect.w, toggleRect.h, 4);
        ctx.fillStyle = 'rgba(8, 12, 20, 0.82)';
        ctx.fill();
        strokeInk(ctx, 'rgba(92, 102, 125, 0.5)', 1.0, 0);
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = INK.chalkSoft;
        ctx.fillText('[K] Show keys', toggleRect.x + toggleRect.w * 0.5, toggleRect.y + 10.5);
        ctx.restore();
        this._dockHitRects = { latchRect: null, clearRect: null, toggleRect, touchRect: null };
      }

      if (frame.escapeHoldProgress > 0.04) {
        ctx.beginPath();
        ctx.arc(
          w - 38,
          38,
          14,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + frame.escapeHoldProgress * Math.PI * 2
        );
        strokeInk(ctx, INK.magenta, 2.2, 8);
      }
      return;
    }
    this._dockHitRects = null;

    if (this.state === 'TITLE_CARD' && this.activeWorldDef) {
      this._renderTitleCard(ctx, w, h);
      return;
    }

    if (this.state === 'CALIBRATE') {
      this._renderCalibration(ctx, w, h);
      return;
    }

    this._renderDarkVectorArchive(ctx, w, h, frame);
  }

  _renderTitleCard(ctx, w, h) {
    const def = this.activeWorldDef;
    const roles = ['', 'I · Start', 'II · Shift', 'III · Craft', 'IV · Twist'];

    ctx.fillStyle = INK.void;
    ctx.fillRect(0, 0, w, h);

    // Delicate framing hairlines & magenta diamond glyph
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - 180, cy - 58);
    ctx.lineTo(cx + 180, cy - 58);
    ctx.moveTo(cx - 180, cy + 58);
    ctx.lineTo(cx + 180, cy + 58);
    strokeInk(ctx, INK.dim, 1.2, 0);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const chPad = String(def.chapter).padStart(2, '0');
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = def.slotInChapter === 4 ? INK.magenta : INK.cyan;
    ctx.fillText(
      `Chapter ${chPad}   ·   ${roles[def.slotInChapter]}   ·   #${String(def.number).padStart(3, '0')}`,
      cx,
      cy - 28
    );

    ctx.font = '700 36px "Space Grotesk", sans-serif';
    ctx.fillStyle = INK.chalk;
    ctx.fillText(def.title, cx, cy + 4);

    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.slate;
    ctx.fillText(def.subtitle.toUpperCase(), cx, cy + 34);
  }

  _renderCalibration(ctx, w, h) {
    ctx.fillStyle = INK.void;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.48;

    ctx.beginPath();
    ctx.moveTo(cx - 220, cy + 28);
    ctx.lineTo(cx + 220, cy + 28);
    strokeInk(ctx, INK.dim, 1.2, 0);

    ctx.textAlign = 'center';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.magenta;
    ctx.fillText('Keyboard Span Setup (25 to 88 Keys)', cx, cy - 52);

    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillStyle = INK.chalk;
    ctx.fillText('STRIKE THE OUTER ENDS', cx, cy - 12);

    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.fillStyle = this.calib.step === 2 ? INK.amber : INK.cyan;
    ctx.fillText(this.calib.hint, cx, cy + 56);

    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.slate;
    ctx.fillText('Or hold any 3 keys together to keep the 25-key layout', cx, cy + 92);
  }

  // Dark-Vector Signal Constellation Archive (2 Clean Volume Pages × 5 Chapters = 40 Worlds)
  _renderDarkVectorArchive(ctx, w, h, frame) {
    ctx.fillStyle = INK.void;
    ctx.fillRect(0, 0, w, h);

    const maxW = Math.min(1060, w * 0.91);
    const x0 = (w - maxW) * 0.5;
    const x1 = x0 + maxW;

    // Top Horizon Telemetry Bar
    ctx.beginPath();
    ctx.moveTo(x0, 64);
    ctx.lineTo(x1, 64);
    ctx.moveTo(x0, h - 52);
    ctx.lineTo(x1, h - 52);
    strokeInk(ctx, INK.dim, 1.2, 0);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillStyle = INK.chalk;
    ctx.fillText('MINOR WORLDS', x0, 44);
    const titleW = ctx.measureText('MINOR WORLDS').width;

    // Subtle animated relic emblem beside header
    drawRelicDiamond(ctx, x0 + titleW + 18, 37, 8, Math.sin(this.time * 3) * 1.2);

    const clearedCount = ALL_WORLDS.filter((wd) => this.clearedIds.has(wd.id)).length;
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.slate;
    ctx.fillText(
      `${ALL_WORLDS.length} WORLDS · ${clearedCount}/${ALL_WORLDS.length}`,
      x0 + titleW + 36,
      42
    );

    // Clickable Volume I / Volume II Selector Pills
    this._volumeTabRects = [];
    const vol1Count = ALL_WORLDS.filter((wd) => wd.chapter <= 7).length;
    const vol2Count = ALL_WORLDS.filter((wd) => wd.chapter >= 8).length;
    const tabW = 152;
    const tabH = 26;
    const tabY = 23;
    const tabsX = Math.max(x0 + titleW + 172, (x0 + x1) * 0.5 - tabW - 6);
    [
      { volume: 1, label: `VOL I: CH. 02-07 (${vol1Count})` },
      { volume: 2, label: `VOL II: CH. 08-12 (${vol2Count})` },
    ].forEach((tab, i) => {
      const tx = tabsX + i * (tabW + 10);
      const active = this.archiveVolume === tab.volume;
      this._volumeTabRects.push({ volume: tab.volume, x: tx, y: tabY, w: tabW, h: tabH });
      ctx.beginPath();
      ctx.roundRect(tx, tabY, tabW, tabH, 4);
      ctx.fillStyle = active ? INK.cyanWash : 'rgba(9, 13, 22, 0.9)';
      ctx.fill();
      strokeInk(ctx, active ? INK.cyan : INK.dim, active ? 1.4 : 1.0, active ? 6 : 0);
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = active ? INK.cyan : INK.slate;
      ctx.fillText(tab.label, tx + tabW * 0.5, tabY + tabH * 0.5 + 0.5);
    });

    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '500 10.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.cyan;
    ctx.fillText(frame.deviceSummary.toUpperCase(), x1, 42);

    // Responsive Constellation Tracks (5 Chapters on active Volume = 20 Worlds per page)
    const visibleChapters = SHOWCASE_CHAPTERS.filter((ch) => (ch.volume || 1) === this.archiveVolume);
    const numChapters = visibleChapters.length;
    const trackAreaTop = 88;
    const availH = Math.max(360, h - trackAreaTop - 68);
    const trackSpacing = availH / Math.max(1, numChapters);
    const gap = 18;
    const nodeW = (maxW - gap * 3) / 4;
    const nh = Math.max(50, Math.min(68, Math.floor(trackSpacing - 26)));

    this._shelfHitRects = [];
    visibleChapters.forEach((ch, cIdx) => {
      const y = trackAreaTop + cIdx * trackSpacing;
      const chPad = String(ch.chapter).padStart(2, '0');

      // Chapter Hairline & Title
      ctx.textAlign = 'left';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = INK.amber;
      const chLabel = `CH.${chPad}: ${ch.name}`;
      ctx.fillText(chLabel, x0, y);

      const labelW = ctx.measureText(chLabel).width;
      ctx.font = '500 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = INK.slate;
      ctx.fillText(ch.mechanicSummary, x0 + labelW + 14, y);

      // Connecting horizontal vector spine behind nodes
      const count = ch.worlds.length;
      const ny = y + 10;
      const rowW = count * nodeW + (count - 1) * gap;
      const rowStartX = x0 + (maxW - rowW) * 0.5;
      ctx.beginPath();
      ctx.moveTo(rowStartX, ny + nh * 0.5);
      ctx.lineTo(rowStartX + rowW, ny + nh * 0.5);
      strokeInk(ctx, INK.faint, 1.2, 0);

      ch.worlds.forEach((world, wIdx) => {
        const flatIdx = ALL_WORLDS.findIndex((wObj) => wObj.id === world.id);
        const selected = flatIdx === this.selectedIndex;
        const cleared = this.clearedIds.has(world.id);
        const isTwist = world.slotInChapter === 4;
        const isOnboard = world.slotInChapter === 1;
        const nx = rowStartX + wIdx * (nodeW + gap);

        this._shelfHitRects.push({ idx: flatIdx, x: nx, y: ny, w: nodeW, h: nh });

        // Crisp Nocturne Frame
        ctx.fillStyle = selected ? INK.cyanWash : 'rgba(9, 13, 22, 0.88)';
        ctx.fillRect(nx, ny, nodeW, nh);

        const borderCol = selected
          ? INK.cyan
          : cleared
          ? INK.amber
          : isTwist
          ? 'rgba(255, 51, 133, 0.55)'
          : INK.dim;

        ctx.beginPath();
        ctx.rect(nx, ny, nodeW, nh);
        if (selected) {
          ctx.moveTo(nx - 3, ny + 7);
          ctx.lineTo(nx - 3, ny - 3);
          ctx.lineTo(nx + 7, ny - 3);
          ctx.moveTo(nx + nodeW + 3, ny + nh - 7);
          ctx.lineTo(nx + nodeW + 3, ny + nh + 3);
          ctx.lineTo(nx + nodeW - 7, ny + nh + 3);
        }
        strokeInk(ctx, borderCol, selected ? 1.8 : 1.2, selected ? 10 : 0);

        const roleLabel = isOnboard
          ? 'I · START'
          : isTwist
          ? 'IV · TWIST'
          : `${world.slotInChapter === 2 ? 'II' : 'III'} · WORLD`;

        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = selected ? INK.cyan : isTwist ? INK.magenta : INK.slate;
        ctx.fillText(`#${String(world.number).padStart(3, '0')}  ${roleLabel}`, nx + 11, ny + 16);

        if (cleared) {
          ctx.textAlign = 'right';
          ctx.fillStyle = INK.amber;
          ctx.fillText('◆', nx + nodeW - 11, ny + 16);
        }

        ctx.textAlign = 'left';
        ctx.font = '700 14px "Space Grotesk", sans-serif';
        ctx.fillStyle = selected ? INK.chalk : 'rgba(242, 244, 248, 0.9)';
        ctx.fillText(world.title, nx + 11, ny + Math.min(36, Math.floor(nh * 0.58)));

        if (nh >= 56) {
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = INK.slate;
          ctx.fillText(world.subtitle, nx + 11, ny + nh - 8);
        }
      });
    });

    // Bottom Navigation Telemetry
    ctx.textAlign = 'center';
    ctx.font = '500 11.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.slate;
    ctx.fillText(
      'Lowest keys: Prev   |   Hold 3 keys or Enter: Play   |   Highest keys: Next   |   Tab: Volume   |   K: Keys   |   L: Latch',
      w * 0.5,
      h - 24
    );
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new KeywareAnthologyDirector();
});
