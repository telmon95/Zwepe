import { SoundBoard } from './audio/sfx';
import { createRng } from './core/rng';
import type { BestOf, CoinDenomination, CoinSeries, Face, GameMode, SurfaceKind } from './core/types';
import { defaultMatchConfig, GameEngine } from './gameplay/engine';
import { getCoinSpec } from './physics/coinCatalog';
import { sampleAt } from './physics/coinPhysics';
import { GameScene } from './rendering/scene';

interface Settings {
  mode: GameMode;
  bestOf: BestOf;
  coin: CoinDenomination;
  series: CoinSeries;
  surface: SurfaceKind;
  slamOnly: boolean;
}

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}

function show(el: HTMLElement, visible: boolean): void {
  el.hidden = !visible;
}

export class ZwepeApp {
  private readonly canvas = $('stage') as HTMLCanvasElement;
  private readonly scene = new GameScene(this.canvas);
  private readonly sound = new SoundBoard();
  private engine: GameEngine | null = null;
  private settings: Settings = {
    mode: 'tabletop',
    bestOf: 3,
    coin: 'R2',
    series: 'classic',
    surface: 'concrete',
    slamOnly: false,
  };
  private vsCpu = false;
  private animStart = 0;
  private covering = 0;
  private revealing = 0;
  private revealLocked = false;
  private lastFrame = 0;
  private cpuTimer = 0;
  private resultTimer = 0;
  private drag: { x: number; y: number; t: number } | null = null;

  start(): void {
    this.bind();
    this.scene.setSurface(this.settings.surface);
    this.scene.setCoin(getCoinSpec(this.settings.coin, this.settings.series));
    this.loop(0);
    window.addEventListener('resize', () => this.scene.resize());
    if (import.meta.env.DEV) this.exposeTestApi();
  }

  private bind(): void {
    $('btn-local').addEventListener('click', () => this.beginMatch(false));
    $('btn-cpu').addEventListener('click', () => this.beginMatch(true));
    $('btn-how').addEventListener('click', () => this.openSheet('how'));
    $('btn-how-close').addEventListener('click', () => this.openSheet(null));
    $('btn-settings').addEventListener('click', () => this.openSheet('settings'));
    $('btn-settings-close').addEventListener('click', () => {
      this.readSettings();
      this.openSheet(null);
    });
    $('btn-menu').addEventListener('click', () => this.toMenu());
    $('btn-sound').addEventListener('click', () => {
      this.sound.setEnabled(!this.sound.enabled);
      $('btn-sound').textContent = this.sound.enabled ? 'Sound on' : 'Sound off';
    });
    $('btn-spin').addEventListener('click', () => this.flick(0.78, true));
    $('btn-cover').addEventListener('click', () => this.cover());
    $('btn-heads').addEventListener('click', () => this.predict('heads'));
    $('btn-tails').addEventListener('click', () => this.predict('tails'));
    $('btn-next').addEventListener('click', () => this.nextRound());
    $('btn-again').addEventListener('click', () => this.replay());
    $('btn-result-next').addEventListener('click', () => this.continueFromResult());

    this.canvas.addEventListener('pointerdown', (event) => {
      this.sound.unlock();
      this.drag = { x: event.clientX, y: event.clientY, t: performance.now() };
    });
    this.canvas.addEventListener('pointerup', (event) => {
      if (!this.drag) return;
      const dx = event.clientX - this.drag.x;
      const dy = event.clientY - this.drag.y;
      const dist = Math.hypot(dx, dy);
      const dt = Math.max(16, performance.now() - this.drag.t);
      this.drag = null;
      if (dist < 18) return;
      const power = Math.min(1, Math.max(0.3, dist / 180 + 40 / dt));
      this.flick(power, dx >= 0);
    });
  }

  private openSheet(which: 'how' | 'settings' | null): void {
    show($('how'), which === 'how');
    show($('settings'), which === 'settings');
    show($('menu'), which === null && !this.engine);
  }

