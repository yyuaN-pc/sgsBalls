// ============================================================
// 阵容与地图选择页面
// ============================================================

import { PageEvent, BallConfigData } from '../../types';
import { BALL_CONFIGS } from '../../entities/BallConfig';
import { MAP_LIST } from '../../maps/ArenaMap';
import { getHeroAnimFrames, UI_TEXT } from '../../data';

export interface SelectionResult {
  ballAId: string;
  ballBId: string;
  mapId: string;
}

export class SelectPage {
  private container: HTMLDivElement;
  private selectedA: BallConfigData;
  private selectedB: BallConfigData;
  private selectedMapId: string = MAP_LIST[0].id;
  private static readonly SPRITE_BASE = '/assets/sprites/';
  private animIntervalA: ReturnType<typeof setInterval> | null = null;
  private animIntervalB: ReturnType<typeof setInterval> | null = null;

  constructor(private onNavigate: (event: PageEvent, result?: SelectionResult) => void) {
    this.selectedA = BALL_CONFIGS[0];
    this.selectedB = BALL_CONFIGS[1] || BALL_CONFIGS[0];
    this.container = document.createElement('div');
    this.container.className = 'page';
    this.container.id = 'select-page';
    document.getElementById('app')!.appendChild(this.container);
    this.render();
  }

  private $(id: string): HTMLElement {
    return this.container.querySelector(`#${id}`)!;
  }

  private render(): void {
    const ui = UI_TEXT.select;
    this.container.innerHTML = '';
    const layout = document.createElement('div');
    layout.className = 'select-layout';

    layout.innerHTML = `
      <div class="select-title">${ui.title}</div>
      <div class="select-main">
        <div class="ball-selector" id="selector-a">
          <div class="selector-list" id="selector-list-a"></div>
          <button class="pixel-btn random" id="random-a">${ui.randomButton}</button>
        </div>
        <div class="preview-panel" id="preview-panel">
          <div class="preview-col" id="preview-col-a">
            <div class="preview-circle" id="preview-circle-a"></div>
            <div class="preview-stats" id="preview-stats-a"></div>
          </div>
          <div class="preview-vs">${ui.vs}</div>
          <div class="preview-col" id="preview-col-b">
            <div class="preview-circle" id="preview-circle-b"></div>
            <div class="preview-stats" id="preview-stats-b"></div>
          </div>
        </div>
        <div class="ball-selector" id="selector-b">
          <div class="selector-list" id="selector-list-b"></div>
          <button class="pixel-btn random" id="random-b">${ui.randomButton}</button>
        </div>
      </div>
      <div class="map-selector" id="map-selector"></div>
      <div class="fight-row">
        <button class="pixel-btn fight-btn" id="btn-fight">${ui.fightButton}</button>
      </div>
    `;

    this.container.appendChild(layout);

    this.renderBallList('selector-list-a', this.selectedA.id, (id) => this.selectBall('A', id));
    this.renderBallList('selector-list-b', this.selectedB.id, (id) => this.selectBall('B', id));
    this.renderMapSelector();
    this.updatePreview();

    this.$('random-a').addEventListener('click', () => this.randomSelect('A'));
    this.$('random-b').addEventListener('click', () => this.randomSelect('B'));
    this.$('btn-fight').addEventListener('click', () => this.onFight());
  }

  private renderBallList(containerId: string, currentId: string, onClick: (id: string) => void): void {
    const list = this.$(containerId);
    list.innerHTML = '';

    for (const config of BALL_CONFIGS) {
      const btn = document.createElement('div');
      btn.className = `ball-option ${config.id === currentId ? 'selected' : ''}`;
      btn.dataset.ballId = config.id;

      if (config.sprite) {
        const img = document.createElement('img');
        img.src = SelectPage.SPRITE_BASE + config.sprite;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        img.alt = config.name;
        btn.appendChild(img);
      } else {
        btn.style.background = config.color;
        btn.textContent = config.name.charAt(0);
      }
      btn.addEventListener('click', () => {
        btn.classList.remove('flash');
        void btn.offsetWidth;
        btn.classList.add('flash');
        onClick(config.id);
      });
      list.appendChild(btn);
    }
  }

