export class SoundBoard {
  private ctx: AudioContext | null = null;
  enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  spin(): void {
    this.tone(420, 0.18, 'sawtooth', 0.04);
    this.tone(180, 0.22, 'triangle', 0.03);
  }

  impact(): void {
    this.noise(0.08, 0.08);
    this.tone(140, 0.09, 'square', 0.05);
  }

  palm(): void {
    this.noise(0.12, 0.06);
    this.tone(90, 0.1, 'sine', 0.04);
  }

  reveal(): void {
    this.tone(520, 0.12, 'triangle', 0.05);
    this.tone(780, 0.16, 'sine', 0.04);
  }

  click(): void {
    this.tone(640, 0.05, 'square', 0.03);
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainValue: number): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainValue;
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private noise(duration: number, gainValue: number): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const length = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = gainValue;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }
}
