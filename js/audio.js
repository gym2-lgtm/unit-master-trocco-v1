/* ==========================================================================
   js/audio.js
   トロッコアドベンチャー：単位マスター
   外部音源不要の Web Audio API サウンドエンジン
   （走行音ループ・切替音・残り3秒警告・テンキー音・ロック解除音・落下音）
   ========================================================================== */

(function (global) {
  "use strict";

  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  let ctx = null;
  let masterGain = null;
  let muted = false;

  let railRunning = false;
  let railTimerId = null;
  let railSpeed = 1.0;
  let detourMode = false;
  let beatStep = 0;
  let noiseBuffer = null;

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.7;
      masterGain.connect(ctx.destination);
      noiseBuffer = createWhiteNoiseBuffer(ctx, 1.5);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function createWhiteNoiseBuffer(audioCtx, durationSec) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.02);
    }
  }

  function isMuted() {
    return muted;
  }

  function triggerRailClack(isHeavy, isDetour) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = isDetour ? "sawtooth" : "triangle";

    const baseFreq = isDetour ? 65 + Math.random() * 45 : isHeavy ? 88 : 72;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.085);

    const peak = isDetour ? 0.24 : isHeavy ? 0.16 : 0.12;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.1);

    if (noiseBuffer) {
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = isDetour ? 1100 + Math.random() * 600 : 1650;
      filter.Q.value = 3.5;

      const nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(isDetour ? 0.14 : 0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(masterGain);
      src.start(now, Math.random() * 0.8, 0.08);
    }
  }

  function scheduleNextRailTick() {
    if (!railRunning) return;
    const isFirstOfPair = beatStep % 2 === 0;
    triggerRailClack(isFirstOfPair, detourMode);
    beatStep++;

    const speedFactor = Math.max(0.5, Math.min(2.2, railSpeed));
    let delayMs = isFirstOfPair ? 125 : 320;
    delayMs = detourMode ? 85 + Math.random() * 75 : delayMs / speedFactor;
    railTimerId = global.setTimeout(scheduleNextRailTick, delayMs);
  }

  function startRailLoop() {
    ensureContext();
    if (railRunning) return;
    railRunning = true;
    beatStep = 0;
    scheduleNextRailTick();
  }

  function stopRailLoop() {
    railRunning = false;
    if (railTimerId !== null) {
      global.clearTimeout(railTimerId);
      railTimerId = null;
    }
  }

  function setRailSpeed(speedRatio) {
    railSpeed = Number(speedRatio) || 1.0;
  }

  function setDetourRattle(active) {
    detourMode = Boolean(active);
  }

  function playSwitch() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    [0, 0.055].forEach(function (delay, idx) {
      const t = now + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(idx === 0 ? 310 : 520, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 140 : 190, t + 0.07);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  function playTickWarning(secondsLeft) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(secondsLeft <= 1 ? 1046.5 : 880, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playCorrect(combo) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const semitoneBoost = Math.min(7, Math.max(0, (Number(combo) || 1) - 1));
    const ratio = Math.pow(2, semitoneBoost / 12);
    [659.25 * ratio, 880 * ratio].forEach(function (freq, i) {
      const t = now + i * 0.095;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  function playWrong() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    [0, 0.16].forEach(function (delay) {
      const t = now + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.linearRampToValueAtTime(125, t + 0.13);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  function playLifeLost() {
    playWrong();
    playSwitch();
  }

  function playFall() {
    stopRailLoop();
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 1.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  function playClearFanfare() {
    stopRailLoop();
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    [
      { freq: 523.25, time: 0.0, dur: 0.14 },
      { freq: 659.25, time: 0.14, dur: 0.14 },
      { freq: 783.99, time: 0.28, dur: 0.14 },
      { freq: 1046.5, time: 0.44, dur: 0.55 }
    ].forEach(function (n) {
      const t = now + n.time;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + n.dur + 0.03);
    });
  }

  function playUnlock() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach(function (freq, i) {
      const t = now + i * 0.08;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  function playClick() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playKeyTap() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  global.TroccoAudio = {
    unlock: ensureContext,
    setMuted: setMuted,
    isMuted: isMuted,
    startRailLoop: startRailLoop,
    stopRailLoop: stopRailLoop,
    setRailSpeed: setRailSpeed,
    setDetourRattle: setDetourRattle,
    playSwitch: playSwitch,
    playTickWarning: playTickWarning,
    playCorrect: playCorrect,
    playWrong: playWrong,
    playLifeLost: playLifeLost,
    playFall: playFall,
    playClearFanfare: playClearFanfare,
    playUnlock: playUnlock,
    playClick: playClick,
    playKeyTap: playKeyTap
  };
})(window);
