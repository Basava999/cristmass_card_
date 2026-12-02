"use client";

import type { MusicTrackId } from "./types";

let ctx: AudioContext | null = null;
let songTimer: ReturnType<typeof setInterval> | null = null;
let currentTrack: MusicTrackId | null = null;
let step = 0;
let muted = false;
let noiseBuf: AudioBuffer | null = null;

// Voice playback & RMS lip-sync envelope
let activeAudioEl: HTMLAudioElement | null = null;
let analyser: AnalyserNode | null = null;
let analyserData: Uint8Array<ArrayBuffer> | null = null;
let ttsSpeaking = false;
let ttsStartMs = 0;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function getNoise(ac: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.25), ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

const N: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0,
  G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
};

// Original royalty-free festive melodies (inspired by public-domain folk cadences & original arpeggios)
const SCORES: Record<MusicTrackId, { stepMs: number; notes: [string | null, string | null, boolean][] }> = {
  "jingle-joy": {
    stepMs: 175,
    notes: [
      ["E5", "C3", true], [null, null, false], ["E5", null, true], [null, null, false], ["E5", "G3", true], [null, null, false], [null, null, false], [null, null, false],
      ["E5", "C3", true], [null, null, false], ["E5", null, true], [null, null, false], ["G5", "G3", true], [null, null, false], ["C5", null, false], ["D5", null, false],
      ["E5", "C3", true], [null, null, false], [null, null, true], [null, null, false], ["F5", "F3", true], [null, null, false], ["F5", null, false], [null, null, false],
      ["F5", "F3", true], [null, null, false], ["E5", "C3", true], [null, null, false], ["E5", null, true], [null, null, false], ["D5", "G3", false], ["C5", null, false],
    ],
  },
  "silent-starlight": {
    stepMs: 250,
    notes: [
      ["G4", "C3", false], ["A4", null, false], ["G4", null, false], ["E4", null, false], ["C5", "G3", false], [null, null, false], ["G4", null, false], [null, null, false],
      ["D5", "G3", false], [null, null, false], ["B4", null, false], [null, null, false], ["C5", "C3", false], [null, null, false], ["G4", null, false], [null, null, false],
    ],
  },
  "wish-magic": {
    stepMs: 205,
    notes: [
      ["G4", "C3", true], [null, null, false], ["C5", null, true], [null, null, false], ["D5", null, false], ["C5", null, true], ["B4", null, false], ["A4", "F3", false],
      ["A4", null, true], [null, null, false], ["D5", "G3", true], [null, null, false], ["E5", null, false], ["D5", null, true], ["C5", null, false], ["B4", "G3", false],
      ["G4", "E3", true], [null, null, false], ["E5", "A3", true], [null, null, false], ["F5", null, false], ["E5", null, true], ["D5", "F3", false], ["C5", "C3", false],
    ],
  },
  "fireside-cocoa": {
    stepMs: 240,
    notes: [
      ["C5", "C3", false], [null, null, false], ["E5", null, false], ["G5", "G3", false], ["E5", null, false], [null, null, false], ["A5", "F3", false], ["G5", null, false],
      ["F5", "D3", false], [null, null, false], ["D5", "G3", false], [null, null, false], ["E5", "C3", false], [null, null, false], ["C5", null, false], [null, null, false],
    ],
  },
  "golden-waltz": {
    stepMs: 215,
    notes: [
      ["G5", "C3", true], ["E5", null, false], ["C5", null, true], ["A5", "F3", false], ["F5", null, true], ["D5", null, false],
      ["B5", "G3", true], ["G5", null, false], ["D5", null, true], ["C5", "C3", false], [null, null, false], [null, null, false],
    ],
  },
};

function tone(ac: AudioContext, freq: number, when: number, gainPeak: number, dur: number, type: OscillatorType = "sine") {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gainPeak, when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(when);
  osc.stop(when + dur + 0.04);
}

