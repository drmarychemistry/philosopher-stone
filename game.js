(function () {
  'use strict';

  const SAVE_KEY = 'alchemy_ege_rpg_save_v1';
  const hasVkBridge = typeof window.vkBridge !== 'undefined';
  let isInsideVk = false;

  // ==================== GAME STATE ====================
  let saveState = {
    character: {
      name: 'Алхимик',
      gender: 'male',
      hairStyle: 0,
      hairColor: '#27201c',
      trimColor: '#dc2626'
    },
    roomId: 'hall',
    solvedNums: [],      // [1, 2, ...]
    attempts: 0,
    correctFirstTry: 0,
    stoneCreated: false
  };

  let player = {
    x: 320,
    y: 295,
    vx: 0,
    vy: 0,
    targetX: null,
    targetY: null,
    targetAction: null,
    facing: 'down',
    walkFrame: 0
  };

  let ripple = null;
  let nearbyTarget = null;
  let animTime = 0;
  let soundEnabled = true;
  let stepCooldown = 0;

  // Interactive Easter Eggs & Visual FX state
  const fxState = {
    sootTimer: 0,
    explosion: null,      // { x, y, timer }
    mandrake: null,       // { idx, x, y, timer }
    ratPanicTimer: 0,
    caughtMouse: null,    // { x, y, timer }
    fallingBook: null,    // { x, y, vy, targetY, timer, color }
    npcScoldTimer: 0,
    bubble: null          // { x, y, text, bg, border, timer }
  };

  function showCanvasBubble(x, y, text, bg, border, duration) {
    fxState.bubble = {
      x,
      y,
      text,
      bg: bg || '#fffbeb',
      border: border || '#b45309',
      timer: duration || 3.4
    };
  }

  function getDungeonMice(t) {
    // Two animated scurrying mice running back & forth across the dungeon floor
    const p1 = (t * 0.22) % 2;
    const dir1 = p1 < 1 ? 1 : -1;
    const x1 = 120 + (dir1 === 1 ? p1 : 2 - p1) * 390;
    const y1 = 278 + Math.sin(t * 7) * 2.5;

    const p2 = (t * 0.17 + 0.85) % 2;
    const dir2 = p2 < 1 ? 1 : -1;
    const x2 = 135 + (dir2 === 1 ? p2 : 2 - p2) * 365;
    const y2 = 336 + Math.sin(t * 8 + 1.4) * 2.2;

    return [
      { id: 0, x: x1, y: y1, dir: dir1 },
      { id: 1, x: x2, y: y2, dir: dir2 }
    ];
  }

  // ==================== WEB AUDIO API SOUND ENGINE (100% ORIGINAL) ====================
  let audioCtx = null;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  let stepParity = 0;

  const SoundFX = {
    step() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      stepParity = 1 - stepParity;

      // 1. Мягкий шорох подошвы по каменным плитам (фильтрованный белый шум)
      const len = Math.floor(ac.sampleRate * 0.055);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI) * Math.exp(-i / (len * 0.45));
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(stepParity ? 440 : 520, now);
      filter.Q.setValueAtTime(1.1, now);

      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ac.destination);
      noise.start(now);

      // 2. Тихий глухой низкий толчок каблука о камень
      const thud = ac.createOscillator();
      const tGain = ac.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(stepParity ? 76 : 84, now);
      thud.frequency.exponentialRampToValueAtTime(36, now + 0.045);
      tGain.gain.setValueAtTime(0.045, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      thud.connect(tGain);
      tGain.connect(ac.destination);
      thud.start(now);
      thud.stop(now + 0.055);
    },

    mumble() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // 6 мягких слогов «магического бормотания» в стиле ретро-RPG
      const syllables = [210, 260, 195, 285, 230, 180];
      syllables.forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        const jitter = (Math.random() - 0.5) * 30;
        osc.frequency.setValueAtTime(freq + jitter, t);
        osc.frequency.linearRampToValueAtTime(freq * 0.85 + jitter, t + 0.065);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.09, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.075);
      });
    },

    correct() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Волшебный восходящий золотой перезвон (C5 - E5 - G5 - C6)
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = now + i * 0.08;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    },

    wrong() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Мягкий низкий «пуф» ошибки
      [190, 145].forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.78, t + 0.12);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.14);
      });
    },

    explosion() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // 1. Низкий «БУМ!»
      const boom = ac.createOscillator();
      const bGain = ac.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(135, now);
      boom.frequency.exponentialRampToValueAtTime(28, now + 0.42);
      bGain.gain.setValueAtTime(0.28, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      boom.connect(bGain);
      bGain.connect(ac.destination);
      boom.start(now);
      boom.stop(now + 0.48);

      // 2. Шипящее облако дыма и треск
      const len = Math.floor(ac.sampleRate * 0.55);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.55);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ac.destination);
      noise.start(now);
    },

    mandrakeScream() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Писклявый вибрирующий крик мандрагоры!
      const osc = ac.createOscillator();
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.linearRampToValueAtTime(1520, now + 0.18);
      osc.frequency.linearRampToValueAtTime(1240, now + 0.45);
      osc.frequency.linearRampToValueAtTime(1620, now + 0.72);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.9);

      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(65, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(2.2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      gain.gain.setValueAtTime(0.12, now + 0.72);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.95);
      osc.stop(now + 0.95);
    },

    magisterScream() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Испуганный вскрик Мастера Феррума «ААА!»
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
      osc.frequency.linearRampToValueAtTime(680, now + 0.42);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.62);

      const lfo = ac.createOscillator();
      const lfoG = ac.createGain();
      lfo.frequency.setValueAtTime(16, now);
      lfoG.gain.setValueAtTime(28, now);
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

      osc.connect(gain);
      gain.connect(ac.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.66);
      osc.stop(now + 0.66);
    },

    bookDrop() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Глухой удар тяжёлой книги об пол
      const thud = ac.createOscillator();
      const tGain = ac.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(125, now);
      thud.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      tGain.gain.setValueAtTime(0.24, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      thud.connect(tGain);
      tGain.connect(ac.destination);
      thud.start(now);
      thud.stop(now + 0.2);

      // Хлопок страниц
      const len = Math.floor(ac.sampleRate * 0.11);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const n = ac.createBufferSource();
      n.buffer = buf;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      n.connect(ng);
      ng.connect(ac.destination);
      n.start(now);

      // Сердитое быстрое «ворчание» Хранительницы после падения книги
      const scoldNotes = [280, 310, 240, 295, 215, 260, 195];
      scoldNotes.forEach((freq, i) => {
        const t = now + 0.24 + i * 0.068;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.linearRampToValueAtTime(freq * 0.82, t + 0.055);
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.065);
      });
    },

    equipClick() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Чёткий металлический/стеклянный щелчок установки прибора
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    },

    reagentPlop() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // 1. «Бульк!» — реактив упал в колбу
      const plop = ac.createOscillator();
      const pGain = ac.createGain();
      plop.type = 'sine';
      plop.frequency.setValueAtTime(320, now);
      plop.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      pGain.gain.setValueAtTime(0.16, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      plop.connect(pGain);
      pGain.connect(ac.destination);
      plop.start(now);
      plop.stop(now + 0.12);

      // 2. Шипение и мелкое бурление реакции (0.38 сек)
      const len = Math.floor(ac.sampleRate * 0.38);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.5));
      }
      const n = ac.createBufferSource();
      n.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(1900, now + 0.08);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.09, now + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      n.connect(f);
      f.connect(ng);
      ng.connect(ac.destination);
      n.start(now + 0.08);

      // 3. Несколько весёлых пузырьков
      [0.14, 0.22, 0.31].forEach((offset, i) => {
        const b = ac.createOscillator();
        const bg = ac.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(420 + i * 95, now + offset);
        b.frequency.exponentialRampToValueAtTime(840 + i * 110, now + offset + 0.05);
        bg.gain.setValueAtTime(0.08, now + offset);
        bg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        b.connect(bg);
        bg.connect(ac.destination);
        b.start(now + offset);
        b.stop(now + offset + 0.065);
      });
    },

    brewAndCelebrate() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;

      // 1. Бурление алхимического синтеза (0.0 – 0.65 сек)
      for (let i = 0; i < 8; i++) {
        const t = now + i * 0.075;
        const b = ac.createOscillator();
        const g = ac.createGain();
        b.type = 'sine';
        const base = 260 + (i % 4) * 90;
        b.frequency.setValueAtTime(base, t);
        b.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.06);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        b.connect(g);
        g.connect(ac.destination);
        b.start(t);
        b.stop(t + 0.075);
      }

      // 2. Хлопушки! (3 ярких хлопка конфетти на 0.65, 0.85, 1.05 сек)
      [0.65, 0.85, 1.05].forEach((offset) => {
        const t = now + offset;
        const len = Math.floor(ac.sampleRate * 0.09);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
        }
        const pop = ac.createBufferSource();
        pop.buffer = buf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, t);
        const pg = ac.createGain();
        pg.gain.setValueAtTime(0.28, t);
        pg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        pop.connect(bp);
        bp.connect(pg);
        pg.connect(ac.destination);
        pop.start(t);
      });

      // 3. Волшебная торжественная мелодия (C5 - E5 - G5 - B5 - C6 - G5 - E5 - C6)
      const melody = [
        [523.25, 0.72, 0.16],
        [659.25, 0.88, 0.16],
        [783.99, 1.04, 0.16],
        [987.77, 1.20, 0.16],
        [1046.5, 1.36, 0.34],
        [783.99, 1.72, 0.16],
        [987.77, 1.88, 0.16],
        [1046.5, 2.06, 0.55]
      ];
      melody.forEach(([freq, offset, dur]) => {
        const t = now + offset;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    }
  };

  const btnSoundEl = document.getElementById('btn-toggle-sound');
  if (btnSoundEl) {
    btnSoundEl.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      btnSoundEl.textContent = soundEnabled ? '🔊' : '🔇';
      if (soundEnabled) SoundFX.correct();
    });
  }

  // ==================== PERSISTENCE (VK STORAGE + LOCALSTORAGE) ====================
  async function initVkAndLoad() {
    if (hasVkBridge) {
      try {
        await window.vkBridge.send('VKWebAppInit');
        isInsideVk = window.vkBridge.isWebView() || window.location.search.includes('vk_user_id');
        if (isInsideVk) {
          try {
            const u = await window.vkBridge.send('VKWebAppGetUserInfo');
            if (u && u.first_name) {
              saveState.character.name = u.first_name;
              document.getElementById('char-name').value = u.first_name;
            }
          } catch {}
        }
      } catch {
        isInsideVk = false;
      }
    }

    let loaded = null;
    if (isInsideVk && hasVkBridge) {
      try {
        const res = await window.vkBridge.send('VKWebAppStorageGet', { keys: [SAVE_KEY] });
        const val = res && res.keys && res.keys[0] && res.keys[0].value;
        if (val) loaded = JSON.parse(val);
      } catch {}
    }
    if (!loaded) {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch {}
    }

    if (loaded && loaded.character) {
      saveState = Object.assign(saveState, loaded);
      syncCreatorUiFromState();
      if (saveState.solvedNums.length > 0) {
        document.getElementById('saved-progress-count').textContent = String(saveState.solvedNums.length);
        document.getElementById('btn-continue-castle').hidden = false;
      }
    }
    drawCreatorPreview();
  }

  async function persistSave() {
    const str = JSON.stringify(saveState);
    try { localStorage.setItem(SAVE_KEY, str); } catch {}
    if (isInsideVk && hasVkBridge) {
      try { await window.vkBridge.send('VKWebAppStorageSet', { key: SAVE_KEY, value: str }); } catch {}
    }
  }

  // ==================== HELPERS ====================
  function getRoom(id) {
    return CASTLE_ROOMS.find((r) => r.id === id) || CASTLE_ROOMS[0];
  }

  function getTasksForRoom(roomId) {
    return ALCHEMY_TASKS.filter((t) => t.room === roomId);
  }

  function isSolved(num) {
    return saveState.solvedNums.includes(num);
  }

  function hasLabKey() {
    return saveState.solvedNums.length >= ALCHEMY_TASKS.length;
  }

  function getCollectedRewards() {
    return ALCHEMY_TASKS.filter((t) => isSolved(t.num)).map((t) => t.reward);
  }

  function hasRewardId(id) {
    return getCollectedRewards().some((r) => r.id === id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== SPRITE RENDERER (RETRO FANTASY) ====================
  function drawWizard(ctx, cx, cy, scale, cfg, walkPhase, isNpc) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const bob = Math.sin(walkPhase) * 2;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    const stepL = Math.sin(walkPhase) * 2.5;
    const stepR = -stepL;
    ctx.fillStyle = '#1f1612';
    ctx.fillRect(-7, 11 + stepL, 5, 6);
    ctx.fillRect(2, 11 + stepR, 5, 6);

    // Robe body
    ctx.fillStyle = isNpc ? cfg.robeColor : '#1c1d28';
    ctx.beginPath();
    ctx.moveTo(-11, -3 + bob);
    ctx.lineTo(11, -3 + bob);
    ctx.lineTo(14, 14 + bob);
    ctx.lineTo(-14, 14 + bob);
    ctx.closePath();
    ctx.fill();

    // Robe trim (faculty-style stripe without any copyrighted logos)
    const trim = isNpc ? '#fbbf24' : cfg.trimColor;
    ctx.fillStyle = trim;
    ctx.fillRect(-2.5, -3 + bob, 5, 17);
    ctx.fillRect(-13, 11.5 + bob, 26, 2.5);

    // Collar / scarf
    ctx.fillStyle = trim;
    ctx.fillRect(-8, -5 + bob, 16, 4);

    // Sleeves & hands
    ctx.fillStyle = isNpc ? cfg.robeColor : '#252636';
    ctx.fillRect(-14, -2 + bob, 4, 10);
    ctx.fillRect(10, -2 + bob, 4, 10);
    ctx.fillStyle = '#f5cfa8';
    ctx.fillRect(-14, 7 + bob, 4, 3);
    ctx.fillRect(10, 7 + bob, 4, 3);

    // Head
    const isSooty = !isNpc && fxState.sootTimer > 0;
    ctx.fillStyle = isSooty ? '#27272a' : '#f5cfa8';
    ctx.beginPath();
    ctx.arc(0, -13 + bob, 9.5, 0, Math.PI * 2);
    ctx.fill();

    if (isSooty) {
      // Soot smudge patches & little rising smoke wisps from explosion!
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(-3.5, -10.5 + bob, 4.5, 0, Math.PI * 2);
      ctx.arc(4, -14 + bob, 4, 0, Math.PI * 2);
      ctx.arc(0, -12 + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(156, 163, 175, 0.55)';
      const smY = -25 - ((animTime * 22) % 14);
      ctx.beginPath();
      ctx.arc(-4 + Math.sin(animTime * 5) * 2, smY, 3.2, 0, Math.PI * 2);
      ctx.arc(3 + Math.cos(animTime * 4) * 2, smY - 5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair / Hat
    if (isNpc) {
      // Wizard hat for NPCs
      ctx.fillStyle = cfg.robeColor;
      ctx.beginPath();
      ctx.ellipse(0, -20 + bob, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, -20 + bob);
      ctx.lineTo(0, -35 + bob);
      ctx.lineTo(9, -20 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-8, -22 + bob, 16, 2.5);
    } else {
      ctx.fillStyle = cfg.hairColor;
      const hs = Number(cfg.hairStyle) || 0;
      if (hs === 0) {
        // Short
        ctx.beginPath();
        ctx.arc(0, -15 + bob, 10, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-10, -16 + bob, 20, 4);
      } else if (hs === 1) {
        // Bob / Care
        ctx.beginPath();
        ctx.arc(0, -15 + bob, 10.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-11, -16 + bob, 4, 11);
        ctx.fillRect(7, -16 + bob, 4, 11);
      } else if (hs === 2) {
        // Long flowing
        ctx.beginPath();
        ctx.arc(0, -15 + bob, 10.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-11, -16 + bob, 4.5, 18);
        ctx.fillRect(6.5, -16 + bob, 4.5, 18);
      } else if (hs === 3) {
        // Curly short (separate paths so no lines cross the face!)
        const puff = (px, py, r) => { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); };
        puff(-6.5, -18.5 + bob, 5.2);
        puff(0, -21 + bob, 5.8);
        puff(6.5, -18.5 + bob, 5.2);
        puff(-9.2, -13.5 + bob, 4.2);
        puff(9.2, -13.5 + bob, 4.2);
      } else if (hs === 4) {
        // Long cascading curls framing the face cleanly (no lines across the face!)
        const puff = (px, py, r) => { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); };
        // Crown curls
        puff(-6.5, -19 + bob, 5.2);
        puff(0, -21.2 + bob, 5.8);
        puff(6.5, -19 + bob, 5.2);
        // Side curls cascading down left and right onto shoulders
        puff(-10.2, -14 + bob, 4.2);
        puff(10.2, -14 + bob, 4.2);
        puff(-11.2, -8.5 + bob, 4.3);
        puff(11.2, -8.5 + bob, 4.3);
        puff(-11, -3 + bob, 4.2);
        puff(11, -3 + bob, 4.2);
        puff(-10.5, 2.5 + bob, 4.0);
        puff(10.5, 2.5 + bob, 4.0);
        puff(-9.5, 7 + bob, 3.5);
        puff(9.5, 7 + bob, 3.5);
      } else if (hs === 5) {
        // Bald — subtle glossy highlight on crown
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(-3, -18 + bob, 3.2, 1.8, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cfg.gender === 'female') {
        // Subtle blush
        ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
        ctx.fillRect(-6, -11 + bob, 2.5, 1.8);
        ctx.fillRect(3.5, -11 + bob, 2.5, 1.8);
      }
    }

    // Eyes (wide white cartoon eyes if face is covered in explosion soot!)
    if (!isNpc && fxState.sootTimer > 0) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-3.5, -13.2 + bob, 2.6, 0, Math.PI * 2);
      ctx.arc(3.5, -13.2 + bob, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(-4.2, -14 + bob, 1.6, 1.8);
      ctx.fillRect(2.8, -14 + bob, 1.6, 1.8);
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-4.5, -14 + bob, 2.3, 2.6);
      ctx.fillRect(2.2, -14 + bob, 2.3, 2.6);
    }

    ctx.restore();
  }

  // ==================== CHARACTER CREATOR ====================
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const charNameInput = document.getElementById('char-name');
  const previewCaption = document.getElementById('preview-caption');

  function drawCreatorPreview() {
    previewCtx.clearRect(0, 0, 160, 180);
    // Warm pedestal glow
    const grad = previewCtx.createRadialGradient(80, 130, 8, 80, 130, 56);
    grad.addColorStop(0, 'rgba(234, 179, 8, 0.35)');
    grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
    previewCtx.fillStyle = grad;
    previewCtx.fillRect(0, 0, 160, 180);

    drawWizard(previewCtx, 80, 112, 2.4, saveState.character, 0, false);
    previewCaption.textContent = saveState.character.name || 'Алхимик';
  }

  function bindChipGroup(containerId, key, isNum) {
    const container = document.getElementById(containerId);
    container.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        saveState.character[key] = isNum ? Number(btn.dataset.val) : btn.dataset.val;
        drawCreatorPreview();
      });
    });
  }

  const ORDERS = [
    { name: 'Орден Рубина', color: '#dc2626', colorName: 'алый', trait: 'смелость в экспериментах и огонь реакций' },
    { name: 'Орден Изумруда', color: '#059669', colorName: 'изумрудный', trait: 'тонкий расчёт и мастерство синтеза' },
    { name: 'Орден Сапфира', color: '#2563eb', colorName: 'сапфировый', trait: 'ясный ум и любовь к тайнам молекул' },
    { name: 'Орден Янтаря', color: '#d97706', colorName: 'янтарный', trait: 'упорство, терпение и верность науке' }
  ];

  function updateHatResultText() {
    const hatResultEl = document.getElementById('hat-result');
    if (!hatResultEl) return;
    const ord = ORDERS.find((o) => o.color === saveState.character.trimColor);
    if (ord) {
      hatResultEl.innerHTML = `Твой Орден: <strong style="color:${ord.color};">${ord.name}</strong> (${ord.colorName} кантик) — ${ord.trait}.`;
    }
  }

  function syncCreatorUiFromState() {
    charNameInput.value = saveState.character.name || 'Алхимик';
    const map = [
      ['opt-gender', saveState.character.gender],
      ['opt-hair', String(saveState.character.hairStyle)],
      ['opt-hair-color', saveState.character.hairColor]
    ];
    map.forEach(([id, val]) => {
      document.getElementById(id).querySelectorAll('button').forEach((b) => {
        b.classList.toggle('active', b.dataset.val === val);
      });
    });
    updateHatResultText();
  }

  bindChipGroup('opt-gender', 'gender', false);
  bindChipGroup('opt-hair', 'hairStyle', true);
  bindChipGroup('opt-hair-color', 'hairColor', false);

  let hatSpinning = false;
  const btnSortingHat = document.getElementById('btn-sorting-hat');
  const hatResultEl = document.getElementById('hat-result');

  btnSortingHat.addEventListener('click', () => {
    if (hatSpinning) return;
    hatSpinning = true;
    btnSortingHat.disabled = true;
    SoundFX.mumble();

    const thoughts = [
      '🎩 «Хм... интересный ум...»',
      '🎩 «Чувствую тягу к химическим тайнам...»',
      '🎩 «Куда же тебя направить?..»'
    ];
    let ticks = 0;
    const chosen = ORDERS[Math.floor(Math.random() * ORDERS.length)];

    const iv = setInterval(() => {
      saveState.character.trimColor = ORDERS[ticks % ORDERS.length].color;
      drawCreatorPreview();
      hatResultEl.textContent = thoughts[Math.min(thoughts.length - 1, Math.floor(ticks / 4))];
      ticks += 1;
      if (ticks >= 12) {
        clearInterval(iv);
        saveState.character.trimColor = chosen.color;
        drawCreatorPreview();
        SoundFX.correct();
        hatResultEl.innerHTML = `🎩 «Пусть будет... <strong style="color:${chosen.color};">${chosen.name.toUpperCase()}</strong>!» (${chosen.colorName} кантик — ${chosen.trait})`;
        btnSortingHat.textContent = '🎩 Примерить Шляпу ещё раз';
        btnSortingHat.disabled = false;
        hatSpinning = false;
      }
    }, 115);
  });

  charNameInput.addEventListener('input', () => {
    saveState.character.name = charNameInput.value.trim() || 'Алхимик';
    drawCreatorPreview();
  });

  function enterGame() {
    saveState.character.name = charNameInput.value.trim() || 'Алхимик';
    persistSave();
    document.getElementById('screen-creator').hidden = true;
    document.getElementById('screen-game').hidden = false;
    enterRoom(saveState.roomId || 'hall', 320, 300);
    updateHud();
  }

  document.getElementById('btn-enter-castle').addEventListener('click', enterGame);
  document.getElementById('btn-continue-castle').addEventListener('click', enterGame);
  document.getElementById('btn-open-creator').addEventListener('click', () => {
    document.getElementById('screen-game').hidden = true;
    document.getElementById('screen-creator').hidden = false;
    drawCreatorPreview();
  });

  // ==================== 2D CASTLE ENGINE ====================
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const interactPromptEl = document.getElementById('interact-prompt');
  const interactBtnEl = document.getElementById('btn-interact-action');

  function enterRoom(roomId, spawnX, spawnY) {
    const room = getRoom(roomId);
    saveState.roomId = room.id;
    player.x = spawnX ?? 320;
    player.y = spawnY ?? 300;
    player.targetX = null;
    player.targetY = null;
    player.targetAction = null;
    fxState.explosion = null;
    fxState.mandrake = null;
    fxState.fallingBook = null;
    fxState.bubble = null;
    fxState.ratPanicTimer = 0;
    fxState.npcScoldTimer = 0;
    persistSave();
    updateHud();
  }

  function updateHud() {
    const room = getRoom(saveState.roomId);
    document.getElementById('hud-room-name').textContent = room.name;
    document.getElementById('hud-progress').textContent = `${saveState.solvedNums.length} / 34 испытаний`;
    document.getElementById('bag-count').textContent = String(saveState.solvedNums.length);

    const tipEl = document.getElementById('room-objective-tip');
    if (room.id === 'lab') {
      tipEl.textContent = saveState.stoneCreated
        ? '🏆 Философский камень синтезирован! Подойди к столу, чтобы снова увидеть диплом.'
        : 'Подойди к Алхимическому столу в центре, чтобы собрать установку и синтезировать камень!';
    } else {
      const tasks = getTasksForRoom(room.id);
      const done = tasks.filter((t) => isSolved(t.num)).length;
      tipEl.textContent = done === tasks.length
        ? `✅ В этой комнате все испытания (${done}/${tasks.length}) пройдены! Переходи через дверь или Карту.`
        : `Подойди к ${room.npcName}: пройдено ${done} из ${tasks.length} испытаний.`;
    }
  }

  function drawTorch(x, y, t) {
    const flicker = Math.sin(t * 9 + x) * 2;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 42 + flicker);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    g.addColorStop(0.5, 'rgba(234, 88, 12, 0.18)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 3, y, 6, 12);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(x, y - 2, 5 + flicker * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, y - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStainedWindow(x, y, glowColor) {
    // Arched stained-glass window on top wall + light beam on floor
    ctx.save();
    const beam = ctx.createLinearGradient(x, y + 28, x, y + 145);
    beam.addColorStop(0, glowColor);
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 32);
    ctx.lineTo(x + 18, y + 32);
    ctx.lineTo(x + 42, y + 145);
    ctx.lineTo(x - 42, y + 145);
    ctx.closePath();
    ctx.fill();

    // Window frame
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y + 14, 16, Math.PI, 0);
    ctx.lineTo(x + 16, y + 34);
    ctx.lineTo(x - 16, y + 34);
    ctx.closePath();
    ctx.fill();

    // Colored glass panes
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(x, y + 14, 13, Math.PI, 0);
    ctx.lineTo(x + 13, y + 32);
    ctx.lineTo(x - 13, y + 32);
    ctx.closePath();
    ctx.fill();

    // Mullions
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x, y + 33);
    ctx.moveTo(x - 14, y + 18);
    ctx.lineTo(x + 14, y + 18);
    ctx.stroke();
    ctx.restore();
  }

  function drawBanner(x, y, color) {
    ctx.save();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 12, y, 24, 4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 4);
    ctx.lineTo(x + 10, y + 4);
    ctx.lineTo(x + 10, y + 32);
    ctx.lineTo(x, y + 40);
    ctx.lineTo(x - 10, y + 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(x, y + 18, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPotionTable(x, y, potionColors) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 3, y + 32, 64, 6);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x, y, 64, 32);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 64, 32);
    // Glowing flasks
    potionColors.forEach((col, i) => {
      const fx = x + 14 + i * 18;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, y + 16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(fx - 2, y + 7, 4, 4);
    });
    ctx.restore();
  }

  function drawMandrakePot(x, y, t, isPulled) {
    ctx.save();
    ctx.translate(x, y);
    const wiggle = isPulled ? Math.sin(t * 36) * 3.5 : Math.sin(t * 4.5 + x) * 1.6;
    const liftY = isPulled ? -24 + Math.sin(t * 28) * 3 : 0;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Terracotta 2.5D pot
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(12, 2);
    ctx.lineTo(9, 17);
    ctx.lineTo(-9, 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(-14, -2, 28, 5);

    // Screaming soundwave rings when pulled!
    if (isPulled) {
      for (let r = 0; r < 3; r++) {
        const rad = 14 + ((t * 55 + r * 14) % 42);
        const alpha = Math.max(0, 1 - rad / 56);
        ctx.strokeStyle = `rgba(248, 113, 113, ${alpha * 0.85})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -10 + liftY, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Flailing root legs & arms
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, -4 + liftY);
      ctx.lineTo(-14, -10 + liftY + wiggle);
      ctx.moveTo(7, -4 + liftY);
      ctx.lineTo(14, -10 + liftY - wiggle);
      ctx.moveTo(-4, 2 + liftY);
      ctx.lineTo(-7, 10 + liftY - wiggle * 0.5);
      ctx.moveTo(4, 2 + liftY);
      ctx.lineTo(7, 10 + liftY + wiggle * 0.5);
      ctx.stroke();
    }

    // Plump mandrake root body
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(wiggle * 0.4, -7 + liftY, 8.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes & mouth (wide screaming mouth when pulled!)
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-3.8 + wiggle * 0.4, -10 + liftY, 2.2, 2.4);
    ctx.fillRect(1.6 + wiggle * 0.4, -10 + liftY, 2.2, 2.4);
    ctx.beginPath();
    ctx.arc(wiggle * 0.4, -4 + liftY, isPulled ? 3.8 : 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (isPulled) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(wiggle * 0.4, -3.5 + liftY, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Leafy sprout crown
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(-5 + wiggle, -18 + liftY, 5.5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5 + wiggle, -18 + liftY, 5.5, 3, 0.5, 0, Math.PI * 2);
    ctx.ellipse(wiggle, -21 + liftY, 3.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawElementsTapestry(x, y) {
    ctx.save();
    // Framed Alchemical Periodic Chart on the back wall of Hall
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x - 32, y, 64, 42);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x - 28, y + 4, 56, 34);
    const cols = ['#ef4444', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        if (r === 0 && c > 0 && c < 6) continue;
        ctx.fillStyle = cols[(r + c) % cols.length];
        ctx.fillRect(x - 24 + c * 7, y + 8 + r * 7, 5.5, 5.5);
      }
    }
    ctx.restore();
  }

  function drawTestTubeBench(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(-34, 18, 68, 8);
    // Wooden lab table
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-34, -4, 68, 24);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.strokeRect(-34, -4, 68, 24);
    // Test tube rack
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-26, -12, 38, 4);
    ctx.fillRect(-26, -2, 38, 4);
    const tubes = ['#ef4444', '#38bdf8', '#22c55e', '#facc15', '#c084fc'];
    tubes.forEach((col, i) => {
      const tx = -21 + i * 7.5;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.fillRect(tx, -21, 4.5, 20);
      ctx.fillStyle = col;
      ctx.fillRect(tx + 0.6, -11, 3.3, 9.5);
    });
    // Bubbling Erlenmeyer flask
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(19, -12);
    ctx.lineTo(27, 4);
    ctx.lineTo(11, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(17, -18, 4, 7);
    // Rising bubble
    const by = -19 - ((t * 16) % 14);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.beginPath();
    ctx.arc(19 + Math.sin(t * 4) * 2, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Subtle clickable sparkle
    const glow = 0.45 + 0.45 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
    ctx.beginPath();
    ctx.arc(-6, -26, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAlembicStand(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(-30, 18, 60, 8);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-30, -4, 60, 24);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.strokeRect(-30, -4, 60, 24);
    // Brass tripod & glowing retort alembic
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, 4); ctx.lineTo(-10, -10); ctx.lineTo(-6, 4);
    ctx.stroke();
    // Spirit flame underneath
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(-10, 0, 3.2 + Math.sin(t * 11) * 0.7, 0, Math.PI * 2);
    ctx.fill();
    // Round distillation bulb + curved neck
    ctx.fillStyle = 'rgba(167, 139, 250, 0.85)';
    ctx.beginPath();
    ctx.arc(-10, -15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-3, -18);
    ctx.quadraticCurveTo(10, -24, 15, -4);
    ctx.stroke();
    // Receiving beaker
    ctx.fillStyle = '#34d399';
    ctx.fillRect(10, -4, 11, 9);
    ctx.restore();
  }

  function drawSnake(x, y, t, flip) {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    // Coiled slithering green dungeon snake
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const px = -16 + i * 2;
      const py = Math.sin(t * 4.5 + i * 0.55) * 4.2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // Lighter scale stripe
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Head
    const hy = Math.sin(t * 4.5 + 9.9) * 4.2;
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.ellipse(22, hy, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bright yellow eye
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, hy - 2, 2, 2);
    // Flickering red forked tongue
    if (Math.sin(t * 6) > 0.25) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(27, hy);
      ctx.lineTo(32, hy);
      ctx.lineTo(34, hy - 2);
      ctx.moveTo(32, hy);
      ctx.lineTo(34, hy + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMouse(x, y, dir, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wiggling pink tail
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.quadraticCurveTo(-14, Math.sin(t * 14) * 3.5, -18, 0);
    ctx.stroke();
    // Grey furry body
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little pink ears
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.arc(5, -4.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(5, -4.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Tiny eye & pink nose
    ctx.fillStyle = '#111827';
    ctx.fillRect(6, -1.5, 1.6, 1.6);
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(9, 0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCandelabra(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const fl = Math.sin(t * 10 + x) * 1.1;
    // Soft golden candle glow
    const g = ctx.createRadialGradient(0, -14, 2, 0, -14, 34);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.38)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -14, 34, 0, Math.PI * 2); ctx.fill();
    // Brass stand
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-7, 14, 14, 3.5);
    ctx.fillRect(-2, -10, 4, 24);
    ctx.fillRect(-12, -8, 24, 3);
    // 3 wax candles + flames
    [-10, 0, 10].forEach((cx, i) => {
      const ch = i === 1 ? 10 : 7;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 2, -8 - ch, 4, ch);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(cx, -10 - ch, 2.4 + fl * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(cx, -10.5 - ch, 1.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawScriptoriumDesk(x, y, t, withQuill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(-30, 18, 60, 8);
    // Carved mahogany lectern/desk
    ctx.fillStyle = '#4c1d3d';
    ctx.fillRect(-30, -6, 60, 26);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-30, -6, 60, 26);
    // Open illuminated manuscript
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-16, -3, 15, 16);
    ctx.fillRect(1, -3, 15, 16);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-13, 1, 9, 1.5);
    ctx.fillRect(-13, 5, 9, 1.5);
    ctx.fillRect(4, 1, 9, 1.5);
    ctx.fillRect(4, 5, 9, 1.5);

    if (withQuill) {
      // Magical levitating golden quill writing by itself!
      const qx = 8 + Math.sin(t * 4) * 4;
      const qy = -6 + Math.cos(t * 5) * 3;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(qx, qy);
      ctx.quadraticCurveTo(qx + 8, qy - 14, qx + 15, qy - 18);
      ctx.stroke();
    } else {
      // Hourglass with golden sand + wax seal scroll
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(19, -12, 8, 2);
      ctx.fillRect(19, 2, 8, 2);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(20, -10); ctx.lineTo(26, 2);
      ctx.moveTo(26, -10); ctx.lineTo(20, 2);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(-21, 6, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBookcase25D(x, y, w, h) {
    ctx.save();
    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(x + 4, y + h - 4, w + 4, 8);
    // 3D top face
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6, y - 7);
    ctx.lineTo(x + w + 6, y - 7);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();
    // Front wooden frame
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    // 3 shelves packed with colorful books
    const bookCols = ['#dc2626', '#0f766e', '#2563eb', '#d97706', '#7c3aed', '#059669'];
    const rows = 3;
    const shelfH = (h - 8) / rows;
    for (let r = 0; r < rows; r++) {
      const sy = y + 4 + r * shelfH;
      ctx.fillStyle = '#291002';
      ctx.fillRect(x + 4, sy, w - 8, shelfH - 3);
      let bx = x + 6;
      let idx = r * 3;
      while (bx < x + w - 11) {
        const bw = 6 + ((idx * 3) % 4);
        ctx.fillStyle = bookCols[idx % bookCols.length];
        ctx.fillRect(bx, sy + 2, bw, shelfH - 5);
        bx += bw + 1.5;
        idx++;
      }
    }
    ctx.restore();
  }

  function drawRoomScene(room, t) {
    // ===== 2.5D PERSPECTIVE CASTLE ROOM =====
    // Back wall (y: 0..92), Perspective trapezoid floor (y: 92..396)
    const backY = 92;
    const frontY = 396;
    const backL = 88, backR = 552;
    const frontL = 18, frontR = 622;

    // 1. Back wall masonry
    ctx.fillStyle = room.wallColor;
    ctx.fillRect(0, 0, 640, 420);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (let wy = 0; wy < backY; wy += 16) {
      ctx.beginPath(); ctx.moveTo(backL, wy); ctx.lineTo(backR, wy); ctx.stroke();
      for (let wx = backL + (wy % 32 === 0 ? 0 : 18); wx < backR; wx += 36) {
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy + 16); ctx.stroke();
      }
    }

    // 2. Angled 2.5D left & right side walls
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(backL, 0); ctx.lineTo(backL, backY); ctx.lineTo(frontL, frontY); ctx.lineTo(0, 420);
    ctx.closePath(); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(640, 0); ctx.lineTo(backR, 0); ctx.lineTo(backR, backY); ctx.lineTo(frontR, frontY); ctx.lineTo(640, 420);
    ctx.closePath(); ctx.fill();

    // 3. Perspective trapezoidal floor
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(backL, backY);
    ctx.lineTo(backR, backY);
    ctx.lineTo(frontR, frontY);
    ctx.lineTo(frontL, frontY);
    ctx.closePath();
    ctx.fillStyle = room.floorColor;
    ctx.fill();
    ctx.clip();

    // Perspective stone tiles (horizontal bands + converging verticals)
    const rows = 9;
    const cols = 12;
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows;
      const t1 = (r + 1) / rows;
      const y0 = backY + (frontY - backY) * t0;
      const y1 = backY + (frontY - backY) * t1;
      const xl0 = backL + (frontL - backL) * t0;
      const xr0 = backR + (frontR - backR) * t0;
      const xl1 = backL + (frontL - backL) * t1;
      const xr1 = backR + (frontR - backR) * t1;

      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) continue;
        const f0 = c / cols;
        const f1 = (c + 1) / cols;
        ctx.fillStyle = room.tileAlt;
        ctx.beginPath();
        ctx.moveTo(xl0 + (xr0 - xl0) * f0, y0);
        ctx.lineTo(xl0 + (xr0 - xl0) * f1, y0);
        ctx.lineTo(xl1 + (xr1 - xl1) * f1, y1);
        ctx.lineTo(xl1 + (xr1 - xl1) * f0, y1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Subtle wall shadow along the back floor edge for 2.5D depth
    const wallShadow = ctx.createLinearGradient(0, backY, 0, backY + 34);
    wallShadow.addColorStop(0, 'rgba(0,0,0,0.45)');
    wallShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wallShadow;
    ctx.fillRect(0, backY, 640, 34);
    ctx.restore();

    // Golden stone baseboard trim along the 2.5D room edges
    ctx.strokeStyle = '#856026';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(frontL, frontY);
    ctx.lineTo(backL, backY);
    ctx.lineTo(backR, backY);
    ctx.lineTo(frontR, frontY);
    ctx.stroke();

    // Stained-glass windows on back wall casting volumetric light onto 2.5D floor
    const winGlow = room.id === 'hall' ? 'rgba(56, 189, 248, 0.22)'
      : room.id === 'greenhouse' ? 'rgba(52, 211, 153, 0.25)'
      : room.id === 'tower' ? 'rgba(167, 139, 250, 0.24)'
      : room.id === 'library' ? 'rgba(251, 191, 36, 0.22)'
      : room.id === 'scriptorium' ? 'rgba(251, 113, 133, 0.22)'
      : room.id === 'lab' ? 'rgba(250, 204, 21, 0.26)'
      : 'rgba(251, 146, 60, 0.16)';
    drawStainedWindow(185, 22, winGlow);
    drawStainedWindow(455, 22, winGlow);

    // Perspective center rug
    ctx.fillStyle = 'rgba(234, 179, 8, 0.12)';
    ctx.beginPath();
    ctx.moveTo(222, 145); ctx.lineTo(418, 145); ctx.lineTo(444, 295); ctx.lineTo(196, 295);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = room.accentColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Room-specific 2.5D props
    if (room.id === 'hall') {
      drawBanner(125, 22, '#b91c1c');
      drawBanner(240, 22, '#047857');
      drawBanner(400, 22, '#1d4ed8');
      drawBanner(515, 22, '#d97706');
      drawElementsTapestry(320, 4);
      // Chemical apparatus: interactive test-tube rack bench (left) & alembic distillation stand (right)
      drawTestTubeBench(148, 220, t);
      drawAlembicStand(492, 220, t);
      drawPotionTable(78, 304, ['#38bdf8', '#facc15', '#34d399']);
      drawPotionTable(498, 304, ['#f43f5e', '#a78bfa', '#38bdf8']);
    } else if (room.id === 'library') {
      // Tall 2.5D bookcases along the back wall and sides!
      drawBookcase25D(96, 48, 72, 64);
      drawBookcase25D(208, 48, 72, 64);
      drawBookcase25D(360, 48, 72, 64);
      drawBookcase25D(472, 48, 72, 64);
      drawBookcase25D(58, 282, 74, 62);
      drawBookcase25D(508, 282, 74, 62);
    } else if (room.id === 'scriptorium') {
      // Glowing crimson arcane rune circle on floor
      ctx.save();
      ctx.translate(320, 232);
      ctx.scale(1, 0.62);
      ctx.rotate(-t * 0.22);
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      drawBookcase25D(96, 48, 72, 64);
      drawBookcase25D(472, 48, 72, 64);
      drawCandelabra(192, 128, t);
      drawCandelabra(448, 128, t + 1.2);
      drawScriptoriumDesk(136, 220, t, true);
      drawScriptoriumDesk(504, 220, t, false);
      drawPotionTable(76, 304, ['#fb7185', '#c084fc', '#fbbf24']);
      drawPotionTable(500, 304, ['#fbbf24', '#f97316', '#fb7185']);
    } else if (room.id === 'greenhouse') {
      // 4 faculty banners in the Greenhouse too!
      drawBanner(125, 22, '#b91c1c');
      drawBanner(240, 22, '#047857');
      drawBanner(400, 22, '#1d4ed8');
      drawBanner(515, 22, '#d97706');

      // 2.5D flower beds with blooming magical flowers
      const beds = [{ x: 86, y: 112 }, { x: 454, y: 112 }];
      const flowerCols = ['#f472b6', '#facc15', '#38bdf8', '#c084fc'];
      beds.forEach((b, bi) => {
        ctx.fillStyle = '#3f2e1e';
        ctx.fillRect(b.x, b.y + 10, 100, 34);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(b.x + 4, b.y + 6, 92, 26);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x + 4, b.y + 6, 92, 26);
        for (let i = 0; i < 4; i++) {
          const fx = b.x + 16 + i * 22;
          const fy = b.y + 18 + (i % 2) * 5;
          ctx.fillStyle = '#22c55e';
          ctx.beginPath(); ctx.arc(fx, fy + 4, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = flowerCols[(i + bi) % flowerCols.length];
          ctx.beginPath(); ctx.arc(fx, fy - 1, 4.5 + Math.sin(t * 2.5 + i) * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(fx, fy - 1, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Interactive potted Mandrakes!
      const pulledIdx = fxState.mandrake && fxState.mandrake.timer > 0 ? fxState.mandrake.idx : -1;
      drawMandrakePot(115, 326, t, pulledIdx === 0);
      drawMandrakePot(525, 326, t + 1.5, pulledIdx === 1);
    } else if (room.id === 'dungeon') {
      [122, 518].forEach((cx, idx) => {
        ctx.fillStyle = '#1f2937';
        ctx.beginPath(); ctx.arc(cx, 128, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath(); ctx.arc(cx, 124, 13 + Math.sin(t * 5 + idx) * 1.5, 0, Math.PI * 2); ctx.fill();
        const by = 118 - ((t * 18 + idx * 14) % 26);
        ctx.fillStyle = 'rgba(110, 231, 183, 0.85)';
        ctx.beginPath(); ctx.arc(cx + Math.sin(t * 4 + idx) * 5, by, 3, 0, Math.PI * 2); ctx.fill();
      });
      // Slithering green dungeon snakes!
      drawSnake(138, 224, t, false);
      drawSnake(502, 236, t + 1.1, true);
      // Scurrying rats/mice across the stone floor!
      getDungeonMice(t).forEach((m) => drawMouse(m.x, m.y, m.dir, t));

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(92, 348); ctx.lineTo(104, 316); ctx.lineTo(116, 348); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(524, 348); ctx.lineTo(536, 314); ctx.lineTo(548, 348); ctx.fill();
    } else if (room.id === 'tower') {
      ctx.save();
      ctx.translate(320, 220);
      ctx.scale(1, 0.65); // Perspective ellipse!
      ctx.rotate(t * 0.28);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      for (let i = 0; i < 12; i++) {
        const sx = 95 + ((i * 53) % 450);
        const sy = 110 + ((i * 71) % 240);
        const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, 2.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (room.id === 'lab') {
      drawElementsTapestry(320, 4);
      drawCandelabra(192, 122, t);
      drawCandelabra(448, 122, t + 1.1);
      // Rich master laboratory chemical apparatus around the room
      drawTestTubeBench(145, 218, t);
      drawAlembicStand(495, 218, t);

      ctx.save();
      ctx.translate(320, 184);
      ctx.scale(1, 0.65);
      ctx.rotate(t * 0.4);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#3f2e1e';
      ctx.fillRect(260, 150, 120, 58);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(260, 150, 120, 58);
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(saveState.stoneCreated ? '🔴✨' : '⚗️', 320, 188);

      // Bubbling golden & ruby flasks on the master bench sides
      [274, 366].forEach((fx, idx) => {
        ctx.fillStyle = idx === 0 ? '#ef4444' : '#38bdf8';
        ctx.beginPath(); ctx.arc(fx, 180, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(fx - 2, 169, 4, 5);
        const by = 166 - ((t * 16 + idx * 9) % 14);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.beginPath(); ctx.arc(fx + Math.sin(t * 4 + idx) * 2, by, 2.2, 0, Math.PI * 2); ctx.fill();
      });

      drawPotionTable(78, 304, ['#facc15', '#ef4444', '#38bdf8']);
      drawPotionTable(498, 304, ['#a78bfa', '#34d399', '#facc15']);
    }

    // 4 Corner Torches
    drawTorch(88, 72, t);
    drawTorch(552, 72, t);
    drawTorch(48, 366, t);
    drawTorch(592, 366, t);

    // Floating magical dust motes
    for (let i = 0; i < 16; i++) {
      const mx = 65 + ((i * 47 + t * (8 + (i % 4) * 2)) % 510);
      const my = 96 + ((i * 61 + Math.sin(t * 1.6 + i) * 18) % 270);
      const alpha = 0.2 + 0.48 * Math.abs(Math.sin(t * 2.2 + i * 1.3));
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Doors
    room.doors.forEach((door) => {
      const locked = door.lockedByKey && !hasLabKey();
      ctx.save();
      ctx.fillStyle = locked ? '#451a03' : '#78350f';
      ctx.strokeStyle = locked ? '#ef4444' : '#fbbf24';
      ctx.lineWidth = 2.5;

      const dw = door.side === 'top' || door.side === 'bottom' ? 66 : 36;
      const dh = door.side === 'top' || door.side === 'bottom' ? 38 : 66;
      ctx.fillRect(door.x, door.y, dw, dh);
      ctx.strokeRect(door.x, door.y, dw, dh);

      // Label pill (clamped inside canvas so wide names never clip)
      ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      const text = (locked ? '🔒 ' : '🚪 ') + door.label;
      const tw = ctx.measureText(text).width + 12;
      const rawLx = door.x + dw / 2;
      const lx = Math.max(tw / 2 + 8, Math.min(640 - tw / 2 - 8, rawLx));
      const ly = door.side === 'top' ? door.y + dh + 14 : door.side === 'bottom' ? door.y - 6 : door.y - 6;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fillRect(lx - tw / 2, ly - 11, tw, 15);
      ctx.fillStyle = locked ? '#fca5a5' : '#fef3c7';
      ctx.fillText(text, lx, ly);
      ctx.restore();
    });

    // NPC in room center-top (except Lab which has the pedestal)
    const npcX = 320, npcY = 168;
    if (room.id !== 'lab') {
      const panicJump = (room.id === 'dungeon' && fxState.ratPanicTimer > 0)
        ? -Math.abs(Math.sin(t * 22)) * 18
        : 0;
      const scoldShake = ((room.id === 'library' && fxState.npcScoldTimer > 0) || (room.id === 'dungeon' && fxState.ratPanicTimer > 0))
        ? Math.sin(t * 32) * 3.5
        : 0;
      drawWizard(ctx, npcX + scoldShake, npcY + panicJump, 1.35, { robeColor: room.npcColor }, t * 2, true);

      // Quest indicator above NPC
      const tasks = getTasksForRoom(room.id);
      const remaining = tasks.filter((x) => !isSolved(x.num)).length;
      const floatY = Math.sin(t * 4) * 3;
      ctx.save();
      ctx.fillStyle = remaining > 0 ? '#facc15' : '#10b981';
      ctx.beginPath();
      ctx.arc(npcX, npcY - 56 + floatY + panicJump, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(remaining > 0 ? '!' : '✓', npcX, npcY - 51 + floatY + panicJump);
      ctx.restore();

      // NPC Nameplate
      ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      const nw = ctx.measureText(room.npcName).width + 14;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(npcX - nw / 2, npcY + 24, nw, 18);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(room.npcName, npcX, npcY + 37);
    }

    // Tap ripple
    if (ripple && ripple.alpha > 0) {
      ctx.strokeStyle = `rgba(250, 204, 21, ${ripple.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, ripple.r, 0, Math.PI * 2);
      ctx.stroke();
      ripple.r += 1.4;
      ripple.alpha -= 0.04;
    }

    // Draw Player with 2.5D depth scaling (smaller toward back wall, larger toward foreground!)
    const depthScale = 0.96 + Math.max(0, Math.min(1, (player.y - 105) / 260)) * 0.46;
    drawWizard(ctx, player.x, player.y, depthScale, saveState.character, player.walkFrame, false);

    // ===== VISUAL FX OVERLAYS FOR EASTER EGGS =====
    // 1. Test-tube explosion cloud in Hall
    if (fxState.explosion && fxState.explosion.timer > 0) {
      const ex = fxState.explosion;
      const p = 1 - ex.timer / 1.1;
      ctx.save();
      // Expanding orange/smoke puffs
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + p * 1.4;
        const dist = p * 36;
        const rad = Math.max(4, (1 - p * 0.65) * 26);
        ctx.fillStyle = p < 0.25
          ? `rgba(251, 146, 60, ${0.9 - p * 2})`
          : `rgba(55, 65, 81, ${Math.max(0, 0.82 - p * 0.8)})`;
        ctx.beginPath();
        ctx.arc(ex.x + Math.cos(ang) * dist, ex.y + Math.sin(ang) * dist - p * 16, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Falling book in Library
    if (room.id === 'library' && fxState.fallingBook && fxState.fallingBook.timer > 0) {
      const fb = fxState.fallingBook;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      if (fb.y < fb.targetY) {
        ctx.rotate(fb.timer * 8);
        ctx.fillStyle = fb.color;
        ctx.fillRect(-9, -6, 18, 12);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-7, -4, 14, 8);
      } else {
        // Open heavy book sprawled on the floor!
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(0, 5, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fb.color;
        ctx.fillRect(-14, -4, 28, 10);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-12, -5, 11, 9);
        ctx.fillRect(1, -5, 11, 9);
      }
      ctx.restore();
    }

    // 3. Floating comic speech / action bubble
    if (fxState.bubble && fxState.bubble.timer > 0) {
      const b = fxState.bubble;
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
      const tw = Math.min(480, ctx.measureText(b.text).width + 24);
      const bx = Math.max(tw / 2 + 12, Math.min(640 - tw / 2 - 12, b.x));
      const by = Math.max(36, Math.min(360, b.y));
      ctx.fillStyle = b.bg;
      ctx.strokeStyle = b.border;
      ctx.lineWidth = 2.5;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(bx - tw / 2, by - 20, tw, 28, 10);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(bx - tw / 2, by - 20, tw, 28);
        ctx.strokeRect(bx - tw / 2, by - 20, tw, 28);
      }
      ctx.fillStyle = '#1c1917';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, bx, by - 2);
      ctx.restore();
    }
  }

  // ==================== INTERACTIVE EASTER EGGS ====================
  function triggerTestTubeBoom() {
    SoundFX.explosion();
    fxState.sootTimer = 18;
    fxState.explosion = { x: 148, y: 205, timer: 1.1 };
    const verb = saveState.character.gender === 'female' ? 'Смешала' : 'Смешал';
    showCanvasBubble(230, 180, `БУМ!! ${verb} не те пробирки — лицо всё в копоти!`, '#fef2f2', '#dc2626', 4.2);
  }

  function triggerMandrakePull(idx, mx, my) {
    SoundFX.mandrakeScream();
    fxState.mandrake = { idx, x: mx, y: my, timer: 2.6 };
    showCanvasBubble(mx, my - 58, 'ИИИИИ-АААА!! Заткни уши — мандрагора орёт!!', '#fef3c7', '#d97706', 3.4);
  }

  function triggerDungeonMouse(mx, my) {
    SoundFX.magisterScream();
    fxState.ratPanicTimer = 2.8;
    fxState.caughtMouse = { x: mx, y: my, timer: 1.8 };
    showCanvasBubble(320, 102, 'Мастер Феррум: «АААА!! Убери эту мышь от моих котлов!!»', '#fff7ed', '#ea580c', 3.8);
  }

  function triggerLibraryBookDrop(bx, by) {
    SoundFX.bookDrop();
    fxState.npcScoldTimer = 2.8;
    const cols = ['#dc2626', '#2563eb', '#059669', '#7c3aed'];
    fxState.fallingBook = {
      x: bx,
      y: by,
      vy: 1.6,
      targetY: Math.min(345, by + 56),
      timer: 4.0,
      color: cols[Math.floor(Math.random() * cols.length)]
    };
    showCanvasBubble(320, 102, 'Аурелия: «ТИШИНА В БИБЛИОТЕКЕ! Не роняй древние фолианты!!»', '#fefce8', '#b45309', 4.0);
  }

  const LIBRARY_SHELVES = [
    { x: 96, y: 48, w: 72, h: 64 },
    { x: 208, y: 48, w: 72, h: 64 },
    { x: 360, y: 48, w: 72, h: 64 },
    { x: 472, y: 48, w: 72, h: 64 },
    { x: 58, y: 282, w: 74, h: 62 },
    { x: 508, y: 282, w: 74, h: 62 }
  ];

  function updatePhysics() {
    const dt = 0.016;
    if (fxState.sootTimer > 0) fxState.sootTimer = Math.max(0, fxState.sootTimer - dt);
    if (fxState.ratPanicTimer > 0) fxState.ratPanicTimer = Math.max(0, fxState.ratPanicTimer - dt);
    if (fxState.npcScoldTimer > 0) fxState.npcScoldTimer = Math.max(0, fxState.npcScoldTimer - dt);
    if (fxState.explosion && fxState.explosion.timer > 0) fxState.explosion.timer -= dt;
    if (fxState.mandrake && fxState.mandrake.timer > 0) fxState.mandrake.timer -= dt;
    if (fxState.caughtMouse && fxState.caughtMouse.timer > 0) fxState.caughtMouse.timer -= dt;
    if (fxState.bubble && fxState.bubble.timer > 0) fxState.bubble.timer -= dt;
    if (fxState.fallingBook && fxState.fallingBook.timer > 0) {
      fxState.fallingBook.timer -= dt;
      if (fxState.fallingBook.y < fxState.fallingBook.targetY) {
        fxState.fallingBook.vy += 0.45;
        fxState.fallingBook.y = Math.min(fxState.fallingBook.targetY, fxState.fallingBook.y + fxState.fallingBook.vy);
      }
    }

    const speed = 3.1;
    let dx = 0, dy = 0;

    if (player.targetX !== null && player.targetY !== null) {
      const tx = player.targetX - player.x;
      const ty = player.targetY - player.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 5) {
        dx = (tx / dist) * speed;
        dy = (ty / dist) * speed;
      } else {
        player.targetX = null;
        player.targetY = null;
        if (player.targetAction) {
          const act = player.targetAction;
          player.targetAction = null;
          act();
        }
      }
    }

    if (dx !== 0 || dy !== 0) {
      player.x = Math.max(72, Math.min(568, player.x + dx));
      player.y = Math.max(106, Math.min(362, player.y + dy));
      player.walkFrame += 0.28;
      stepCooldown -= 1;
      if (stepCooldown <= 0) {
        SoundFX.step();
        stepCooldown = 14;
      }
    } else {
      stepCooldown = 0;
    }

    // Detect nearby NPC, Door, or Interactive Easter Egg prop
    const room = getRoom(saveState.roomId);
    nearbyTarget = null;

    if (Math.hypot(player.x - 320, player.y - 168) < 72) {
      nearbyTarget = {
        type: room.id === 'lab' ? 'lab' : 'npc',
        label: room.id === 'lab' ? '⚗️ Подойти к установке' : `💬 Поговорить: ${room.npcName}`
      };
    } else {
      for (const door of room.doors) {
        const dw = door.side === 'top' || door.side === 'bottom' ? 66 : 36;
        const dh = door.side === 'top' || door.side === 'bottom' ? 38 : 66;
        const dcx = door.x + dw / 2;
        const dcy = door.y + dh / 2;
        if (Math.hypot(player.x - dcx, player.y - dcy) < 78) {
          const locked = door.lockedByKey && !hasLabKey();
          nearbyTarget = {
            type: 'door',
            door,
            label: locked ? '🔒 Нужен Ключ (пройди все 34 испытания)' : `🚪 Войти: ${door.label}`
          };
          break;
        }
      }
    }

    // Check nearby room-specific interactive props if no NPC/door is closer
    if (!nearbyTarget) {
      if (room.id === 'hall' && Math.hypot(player.x - 148, player.y - 220) < 68) {
        nearbyTarget = { type: 'egg', label: '🧪 Смешать две пробирки', run: triggerTestTubeBoom };
      } else if (room.id === 'greenhouse') {
        const pots = [{ idx: 0, x: 115, y: 326 }, { idx: 1, x: 525, y: 326 }];
        for (const p of pots) {
          if (Math.hypot(player.x - p.x, player.y - p.y) < 62) {
            nearbyTarget = { type: 'egg', label: '🌱 Достать мандрагору', run: () => triggerMandrakePull(p.idx, p.x, p.y) };
            break;
          }
        }
      } else if (room.id === 'dungeon') {
        for (const m of getDungeonMice(animTime)) {
          if (Math.hypot(player.x - m.x, player.y - m.y) < 58) {
            nearbyTarget = { type: 'egg', label: '🐭 Поднять мышь', run: () => triggerDungeonMouse(m.x, m.y) };
            break;
          }
        }
      } else if (room.id === 'library') {
        for (const s of LIBRARY_SHELVES) {
          const scx = s.x + s.w / 2;
          const scy = s.y + s.h / 2;
          if (Math.hypot(player.x - scx, player.y - scy) < 76) {
            nearbyTarget = { type: 'egg', label: '📚 Достать книгу из шкафа', run: () => triggerLibraryBookDrop(scx, s.y + s.h - 8) };
            break;
          }
        }
      }
    }

    if (nearbyTarget) {
      interactPromptEl.hidden = false;
      interactBtnEl.textContent = nearbyTarget.label;
    } else {
      interactPromptEl.hidden = true;
    }
  }

  function triggerInteraction() {
    if (!nearbyTarget) return;
    if (nearbyTarget.type === 'npc') {
      openNpcModal(saveState.roomId);
    } else if (nearbyTarget.type === 'lab') {
      openLabModal();
    } else if (nearbyTarget.type === 'egg') {
      nearbyTarget.run();
    } else if (nearbyTarget.type === 'door') {
      const door = nearbyTarget.door;
      if (door.lockedByKey && !hasLabKey()) {
        SoundFX.wrong();
        alert('Дверь в Главную Лабораторию заперта! Ключ откроется, когда будут пройдены все 34 испытания в комнатах замка.');
        return;
      }
      enterRoom(door.to, 320, 290);
    }
  }

  function gameLoop() {
    animTime += 0.016;
    if (!document.getElementById('screen-game').hidden && !anyModalOpen()) {
      updatePhysics();
      drawRoomScene(getRoom(saveState.roomId), animTime);
    }
    requestAnimationFrame(gameLoop);
  }

  function anyModalOpen() {
    return (
      !document.getElementById('modal-npc').hidden ||
      !document.getElementById('modal-map').hidden ||
      !document.getElementById('modal-bag').hidden ||
      !document.getElementById('modal-lab').hidden ||
      !document.getElementById('modal-reward').hidden ||
      !document.getElementById('modal-stone-finale').hidden
    );
  }

  // Click / Tap to walk & interact on Canvas
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 640;
    const y = ((e.clientY - rect.top) / rect.height) * 420;
    ripple = { x, y, r: 4, alpha: 0.9 };

    const room = getRoom(saveState.roomId);
    // Clicked NPC / Lab pedestal?
    if (Math.hypot(x - 320, y - 168) < 42) {
      player.targetX = 320;
      player.targetY = 225;
      player.targetAction = () => (room.id === 'lab' ? openLabModal() : openNpcModal(room.id));
      return;
    }

    // Clicked Door?
    for (const door of room.doors) {
      const dw = door.side === 'top' || door.side === 'bottom' ? 66 : 36;
      const dh = door.side === 'top' || door.side === 'bottom' ? 38 : 66;
      if (x >= door.x - 16 && x <= door.x + dw + 16 && y >= door.y - 16 && y <= door.y + dh + 16) {
        player.targetX = Math.max(76, Math.min(564, door.x + dw / 2));
        player.targetY = Math.max(108, Math.min(358, door.y + dh / 2));
        player.targetAction = () => {
          if (door.lockedByKey && !hasLabKey()) {
            SoundFX.wrong();
            alert('Дверь заперта! Пройдите все 34 испытания в комнатах замка, чтобы получить Ключ от Главной Лаборатории.');
          } else {
            enterRoom(door.to, 320, 290);
          }
        };
        return;
      }
    }

    // Clicked Interactive Easter Egg props?
    if (room.id === 'hall' && Math.abs(x - 148) < 42 && Math.abs(y - 216) < 32) {
      player.targetX = 188;
      player.targetY = 232;
      player.targetAction = triggerTestTubeBoom;
      return;
    }
    if (room.id === 'greenhouse') {
      const pots = [{ idx: 0, x: 115, y: 326 }, { idx: 1, x: 525, y: 326 }];
      for (const p of pots) {
        if (Math.hypot(x - p.x, y - p.y) < 32) {
          player.targetX = p.x + (p.idx === 0 ? 34 : -34);
          player.targetY = p.y;
          player.targetAction = () => triggerMandrakePull(p.idx, p.x, p.y);
          return;
        }
      }
    }
    if (room.id === 'dungeon') {
      for (const m of getDungeonMice(animTime)) {
        if (Math.hypot(x - m.x, y - m.y) < 28) {
          player.targetX = Math.max(78, Math.min(560, m.x));
          player.targetY = Math.max(115, Math.min(358, m.y));
          player.targetAction = () => triggerDungeonMouse(m.x, m.y);
          return;
        }
      }
    }
    if (room.id === 'library') {
      for (const s of LIBRARY_SHELVES) {
        if (x >= s.x - 6 && x <= s.x + s.w + 6 && y >= s.y - 8 && y <= s.y + s.h + 8) {
          const scx = s.x + s.w / 2;
          player.targetX = Math.max(82, Math.min(558, scx));
          player.targetY = Math.max(118, Math.min(340, s.y + s.h + 18));
          player.targetAction = () => triggerLibraryBookDrop(scx, s.y + s.h - 8);
          return;
        }
      }
    }

    player.targetX = Math.max(72, Math.min(568, x));
    player.targetY = Math.max(106, Math.min(362, y));
    player.targetAction = null;
  });

  // Action prompt button (mouse / touch)
  interactBtnEl.addEventListener('click', triggerInteraction);

  // ==================== NPC DIALOGUE & 34 ЕГЭ TASKS RUNNER ====================
  const modalNpc = document.getElementById('modal-npc');
  const npcTaskListEl = document.getElementById('npc-task-list');
  const npcTaskRunnerEl = document.getElementById('npc-task-runner');
  const runnerQuestionEl = document.getElementById('runner-question');
  const runnerBodyEl = document.getElementById('runner-body');
  const runnerFeedbackEl = document.getElementById('runner-feedback');
  const btnSubmitAnswerEl = document.getElementById('btn-submit-answer');

  let activeNpcRoomId = 'hall';
  let activeTask = null;
  let activeStepIndex = 0;
  let selectedMulti = new Set();
  let selectedStepChoice = null;
  let taskTriedWrong = false;

  function openNpcModal(roomId) {
    activeNpcRoomId = roomId;
    const room = getRoom(roomId);
    document.getElementById('npc-modal-name').textContent = room.npcName;
    document.getElementById('npc-modal-role').textContent = `${room.npcRole} · ${room.name}`;
    document.getElementById('npc-speech').textContent = `«${room.npcGreeting}»`;

    SoundFX.mumble();
    showNpcTaskList();
    modalNpc.hidden = false;
  }

  function showNpcTaskList() {
    activeTask = null;
    npcTaskListEl.hidden = false;
    npcTaskRunnerEl.hidden = true;
    const tasks = getTasksForRoom(activeNpcRoomId);

    npcTaskListEl.innerHTML = tasks.map((t) => {
      const done = isSolved(t.num);
      return `
        <button type="button" class="task-row-btn ${done ? 'done' : ''}" data-task-num="${t.num}">
          <div class="task-row-left">
            <span class="task-row-title">${done ? '✅' : '⭕'} Задание №${t.num}: ${escapeHtml(t.topic)}</span>
            <span class="task-row-reward">Награда: ${t.reward.icon} ${escapeHtml(t.reward.name)}</span>
          </div>
          <span style="font-weight:800; color:${done ? '#059669' : '#b45309'};">${done ? 'Решено' : 'Открыть →'}</span>
        </button>
      `;
    }).join('');

    npcTaskListEl.querySelectorAll('[data-task-num]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = ALCHEMY_TASKS.find((x) => x.num === Number(btn.dataset.taskNum));
        if (t) openTaskRunner(t);
      });
    });
  }

  function openTaskRunner(task) {
    activeTask = task;
    activeStepIndex = 0;
    selectedMulti = new Set();
    selectedStepChoice = null;
    taskTriedWrong = false;

    npcTaskListEl.hidden = true;
    npcTaskRunnerEl.hidden = false;
    runnerFeedbackEl.hidden = true;
    btnSubmitAnswerEl.hidden = false;
    btnSubmitAnswerEl.textContent = task.type === 'steps' ? '✨ Проверить шаг' : '✨ Проверить ответ';

    document.getElementById('runner-task-badge').textContent = `Испытание №${task.num} · ${task.topic}`;
    document.getElementById('runner-reward-preview').textContent = `Награда: ${task.reward.icon} ${task.reward.name}`;
    runnerQuestionEl.textContent = task.question;

    renderTaskInput();
  }

  function syncStepHint(task) {
    const hintWrap = document.getElementById('runner-hint-wrap');
    const hintBox = document.getElementById('runner-hint-box');
    const stepHint = task.type === 'steps' && task.steps[activeStepIndex] && task.steps[activeStepIndex].hint;
    const text = stepHint || task.hint || '';
    if (text) {
      hintWrap.hidden = false;
      hintBox.hidden = true;
      hintBox.textContent = text;
    } else {
      hintWrap.hidden = true;
      hintBox.hidden = true;
    }
  }

  document.getElementById('btn-show-hint').addEventListener('click', () => {
    const hintBox = document.getElementById('runner-hint-box');
    hintBox.hidden = !hintBox.hidden;
    if (!hintBox.hidden) SoundFX.mumble();
  });

  function renderTaskInput() {
    runnerBodyEl.innerHTML = '';
    const t = activeTask;
    syncStepHint(t);

    if (t.type === 'multi') {
      const list = document.createElement('div');
      list.className = 'opt-list';
      t.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-btn' + (selectedMulti.has(opt.id) ? ' selected' : '');
        btn.textContent = opt.text;
        btn.addEventListener('click', () => {
          if (selectedMulti.has(opt.id)) selectedMulti.delete(opt.id);
          else selectedMulti.add(opt.id);
          btn.classList.toggle('selected', selectedMulti.has(opt.id));
        });
        list.appendChild(btn);
      });
      runnerBodyEl.appendChild(list);
    } else if (t.type === 'match') {
      t.rows.forEach((row, idx) => {
        const div = document.createElement('div');
        div.className = 'match-row';
        div.innerHTML = `
          <label for="match-sel-${idx}">${escapeHtml(row.label)}</label>
          <select id="match-sel-${idx}">
            <option value="">— Выберите —</option>
            ${t.choices.map((c) => `<option value="${c.id}">${escapeHtml(c.text)}</option>`).join('')}
          </select>
        `;
        runnerBodyEl.appendChild(div);
      });
    } else if (t.type === 'number') {
      runnerBodyEl.innerHTML = `
        <div class="match-row" style="grid-template-columns: 1fr auto;">
          <input type="text" inputmode="decimal" id="num-answer-input" class="num-input" placeholder="Введите число..." />
          <span style="font-weight:800; padding:0 8px;">${escapeHtml(t.unit || '')}</span>
        </div>
      `;
    } else if (t.type === 'steps') {
      const step = t.steps[activeStepIndex];
      selectedStepChoice = null;
      const box = document.createElement('div');
      box.className = 'step-box';
      box.innerHTML = `<div class="step-prompt">${escapeHtml(step.prompt)}</div>`;

      if (step.kind === 'choice') {
        const list = document.createElement('div');
        list.className = 'opt-list';
        // Перемешаем варианты шага визуально? Сохраним порядок или слегка перемешаем
        step.options.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'opt-btn';
          btn.textContent = opt.text;
          btn.addEventListener('click', () => {
            list.querySelectorAll('.opt-btn').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedStepChoice = opt.id;
          });
          list.appendChild(btn);
        });
        box.appendChild(list);
      } else {
        const row = document.createElement('div');
        row.className = 'match-row';
        row.style.gridTemplateColumns = '1fr auto';
        row.innerHTML = `
          <input type="text" inputmode="decimal" id="step-num-input" class="num-input" placeholder="Введите число..." />
          <span style="font-weight:800; padding:0 8px;">${escapeHtml(step.unit || '')}</span>
        `;
        box.appendChild(row);
      }

      runnerBodyEl.appendChild(box);
    }
  }

  function showFeedback(ok, text) {
    runnerFeedbackEl.hidden = false;
    runnerFeedbackEl.className = 'runner-feedback ' + (ok ? 'ok' : 'err');
    runnerFeedbackEl.textContent = text;
    if (ok) SoundFX.correct();
    else SoundFX.wrong();
  }

  const modalReward = document.getElementById('modal-reward');

  function getRewardDescription(reward) {
    if (reward.kind === 'scroll' && REFERENCE_SCROLLS[reward.id]) {
      return `Справочный свиток «${REFERENCE_SCROLLS[reward.id].title}» добавлен в твой Рюкзак — его можно открыть в любой момент для повторения!`;
    }
    if (reward.kind === 'equip') {
      return `Алхимическое оборудование «${reward.name}» добавлено в Рюкзак! Оно понадобится при сборке установки в Главной Лаборатории.`;
    }
    if (reward.kind === 'reagent') {
      return `Ценный реактив «${reward.name}» добавлен в Рюкзак! Он пригодится для финального синтеза Философского камня.`;
    }
    return `Особый артефакт «${reward.name}» добавлен в твою коллекцию алхимика!`;
  }

  function showRewardFullscreen(task) {
    const r = task.reward;
    const kindLabels = {
      equip: 'Алхимическое оборудование',
      reagent: 'Алхимический реактив',
      scroll: 'Справочный свиток',
      key: 'Артефакт мастера'
    };
    document.getElementById('reward-big-icon').textContent = r.icon;
    document.getElementById('reward-big-title').textContent = r.name;
    document.getElementById('reward-kind-pill').textContent = kindLabels[r.kind] || 'Награда алхимика';
    document.getElementById('reward-desc-text').textContent = getRewardDescription(r);
    document.getElementById('reward-explanation').textContent = `Пояснение к испытанию: ${task.explanation}`;
    document.getElementById('reward-key-banner').hidden = !hasLabKey();
    modalReward.hidden = false;
  }

  document.getElementById('btn-reward-continue').addEventListener('click', () => {
    modalReward.hidden = true;
    showNpcTaskList();
  });

  function completeActiveTask() {
    const t = activeTask;
    if (!isSolved(t.num)) {
      saveState.solvedNums.push(t.num);
      saveState.attempts += 1;
      if (!taskTriedWrong) saveState.correctFirstTry += 1;
      persistSave();
      updateHud();
    }
    SoundFX.correct();
    btnSubmitAnswerEl.hidden = true;
    showRewardFullscreen(t);
  }

  btnSubmitAnswerEl.addEventListener('click', () => {
    const t = activeTask;
    if (!t) return;

    if (t.type === 'multi') {
      const picked = Array.from(selectedMulti).sort().join(',');
      const expected = t.answer.slice().sort().join(',');
      if (picked === expected) {
        completeActiveTask();
      } else {
        taskTriedWrong = true;
        showFeedback(false, `Не совсем так! Подумай ещё раз (нужно выбрать ${t.answer.length} верных варианта).`);
      }
    } else if (t.type === 'match') {
      let allFilled = true;
      let allOk = true;
      t.rows.forEach((row, idx) => {
        const val = document.getElementById('match-sel-' + idx).value;
        if (!val) allFilled = false;
        if (val !== row.answer) allOk = false;
      });
      if (!allFilled) {
        showFeedback(false, 'Заполните все пункты соответствия перед проверкой.');
        return;
      }
      if (allOk) {
        completeActiveTask();
      } else {
        taskTriedWrong = true;
        showFeedback(false, 'Есть ошибка в одном или нескольких пунктах. Проверьте реакции и попробуйте ещё раз!');
      }
    } else if (t.type === 'number') {
      const raw = (document.getElementById('num-answer-input').value || '').trim().replace(',', '.');
      const val = Number(raw);
      if (raw === '' || Number.isNaN(val)) {
        showFeedback(false, 'Введите число.');
        return;
      }
      if (Math.abs(val - t.answer) <= (t.tolerance || 0.05)) {
        completeActiveTask();
      } else {
        taskTriedWrong = true;
        showFeedback(false, 'Число не совпадает. Проверьте молярные массы в Свитке и пересчитайте!');
      }
    } else if (t.type === 'steps') {
      const step = t.steps[activeStepIndex];
      let stepOk = false;
      if (step.kind === 'choice') {
        if (!selectedStepChoice) {
          showFeedback(false, 'Выберите один из вариантов.');
          return;
        }
        stepOk = selectedStepChoice === step.answer;
      } else {
        const raw = (document.getElementById('step-num-input').value || '').trim().replace(',', '.');
        const val = Number(raw);
        if (raw === '' || Number.isNaN(val)) {
          showFeedback(false, 'Введите число для этого шага.');
          return;
        }
        stepOk = Math.abs(val - step.answer) <= (step.tolerance || 0.05);
      }

      if (stepOk) {
        if (activeStepIndex + 1 < t.steps.length) {
          activeStepIndex += 1;
          showFeedback(true, '✅ Шаг выполнен верно! Переходим к следующему шагу.');
          renderTaskInput();
        } else {
          completeActiveTask();
        }
      } else {
        taskTriedWrong = true;
        showFeedback(false, 'Ошибка на этом шаге — проверьте коэффициенты или расчёт и попробуйте снова!');
      }
    }
  });

  document.getElementById('btn-back-to-list').addEventListener('click', showNpcTaskList);
  document.getElementById('btn-close-npc').addEventListener('click', () => { modalNpc.hidden = true; });

  // ==================== CASTLE MAP MODAL ====================
  const modalMap = document.getElementById('modal-map');
  const mapGridEl = document.getElementById('map-grid');

  document.getElementById('btn-open-map').addEventListener('click', () => {
    mapGridEl.innerHTML = CASTLE_ROOMS.map((r) => {
      const tasks = getTasksForRoom(r.id);
      const done = tasks.filter((t) => isSolved(t.num)).length;
      const isCurrent = r.id === saveState.roomId;
      const locked = r.id === 'lab' && !hasLabKey();
      const meta = r.id === 'lab'
        ? (locked ? '🔒 Нужен Ключ (все 34 испытания)' : (saveState.stoneCreated ? '🏆 Камень синтезирован!' : '✨ Открыто для синтеза!'))
        : `${r.npcName} · Решено ${done} / ${tasks.length}`;

      return `
        <button type="button" class="map-room-card ${isCurrent ? 'current' : ''} ${locked ? 'locked' : ''}" data-go-room="${r.id}">
          <div class="map-room-name">${isCurrent ? '📍 ' : ''}${escapeHtml(r.name)}</div>
          <div class="map-room-meta">${escapeHtml(meta)}</div>
        </button>
      `;
    }).join('');

    mapGridEl.querySelectorAll('[data-go-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.goRoom;
        if (target === 'lab' && !hasLabKey()) {
          SoundFX.wrong();
          alert('Главная Лаборатория заперта! Пройдите все 34 испытания в замке, чтобы получить Ключ.');
          return;
        }
        enterRoom(target, 320, 295);
        modalMap.hidden = true;
      });
    });

    modalMap.hidden = false;
  });

  document.getElementById('btn-close-map').addEventListener('click', () => { modalMap.hidden = true; });

  // ==================== BACKPACK & SCROLLS MODAL ====================
  const modalBag = document.getElementById('modal-bag');
  const bagGridEl = document.getElementById('bag-grid');
  const scrollReaderEl = document.getElementById('scroll-reader');
  let bagFilter = 'all';

  function renderBag() {
    scrollReaderEl.hidden = true;
    const allRewards = getCollectedRewards();
    const list = bagFilter === 'all' ? allRewards : allRewards.filter((r) => r.kind === bagFilter);

    if (list.length === 0) {
      bagGridEl.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:16px; color:#5c5146;">Пока пусто — проходите испытания у магистров, чтобы получать предметы и свитки!</div>';
      return;
    }

    bagGridEl.innerHTML = list.map((r) => {
      const isScroll = r.kind === 'scroll' && REFERENCE_SCROLLS[r.id];
      return `
        <div class="bag-item ${isScroll ? 'clickable' : ''}" ${isScroll ? `data-scroll-id="${r.id}"` : ''}>
          <div class="bag-item-icon">${r.icon}</div>
          <div>${escapeHtml(r.name)}</div>
          ${isScroll ? '<div style="font-size:0.72rem; color:#0f766e; margin-top:3px;">Нажми, чтобы прочесть</div>' : ''}
        </div>
      `;
    }).join('');

    bagGridEl.querySelectorAll('[data-scroll-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const sc = REFERENCE_SCROLLS[el.dataset.scrollId];
        if (!sc) return;
        document.getElementById('scroll-reader-title').textContent = sc.title;
        document.getElementById('scroll-reader-body').textContent = sc.body;
        scrollReaderEl.hidden = false;
      });
    });
  }

  document.querySelectorAll('.bag-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      bagFilter = btn.dataset.bagTab;
      document.querySelectorAll('.bag-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderBag();
    });
  });

  document.getElementById('btn-open-bag').addEventListener('click', () => {
    renderBag();
    modalBag.hidden = false;
  });
  document.getElementById('btn-close-bag').addEventListener('click', () => { modalBag.hidden = true; });

  // ==================== GRAND LAB FINALE (ASSEMBLY & SYNTHESIS) ====================
  const modalLab = document.getElementById('modal-lab');
  const labBodyEl = document.getElementById('lab-body');

  const LAB_EQUIP_ORDER = [
    { id: 'eq-stand', icon: '🔧', name: 'Железный штатив' },
    { id: 'eq-burner', icon: '🔥', name: 'Спиртовка' },
    { id: 'eq-flask', icon: '⚗️', name: 'Колба Вюрца' },
    { id: 'eq-condenser', icon: '🧊', name: 'Холодильник Либиха' },
    { id: 'eq-crucible', icon: '🏺', name: 'Фарфоровый тигель' }
  ];

  const LAB_REAG_ORDER = [
    { id: 'reag-aqua', icon: '🧪', name: 'Царская водка' },
    { id: 'reag-gold', icon: '✨', name: 'Золотая пыль Au' },
    { id: 'reag-cinnabar', icon: '🔴', name: 'Киноварь HgS' },
    { id: 'reag-mercury', icon: '💧', name: 'Философская ртуть' },
    { id: 'reag-crystal', icon: '💎', name: 'Кристалл-затравка' }
  ];

  let labStage = 'equip'; // 'equip' -> 'reag' -> 'done'
  let labStep = 0;

  let labBubbleTimer = null;

  function playSoftBubble() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    const base = 220 + Math.random() * 210;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.05, now + 0.065);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  function startLabBubbles() {
    stopLabBubbles();
    const tick = () => {
      if (modalLab.hidden || labStage === 'done') {
        stopLabBubbles();
        return;
      }
      playSoftBubble();
      if (Math.random() < 0.45) {
        setTimeout(() => {
          if (!modalLab.hidden && labStage !== 'done') playSoftBubble();
        }, 95);
      }
      labBubbleTimer = setTimeout(tick, 310 + Math.random() * 280);
    };
    tick();
  }

  function stopLabBubbles() {
    if (labBubbleTimer) {
      clearTimeout(labBubbleTimer);
      labBubbleTimer = null;
    }
  }

  function openLabModal() {
    if (saveState.stoneCreated) {
      labStage = 'done';
    } else {
      labStage = 'equip';
      labStep = 0;
    }
    renderLabModal();
    modalLab.hidden = false;
    if (labStage !== 'done') startLabBubbles();
  }

  function renderLabModal() {
    const missingEquip = LAB_EQUIP_ORDER.filter((x) => !hasRewardId(x.id));
    const missingReag = LAB_REAG_ORDER.filter((x) => !hasRewardId(x.id));

    if (labStage === 'done') {
      const score = saveState.solvedNums.length;
      const verb = saveState.character.gender === 'female' ? 'стала' : 'стал';
      const msg = `Я ${verb} Магистром зельеварения в «Академии Алхимии» (${score}/34 испытаний) и синтезировал(а) Философский камень — он приносит удачу на ЕГЭ по химии!`;
      labBodyEl.innerHTML = `
        <div class="stone-finale">
          <div class="stone-orb">💎</div>
          <h2 style="margin:0 0 8px; color:#92400e;">Философский камень синтезирован!</h2>
          <p style="margin:0 0 8px; font-weight:700; color:#b45309;">Философский камень приносит удачу на ЕГЭ по химии!</p>
          <p style="margin:0 0 12px;">Поздравляем, <strong>${escapeHtml(saveState.character.name)}</strong>! Ты ${verb} <strong style="letter-spacing:0.04em;">МАГИСТРОМ ЗЕЛЬЕВАРЕНИЯ</strong>!</p>
          <div class="npc-speech" style="text-align:left;">
            <strong>Диплом МАГИСТРА ЗЕЛЬЕВАРЕНИЯ:</strong><br/>
            • Пройдено испытаний: <strong>${score} из 34</strong><br/>
            • Решено с первой попытки: <strong>${saveState.correctFirstTry}</strong><br/>
            • Звание: <strong style="letter-spacing:0.04em;">МАГИСТР ЗЕЛЬЕВАРЕНИЯ</strong>
          </div>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:12px;">
            <button type="button" class="btn btn-vk" id="btn-share-stone">📣 Поделиться в ВК</button>
            <button type="button" class="btn btn-parchment" id="btn-close-stone">Вернуться в замок</button>
          </div>
        </div>
      `;
      document.getElementById('btn-share-stone').addEventListener('click', async () => {
        if (isInsideVk && hasVkBridge) {
          try { await window.vkBridge.send('VKWebAppShowWallPostBox', { message: msg }); return; } catch {}
        }
        try {
          await navigator.clipboard.writeText(msg);
          alert('Текст диплома скопирован!');
        } catch {
          prompt('Скопируйте результат:', msg);
        }
      });
      document.getElementById('btn-close-stone').addEventListener('click', () => { modalLab.hidden = true; });
      return;
    }

    if (missingEquip.length > 0 || missingReag.length > 0) {
      labBodyEl.innerHTML = `
        <div class="npc-speech">
          Чтобы запустить синтез Философского камня, собери недостающие ключевые предметы у магистров замка:
        </div>
        <p style="font-weight:700; margin:8px 0 4px;">Не хватает оборудования:</p>
        <p style="margin:0 0 10px;">${missingEquip.length ? missingEquip.map((x) => `${x.icon} ${x.name}`).join(', ') : '✅ Всё оборудование собрано!'}</p>
        <p style="font-weight:700; margin:8px 0 4px;">Не хватает реактивов:</p>
        <p style="margin:0;">${missingReag.length ? missingReag.map((x) => `${x.icon} ${x.name}`).join(', ') : '✅ Все реактивы собраны!'}</p>
      `;
      return;
    }

    const currentList = labStage === 'equip' ? LAB_EQUIP_ORDER : LAB_REAG_ORDER;
    const title = labStage === 'equip'
      ? 'Этап 1 из 2: Собери алхимическую установку (выбирай приборы в верном порядке снизу вверх)'
      : 'Этап 2 из 2: Добавляй реактивы в колбу по рецепту из Манускрипта Великого Делания';

    const shuffledButtons = currentList.slice().sort((a, b) => a.name.localeCompare(b.name));

    labBodyEl.innerHTML = `
      <div class="lab-bench">
        <div style="font-weight:800; font-size:0.95rem;">${title}</div>
        <div class="lab-slots">
          ${currentList.map((item, idx) => `
            <div class="lab-slot ${idx < labStep ? 'filled' : ''}">
              ${idx < labStep ? `${item.icon}<br/>${item.name}` : `Шаг ${idx + 1}<br/>?`}
            </div>
          `).join('')}
        </div>
      </div>
      <div id="lab-hint" class="muted-small" style="margin-bottom:10px; color:#5c5146;">
        Подсказка: точный порядок указан в «Манускрипте Великого Делания» в вашем рюкзаке!
      </div>
      <div class="bag-grid" id="lab-choices">
        ${shuffledButtons.map((item) => {
          const placedIdx = currentList.findIndex((x) => x.id === item.id);
          const already = placedIdx < labStep;
          return `
            <button type="button" class="bag-item ${already ? '' : 'clickable'}" data-lab-pick="${item.id}" ${already ? 'disabled style="opacity:0.45;"' : ''}>
              <div class="bag-item-icon">${item.icon}</div>
              <div>${item.name}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;

    const modalStoneFinale = document.getElementById('modal-stone-finale');

    function showStoneFinaleFullscreen() {
      stopLabBubbles();
      const score = saveState.solvedNums.length;
      const isFem = saveState.character.gender === 'female';
      const verb = isFem ? 'Ты стала' : 'Ты стал';
      document.getElementById('stone-rank-pill').innerHTML = `${verb} <strong style="font-weight:900; letter-spacing:0.05em;">МАГИСТРОМ ЗЕЛЬЕВАРЕНИЯ!</strong>`;
      document.getElementById('stone-finale-stats').innerHTML = `
        <strong>${escapeHtml(saveState.character.name)}</strong>, поздравляем!<br/>
        • Пройдено испытаний: <strong>${score} из 34</strong><br/>
        • Решено с первой попытки: <strong>${saveState.correctFirstTry}</strong><br/>
        • Звание: <strong style="font-weight:900; letter-spacing:0.05em;">МАГИСТР ЗЕЛЬЕВАРЕНИЯ</strong>
      `;

      // Spawn celebratory falling confetti pieces
      const conf = document.getElementById('stone-confetti');
      const colors = ['#facc15', '#ef4444', '#38bdf8', '#34d399', '#c084fc', '#fb923c'];
      conf.innerHTML = Array.from({ length: 34 }).map((_, i) => {
        const left = (i * 29) % 100;
        const delay = ((i * 17) % 24) / 10;
        const dur = 2.2 + ((i * 7) % 16) / 10;
        const col = colors[i % colors.length];
        return `<span class="confetti-piece" style="left:${left}%; background:${col}; animation-delay:${delay}s; animation-duration:${dur}s;"></span>`;
      }).join('');

      modalLab.hidden = true;
      modalStoneFinale.hidden = false;
      SoundFX.brewAndCelebrate();
    }

    labBodyEl.querySelectorAll('[data-lab-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const expected = currentList[labStep];
        if (btn.dataset.labPick === expected.id) {
          if (labStage === 'equip') SoundFX.equipClick();
          else SoundFX.reagentPlop();

          labStep += 1;
          if (labStep >= currentList.length) {
            if (labStage === 'equip') {
              labStage = 'reag';
              labStep = 0;
              renderLabModal();
            } else {
              labStage = 'done';
              saveState.stoneCreated = true;
              persistSave();
              updateHud();
              showStoneFinaleFullscreen();
            }
          } else {
            renderLabModal();
          }
        } else {
          SoundFX.wrong();
          document.getElementById('lab-hint').innerHTML =
            `<strong style="color:#b91c1c;">Не тот порядок!</strong> Сначала нужен шаг ${labStep + 1} (${labStage === 'equip' ? 'проверь устойчивость установки: штатив → спиртовка → колба → холодильник → тигель' : 'сначала растворитель, затем золото, киноварь, эликсир и затравка'}).`;
        }
      });
    });
  }

  document.getElementById('btn-stone-share').addEventListener('click', async () => {
    const score = saveState.solvedNums.length;
    const verb = saveState.character.gender === 'female' ? 'стала' : 'стал';
    const msg = `Я ${verb} Магистром зельеварения в «Академии Алхимии» (${score}/34 испытаний) и синтезировал(а) Философский камень — он приносит удачу на ЕГЭ по химии!`;
    if (isInsideVk && hasVkBridge) {
      try { await window.vkBridge.send('VKWebAppShowWallPostBox', { message: msg }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(msg);
      alert('Текст поздравления скопирован!');
    } catch {
      prompt('Скопируйте результат:', msg);
    }
  });

  document.getElementById('btn-stone-close').addEventListener('click', () => {
    document.getElementById('modal-stone-finale').hidden = true;
  });

  document.getElementById('btn-close-lab').addEventListener('click', () => {
    stopLabBubbles();
    modalLab.hidden = true;
  });

  // ==================== STARTUP ====================
  const isTestLabPreview = (() => {
    try {
      if (window.location.search.includes('lab=1')) return true;
      if (sessionStorage.getItem('alchemy_test_lab') === '1') {
        sessionStorage.removeItem('alchemy_test_lab');
        return true;
      }
    } catch {}
    return false;
  })();

  if (isTestLabPreview) {
    saveState.solvedNums = ALCHEMY_TASKS.map((t) => t.num);
    saveState.stoneCreated = false;
    document.getElementById('screen-creator').hidden = true;
    document.getElementById('screen-game').hidden = false;
    enterRoom('lab', 320, 300);
    updateHud();
  } else {
    initVkAndLoad();
  }
  requestAnimationFrame(gameLoop);
})();