  private readSettings(): void {
    this.settings = {
      mode: ($('set-mode') as HTMLSelectElement).value as GameMode,
      bestOf: Number(($('set-bestof') as HTMLSelectElement).value) as BestOf,
      coin: ($('set-coin') as HTMLSelectElement).value as CoinDenomination,
      series: ($('set-series') as HTMLSelectElement).value as CoinSeries,
      surface: ($('set-surface') as HTMLSelectElement).value as SurfaceKind,
      slamOnly: ($('set-slam') as HTMLInputElement).checked,
    };
    this.scene.setSurface(this.settings.surface);
    this.scene.setCoin(getCoinSpec(this.settings.coin, this.settings.series));
  }

  private beginMatch(vsCpu: boolean): void {
    this.sound.unlock();
    this.sound.click();
    this.vsCpu = vsCpu;
    this.readSettings();
    const config = defaultMatchConfig({
      ...this.settings,
      seed: (Date.now() ^ 0x9e3779b9) >>> 0,
      players: vsCpu
        ? [
            { id: 0, name: 'You', kind: 'human' },
            { id: 1, name: 'Computer', kind: 'cpu' },
          ]
        : [
            { id: 0, name: 'Player A', kind: 'human' },
            { id: 1, name: 'Player B', kind: 'human' },
          ],
    });
    this.engine = new GameEngine(config);
    this.scene.setSurface(config.surface);
    this.scene.setCoin(getCoinSpec(config.coin, config.series));
    this.scene.resetCoin();
    show($('menu'), false);
    show($('how'), false);
    show($('settings'), false);
    show($('topbar'), true);
    show($('hud'), true);
    show($('result'), false);
    this.syncHud();
    this.queueCpu();
  }

  private toMenu(): void {
    this.engine = null;
    window.clearTimeout(this.cpuTimer);
    window.clearTimeout(this.resultTimer);
    show($('menu'), true);
    show($('hud'), false);
    show($('topbar'), false);
    show($('result'), false);
    this.scene.resetCoin();
  }

  private replay(): void {
    this.beginMatch(this.vsCpu);
  }

  private flick(power: number, clockwise: boolean): void {
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    const spinner = snap.config.players[snap.spinnerId];
    if (spinner.kind === 'cpu') return;
    if (snap.phase !== 'ready') return;
    const result = this.engine.startSpin({ power, clockwise });
    if (!result.ok) {
      this.syncHud();
      return;
    }
    this.animStart = performance.now();
    this.sound.spin();
    this.syncHud();
  }

  private cover(): void {
    if (!this.engine) return;
    const result = this.engine.cover();
    if (!result.ok) return;
    this.covering = 0.001;
    this.sound.palm();
    this.syncHud();
  }

  private predict(face: Face): void {
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    const guesser = snap.config.players[snap.guesserId];
    if (guesser.kind === 'cpu' && snap.phase === 'predicting') return;
    const result = this.engine.predict(face);
    if (!result.ok) {
      this.syncHud();
      return;
    }
    this.sound.click();
    if (this.engine.snapshot().phase === 'revealing') {
      this.revealing = 0.001;
      this.revealLocked = false;
      this.sound.reveal();
    }
    this.syncHud();
    this.queueCpu();
  }

  private nextRound(): void {
    if (!this.engine) return;
    this.engine.nextRound();
    window.clearTimeout(this.resultTimer);
    this.scene.resetCoin();
    this.covering = 0;
    this.revealing = 0;
    this.revealLocked = false;
    show($('result'), false);
    this.syncHud();
    this.queueCpu();
  }

  private continueFromResult(): void {
    if (!this.engine) return;
    const phase = this.engine.snapshot().phase;
    if (phase === 'matchOver') this.toMenu();
    else this.nextRound();
  }

