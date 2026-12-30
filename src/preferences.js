import { icon } from './icons.js';

const root = document.documentElement;
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const get = (key) => {
  try { return localStorage.getItem('tatortot-' + key); }
  catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem('tatortot-' + key, value); }
  catch { /* Preferences are optional in restricted browsing contexts. */ }
};

let motion = get('motion') || 'system';
let solid = get('solid') === 'true';
let sound = get('sound') === 'true';
let audioContext;

export const reducedMotion = () => motion === 'reduce' || (motion === 'system' && systemMotion.matches);

function updateMotion() {
  root.toggleAttribute('data-reduce', reducedMotion());
  root.toggleAttribute('data-motion-override', motion !== 'system');
  window.dispatchEvent(new Event('lab-motion'));
}

export function initDisplayPreferences() {
  root.toggleAttribute('data-solid', solid);
  systemMotion.addEventListener('change', updateMotion);
  updateMotion();
}

export function beep(effect = 'tap') {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext ||= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    if (audioContext.state !== 'running') return;
    const t = audioContext.currentTime;
    const length = effect === 'burst' ? .16 : .095;
    const frames = Math.ceil(length * audioContext.sampleRate);
    const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      const progress = i / frames;
      samples[i] = (Math.random() * 2 - 1) * Math.exp(-progress * 7);
    }
    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(effect === 'burst' ? 1480 : 2490, t);
    filter.frequency.exponentialRampToValueAtTime(effect === 'burst' ? 560 : 1300, t + length);
    const volume = audioContext.createGain();
    volume.gain.value = .13;
    noise.connect(filter).connect(volume).connect(audioContext.destination);
    noise.start(t);
  } catch { /* Rendering and interactions still work without an audio device. */ }
}

export function initPreferences() {
  const soundButton = document.querySelector('#sound-toggle');
  const motionControl = document.querySelector('#motion-setting');
  const solidControl = document.querySelector('#solid-setting');
  const syncSound = () => {
    soundButton.setAttribute('aria-pressed', String(sound));
    soundButton.innerHTML = icon(sound ? 'sound' : 'mute');
    soundButton.title = sound ? 'Sound effects on' : 'Sound effects off';
  };
  syncSound();
  soundButton.addEventListener('click', () => {
    sound = !sound;
    save('sound', String(sound));
    syncSound();
    beep();
  });
  motionControl.value = motion;
  motionControl.addEventListener('change', () => {
    motion = motionControl.value;
    save('motion', motion);
    updateMotion();
    beep();
  });
  solidControl.checked = solid;
  solidControl.addEventListener('change', () => {
    solid = solidControl.checked;
    save('solid', String(solid));
    root.toggleAttribute('data-solid', solid);
    beep();
  });
  initDisplayPreferences();
}
