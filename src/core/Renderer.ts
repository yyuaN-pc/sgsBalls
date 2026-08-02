// ============================================================
// 渲染器 — 所有 Canvas 绘制逻辑，与游戏循环解耦
// ============================================================

import type { BattleManager } from '../battle/BattleManager';
import { isWeaponHideNumber } from '../data';

const SPRITE_BASE = '/assets/sprites/';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private spriteCache: Map<string, HTMLImageElement> = new Map();

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  getSpriteCache(): Map<string, HTMLImageElement> {
    return this.spriteCache;
  }

  getSprite(name: string | undefined): HTMLImageElement | undefined {
    if (!name) return undefined;
    return this.spriteCache.get(name);
  }

  /** 预加载贴图 */
  preloadSprites(names: string[]): void {
    for (const name of [...new Set(names)]) {
      if (this.spriteCache.has(name)) continue;
      const img = new Image();
      img.src = SPRITE_BASE + name;
      this.spriteCache.set(name, img);
    }
  }

  // ---- 核心绘制 ----

  /** 绘制整帧 */
  render(battle: BattleManager): void {
    const ctx = this.ctx;
    const map = battle.map;
    const ps = battle.particleSystem;
    const left = battle.mapLeft;
    const right = battle.mapRight;

    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, map.width, map.height);

    ctx.fillStyle = map.backgroundColor;
    ctx.fillRect(left, 0, right - left, map.height);

    this.drawSideWalls(left, right, map.height, map.width);
    this.drawGrid(left, right, map.width, map.height);
    this.drawWeapons(battle);
    this.drawBall(battle.ballA);
    this.drawBall(battle.ballB);
    ps.render(ctx);
    this.drawHPBar(battle.ballA);
    this.drawHPBar(battle.ballB);
    this.drawCDBar(battle.ballA, battle.battleTime * 1000);
    this.drawCDBar(battle.ballB, battle.battleTime * 1000);
    this.drawRageBar(battle.ballA);
    this.drawRageBar(battle.ballB);
    this.drawFuryTrail(battle.ballA);
    this.drawFuryTrail(battle.ballB);
    this.updateAndDrawFloatingTexts(battle, 0.016);
  }

  // ---- 贴图辅助 ----

  drawSprite(
    img: HTMLImageElement,
    cx: number, cy: number, radius: number,
    drawW?: number, drawH?: number, rotation?: number,
  ): void {
    const ctx = this.ctx;
    const w = drawW ?? img.naturalWidth;
    const h = drawH ?? img.naturalHeight;
    if (rotation !== undefined && rotation !== 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    }
  }

  // ---- 侧墙 ----

  private drawSideWalls(left: number, right: number, mapH: number, mapW: number): void {
    const ctx = this.ctx;
    if (left > 0) {
      ctx.fillStyle = '#222244';
      ctx.fillRect(0, 0, left, mapH);
      ctx.strokeStyle = '#444488';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, 0);
      ctx.lineTo(left, mapH);
      ctx.stroke();
    }
    if (right < mapW) {
      ctx.fillStyle = '#222244';
      ctx.fillRect(right, 0, mapW - right, mapH);
      ctx.strokeStyle = '#444488';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(right, 0);
      ctx.lineTo(right, mapH);
      ctx.stroke();
    }
  }

  // ---- 网格 ----

  private drawGrid(_left: number, _right: number, mapW: number, mapH: number): void {
    const ctx = this.ctx;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    const step = 50;
    for (let x = step; x < mapW; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, mapH); ctx.stroke();
    }
    for (let y = step; y <= mapH; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(mapW, y); ctx.stroke();
    }
  }

  // ---- 武器 ----

  private drawWeapons(battle: BattleManager): void {
    const ctx = this.ctx;
    for (const w of battle.weapons) {
      if (!w.alive) continue;
      const ws = this.getSprite(w.sprite);
      if (ws && ws.complete && ws.naturalWidth > 0) {
        this.drawSprite(ws, w.pos.x, w.pos.y, 0, undefined, undefined, w.rotation);
      } else {
        ctx.fillStyle = w.color;
        ctx.beginPath();
        ctx.arc(w.pos.x, w.pos.y, w.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (!isWeaponHideNumber(w.sprite)) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "FusionPixel","Press Start 2P",monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeText(`${w.attackDamage}`, w.pos.x, w.pos.y);
        ctx.fillText(`${w.attackDamage}`, w.pos.x, w.pos.y);
      }
    }
  }

  // ---- Ball ----

  private drawBall(ball: any): void {
    if (!ball.alive && ball.deathTimer <= 0) return;
    const ctx = this.ctx;
    const r = ball.radius;

    if (ball.deathTimer > 0) {
      ctx.globalAlpha = Math.max(0, ball.deathTimer);
    }

    // 背部长枪
    if (ball.backSpears && ball.backSpears.length > 0) {
      const spearSprite = this.getSprite('machao_weapon.png');
      if (spearSprite && spearSprite.complete && spearSprite.naturalWidth > 0) {
        for (const sp of ball.backSpears) {
          this.drawSprite(spearSprite, sp.x, sp.y, 0, undefined, undefined, sp.rotation);
        }
      }
    }

    const spriteName = (ball.spriteTimer > 0 && ball.altSprite) ? ball.altSprite : ball.sprite;
    const sprite = this.getSprite(spriteName);
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      this.drawSprite(sprite, ball.pos.x, ball.pos.y, r);
    } else {
      ctx.fillStyle = ball.color;
      ctx.beginPath();
      ctx.arc(ball.pos.x, ball.pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "FusionPixel","Press Start 2P",monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ball.name.charAt(0), ball.pos.x, ball.pos.y);
    }

    if (ball.furyTime > 0) {
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.6)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ball.pos.x, ball.pos.y, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (ball.deathTimer > 0) {
      ctx.globalAlpha = 1;
    }
  }

  // ---- HP Bar ----

  private drawHPBar(ball: any): void {
    if (!ball.alive || ball.deathTimer > 0) return;
    const ctx = this.ctx;
    const x = ball.pos.x;
    const y = ball.pos.y - ball.radius - 20;
    const width = 80;
    const height = 8;
    const hpPercent = Math.min(ball.hp / ball.maxHP, 1.5);

    ctx.fillStyle = '#333';
    ctx.fillRect(x - width / 2, y, width, height);

    const hpColor = hpPercent > 0.5 ? '#44cc44' : hpPercent > 0.25 ? '#cccc44' : '#cc4444';
    ctx.fillStyle = hpColor;
    ctx.fillRect(x - width / 2, y, width * hpPercent, height);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - width / 2, y, width, height);

    ctx.fillStyle = '#fff';
    ctx.font = '28px "FusionPixel","Press Start 2P",monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.ceil(ball.hp)}`, x, y - 4);
  }

  // ---- CD Bar ----

  private drawCDBar(ball: any, currentTimeMs: number): void {
    if (!ball.alive || ball.deathTimer > 0) return;
    const ctx = this.ctx;
    const x = ball.pos.x;
    const y = ball.pos.y - ball.radius - 10;
    const width = 80;
    const height = 2;
    const cdProgress = ball.calcCDProgress(currentTimeMs);
    if (cdProgress > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - width / 2, y, width * cdProgress, height);
    }
  }

  // ---- Rage Bar ----

  private drawRageBar(ball: any): void {
    if (ball.id !== 'zhangfei' || !ball.alive || ball.deathTimer > 0) return;
    const ctx = this.ctx;
    const count = Math.min(ball.rage, 7);
    const barW = 12;
    const gap = 3;
    const totalW = count * (barW + gap) - gap;
    const startX = ball.pos.x - totalW / 2;
    const y = ball.pos.y - ball.radius - 6;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(startX + i * (barW + gap), y, barW, 6);
      ctx.strokeStyle = '#881111';
      ctx.lineWidth = 1;
      ctx.strokeRect(startX + i * (barW + gap), y, barW, 6);
    }
  }

  // ---- Fury Trail ----

  private drawFuryTrail(ball: any): void {
    if (ball.furyTime <= 0 || !ball.alive || ball.deathTimer > 0) return;
    const ctx = this.ctx;
    for (let i = 1; i <= 3; i++) {
      const alpha = 0.3 - i * 0.08;
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ff4400';
      const trailX = ball.pos.x - ball.vel.x * 0.05 * i;
      const trailY = ball.pos.y - ball.vel.y * 0.05 * i;
      ctx.beginPath();
      ctx.arc(trailX, trailY, ball.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- Floating Text ----

  private updateAndDrawFloatingTexts(battle: BattleManager, dt: number): void {
    const ctx = this.ctx;
    const allTexts = [
      ...battle.ballA.floatingTexts,
      ...battle.ballB.floatingTexts,
    ];

    for (const ft of allTexts) {
      ft.y -= 40 * dt;
      ft.life -= dt;
      const alpha = Math.max(0, ft.life / ft.maxLife);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = 'bold 44px "FusionPixel","Press Start 2P",monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    battle.ballA.floatingTexts = battle.ballA.floatingTexts.filter((t) => t.life > 0);
    battle.ballB.floatingTexts = battle.ballB.floatingTexts.filter((t) => t.life > 0);
  }
}
