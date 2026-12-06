(function (global) {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.noiseBuffer = null;

      this.volume = 0.8;
      this.hitSoundEnabled = true;

      this.mode = null;
      this.events = [];
      this.eventIndex = 0;
      this.schedulerTimer = null;

      this.audioBuffer = null;
      this.bufferSource = null;
      this.bufferLeadIn = 2.0;

      this.startTime = 0;
      this.pausedAt = 0;
      this.isPlaying = false;
      this.isPaused = false;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.15;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    createNoiseBuffer() {
      const length = this.ctx.sampleRate * 1.0;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, vol));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setHitSound(enabled) {
      this.hitSoundEnabled = Boolean(enabled);
    }

    startTrack(track, offsetSec = 0) {
      this.stop();
      this.ensureContext();
      this.isPlaying = true;
      this.isPaused = false;
      this.pausedAt = offsetSec;
      this.startTime = this.ctx.currentTime - offsetSec;

      if (track.audioBuffer) {
        this.mode = 'buffer';
        this.audioBuffer = track.audioBuffer;
        this.bufferLeadIn = track.leadIn || 2.0;
        this.startBufferSource(offsetSec);
      } else {
        this.mode = 'synth';
        this.events = track.audioEvents || [];
        this.eventIndex = 0;
        while (this.eventIndex < this.events.length && this.events[this.eventIndex].time < offsetSec) {
          this.eventIndex++;
        }
        this.scheduleSynth();
        this.schedulerTimer = setInterval(() => this.scheduleSynth(), 25);
      }
    }

    startBufferSource(songTime) {
      if (this.bufferSource) {
        try { this.bufferSource.stop(); } catch (_) {}
        this.bufferSource.disconnect();
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this.audioBuffer;
      src.connect(this.compressor);

      const audioTime = songTime - this.bufferLeadIn;
      if (audioTime < 0) {
        src.start(this.ctx.currentTime + (-audioTime), 0);
      } else if (audioTime < this.audioBuffer.duration) {
        src.start(this.ctx.currentTime, audioTime);
      }
      this.bufferSource = src;
    }

    scheduleSynth() {
      if (!this.isPlaying || this.isPaused) return;
      const lookahead = 0.14;
      const currentSongTime = this.getSongTime();

      while (
        this.eventIndex < this.events.length &&
        this.events[this.eventIndex].time <= currentSongTime + lookahead
      ) {
        const ev = this.events[this.eventIndex];
        const playAt = this.startTime + ev.time;
        if (playAt >= this.ctx.currentTime - 0.02) {
          this.triggerSynthEvent(ev, Math.max(playAt, this.ctx.currentTime));
        }
        this.eventIndex++;
      }
    }

    triggerSynthEvent(ev, time) {
      switch (ev.type) {
        case 'kick':
          this.playKick(time, ev.vel || 0.9);
          break;
        case 'snare':
          this.playSnare(time, ev.vel || 0.8);
          break;
        case 'hihat':
          this.playHihat(time, ev.vel || 0.35);
          break;
        case 'bass':
          this.playTone(time, ev.freq, ev.dur, ev.vel || 0.35, ev.wave || 'sawtooth', 750);
          break;
        case 'lead':
          this.playLead(time, ev.freq, ev.dur, ev.vel || 0.26, ev.wave || 'square');
          break;
        case 'arp':
          this.playTone(time, ev.freq, ev.dur, ev.vel || 0.2, ev.wave || 'triangle', 3200);
          break;
        case 'pad':
          this.playPad(time, ev.freq, ev.dur, ev.vel || 0.1, ev.wave || 'triangle');
          break;
      }
    }

    playKick(time, vel) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

      gain.gain.setValueAtTime(0.85 * vel, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(time);
      osc.stop(time + 0.24);
    }

    playSnare(time, vel) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1400, time);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.45 * vel, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.compressor);
      noise.start(time);
      noise.stop(time + 0.16);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, time);
      osc.frequency.exponentialRampToValueAtTime(95, time + 0.08);
      oGain.gain.setValueAtTime(0.32 * vel, time);
      oGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

      osc.connect(oGain);
      oGain.connect(this.compressor);
      osc.start(time);
      osc.stop(time + 0.11);
    }

    playHihat(time, vel) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7200, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24 * vel, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor);
      noise.start(time);
      noise.stop(time + 0.05);
    }

    playTone(time, freq, dur, vel, wave, cutoff) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.35), time + dur);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vel, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor);

      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    playLead(time, freq, dur, vel, wave) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = wave;
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.004, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, time);
      filter.frequency.exponentialRampToValueAtTime(1100, time + dur);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vel * 0.65, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.02);
      osc2.stop(time + dur + 0.02);
    }

    playPad(time, freq, dur, vel, wave) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1300, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vel, time + 0.14);
      gain.gain.setValueAtTime(vel * 0.85, time + Math.max(0.2, dur - 0.15));
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor);

      osc.start(time);
      osc.stop(time + dur + 0.03);
    }

    playHitSound(judge) {
      if (!this.hitSoundEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const freqMap = { PERFECT: 1320, GREAT: 1080, GOOD: 840 };
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqMap[judge] || 980, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    pause() {
      if (!this.isPlaying || this.isPaused) return;
      this.pausedAt = this.getSongTime();
      this.isPaused = true;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.bufferSource) {
        try { this.bufferSource.stop(); } catch (_) {}
        this.bufferSource.disconnect();
        this.bufferSource = null;
      }
    }

    resume() {
      if (!this.isPlaying || !this.isPaused) return;
      this.ensureContext();
      this.isPaused = false;
      this.startTime = this.ctx.currentTime - this.pausedAt;

      if (this.mode === 'buffer') {
        this.startBufferSource(this.pausedAt);
      } else if (this.mode === 'synth') {
        this.eventIndex = 0;
        while (this.eventIndex < this.events.length && this.events[this.eventIndex].time < this.pausedAt) {
          this.eventIndex++;
        }
        this.scheduleSynth();
        this.schedulerTimer = setInterval(() => this.scheduleSynth(), 25);
      }
    }

    stop() {
      this.isPlaying = false;
      this.isPaused = false;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.bufferSource) {
        try { this.bufferSource.stop(); } catch (_) {}
        this.bufferSource.disconnect();
        this.bufferSource = null;
      }
    }

    getSongTime() {
      if (!this.isPlaying) return 0;
      if (this.isPaused) return this.pausedAt;
      return this.ctx.currentTime - this.startTime;
    }

    async analyzeAudioFile(file) {
      this.ensureContext();
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);

      const sampleRate = audioBuffer.sampleRate;
      const length = audioBuffer.length;
      const channels = audioBuffer.numberOfChannels;
      const mono = new Float32Array(length);

      for (let ch = 0; ch < channels; ch++) {
        const data = audioBuffer.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          mono[i] += data[i] / channels;
        }
      }

      const frameSize = 1024;
      const hopSize = 512;
      const numFrames = Math.floor((length - frameSize) / hopSize);
      const energies = new Float32Array(numFrames);

      for (let f = 0; f < numFrames; f++) {
        const start = f * hopSize;
        let sum = 0;
        for (let i = 0; i < frameSize; i++) {
          const s = mono[start + i];
          sum += s * s;
        }
        energies[f] = Math.sqrt(sum / frameSize);
      }

      const flux = new Float32Array(numFrames);
      for (let f = 1; f < numFrames; f++) {
        const diff = energies[f] - energies[f - 1];
        flux[f] = diff > 0 ? diff : 0;
      }

      const windowRadius = 24;
      const leadIn = 2.0;

      function extractOnsets(sensitivity, minGapSec) {
        const onsets = [];
        let lastTime = -1;
        for (let f = 2; f < numFrames - 2; f++) {
          if (flux[f] <= flux[f - 1] || flux[f] < flux[f + 1]) continue;
          const start = Math.max(0, f - windowRadius);
          const end = Math.min(numFrames - 1, f + windowRadius);
          let avg = 0;
          for (let k = start; k <= end; k++) avg += flux[k];
          avg /= end - start + 1;

          const threshold = Math.max(0.012, avg * sensitivity);
          if (flux[f] > threshold) {
            const t = (f * hopSize) / sampleRate;
            if (t >= 0.4 && t < audioBuffer.duration - 0.8 && t - lastTime >= minGapSec) {
              onsets.push({ time: leadIn + t, strength: flux[f] / (avg + 0.0001) });
              lastTime = t;
            }
          }
        }
        return onsets;
      }

      const normalOnsets = extractOnsets(1.75, 0.24);
      const hardOnsets = extractOnsets(1.38, 0.13);

      const bpm = estimateBpm(normalOnsets);

      function onsetsToChart(onsets, isHard) {
        const notes = [];
        let prevLane = 0;
        let dir = 1;

        for (let i = 0; i < onsets.length; i++) {
          const cur = onsets[i];
          const next = onsets[i + 1];
          const gap = next ? next.time - cur.time : 1.0;

          if (i % 7 === 0) dir = -dir;
          let lane = (prevLane + dir + 4) % 4;
          if (cur.strength > 2.8) {
            lane = (lane + 1) % 4;
          }

          let duration = 0;
          if (gap > 0.72 && cur.strength > 2.1 && i % 4 === 0) {
            duration = Math.min(gap * 0.55, 0.75);
          }

          notes.push({ time: cur.time, lane, duration });

          if (isHard && duration === 0 && cur.strength > 2.95) {
            const pairLane = (lane + 2) % 4;
            notes.push({ time: cur.time, lane: pairLane, duration: 0 });
          }
          prevLane = lane;
        }
        return global.RhythmSongs.normalizeChart(notes);
      }

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 34);
      return {
        id: 'custom-' + Date.now(),
        title: cleanTitle || 'CUSTOM TRACK',
        genre: 'CUSTOM AUDIO',
        bpm,
        duration: audioBuffer.duration + leadIn + 1.5,
        leadIn,
        description: `로컬 오디오 파일(${file.name})의 에너지 변화를 분석해 자동 생성된 채보입니다.`,
        stars: { normal: 3, hard: 5 },
        audioBuffer,
        isCustom: true,
        charts: {
          normal: onsetsToChart(normalOnsets, false),
          hard: onsetsToChart(hardOnsets, true),
        },
      };
    }
  }

  function estimateBpm(onsets) {
    if (onsets.length < 8) return 120;
    const buckets = new Map();
    for (let i = 1; i < Math.min(onsets.length, 160); i++) {
      const dt = onsets[i].time - onsets[i - 1].time;
      if (dt < 0.2 || dt > 1.2) continue;
      let bpm = 60 / dt;
      while (bpm < 85) bpm *= 2;
      while (bpm > 175) bpm /= 2;
      const rounded = Math.round(bpm);
      buckets.set(rounded, (buckets.get(rounded) || 0) + 1);
    }
    let bestBpm = 120;
    let bestCount = 0;
    for (const [b, c] of buckets.entries()) {
      if (c > bestCount) {
        bestCount = c;
        bestBpm = b;
      }
    }
    return bestBpm;
  }

  global.AudioEngine = AudioEngine;
})(window);
