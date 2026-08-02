// ============================================================
// 应用入口 — 页面路由
// ============================================================

import { PageEvent } from './types';
import { MenuPage } from './ui/pages/MenuPage';
import { SelectPage } from './ui/pages/SelectPage';
import { GamePage } from './ui/pages/GamePage';
import './ui/styles/pixel.css';
import { AudioManager } from './audio/AudioManager';

class App {
  private menuPage!: MenuPage;
  private selectPage!: SelectPage;
  private gamePage!: GamePage;

  constructor() {
    // 初始化音频管理器
    AudioManager.getInstance().loadAll();
    this.init();
  }

  private init(): void {
    // 确保 app 容器存在
    const app = document.getElementById('app')!;
    app.innerHTML = '';

    // 创建各页面
    this.menuPage = new MenuPage((event) => this.onNavigate(event));
    this.selectPage = new SelectPage((event, data) => this.onNavigate(event, data));
    this.gamePage = new GamePage((event, data) => this.onNavigate(event, data));

    // 初始只显示菜单
    this.selectPage.hide();
    this.gamePage.hide();
    this.menuPage.show();

    // 默认播放菜单 BGM
    AudioManager.getInstance().playBGM('menu_BGM');
  }

  private onNavigate(event: PageEvent, data?: any): void {
    switch (event) {
      case PageEvent.StartBattle:
        // 菜单 → 选球
        this.menuPage.hide();
        this.selectPage.show();
        AudioManager.getInstance().playBGM('choose_BGM');
        break;

      case PageEvent.Fight:
        // 选球 → 游戏
        this.selectPage.hide();
        this.gamePage.show();
        this.gamePage.startBattle(data.mapId, data.ballAId, data.ballBId);
        AudioManager.getInstance().playBGM('fight_BGM', 0.25);
        AudioManager.getInstance().playEffect('fight_begin', 0.6);
        break;

      case PageEvent.BackToMenu:
        // 游戏/结算 → 主菜单
        this.gamePage.hide();
        this.selectPage.hide();
        this.menuPage.show();
        AudioManager.getInstance().playBGM('menu_BGM');
        break;

      case PageEvent.Rematch:
        // 结算 → 选球（保留当前选择）
        this.gamePage.hide();
        if (data) {
          this.selectPage.preSelect(data.ballAId, data.ballBId);
        }
        this.selectPage.show();
        AudioManager.getInstance().playBGM('choose_BGM');
        break;
    }
  }
}

// 启动应用
new App();