  private queueCpu(): void {
    window.clearTimeout(this.cpuTimer);
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    const spinner = snap.config.players[snap.spinnerId];
    const guesser = snap.config.players[snap.guesserId];

    if (snap.phase === 'ready' && snap.config.mode !== 'tabletop' && guesser.kind === 'cpu' && !snap.prediction) {
      this.cpuTimer = window.setTimeout(() => {
        const rng = createRng(snap.round * 99 + 7);
        this.engine?.predict(rng() > 0.5 ? 'heads' : 'tails');
        this.syncHud();
        this.queueCpu();
      }, 500);
      return;
    }

    if (snap.phase === 'ready' && spinner.kind === 'cpu') {
      if (snap.config.mode !== 'tabletop' && !snap.prediction) return;
      this.cpuTimer = window.setTimeout(() => {
        const started = this.engine?.startSpin({ power: 0.82, clockwise: true });
        if (started?.ok) {
          this.animStart = performance.now();
          this.sound.spin();
        }
        this.syncHud();
        this.queueCpu();
      }, 650);
      return;
    }

    if (snap.phase === 'spinning' && spinner.kind === 'cpu' && snap.config.mode === 'tabletop') {
      this.cpuTimer = window.setTimeout(() => this.cover(), 700);
      return;
    }

    if (snap.phase === 'predicting' && guesser.kind === 'cpu') {
      this.cpuTimer = window.setTimeout(() => {
        const rng = createRng((snap.locked?.seed ?? 1) + 11);
        const face: Face = rng() > 0.5 ? 'heads' : 'tails';
        this.engine?.predict(face);
        this.revealing = 0.001;
        this.revealLocked = false;
        this.sound.reveal();
        this.syncHud();
      }, 800);
    }
  }

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const dt = this.lastFrame ? Math.min(0.05, (now - this.lastFrame) / 1000) : 0.016;
    this.lastFrame = now;
    this.tick(now, dt);
    this.scene.render();
  };

  private tick(now: number, dt: number): void {
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    const outcome = this.engine.getOutcome();

    if (snap.phase === 'spinning' && outcome) {
      const t = (now - this.animStart) / 1000;
      const tabletopHold = snap.config.mode === 'tabletop' ? Math.max(outcome.duration, 8) : outcome.duration;
      const sampleTime = snap.config.mode === 'tabletop' ? Math.min(t, Math.max(0, outcome.duration - 0.08)) : t;
      const sample = sampleAt(outcome, sampleTime);
      this.scene.applySample({ ...sample, settled: false }, null);
      if (t >= tabletopHold) {
        if (snap.config.mode === 'tabletop') {
          this.engine.onSpinAnimationComplete();
          this.scene.resetCoin();
          this.sound.impact();
        } else {
          this.engine.onSpinAnimationComplete();
          this.revealing = 0.001;
          this.revealLocked = false;
          this.sound.impact();
        }
        this.syncHud();
        this.queueCpu();
      }
    }

    if (snap.phase === 'covering') {
      this.covering = Math.min(1, this.covering + dt * 2.2);
      this.scene.setCover(this.covering);
      if (outcome && this.covering < 0.62) {
        const t = (now - this.animStart) / 1000;
        const sampleTime = Math.min(t, Math.max(0, outcome.duration - 0.08));
        this.scene.applySample({ ...sampleAt(outcome, sampleTime), settled: false }, null);
      } else if (snap.locked) {
        this.scene.settleCoin(snap.locked.face);
      }
      if (this.covering >= 1) {
        this.engine.finishCover();
        this.syncHud();
        this.queueCpu();
      }
    }

    if (snap.phase === 'predicting') {
      this.scene.setCover(1);
      if (snap.locked) this.scene.settleCoin(snap.locked.face);
    }

    if (snap.phase === 'revealing') {
      this.revealing = Math.min(1, this.revealing + dt * 1.5);
      if (snap.config.mode === 'tabletop') {
        this.scene.setCover(1 - this.revealing);
      }
      if (snap.locked) {
        this.scene.settleCoin(snap.locked.face);
      } else if (outcome) {
        const last = outcome.samples[outcome.samples.length - 1]!;
        this.scene.applySample({ ...last, settled: true }, null);
      }
      if (this.revealing >= 1 && !this.revealLocked) {
        this.revealLocked = true;
        this.engine.finishReveal();
        this.syncHud();
        window.clearTimeout(this.resultTimer);
        this.resultTimer = window.setTimeout(() => this.presentResult(), 900);
      }
    }
  }

  private presentResult(): void {
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    if (snap.phase !== 'roundOver' && snap.phase !== 'matchOver') return;
    const last = snap.history[snap.history.length - 1];
    if (!last) return;
    const winner = snap.config.players[last.winnerId].name;
    const face = last.outcome === 'heads' ? 'Heads' : 'Tails';
    if (snap.phase === 'matchOver') {
      const champ = snap.matchWinnerId !== null ? snap.config.players[snap.matchWinnerId].name : winner;
      $('result-title').textContent = `${champ} wins the match`;
      $('result-body').textContent = `${face}. Final score ${snap.scores[0]}–${snap.scores[1]}.`;
    } else {
      $('result-title').textContent = `${face} — ${winner} takes the round`;
      $('result-body').textContent = `${snap.config.players[last.guesserId].name} called ${last.prediction}. Score ${snap.scores[0]}–${snap.scores[1]}.`;
    }
    show($('result'), true);
  }

  private syncHud(): void {
    if (!this.engine) return;
    const snap = this.engine.snapshot();
    $('name-a').textContent = snap.config.players[0].name;
    $('name-b').textContent = snap.config.players[1].name;
    $('score-a').textContent = String(snap.scores[0]);
    $('score-b').textContent = String(snap.scores[1]);
    $('round-label').textContent = `Round ${snap.round}`;
    const spinner = snap.config.players[snap.spinnerId].name;
    const guesser = snap.config.players[snap.guesserId].name;
    const foul = $('foul');
    foul.hidden = !snap.lastFoul;
    foul.textContent = snap.lastFoul ?? '';

    const spinBtn = $('btn-spin');
    const coverBtn = $('btn-cover');
    const headsBtn = $('btn-heads');
    const tailsBtn = $('btn-tails');
    show(spinBtn, false);
    show(coverBtn, false);
    show(headsBtn, false);
    show(tailsBtn, false);
    show($('btn-next'), false);
    show($('btn-again'), false);

    const spinnerHuman = snap.config.players[snap.spinnerId].kind === 'human';
    const guesserHuman = snap.config.players[snap.guesserId].kind === 'human';

    if (snap.phase === 'ready') {
      if (snap.config.mode !== 'tabletop' && !snap.prediction) {
        $('prompt').textContent = `${guesser}, call heads or tails.`;
        show(headsBtn, guesserHuman);
        show(tailsBtn, guesserHuman);
      } else {
        $('prompt').textContent = `${spinner}, flick the coin.`;
        show(spinBtn, spinnerHuman);
      }
    } else if (snap.phase === 'spinning') {
      if (snap.config.mode === 'tabletop') {
        $('prompt').textContent = `${spinner}, cover the spinning coin.`;
        show(coverBtn, spinnerHuman);
      } else {
        $('prompt').textContent = 'Watch the coin settle.';
      }
    } else if (snap.phase === 'covering') {
      $('prompt').textContent = 'Palm coming down…';
    } else if (snap.phase === 'predicting') {
      $('prompt').textContent = `${guesser}, call heads or tails.`;
      show(headsBtn, guesserHuman);
      show(tailsBtn, guesserHuman);
    } else if (snap.phase === 'revealing') {
      $('prompt').textContent = 'Lifting the palm…';
    } else if (snap.phase === 'roundOver' || snap.phase === 'matchOver') {
      $('prompt').textContent = snap.phase === 'matchOver' ? 'Match over.' : 'The coin is revealed.';
    }

    const hint = $('hint');
    hint.hidden = snap.phase !== 'ready' && snap.phase !== 'spinning';
  }

  private exposeTestApi(): void {
    const api = {
      snapshot: () => this.engine?.snapshot() ?? null,
      flick: (power = 0.8) => this.flick(power, true),
      cover: () => this.cover(),
      predict: (face: Face) => this.predict(face),
      visibleFace: () => this.engine?.visibleFace() ?? null,
    };
    (window as unknown as { __zwepe: typeof api }).__zwepe = api;
  }
}
