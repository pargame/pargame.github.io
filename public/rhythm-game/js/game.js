(function (global) {
  const LANE_KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
  const LANE_LABELS = ['D', 'F', 'J', 'K'];
  const LANE_COLORS = ['#38e8ff', '#ff3e9d', '#ff3e9d', '#38e8ff'];

  const JUDGE_WINDOWS = {
    PERFECT: 0.045,
    GREAT: 0.09,
    GOOD: 0.135,
  };

  const JUDGE_COLORS = {
    PERFECT: '#38e8ff',
    GREAT: '#3df59e',
    GOOD: '#ffd447',
    MISS: '#ff4d6d',
  };

  class RhythmGame {
    constructor(canvas, audioEngine, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.audio = audioEngine;
      this.callbacks = callbacks || {};

      this.track = null;
      this.difficulty = 'normal';
      this.notes = [];
      this.settings = {
        speed: 2.2,
        offsetMs: 0,
      };

      this.running = false;
      this.paused = false;
      this.rafId = null;

      this.lanePressed = [false, false, false, false];
      this.laneGlow = [0, 0, 0, 0];
      this.activeHolds = [null, null, null, null];

      this.particles = [];
      this.rings = [];
      this.judgePopup = null;

      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.hp = 100;
      this.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
      this.totalJudged = 0;
      this.weightedHits = 0;

      this.lastFrameTime = 0;
      this.boundKeyDown = (e) => this.onKeyDown(e);
      this.boundKeyUp = (e) => this.onKeyUp(e);
      this.boundResize = () => this.resize();
    }

    start(track, difficulty, settings) {
      this.stop();
      this.track = track;
      this.difficulty = difficulty;
      this.settings = Object.assign({ speed: 2.2, offsetMs: 0 }, settings);

      const srcChart = (track.charts && track.charts[difficulty]) || [];
      this.notes = srcChart.map((n) => ({
        time: n.time,
        lane: n.lane,
        duration: n.duration || 0,
        hit: false,
        missed: false,
        holding: false,
        completed: false,
        nextTick: n.time + 0.12,
      }));

      this.lanePressed = [false, false, false, false];
      this.laneGlow = [0, 0, 0, 0];
      this.activeHolds = [null, null, null, null];
      this.particles = [];
      this.rings = [];
      this.judgePopup = null;

      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.hp = 100;
      this.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
      this.totalJudged = 0;
      this.weightedHits = 0;

      this.running = true;
      this.paused = false;
      this.lastFrameTime = performance.now();

      this.resize();
      window.addEventListener('resize', this.boundResize);
      window.addEventListener('keydown', this.boundKeyDown);
      window.addEventListener('keyup', this.boundKeyUp);

      this.audio.startTrack(track, 0);
      this.emitHud(0);
      this.loop(performance.now());
    }

    pause() {
      if (!this.running || this.paused) return;
      this.paused = true;
      this.audio.pause();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    resume() {
      if (!this.running || !this.paused) return;
      this.paused = false;
      this.lastFrameTime = performance.now();
      this.audio.resume();
      this.loop(performance.now());
    }

    stop() {
      this.running = false;
      this.paused = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.audio.stop();
      window.removeEventListener('resize', this.boundResize);
      window.removeEventListener('keydown', this.boundKeyDown);
      window.removeEventListener('keyup', this.boundKeyUp);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = rect.width || window.innerWidth;
      this.height = rect.height || window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    getJudgeTime() {
      return this.audio.getSongTime() - (this.settings.offsetMs || 0) / 1000;
    }

    onKeyDown(e) {
      if (!this.running || this.paused) return;
      if (e.repeat) return;
      const lane = LANE_KEYS.indexOf(e.code);
      if (lane === -1) return;
      e.preventDefault();

      this.lanePressed[lane] = true;
      this.laneGlow[lane] = 1.0;
      this.handleLaneHit(lane);
    }

    onKeyUp(e) {
      if (!this.running || this.paused) return;
      const lane = LANE_KEYS.indexOf(e.code);
      if (lane === -1) return;
      e.preventDefault();

      this.lanePressed[lane] = false;
      const hold = this.activeHolds[lane];
      if (hold && hold.holding && !hold.completed) {
        const now = this.getJudgeTime();
        const endTime = hold.time + hold.duration;
        if (endTime - now <= 0.13) {
          hold.holding = false;
          hold.completed = true;
          this.activeHolds[lane] = null;
          this.registerJudge('PERFECT', lane, 0, false);
        } else {
          hold.holding = false;
          hold.missed = true;
          this.activeHolds[lane] = null;
          this.registerJudge('MISS', lane, 0, false);
        }
      }
    }

    handleLaneHit(lane) {
      const now = this.getJudgeTime();
      let candidate = null;
      let bestAbs = Infinity;

      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.lane !== lane || n.hit || n.missed) continue;
        const diff = now - n.time;
        const abs = Math.abs(diff);
        if (abs <= JUDGE_WINDOWS.GOOD && abs < bestAbs) {
          bestAbs = abs;
          candidate = { note: n, diff };
        }
        if (n.time - now > JUDGE_WINDOWS.GOOD) break;
      }

      if (!candidate) return;
      const { note, diff } = candidate;
      const abs = Math.abs(diff);

      let judge = 'GOOD';
      if (abs <= JUDGE_WINDOWS.PERFECT) judge = 'PERFECT';
      else if (abs <= JUDGE_WINDOWS.GREAT) judge = 'GREAT';

      note.hit = true;
      if (note.duration > 0) {
        note.holding = true;
        this.activeHolds[lane] = note;
      } else {
        note.completed = true;
      }

      this.audio.playHitSound(judge);
      this.registerJudge(judge, lane, diff, true);
    }

    registerJudge(judge, lane, diffSec, showTiming) {
      this.counts[judge]++;
      this.totalJudged++;

      if (judge === 'PERFECT') {
        this.combo++;
        this.weightedHits += 1.0;
        this.score += 300 + Math.min(this.combo, 100) * 3;
        this.hp = Math.min(100, this.hp + 1.4);
      } else if (judge === 'GREAT') {
        this.combo++;
        this.weightedHits += 0.75;
        this.score += 200 + Math.min(this.combo, 100) * 2;
        this.hp = Math.min(100, this.hp + 0.7);
      } else if (judge === 'GOOD') {
        this.combo++;
        this.weightedHits += 0.4;
        this.score += 100;
      } else {
        this.combo = 0;
        this.hp = Math.max(0, this.hp - 7.5);
      }

      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      let timingTag = '';
      if (showTiming && judge !== 'PERFECT' && judge !== 'MISS') {
        timingTag = diffSec < 0 ? 'FAST' : 'SLOW';
      }

      this.judgePopup = {
        text: judge,
        sub: timingTag,
        color: JUDGE_COLORS[judge],
        time: performance.now(),
      };

      if (judge !== 'MISS') {
        this.spawnHitEffect(lane, JUDGE_COLORS[judge]);
      }

      if (this.hp <= 0) {
        this.finish(false);
      }
    }

    spawnHitEffect(lane, color) {
      const geom = this.getLayout();
      const x = geom.left + lane * geom.laneWidth + geom.laneWidth / 2;
      const y = geom.hitY;

      this.rings.push({
        x,
        y,
        radius: 14,
        maxRadius: 56,
        alpha: 0.95,
        color,
      });

      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
        const speed = 110 + Math.random() * 210;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 1.0,
          size: 2.5 + Math.random() * 3,
          color,
        });
      }
    }

    getAccuracy() {
      if (this.totalJudged === 0) return 100;
      return (this.weightedHits / this.totalJudged) * 100;
    }

    getRank(acc, cleared) {
      if (!cleared) return 'F';
      if (acc >= 98 && this.counts.MISS === 0) return 'S+';
      if (acc >= 95) return 'S';
      if (acc >= 90) return 'A';
      if (acc >= 80) return 'B';
      if (acc >= 70) return 'C';
      return 'D';
    }

    finish(cleared) {
      if (!this.running) return;
      const acc = this.getAccuracy();
      const result = {
        trackId: this.track.id,
        title: this.track.title,
        difficulty: this.difficulty,
        cleared,
        score: this.score,
        accuracy: acc,
        maxCombo: this.maxCombo,
        counts: Object.assign({}, this.counts),
        rank: this.getRank(acc, cleared),
      };
      this.stop();
      if (this.callbacks.onFinish) {
        this.callbacks.onFinish(result);
      }
    }

    update(dt) {
      const now = this.getJudgeTime();

      for (let i = 0; i < 4; i++) {
        if (this.lanePressed[i]) {
          this.laneGlow[i] = 1.0;
        } else {
          this.laneGlow[i] = Math.max(0, this.laneGlow[i] - dt * 6.5);
        }
      }

      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (!n.hit && !n.missed && now - n.time > JUDGE_WINDOWS.GOOD) {
          n.missed = true;
          this.registerJudge('MISS', n.lane, 0, false);
          if (!this.running) return;
        }

        if (n.holding && !n.completed) {
          const endTime = n.time + n.duration;
          if (now >= n.nextTick && now < endTime) {
            n.nextTick += 0.12;
            this.score += 50;
            this.spawnHitEffect(n.lane, LANE_COLORS[n.lane]);
          }
          if (now >= endTime) {
            n.holding = false;
            n.completed = true;
            this.activeHolds[n.lane] = null;
            this.registerJudge('PERFECT', n.lane, 0, false);
            if (!this.running) return;
          }
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.life -= dt * 2.4;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 14);
        r.alpha -= dt * 3.4;
        if (r.alpha <= 0) this.rings.splice(i, 1);
      }

      this.emitHud(now);

      if (now >= this.track.duration) {
        this.finish(true);
      }
    }

    emitHud(songTime) {
      if (!this.callbacks.onHudUpdate) return;
      const progress = Math.max(0, Math.min(1, songTime / (this.track.duration || 1)));
      this.callbacks.onHudUpdate({
        score: this.score,
        accuracy: this.getAccuracy(),
        hp: this.hp,
        progress,
      });
    }

    getLayout() {
      const laneWidth = Math.min(100, Math.max(66, Math.floor((this.width - 40) / 4.4)));
      const totalWidth = laneWidth * 4;
      const left = Math.floor((this.width - totalWidth) / 2);
      const hitY = Math.floor(this.height * 0.84);
      const pixelsPerSec = 310 * this.settings.speed;
      return { laneWidth, totalWidth, left, hitY, pixelsPerSec };
    }

    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const now = this.getJudgeTime();
      const { laneWidth, totalWidth, left, hitY, pixelsPerSec } = this.getLayout();

      const beatSec = 60 / (this.track.bpm || 120);
      const beatPhase = ((now % beatSec) + beatSec) % beatSec;
      const beatPulse = Math.max(0, 1 - beatPhase / (beatSec * 0.45));

      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, w, h);

      const bgGrad = ctx.createRadialGradient(w / 2, hitY, 30, w / 2, h * 0.45, Math.max(w, h) * 0.75);
      bgGrad.addColorStop(0, `rgba(56, 232, 255, ${0.08 + beatPulse * 0.06})`);
      bgGrad.addColorStop(0.55, `rgba(157, 107, 255, ${0.05 + beatPulse * 0.03})`);
      bgGrad.addColorStop(1, 'rgba(4, 6, 14, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(10, 14, 30, 0.92)';
      ctx.fillRect(left, 0, totalWidth, h);

      ctx.strokeStyle = 'rgba(56, 232, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, 0);
      ctx.lineTo(left, h);
      ctx.moveTo(left + totalWidth, 0);
      ctx.lineTo(left + totalWidth, h);
      ctx.stroke();

      for (let i = 1; i < 4; i++) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left + i * laneWidth, 0);
        ctx.lineTo(left + i * laneWidth, h);
        ctx.stroke();
      }

      const leadIn = this.track.leadIn || 2.0;
      const firstBeat = Math.floor((now - 0.5 - leadIn) / beatSec);
      const visibleTime = hitY / pixelsPerSec + 0.3;
      const lastBeat = Math.ceil((now + visibleTime - leadIn) / beatSec);

      for (let b = Math.max(0, firstBeat); b <= lastBeat; b++) {
        const bt = leadIn + b * beatSec;
        const y = hitY - (bt - now) * pixelsPerSec;
        if (y < -20 || y > hitY + 20) continue;
        const isBar = b % 4 === 0;
        ctx.strokeStyle = isBar ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = isBar ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + totalWidth, y);
        ctx.stroke();
      }

      for (let i = 0; i < 4; i++) {
        if (this.laneGlow[i] <= 0.01) continue;
        const x = left + i * laneWidth;
        const beamGrad = ctx.createLinearGradient(0, hitY - 260, 0, hitY);
        beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
        beamGrad.addColorStop(1, hexToRgba(LANE_COLORS[i], 0.36 * this.laneGlow[i]));
        ctx.fillStyle = beamGrad;
        ctx.fillRect(x + 2, hitY - 260, laneWidth - 4, 260);
      }

      const noteHeight = 20;
      const notePad = 7;
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.completed || (n.missed && n.duration === 0)) continue;

        const headY = hitY - (n.time - now) * pixelsPerSec;
        const tailY = n.duration > 0 ? hitY - (n.time + n.duration - now) * pixelsPerSec : headY;

        if (tailY > h + 40 || headY < -40) continue;

        const x = left + n.lane * laneWidth + notePad;
        const nw = laneWidth - notePad * 2;
        const color = LANE_COLORS[n.lane];

        if (n.duration > 0) {
          const clampedHeadY = n.holding ? Math.min(headY, hitY) : headY;
          const bodyTop = Math.min(tailY, clampedHeadY);
          const bodyH = Math.max(0, clampedHeadY - bodyTop);
          ctx.fillStyle = n.missed ? 'rgba(130, 140, 165, 0.3)' : hexToRgba(color, 0.42);
          ctx.fillRect(x + 8, bodyTop, nw - 16, bodyH);

          ctx.strokeStyle = n.missed ? 'rgba(160, 170, 190, 0.4)' : color;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 8, bodyTop, nw - 16, bodyH);

          drawRoundedRect(ctx, x, tailY - 6, nw, 12, 6);
          ctx.fillStyle = n.missed ? '#667085' : '#ffffff';
          ctx.fill();
        }

        if (!n.holding) {
          ctx.save();
          ctx.shadowColor = n.missed ? 'transparent' : color;
          ctx.shadowBlur = 14;
          drawRoundedRect(ctx, x, headY - noteHeight / 2, nw, noteHeight, 7);
          ctx.fillStyle = n.missed ? '#5a6275' : color;
          ctx.fill();

          drawRoundedRect(ctx, x + 5, headY - 3, nw - 10, 6, 3);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.shadowColor = '#38e8ff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(left, hitY - 3, totalWidth, 6);
      ctx.restore();

      const keyCapY = hitY + 18;
      const keyCapH = Math.min(72, h - keyCapY - 14);
      for (let i = 0; i < 4; i++) {
        const x = left + i * laneWidth + 6;
        const kw = laneWidth - 12;
        const pressed = this.lanePressed[i];
        const color = LANE_COLORS[i];

        drawRoundedRect(ctx, x, keyCapY + (pressed ? 3 : 0), kw, keyCapH, 10);
        ctx.fillStyle = pressed ? hexToRgba(color, 0.35) : 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = pressed ? color : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = pressed ? 2 : 1;
        ctx.stroke();

        ctx.fillStyle = pressed ? '#ffffff' : 'rgba(238, 242, 255, 0.72)';
        ctx.font = '800 18px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LANE_LABELS[i], x + kw / 2, keyCapY + keyCapH / 2 + (pressed ? 3 : 0));
      }

      for (const r of this.rings) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(r.color, Math.max(0, r.alpha));
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of this.particles) {
        ctx.save();
        ctx.fillStyle = hexToRgba(p.color, Math.max(0, p.life));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const centerX = left + totalWidth / 2;
      if (now < 1.8) {
        ctx.save();
        ctx.fillStyle = '#38e8ff';
        ctx.font = '900 32px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#38e8ff';
        ctx.shadowBlur = 18;
        ctx.fillText(now < 1.1 ? 'READY' : 'START!', centerX, h * 0.42);
        ctx.restore();
      }

      if (this.combo > 1) {
        const popAge = this.judgePopup ? (performance.now() - this.judgePopup.time) / 1000 : 1;
        const scale = popAge < 0.08 ? 1 + (0.08 - popAge) * 2.2 : 1;
        ctx.save();
        ctx.translate(centerX, h * 0.34);
        ctx.scale(scale, scale);
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.font = '900 52px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.shadowColor = 'rgba(56, 232, 255, 0.5)';
        ctx.shadowBlur = 18;
        ctx.fillText(String(this.combo), 0, 0);
        ctx.font = '700 12px -apple-system, sans-serif';
        ctx.fillStyle = '#8b96b8';
        ctx.shadowBlur = 0;
        ctx.fillText('COMBO', 0, 22);
        ctx.restore();
      }

      if (this.judgePopup) {
        const age = (performance.now() - this.judgePopup.time) / 1000;
        if (age < 0.45) {
          const alpha = Math.max(0, 1 - age / 0.45);
          const scale = age < 0.07 ? 0.85 + (age / 0.07) * 0.28 : 1.0;
          ctx.save();
          ctx.translate(centerX, hitY - 96 - age * 14);
          ctx.scale(scale, scale);
          ctx.textAlign = 'center';
          ctx.font = '900 26px -apple-system, sans-serif';
          ctx.fillStyle = hexToRgba(this.judgePopup.color, alpha);
          ctx.shadowColor = hexToRgba(this.judgePopup.color, alpha * 0.8);
          ctx.shadowBlur = 14;
          ctx.fillText(this.judgePopup.text, 0, 0);
          if (this.judgePopup.sub) {
            ctx.font = '800 11px ui-monospace, monospace';
            ctx.fillStyle = hexToRgba('#eef2ff', alpha * 0.85);
            ctx.shadowBlur = 0;
            ctx.fillText(this.judgePopup.sub, 0, 18);
          }
          ctx.restore();
        }
      }
    }

    loop(now) {
      if (!this.running || this.paused) return;
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.update(dt);
      if (this.running) {
        this.render();
        this.rafId = requestAnimationFrame((t) => this.loop(t));
      }
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  global.RhythmGame = RhythmGame;
})(window);
