// js/audio/sfx.js — 音效程序化合成（ADR-004，无音频文件）+ 震动渐进增强。
// AudioContext 懒初始化，首个用户手势 resume()（iOS/Chrome 自动播放策略，控制清单 #20）。
// 震动经 navigator.vibrate，特性检测 + try/catch；iOS Safari 无 vibrate → 静默（控制清单 #21）。
// 同类事件 150ms 内去重（控制清单 #23）。关闭时仍保留视觉反馈（控制清单 #22）。

let ctx = null;
let lastVibe = 0;
let sfxOn = true;
let vibOn = true;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// 首个用户手势调用，解锁音频。
export function unlock() { ac(); }

export function setSfx(on) { sfxOn = !!on; }
export function setVibration(on) { vibOn = !!on; }

function tone(freq, dur, type = 'sine', gain = 0.18, delay = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

export function correct() {
  if (!sfxOn) return;
  tone(660, 0.12, 'sine', 0.2);
  tone(880, 0.14, 'sine', 0.16, 0.06);
}

export function wrong() {
  if (!sfxOn) return;
  tone(220, 0.18, 'sine', 0.13);
}

export function conflict() {
  if (!sfxOn) return;
  tone(330, 0.12, 'triangle', 0.13);
  tone(294, 0.14, 'triangle', 0.11, 0.05);
}

export function hint() {
  if (!sfxOn) return;
  tone(784, 0.1, 'triangle', 0.13);
  tone(988, 0.12, 'triangle', 0.11, 0.06);
  tone(1175, 0.14, 'triangle', 0.09, 0.12);
}

export function levelClear() {
  if (!sfxOn) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.18, i * 0.1));
}

export function star() {
  if (!sfxOn) return;
  tone(1320, 0.12, 'sine', 0.14);
}

export function themeSwitch() {
  if (!sfxOn) return;
  tone(520, 0.08, 'sine', 0.1);
}

export function vibrate(pattern) {
  if (!vibOn) return;
  if (typeof navigator === 'undefined' || !navigator.vibrate) return; // iOS Safari 静默无震
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (now - lastVibe < 150) return; // 150ms 去重（控制清单 #23）
  lastVibe = now;
  try { navigator.vibrate(pattern); } catch { /* 忽略 */ }
}
