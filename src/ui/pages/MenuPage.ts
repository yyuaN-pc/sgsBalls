// ============================================================
// 主菜单页面
// ============================================================

import { PageEvent } from '../../types';
import { UI_TEXT } from '../../data';

export class MenuPage {
  private container: HTMLDivElement;

  constructor(private onNavigate: (event: PageEvent) => void) {
    this.container = document.createElement('div');
    this.container.className = 'page';
    this.container.id = 'menu-page';
    this.render();
    document.getElementById('app')!.appendChild(this.container);
  }

  private render(): void {
    const ui = UI_TEXT.menu;
    this.container.innerHTML = `
      <div class="menu-title">${ui.title}</div>
      <div class="menu-buttons">
        <button class="pixel-btn primary" id="btn-start">${ui.startButton}</button>
      </div>
    `;

    this.container.querySelector('#btn-start')!.addEventListener('click', () => {
      this.onNavigate(PageEvent.StartBattle);
    });
  }

  show(): void { this.container.classList.remove('hidden'); }
  hide(): void { this.container.classList.add('hidden'); }
  destroy(): void { this.container.remove(); }
}
