// ============================================================
// 游戏引擎 — 主循环 + Canvas 渲染（委托给 Renderer）
// ============================================================

import { BattleManager } from '../battle/BattleManager';
import { MapConfig } from '../types';
import { getBallConfig } from '../entities/BallConfig';
import { Renderer } from './Renderer';

export class GameEngine {
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private battle!: BattleManager;
  private renderer!: Renderer;
  private animFrameId: number = 0;
  private lastTime: number = 0;
  private running: boolean = false;

  onUpdate?: (time: number, remainingTime: number) => void;
  onResult?: (result: 'A_win' | 'B_win' | 'draw') => void;

  init(canvas: HTMLCanvasElement, map: MapConfig, ballAId: string, ballBId: string): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    canvas.width = map.width;
    canvas.height = map.height;

    this.battle = new BattleManager(map, ballAId, ballBId);
    this.renderer = new Renderer(this.ctx);
    this.preloadSprites(ballAId, ballBId);
  }

  private preloadSprites(ballAId: string, ballBId: string): void {
    const needed: string[] = [];
    for (const id of [ballAId, ballBId]) {
      const cfg = getBallConfig(id);
      if (cfg?.sprite) needed.push(cfg.sprite);
    }
    needed.push(
      'huanggai_weapon.png', 'huanggai_skill.png',
      'zhangfei_weapon.png', 'zhangfei_normal.png', 'zhangfei_skill.png',
      'simayi_normal.png',
      'guanyu_skill.png',
      'zhenji_normal_1.png', 'zhenji_normal_2.png', 'zhenji_normal_3.png', 'zhenji_normal_4.png',
      'zhenji_skill.png', 'zhenji_weapon_red.png', 'zhenji_weapon_black.png',
      'xusheng_normal.png', 'xusheng_skill.png',
      'gudingdao.png', 'wine.png',
      'machao_weapon.png', 'machao_normal_2.png', 'machao_normal_3.png', 'machao_normal_4.png',
    );
    this.renderer.preloadSprites(needed);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  renderOnce(): void {
    this.renderer.render(this.battle);
  }

  stop(): void {
    this.running = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = 0;
    }
  }

  reset(ballAId: string, ballBId: string): void {
    this.stop();
    this.battle.reset(ballAId, ballBId);
    this.start();
  }

  destroy(): void {
    this.stop();
    if (this.battle) this.battle.destroy();
  }

  getBallA() { return this.battle.ballA; }
  getBallB() { return this.battle.ballB; }

  private loop = (time: number): void => {
    if (!this.running) return;

    const rawDt = (time - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = time;

    if (this.battle.result) {
      this.renderer.render(this.battle);
      const deathActive = this.battle.ballA.deathTimer > 0 || this.battle.ballB.deathTimer > 0;
      if (deathActive) {
        this.battle.updateDeathAnim(dt);
        this.animFrameId = requestAnimationFrame(this.loop);
        return;
      }
      this.running = false;
      if (this.onResult) this.onResult(this.battle.result);
      return;
    }

    this.battle.update(dt);
    this.renderer.render(this.battle);

    if (this.onUpdate) {
      this.onUpdate(this.battle.battleTime, this.battle.getRemainingTime());
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  };
}