function playBell(ac: AudioContext, when: number) {
  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(7600, when);
  bp.Q.setValueAtTime(3.0, when);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(0.014, when + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
  src.connect(bp);
  bp.connect(g);
  g.connect(ac.destination);
  src.start(when);
  src.stop(when + 0.15);
}

export function playSleighBellsIntro() {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime;
  [0, 0.18, 0.36, 0.56, 0.78, 1.0].forEach((offset, i) => {
    playBell(ac, now + offset);
    if (i % 2 === 0) tone(ac, 1046.5 + i * 110, now + offset, 0.025, 0.55, "sine");
  });
}

export function playSparkleChime() {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => tone(ac, f, now + i * 0.055, 0.028, 0.8));
}

export function startBackgroundMusic(track: MusicTrackId) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  if (songTimer && currentTrack === track) return;
  stopBackgroundMusic();
  currentTrack = track;
  step = 0;
  const sc = SCORES[track] || SCORES["jingle-joy"];
  const tick = () => {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const [mel, bass, bell] = sc.notes[step % sc.notes.length];
    step++;
    const t = c.currentTime + 0.02;
    if (mel && N[mel]) {
      tone(c, N[mel], t, 0.032, 0.72, "sine");
      tone(c, N[mel] * 2, t, 0.008, 0.45, "triangle");
    }
    if (bass && N[bass]) tone(c, N[bass], t, 0.022, 0.62, "triangle");
    if (bell) playBell(c, t);
  };
  tick();
  songTimer = setInterval(tick, sc.stepMs);
}

export function stopBackgroundMusic() {
  if (songTimer) {
    clearInterval(songTimer);
    songTimer = null;
  }
  currentTrack = null;
}

export function setAudioMuted(nextMuted: boolean) {
  muted = nextMuted;
  if (nextMuted) {
    stopBackgroundMusic();
    stopVoiceReading();
  }
}

export function isAudioMuted() {
  return muted;
}

export function playVoiceOrTts(opts: { voiceUrl?: string; textForTts: string; onDone?: () => void }) {
  stopVoiceReading();
  if (muted) {
    opts.onDone?.();
    return;
  }

  if (opts.voiceUrl) {
    const ac = ensureCtx();
    const audio = new Audio(opts.voiceUrl);
    audio.crossOrigin = "anonymous";
    activeAudioEl = audio;
    if (ac) {
      try {
        const src = ac.createMediaElementSource(audio);
        const an = ac.createAnalyser();
        an.fftSize = 128;
        src.connect(an);
        an.connect(ac.destination);
        analyser = an;
        analyserData = new Uint8Array(new ArrayBuffer(an.frequencyBinCount));
      } catch {
        analyser = null;
      }
    }
    audio.onended = () => {
      analyser = null;
      activeAudioEl = null;
      opts.onDone?.();
    };
    audio.onerror = () => {
      activeAudioEl = null;
      speakFallback(opts.textForTts, opts.onDone);
    };
    audio.play().catch(() => speakFallback(opts.textForTts, opts.onDone));
    return;
  }

  speakFallback(opts.textForTts, opts.onDone);
}

function speakFallback(text: string, onDone?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) {
    onDone?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text.slice(0, 400));
    utt.rate = 0.92;
    utt.pitch = 0.84; // Warm jolly Santa register
    ttsSpeaking = true;
    ttsStartMs = performance.now();
    utt.onend = () => {
      ttsSpeaking = false;
      onDone?.();
    };
    utt.onerror = () => {
      ttsSpeaking = false;
      onDone?.();
    };
    window.speechSynthesis.speak(utt);
  } catch {
    ttsSpeaking = false;
    onDone?.();
  }
}

export function stopVoiceReading() {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl = null;
  }
  analyser = null;
  ttsSpeaking = false;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

/** Returns 0..1 jaw-open value for Santa's rigged `Jaw` node during voice note or TTS playback. */
export function sampleLipSyncLevel(): number {
  if (muted) return 0;
  if (analyser && analyserData && activeAudioEl && !activeAudioEl.paused) {
    analyser.getByteTimeDomainData(analyserData);
    let sum = 0;
    for (let i = 0; i < analyserData.length; i++) {
      const v = (analyserData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / analyserData.length) * 4.5);
  }
  if (ttsSpeaking) {
    const t = (performance.now() - ttsStartMs) / 1000;
    return Math.max(0, 0.35 + 0.35 * Math.sin(t * 17) + 0.22 * Math.cos(t * 27));
  }
  return 0;
}
