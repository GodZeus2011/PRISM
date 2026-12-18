const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

let audioCtx: AudioContext | null = null;
let muted = false;
let masterVolume = 0.8;

function getContext(): AudioContext | null {
    if (muted || masterVolume <= 0.001 || typeof window === 'undefined') return null;
    if (!audioCtx) {
        const Ctor =
        window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctor) return null;
            audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx
}

function vol(peak: number): number {
    return Math.max(0.001, peak * masterVolume);
}

export function unlockAudio(): void {
    getContext();
}

export function isAudioMuted(): boolean {
    return muted
}

export function setAudioMuted(next: boolean): void {
    muted = next;
}

export function getAudioVolume(): number {
    return masterVolume;
}

export function setAudioVolume(next: number): void {
    masterVolume = Math.max(0, Math.min(1, next));
}

export function playDetent(step = 0): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    const base = 720 + (step % 4) * 65;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.setValueAtTime(base * 0.55, now + 0.014);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.042), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
}

export function playGateTick(): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.032);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.05), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
}

export function playPlace(): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.setValueAtTime(490, now + 0.018);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.075), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.056);
}

export function playMutedKnock(): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.setValueAtTime(110, now + 0.02);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.036), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
}

export function playPop(rising = false): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(rising ? 320 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(rising ? 640 : 190, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.08), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
}

export function playPickup(): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.028);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.055), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
}

export function playReceiverChime(litIndex: number): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = PENTATONIC_HZ[Math.min(Math.max(litIndex, 0), PENTATONIC_HZ.length - 1)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.setValueAtTime(freq * 1.5, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol(0.08), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
}

export function playSolvedChord(): void {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, idx) => {
        const start = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(freq, start);
        const peak = vol(osc.type === 'square' ? 0.032 : 0.075);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0006, start + 0.42);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.45);
    });
}

