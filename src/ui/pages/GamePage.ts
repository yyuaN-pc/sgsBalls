// ============================================================
// 游戏对战页面
// ============================================================

import { GameEngine } from '../../core/GameEngine';
import { PageEvent, MapConfig } from '../../types';
import { getMapConfig } from '../../maps/ArenaMap';
import { showModal } from '../components/Modal';
import { getHeroDisplayName, UI_TEXT } from '../../data';

export class GamePage {
  private container: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private engine: GameEngine | null = null;
  private timerEl!: HTMLElement;
  private vsEl!: HTMLElement;
  private mapEl!: HTMLElement;
  private map: MapConfig | null = null;
  private ballAId: string = '';
  private ballBId: string = '';
  private isVertical: boolean = false;
  private lastBallAId: string = '';
  private lastBallBId: string = '';

  constructor(private onNavigate: (event: PageEvent, data?: any) => void) {
    this.container = document.createElement('div');
    this.container.className = 'page';
    this.container.id = 'game-page';
    document.getElementById('app')!.appendChild(this.container);
    this.render();
  }

  private $(id: string): HTMLElement {
    return this.container.querySelector(`#${id}`)!;
  }

  private render(): void {
    const ui = UI_TEXT.game;
    this.container.innerHTML = `
      <div class="game-layout" id="game-layout">
        <div class="game-hud">
          <div class="hud-vs" id="hud-vs"></div>
          <div class="hud-timer" id="hud-timer">120</div>
          <div class="hud-map" id="hud-map"></div>
        </div>
        <div class="game-canvas-wrapper">
          <canvas id="gameCanvas"></canvas>
        </div>
        <div class="game-watermark">${ui.watermark}</div>
        <button class="game-orientation-btn" id="orient-btn">${ui.orientationBtnPortrait}</button>
      </div>
    `;

    this.canvas = this.$('gameCanvas') as HTMLCanvasElement;
    this.timerEl = this.$('hud-timer');
    this.vsEl = this.$('hud-vs');
    this.mapEl = this.$('hud-map');

    const orientBtn = this.$('orient-btn') as HTMLButtonElement;
    orientBtn.addEventListener('click', () => {
      this.isVertical = !this.isVertical;
      orientBtn.textContent = this.isVertical ? ui.orientationBtnLandscape : ui.orientationBtnPortrait;
      this.container.querySelector('.game-layout')!.classList.toggle('vertical', this.isVertical);
      this.resizeCanvas();
    });
  }

  startBattle(mapId: string, ballAId: string, ballBId: string): void {
    this.lastBallAId = ballAId;
    this.lastBallBId = ballBId;
    this.ballAId = ballAId;
    this.ballBId = ballBId;

    const mapConfig = getMapConfig(mapId);
    if (!mapConfig) {
      console.error(`地图 ${mapId} 未找到`);
      return;
    }
    this.map = mapConfig;

    const ui = UI_TEXT.game;
    this.vsEl.textContent = `${getHeroDisplayName(ballAId)} VS ${getHeroDisplayName(ballBId)}`;
    this.mapEl.textContent = `${ui.mapLabelPrefix}${mapConfig.name}`;

    if (this.engine) this.engine.destroy();
    this.engine = new GameEngine();
    this.engine.init(this.canvas, mapConfig, ballAId, ballBId);

    this.engine.onUpdate = (_time, remaining) => {
      this.timerEl.textContent = `${Math.ceil(remaining)}`;
    };

    this.engine.onResult = (result) => {
      this.showResult(result);
    };

    this.engine.renderOnce();

    const audio = new Audio('/assets/musics/bgm/fight_begin.mp3');
    audio.volume = 0.6;
    audio.play().catch(() => {});
    audio.addEventListener('ended', () => this.engine?.start());
    setTimeout(() => this.engine?.start(), 5000);
  }

  private stopGame(): void {
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
  }

  private showResult(result: 'A_win' | 'B_win' | 'draw'): void {
    setTimeout(() => this.showResultModal(result), 1000);
  }

  private showResultModal(result: 'A_win' | 'B_win' | 'draw'): void {
    if (!this.engine) return;
    const a = this.engine.getBallA();
    const b = this.engine.getBallB();
    const ui = UI_TEXT.game;
    const headers = ui.resultHeaders;

    let winner: string;
    if (result === 'draw') {
      winner = ui.drawText;
    } else if (result === 'A_win') {
      winner = getHeroDisplayName(this.ballAId);
    } else {
      winner = getHeroDisplayName(this.ballBId);
    }

    const body = `
      <div class="result-table">
        <div class="result-winner">${ui.winnerPrefix}${winner}</div>
        <table>
          <thead>
            <tr>
              <th></th>
              <th>${getHeroDisplayName(this.ballAId)}</th>
              <th>${getHeroDisplayName(this.ballBId)}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>${headers.damageDealt}</td><td>${Math.round(a.totalDamageDealt)}</td><td>${Math.round(b.totalDamageDealt)}</td></tr>
            <tr><td>${headers.damageReceived}</td><td>${Math.round(a.totalDamageReceived)}</td><td>${Math.round(b.totalDamageReceived)}</td></tr>
            <tr><td>${headers.healing}</td><td>${Math.round(a.totalHealingReceived)}</td><td>${Math.round(b.totalHealingReceived)}</td></tr>
          </tbody>
        </table>
      </div>
    `;

    showModal({
      title: ui.resultTitle,
      body,
      buttons: [
        { text: ui.rematchButton, class: 'btn-rematch', onClick: () => this.onNavigate(PageEvent.Rematch, { ballAId: this.lastBallAId, ballBId: this.lastBallBId }) },
        { text: ui.menuButton, class: 'btn-menu', onClick: () => this.onNavigate(PageEvent.BackToMenu) },
      ],
    });
  }

  private resizeCanvas(): void {
    if (!this.map || !this.engine) return;
    const wrapper = this.container.querySelector('.game-canvas-wrapper') as HTMLElement;
    if (this.isVertical) {
      const containerW = window.innerHeight * 9 / 16;
      wrapper.style.width = `${containerW}px`;
      wrapper.style.maxWidth = '100%';
    } else {
      wrapper.style.width = '';
    }
  }

  show(): void { this.container.classList.remove('hidden'); }
  hide(): void { this.container.classList.add('hidden'); this.stopGame(); }
  destroy(): void { this.stopGame(); this.container.remove(); }
}