  private renderMapSelector(): void {
    const ui = UI_TEXT.select;
    const container = this.$('map-selector');
    container.innerHTML = `<span style="font-size:16px;color:#888;margin-right:8px;">${ui.mapLabel}</span>`;

    for (const map of MAP_LIST) {
      const btn = document.createElement('div');
      btn.className = `map-option ${map.id === this.selectedMapId ? 'selected' : ''}`;
      btn.textContent = map.name;
      btn.dataset.mapId = map.id;
      btn.addEventListener('click', () => {
        this.selectedMapId = map.id;
        this.renderMapSelector();
      });
      container.appendChild(btn);
    }
  }

  private stopPreviewAnims(): void {
    if (this.animIntervalA) { clearInterval(this.animIntervalA); this.animIntervalA = null; }
    if (this.animIntervalB) { clearInterval(this.animIntervalB); this.animIntervalB = null; }
  }

  private updatePreview(): void {
    this.stopPreviewAnims();
    this.renderPreviewSide('a', this.selectedA);
    this.renderPreviewSide('b', this.selectedB);
  }

  private renderPreviewSide(side: 'a' | 'b', config: BallConfigData): void {
    const circle = this.$(`preview-circle-${side}`);
    circle.innerHTML = '';
    if (config.sprite) {
      const img = document.createElement('img');
      img.src = SelectPage.SPRITE_BASE + config.sprite;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';
      img.alt = config.name;
      circle.appendChild(img);

      const frames = getHeroAnimFrames(config.id);
      if (frames) {
        let frameIdx = 0;
        const interval = setInterval(() => {
          frameIdx = (frameIdx + 1) % frames.length;
          img.src = SelectPage.SPRITE_BASE + frames[frameIdx];
        }, 150);
        if (side === 'a') this.animIntervalA = interval;
        else this.animIntervalB = interval;
      }
    } else {
      circle.style.background = config.color;
      circle.textContent = config.name.charAt(0);
    }
    circle.classList.remove('flash');
    void circle.offsetWidth;
    circle.classList.add('flash');

    const stats = this.$(`preview-stats-${side}`);
    const dmgStr = typeof config.attackDamage === 'number'
      ? config.attackDamage.toString()
      : `${config.attackDamage[0]}~${config.attackDamage[1]}`;
    const sf = UI_TEXT.select.statsFormat;

    stats.innerHTML = `
      <div class="stat-name">${config.name}</div>
      <div>${sf.hp}: ${config.maxHP}</div>
      <div>${sf.spd}: ${config.spd}</div>
      <div>${sf.atk}: ${dmgStr}</div>
      <div>${sf.cd}: ${config.attackCD}ms</div>
      <div class="stat-skill">${config.skill?.description || ''}</div>
    `;
  }

  private selectBall(side: 'A' | 'B', id: string): void {
    const config = BALL_CONFIGS.find((c) => c.id === id);
    if (!config) return;
    if (side === 'A') this.selectedA = config;
    else this.selectedB = config;
    this.refreshSelection();
    this.updatePreview();
  }

  private refreshSelection(): void {
    const listA = this.$('selector-list-a');
    listA.querySelectorAll('.ball-option').forEach((el) => {
      (el as HTMLElement).classList.toggle('selected', (el as HTMLElement).dataset.ballId === this.selectedA.id);
    });
    const listB = this.$('selector-list-b');
    listB.querySelectorAll('.ball-option').forEach((el) => {
      (el as HTMLElement).classList.toggle('selected', (el as HTMLElement).dataset.ballId === this.selectedB.id);
    });
  }

  private randomSelect(side: 'A' | 'B'): void {
    const idx = Math.floor(Math.random() * BALL_CONFIGS.length);
    this.selectBall(side, BALL_CONFIGS[idx].id);
  }

  private onFight(): void {
    this.onNavigate(PageEvent.Fight, { ballAId: this.selectedA.id, ballBId: this.selectedB.id, mapId: this.selectedMapId });
  }

  preSelect(ballAId: string, ballBId: string): void {
    const a = BALL_CONFIGS.find((c) => c.id === ballAId);
    const b = BALL_CONFIGS.find((c) => c.id === ballBId);
    if (a) this.selectedA = a;
    if (b) this.selectedB = b;
    this.refreshSelection();
    this.updatePreview();
  }

  show(): void { this.container.classList.remove('hidden'); this.updatePreview(); }
  hide(): void { this.stopPreviewAnims(); this.container.classList.add('hidden'); }
  destroy(): void { this.stopPreviewAnims(); this.container.remove(); }
}
