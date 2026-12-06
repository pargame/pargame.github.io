(function (global) {
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function buildNeonPulse() {
    const bpm = 124;
    const stepDur = 60 / bpm / 4;
    const leadIn = 2.0;
    const totalBars = 24;
    const totalSteps = totalBars * 16;

    const chordRoots = [45, 41, 48, 43];
    const chordVoicings = [
      [57, 60, 64],
      [53, 57, 60],
      [60, 64, 67],
      [55, 59, 62],
    ];
    const melodyA = [
      69, null, 72, null, 76, null, 72, null, 74, null, 72, 69, 67, null, null, null,
      65, null, 69, null, 72, null, 69, null, 71, null, 69, 67, 64, null, null, null,
      72, null, 76, null, 79, null, 76, null, 74, null, 72, 74, 76, null, null, null,
      71, null, 74, null, 76, null, 74, 71, 69, null, null, null, 67, null, null, null,
    ];
    const melodyB = [
      81, null, 79, 76, 72, null, 76, null, 79, null, 76, 74, 72, null, 69, null,
      77, null, 76, 72, 69, null, 72, null, 76, null, 74, 72, 71, null, 67, null,
      84, null, 81, 79, 76, null, 79, null, 81, 79, 76, 74, 76, null, 79, null,
      79, null, 76, 74, 71, null, 74, 76, 74, null, 71, 67, 69, null, null, null,
    ];

    const audioEvents = [];
    for (let s = 0; s < totalSteps; s++) {
      const bar = Math.floor(s / 16);
      const stepInBar = s % 16;
      const chordIdx = bar % 4;
      const t = leadIn + s * stepDur;
      const isIntro = bar < 4;
      const isDrop = bar >= 12 && bar < 20;
      const isOutro = bar >= 20;

      if (stepInBar % 4 === 0 && (!isOutro || bar < 23)) {
        audioEvents.push({ time: t, type: 'kick', vel: isDrop ? 1.0 : 0.85 });
      }
      if ((stepInBar === 4 || stepInBar === 12) && !isIntro && !isOutro) {
        audioEvents.push({ time: t, type: 'snare', vel: isDrop ? 0.9 : 0.7 });
      }
      if (stepInBar % 2 === 0 && !isOutro) {
        audioEvents.push({ time: t, type: 'hihat', vel: stepInBar % 4 === 2 ? 0.45 : 0.22 });
      }
      if (stepInBar % 2 === 0 && bar < 23) {
        const root = chordRoots[chordIdx];
        const note = stepInBar % 4 === 2 ? root + 12 : root;
        audioEvents.push({
          time: t,
          type: 'bass',
          freq: midiToFreq(note),
          dur: stepDur * 1.6,
          vel: isDrop ? 0.42 : 0.32,
          wave: 'sawtooth',
        });
      }
      if (stepInBar === 0) {
        const voicing = chordVoicings[chordIdx];
        voicing.forEach((m) => {
          audioEvents.push({
            time: t,
            type: 'pad',
            freq: midiToFreq(m),
            dur: stepDur * 15,
            vel: 0.1,
            wave: 'triangle',
          });
        });
      }
      if (!isIntro && !isOutro) {
        const mel = isDrop ? melodyB : melodyA;
        const mNote = mel[s % 64];
        if (mNote) {
          audioEvents.push({
            time: t,
            type: 'lead',
            freq: midiToFreq(mNote),
            dur: stepDur * 1.8,
            vel: isDrop ? 0.3 : 0.24,
            wave: 'square',
          });
        }
      }
    }

    const duration = leadIn + totalSteps * stepDur + 1.5;

    function buildChart(diff) {
      const notes = [];
      let prevLane = 0;
      const laneSeq = [0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 0];

      for (let s = 0; s < totalSteps - 8; s++) {
        const bar = Math.floor(s / 16);
        const stepInBar = s % 16;
        const t = leadIn + s * stepDur;
        const isIntro = bar < 4;
        const isDrop = bar >= 12 && bar < 20;
        const isOutro = bar >= 20;
        const mel = isDrop ? melodyB : melodyA;
        const mNote = !isIntro && !isOutro ? mel[s % 64] : null;

        if (diff === 'normal') {
          if (isIntro) {
            if (stepInBar % 4 === 0) {
              notes.push({ time: t, lane: (bar + stepInBar / 4) % 4, duration: 0 });
            }
          } else if (isOutro) {
            if (stepInBar === 0 || stepInBar === 8) {
              const lane = (bar + stepInBar / 8) % 4;
              notes.push({ time: t, lane, duration: stepInBar === 0 ? stepDur * 4 : 0 });
            }
          } else if (mNote) {
            let lane = (mNote + bar) % 4;
            if (lane === prevLane) lane = (lane + 1) % 4;
            const hold = stepInBar === 12 && !mel[(s + 1) % 64] && !mel[(s + 2) % 64] ? stepDur * 3 : 0;
            notes.push({ time: t, lane, duration: hold });
            prevLane = lane;
          } else if (isDrop && stepInBar % 4 === 0) {
            const lane = laneSeq[(s / 4) % laneSeq.length];
            notes.push({ time: t, lane, duration: 0 });
            prevLane = lane;
          }
        } else {
          if (isIntro) {
            if (stepInBar % 2 === 0) {
              const lane = laneSeq[(s / 2) % laneSeq.length];
              notes.push({ time: t, lane, duration: 0 });
              prevLane = lane;
            }
          } else if (isOutro) {
            if (stepInBar % 4 === 0) {
              const lane = (bar + stepInBar / 4) % 4;
              notes.push({ time: t, lane, duration: stepInBar === 0 ? stepDur * 3 : 0 });
            }
          } else {
            if (mNote) {
              let lane = (mNote - 64 + 16) % 4;
              if (lane === prevLane) lane = (lane + 1) % 4;
              const isAccent = isDrop && (stepInBar === 0 || stepInBar === 8);
              notes.push({ time: t, lane, duration: 0 });
              if (isAccent) {
                notes.push({ time: t, lane: (lane + 2) % 4, duration: 0 });
              }
              prevLane = lane;
            } else if (stepInBar % 4 === 0 || (isDrop && stepInBar % 2 === 0 && stepInBar !== 14)) {
              let lane = laneSeq[(s + bar) % laneSeq.length];
              if (lane === prevLane) lane = (lane + 1) % 4;
              notes.push({ time: t, lane, duration: 0 });
              prevLane = lane;
            }
          }
        }
      }
      return normalizeChart(notes);
    }

    return {
      id: 'neon-pulse',
      title: 'NEON PULSE',
      genre: 'SYNTHWAVE',
      bpm,
      duration,
      description: '탄탄한 4/4 신스웨이브 그루브와 경쾌한 리드 멜로디로 구성된 입문·중급 트랙입니다.',
      stars: { normal: 2, hard: 4 },
      audioEvents,
      charts: {
        normal: buildChart('normal'),
        hard: buildChart('hard'),
      },
    };
  }

  function buildCyberDrift() {
    const bpm = 142;
    const stepDur = 60 / bpm / 4;
    const leadIn = 2.0;
    const totalBars = 28;
    const totalSteps = totalBars * 16;

    const prog = [
      { root: 42, arp: [66, 69, 73, 78] },
      { root: 38, arp: [62, 66, 69, 74] },
      { root: 45, arp: [69, 73, 76, 81] },
      { root: 40, arp: [64, 68, 71, 76] },
    ];
    const leadPattern = [
      78, null, 76, 73, 76, null, 73, 69, 73, null, 71, 69, 66, null, null, null,
      74, null, 73, 69, 73, null, 74, null, 76, null, 78, 76, 73, null, null, null,
      81, null, 78, 76, 78, null, 81, null, 83, null, 81, 78, 76, null, null, null,
      76, 78, 80, null, 78, null, 76, 73, 71, null, 68, null, 69, null, null, null,
    ];

    const audioEvents = [];
    for (let s = 0; s < totalSteps; s++) {
      const bar = Math.floor(s / 16);
      const stepInBar = s % 16;
      const t = leadIn + s * stepDur;
      const chord = prog[bar % 4];
      const isBreak = bar >= 12 && bar < 16;
      const isClimax = bar >= 16 && bar < 24;
      const isOutro = bar >= 24;

      if (!isBreak && !isOutro) {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10 || (isClimax && stepInBar === 14)) {
          audioEvents.push({ time: t, type: 'kick', vel: isClimax ? 1.0 : 0.85 });
        }
        if (stepInBar === 4 || stepInBar === 12) {
          audioEvents.push({ time: t, type: 'snare', vel: 0.85 });
        }
      }
      if (stepInBar % 2 === 1 && !isOutro) {
        audioEvents.push({ time: t, type: 'hihat', vel: isBreak ? 0.2 : 0.42 });
      }
      if (stepInBar % 2 === 0 && !isOutro) {
        const arpNote = chord.arp[(stepInBar / 2) % 4] + (isClimax ? 12 : 0);
        audioEvents.push({
          time: t,
          type: 'arp',
          freq: midiToFreq(arpNote),
          dur: stepDur * 1.2,
          vel: isBreak ? 0.24 : 0.16,
          wave: 'triangle',
        });
      }
      if (stepInBar % 4 === 0 && !isBreak) {
        audioEvents.push({
          time: t,
          type: 'bass',
          freq: midiToFreq(chord.root),
          dur: stepDur * 3.2,
          vel: 0.38,
          wave: 'sawtooth',
        });
      }
      if (bar >= 4 && !isBreak && !isOutro) {
        const lNote = leadPattern[s % 64];
        if (lNote) {
          audioEvents.push({
            time: t,
            type: 'lead',
            freq: midiToFreq(lNote),
            dur: stepDur * 1.9,
            vel: isClimax ? 0.3 : 0.24,
            wave: 'square',
          });
        }
      }
    }

    const duration = leadIn + totalSteps * stepDur + 1.5;

    function buildChart(diff) {
      const notes = [];
      let prevLane = 1;

      for (let s = 0; s < totalSteps - 8; s++) {
        const bar = Math.floor(s / 16);
        const stepInBar = s % 16;
        const t = leadIn + s * stepDur;
        const isBreak = bar >= 12 && bar < 16;
        const isClimax = bar >= 16 && bar < 24;
        const isOutro = bar >= 24;
        const lNote = bar >= 4 && !isBreak && !isOutro ? leadPattern[s % 64] : null;

        if (isBreak) {
          if (stepInBar === 0) {
            const lane = bar % 4;
            notes.push({ time: t, lane, duration: stepDur * 10 });
          } else if (diff === 'hard' && stepInBar === 8) {
            notes.push({ time: t, lane: (bar + 2) % 4, duration: stepDur * 4 });
          }
          continue;
        }

        if (isOutro) {
          if (stepInBar === 0 || (diff === 'hard' && stepInBar === 8)) {
            notes.push({ time: t, lane: (bar + stepInBar / 4) % 4, duration: stepDur * 4 });
          }
          continue;
        }

        if (diff === 'normal') {
          if (bar < 4) {
            if (stepInBar % 4 === 0) {
              notes.push({ time: t, lane: (stepInBar / 4) % 4, duration: 0 });
            }
          } else if (lNote) {
            let lane = (lNote + bar) % 4;
            if (lane === prevLane) lane = (lane + 1) % 4;
            notes.push({ time: t, lane, duration: 0 });
            prevLane = lane;
          } else if (isClimax && (stepInBar === 4 || stepInBar === 12)) {
            const lane = (prevLane + 2) % 4;
            notes.push({ time: t, lane, duration: 0 });
            prevLane = lane;
          }
        } else {
          if (bar < 4) {
            if (stepInBar % 2 === 0) {
              const lane = ((stepInBar / 2) + bar) % 4;
              notes.push({ time: t, lane, duration: 0 });
              prevLane = lane;
            }
          } else if (lNote) {
            let lane = (lNote - 62 + 16) % 4;
            if (lane === prevLane) lane = (lane + 1) % 4;
            notes.push({ time: t, lane, duration: 0 });
            if (isClimax && (stepInBar === 0 || stepInBar === 12)) {
              notes.push({ time: t, lane: (lane + 2) % 4, duration: 0 });
            }
            prevLane = lane;
          } else if (stepInBar % 2 === 0 && (isClimax || stepInBar % 4 === 0)) {
            const dir = bar % 2 === 0 ? 1 : 3;
            const lane = (prevLane + dir) % 4;
            notes.push({ time: t, lane, duration: 0 });
            prevLane = lane;
          }
        }
      }
      return normalizeChart(notes);
    }

    return {
      id: 'cyber-drift',
      title: 'CYBER DRIFT',
      genre: 'FUTURE CHIPTUNE',
      bpm,
      duration,
      description: '빠른 칩튠 아르페지오와 브레이크다운 롱노트 구간이 교차하는 리드미컬한 트랙입니다.',
      stars: { normal: 3, hard: 5 },
      audioEvents,
      charts: {
        normal: buildChart('normal'),
        hard: buildChart('hard'),
      },
    };
  }

  function buildOverdriveCore() {
    const bpm = 168;
    const stepDur = 60 / bpm / 4;
    const leadIn = 2.0;
    const totalBars = 32;
    const totalSteps = totalBars * 16;

    const roots = [38, 34, 36, 40];
    const riff = [
      74, 74, 77, 74, 81, null, 79, 77, 76, 74, 72, 74, 77, null, 76, null,
      70, 70, 74, 70, 77, null, 76, 74, 72, 70, 69, 70, 74, null, 72, null,
      72, 72, 76, 72, 79, null, 77, 76, 74, 72, 71, 72, 76, null, 74, null,
      76, 77, 79, 81, 84, null, 81, 79, 77, 76, 74, 72, 74, null, null, null,
    ];

    const audioEvents = [];
    for (let s = 0; s < totalSteps; s++) {
      const bar = Math.floor(s / 16);
      const stepInBar = s % 16;
      const t = leadIn + s * stepDur;
      const root = roots[bar % 4];
      const isBuild = bar < 4;
      const isRush = bar >= 16 && bar < 28;
      const isOutro = bar >= 28;

      if (!isOutro) {
        if (stepInBar % 4 === 0 || (isRush && stepInBar === 14)) {
          audioEvents.push({ time: t, type: 'kick', vel: 1.0 });
        }
        if ((stepInBar === 4 || stepInBar === 12) && !isBuild) {
          audioEvents.push({ time: t, type: 'snare', vel: 0.92 });
        }
        if (stepInBar % 2 === 0) {
          audioEvents.push({ time: t, type: 'hihat', vel: isRush ? 0.5 : 0.3 });
        }
        if (stepInBar % 2 === 0) {
          audioEvents.push({
            time: t,
            type: 'bass',
            freq: midiToFreq(stepInBar % 4 === 2 ? root + 12 : root),
            dur: stepDur * 1.4,
            vel: 0.42,
            wave: 'sawtooth',
          });
        }
        if (!isBuild) {
          const note = riff[s % 64];
          if (note) {
            audioEvents.push({
              time: t,
              type: 'lead',
              freq: midiToFreq(note + (isRush ? 0 : -12)),
              dur: stepDur * 1.3,
              vel: isRush ? 0.3 : 0.23,
              wave: 'sawtooth',
            });
          }
        }
      } else if (stepInBar === 0) {
        audioEvents.push({ time: t, type: 'kick', vel: 0.8 });
        audioEvents.push({
          time: t,
          type: 'pad',
          freq: midiToFreq(root + 24),
          dur: stepDur * 14,
          vel: 0.16,
          wave: 'triangle',
        });
      }
    }

    const duration = leadIn + totalSteps * stepDur + 1.5;

    function buildChart(diff) {
      const notes = [];
      let prevLane = 0;

      for (let s = 0; s < totalSteps - 8; s++) {
        const bar = Math.floor(s / 16);
        const stepInBar = s % 16;
        const t = leadIn + s * stepDur;
        const isBuild = bar < 4;
        const isRush = bar >= 16 && bar < 28;
        const isOutro = bar >= 28;

        if (isOutro) {
          if (stepInBar === 0) {
            notes.push({ time: t, lane: bar % 4, duration: stepDur * 6 });
            if (diff === 'hard') {
              notes.push({ time: t, lane: (bar + 2) % 4, duration: stepDur * 6 });
            }
          }
          continue;
        }

        if (diff === 'normal') {
          if (isBuild) {
            if (stepInBar % 4 === 0) {
              notes.push({ time: t, lane: (stepInBar / 4) % 4, duration: 0 });
            }
          } else if (stepInBar % 2 === 0 && (isRush || stepInBar % 4 === 0 || stepInBar === 6 || stepInBar === 14)) {
            const lane = (bar + stepInBar / 2) % 4;
            notes.push({ time: t, lane, duration: 0 });
            if (isRush && stepInBar === 0) {
              notes.push({ time: t, lane: (lane + 2) % 4, duration: 0 });
            }
          }
        } else {
          if (isBuild) {
            if (stepInBar % 2 === 0) {
              const lane = (stepInBar / 2) % 4;
              notes.push({ time: t, lane, duration: 0 });
              prevLane = lane;
            }
          } else if (isRush) {
            const note = riff[s % 64];
            if (note || stepInBar % 2 === 0) {
              const stair = bar % 4 === 3 ? (stepInBar % 4) : (bar % 2 === 0 ? (prevLane + 1) % 4 : (prevLane + 3) % 4);
              notes.push({ time: t, lane: stair, duration: 0 });
              if (stepInBar === 0 || stepInBar === 8) {
                notes.push({ time: t, lane: (stair + 2) % 4, duration: 0 });
              }
              prevLane = stair;
            }
          } else {
            if (stepInBar % 2 === 0) {
              const lane = (prevLane + (bar % 2 === 0 ? 1 : 3)) % 4;
              notes.push({ time: t, lane, duration: 0 });
              if (stepInBar === 0) {
                notes.push({ time: t, lane: (lane + 2) % 4, duration: 0 });
              }
              prevLane = lane;
            }
          }
        }
      }
      return normalizeChart(notes);
    }

    return {
      id: 'overdrive-core',
      title: 'OVERDRIVE CORE',
      genre: 'HARDCORE ELECTRONIC',
      bpm,
      duration,
      description: '168 BPM의 고속 비트와 계단·동시타 연타가 몰아치는 하이엔드 챌린지 트랙입니다.',
      stars: { normal: 4, hard: 6 },
      audioEvents,
      charts: {
        normal: buildChart('normal'),
        hard: buildChart('hard'),
      },
    };
  }

  function normalizeChart(rawNotes) {
    rawNotes.sort((a, b) => a.time - b.time || a.lane - b.lane);
    const laneEnd = [-1, -1, -1, -1];
    const clean = [];
    for (const n of rawNotes) {
      if (n.time < laneEnd[n.lane] + 0.065) continue;
      clean.push({
        time: Number(n.time.toFixed(4)),
        lane: n.lane,
        duration: Number((n.duration || 0).toFixed(4)),
      });
      laneEnd[n.lane] = n.time + (n.duration || 0);
    }
    return clean;
  }

  global.RhythmSongs = {
    builtIn: [buildNeonPulse(), buildCyberDrift(), buildOverdriveCore()],
    normalizeChart,
  };
})(window);
