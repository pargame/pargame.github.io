(function () {
  const STORAGE_SETTINGS = 'neonbeat4k_settings_v1';
  const STORAGE_RECORDS = 'neonbeat4k_records_v1';

  const audio = new window.AudioEngine();
  const tracks = [...window.RhythmSongs.builtIn];

  let selectedTrackId = tracks[0].id;
  let selectedDiff = 'normal';
  let currentScreen = 'menu';

  const settings = loadJson(STORAGE_SETTINGS, {
    speed: 2.2,
    offsetMs: 0,
    volume: 80,
    hitSound: true,
  });

  const records = loadJson(STORAGE_RECORDS, {});

  const els = {
    screens: {
      menu: document.getElementById('menu-screen'),
      game: document.getElementById('game-screen'),
      result: document.getElementById('result-screen'),
    },
    songList: document.getElementById('song-list'),
    diffBtns: document.querySelectorAll('.diff-btn'),
    uploadZone: document.getElementById('upload-zone'),
    fileInput: document.getElementById('audio-file-input'),
    uploadStatus: document.getElementById('upload-status'),

    previewGenre: document.getElementById('preview-genre'),
    previewBpm: document.getElementById('preview-bpm'),
    previewDuration: document.getElementById('preview-duration'),
    previewTitle: document.getElementById('preview-title'),
    previewDesc: document.getElementById('preview-desc'),
    previewBestScore: document.getElementById('preview-best-score'),
    previewBestRank: document.getElementById('preview-best-rank'),
    previewNotes: document.getElementById('preview-notes'),

    speedSlider: document.getElementById('speed-slider'),
    speedVal: document.getElementById('speed-val'),
    offsetSlider: document.getElementById('offset-slider'),
    offsetVal: document.getElementById('offset-val'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeVal: document.getElementById('volume-val'),
    hitsoundToggle: document.getElementById('hitsound-toggle'),
    playBtn: document.getElementById('play-btn'),

    canvas: document.getElementById('game-canvas'),
    hudTitle: document.getElementById('hud-title'),
    hudDiff: document.getElementById('hud-diff'),
    hudSpeed: document.getElementById('hud-speed'),
    hpFill: document.getElementById('hp-fill'),
    hudScore: document.getElementById('hud-score'),
    hudAcc: document.getElementById('hud-acc'),
    progressFill: document.getElementById('progress-fill'),
    pauseBtn: document.getElementById('pause-btn'),
    pauseOverlay: document.getElementById('pause-overlay'),
    resumeBtn: document.getElementById('resume-btn'),
    retryBtn: document.getElementById('retry-btn'),
    quitBtn: document.getElementById('quit-btn'),

    resDiff: document.getElementById('res-diff'),
    resTitle: document.getElementById('res-title'),
    resStatus: document.getElementById('res-status'),
    resRank: document.getElementById('res-rank'),
    resScore: document.getElementById('res-score'),
    resAcc: document.getElementById('res-acc'),
    resCombo: document.getElementById('res-combo'),
    resPerfect: document.getElementById('res-perfect'),
    resGreat: document.getElementById('res-great'),
    resGood: document.getElementById('res-good'),
    resMiss: document.getElementById('res-miss'),
    resRetryBtn: document.getElementById('res-retry-btn'),
    resMenuBtn: document.getElementById('res-menu-btn'),
  };

  const game = new window.RhythmGame(els.canvas, audio, {
    onHudUpdate(data) {
      els.hudScore.textContent = formatScore(data.score);
      els.hudAcc.textContent = data.accuracy.toFixed(2) + '%';
      els.hpFill.style.width = `${Math.max(0, Math.min(100, data.hp))}%`;
      els.hpFill.style.background =
        data.hp < 25
          ? 'linear-gradient(90deg, #ff4d6d, #ff8f5c)'
          : 'linear-gradient(90deg, #3df59e, #38e8ff)';
      els.progressFill.style.width = `${(data.progress * 100).toFixed(2)}%`;
    },
    onFinish(result) {
      saveRecord(result);
      showResult(result);
    },
  });

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? Object.assign({}, fallback, JSON.parse(raw)) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function persistSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch (_) {}
  }

  function recordKey(trackId, diff) {
    return `${trackId}::${diff}`;
  }

  function saveRecord(result) {
    const key = recordKey(result.trackId, result.difficulty);
    const prev = records[key];
    if (!prev || result.score > prev.score) {
      records[key] = {
        score: result.score,
        rank: result.rank,
        accuracy: result.accuracy,
      };
      try {
        localStorage.setItem(STORAGE_RECORDS, JSON.stringify(records));
      } catch (_) {}
    }
  }

  function getSelectedTrack() {
    return tracks.find((t) => t.id === selectedTrackId) || tracks[0];
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function formatScore(num) {
    return String(Math.floor(num)).padStart(7, '0');
  }

  function switchScreen(name) {
    currentScreen = name;
    Object.keys(els.screens).forEach((k) => {
      els.screens[k].classList.toggle('active', k === name);
    });
  }

  function renderSongList() {
    els.songList.innerHTML = '';
    tracks.forEach((track) => {
      const card = document.createElement('div');
      card.className = 'song-card' + (track.id === selectedTrackId ? ' selected' : '');
      const rec = records[recordKey(track.id, selectedDiff)];
      const starCount = (track.stars && track.stars[selectedDiff]) || 3;
      const stars = '★'.repeat(starCount) + '☆'.repeat(Math.max(0, 6 - starCount));

      card.innerHTML = `
        <div>
          <div class="song-card-title">${escapeHtml(track.title)}</div>
          <div class="song-card-meta">
            <span>${escapeHtml(track.genre)}</span>
            <span>${track.bpm} BPM</span>
            <span>${formatDuration(track.duration)}</span>
          </div>
        </div>
        <div class="song-card-right">
          <span class="stars">${stars}</span>
          <span class="mini-rank ${rec ? 'has-rank' : ''}">${rec ? rec.rank : '-'}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        selectedTrackId = track.id;
        renderSongList();
        renderPreview();
      });
      els.songList.appendChild(card);
    });
  }

  function renderPreview() {
    const track = getSelectedTrack();
    const chart = (track.charts && track.charts[selectedDiff]) || [];
    const rec = records[recordKey(track.id, selectedDiff)];

    els.previewGenre.textContent = track.genre;
    els.previewBpm.textContent = `${track.bpm} BPM`;
    els.previewDuration.textContent = formatDuration(track.duration);
    els.previewTitle.textContent = track.title;
    els.previewDesc.textContent = track.description || '';
    els.previewBestScore.textContent = rec ? formatScore(rec.score) : '0000000';
    els.previewBestRank.textContent = rec ? rec.rank : '-';
    els.previewNotes.textContent = String(chart.length);
  }

  function applySettingsToUi() {
    els.speedSlider.value = settings.speed;
    els.speedVal.textContent = `${Number(settings.speed).toFixed(1)}x`;
    els.offsetSlider.value = settings.offsetMs;
    els.offsetVal.textContent = `${settings.offsetMs} ms`;
    els.volumeSlider.value = settings.volume;
    els.volumeVal.textContent = `${settings.volume}%`;
    els.hitsoundToggle.checked = settings.hitSound;

    audio.setVolume(settings.volume / 100);
    audio.setHitSound(settings.hitSound);
  }

  function startSelectedGame() {
    const track = getSelectedTrack();
    const chart = (track.charts && track.charts[selectedDiff]) || [];
    if (chart.length === 0) {
      alert('이 트랙의 채보에 노트가 없습니다.');
      return;
    }

    els.hudTitle.textContent = track.title;
    els.hudDiff.textContent = selectedDiff.toUpperCase();
    els.hudSpeed.textContent = `${Number(settings.speed).toFixed(1)}x`;
    els.pauseOverlay.classList.add('hidden');

    switchScreen('game');
    game.start(track, selectedDiff, {
      speed: Number(settings.speed),
      offsetMs: Number(settings.offsetMs),
    });
  }

  function togglePause() {
    if (currentScreen !== 'game') return;
    if (game.paused) {
      els.pauseOverlay.classList.add('hidden');
      game.resume();
    } else {
      game.pause();
      els.pauseOverlay.classList.remove('hidden');
    }
  }

  function showResult(result) {
    els.resDiff.textContent = result.difficulty.toUpperCase();
    els.resTitle.textContent = result.title;
    els.resStatus.textContent = result.cleared ? 'STAGE CLEAR' : 'STAGE FAILED';
    els.resStatus.style.color = result.cleared ? '#3df59e' : '#ff4d6d';
    els.resRank.textContent = result.rank;
    els.resScore.textContent = formatScore(result.score);
    els.resAcc.textContent = result.accuracy.toFixed(2) + '%';
    els.resCombo.textContent = String(result.maxCombo);
    els.resPerfect.textContent = String(result.counts.PERFECT);
    els.resGreat.textContent = String(result.counts.GREAT);
    els.resGood.textContent = String(result.counts.GOOD);
    els.resMiss.textContent = String(result.counts.MISS);

    switchScreen('result');
  }

  async function handleAudioUpload(file) {
    if (!file) return;
    els.uploadStatus.classList.remove('hidden');
    els.uploadStatus.textContent = `"${file.name}" 오디오 분석 및 채보 생성 중...`;

    try {
      const customTrack = await audio.analyzeAudioFile(file);
      tracks.unshift(customTrack);
      selectedTrackId = customTrack.id;
      renderSongList();
      renderPreview();
      els.uploadStatus.textContent = `완료! "${customTrack.title}" (추정 ${customTrack.bpm} BPM, NORMAL ${customTrack.charts.normal.length} / HARD ${customTrack.charts.hard.length} 노트)`;
    } catch (err) {
      els.uploadStatus.textContent = `오디오 파일을 분석할 수 없습니다: ${err.message || err}`;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  els.diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDiff = btn.dataset.diff;
      els.diffBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderSongList();
      renderPreview();
    });
  });

  els.speedSlider.addEventListener('input', (e) => {
    settings.speed = Number(e.target.value);
    els.speedVal.textContent = `${settings.speed.toFixed(1)}x`;
    persistSettings();
  });

  els.offsetSlider.addEventListener('input', (e) => {
    settings.offsetMs = Number(e.target.value);
    els.offsetVal.textContent = `${settings.offsetMs} ms`;
    persistSettings();
  });

  els.volumeSlider.addEventListener('input', (e) => {
    settings.volume = Number(e.target.value);
    els.volumeVal.textContent = `${settings.volume}%`;
    audio.setVolume(settings.volume / 100);
    persistSettings();
  });

  els.hitsoundToggle.addEventListener('change', (e) => {
    settings.hitSound = e.target.checked;
    audio.setHitSound(settings.hitSound);
    persistSettings();
  });

  els.uploadZone.addEventListener('click', () => els.fileInput.click());
  els.uploadZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });
  els.fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleAudioUpload(file);
    els.fileInput.value = '';
  });

  els.uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.uploadZone.classList.add('dragover');
  });
  els.uploadZone.addEventListener('dragleave', () => {
    els.uploadZone.classList.remove('dragover');
  });
  els.uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.uploadZone.classList.remove('dragover');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleAudioUpload(file);
  });

  els.playBtn.addEventListener('click', startSelectedGame);
  els.pauseBtn.addEventListener('click', togglePause);
  els.resumeBtn.addEventListener('click', togglePause);
  els.retryBtn.addEventListener('click', startSelectedGame);
  els.quitBtn.addEventListener('click', () => {
    game.stop();
    els.pauseOverlay.classList.add('hidden');
    renderSongList();
    renderPreview();
    switchScreen('menu');
  });

  els.resRetryBtn.addEventListener('click', startSelectedGame);
  els.resMenuBtn.addEventListener('click', () => {
    renderSongList();
    renderPreview();
    switchScreen('menu');
  });

  window.addEventListener('keydown', (e) => {
    if (currentScreen === 'game') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        togglePause();
      } else if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        startSelectedGame();
      }
    } else if (currentScreen === 'menu' && e.code === 'Enter') {
      if (document.activeElement === els.uploadZone) return;
      startSelectedGame();
    }
  });

  applySettingsToUi();
  renderSongList();
  renderPreview();
})();
