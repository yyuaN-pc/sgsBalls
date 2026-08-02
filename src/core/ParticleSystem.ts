// ============================================================
// 粒子特效系统（像素风格）
// 模块化设计，便于后续扩展更多特效
// ============================================================

import { Particle } from '../types';

export class ParticleSystem {
  particles: Particle[] = [];

  /** 生成一个粒子 */
  emit(x: number, y: number, vx: number, vy: number, color: string, size: number, life: number): void {
    this.particles.push({ x, y, vx, vy, color, size, life, maxLife: life });
  }

  /** 生成爆发粒子（如碰撞、分裂） */
  emitBurst(x: number, y: number, color: string, count: number, speed: number, size: number, life: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.5 + Math.random() * 0.5);
      this.emit(
        x, y,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        color,
        size * (0.5 + Math.random() * 0.5),
        life * (0.5 + Math.random() * 0.5)
      );
    }
  }

  /** 生成朝向粒子的流（如吸取特效） */
  emitStream(
    fromX: number, fromY: number,
    toX: number, toY: number,
    color: string,
    count: number,
    size: number,
    life: number
  ): void {
    for (let i = 0; i < count; i++) {
      const dx = toX - fromX;
      const dy = toY - fromY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const baseVx = (dx / dist) * (80 + Math.random() * 40);
      const baseVy = (dy / dist) * (80 + Math.random() * 40);
      const offsetX = (Math.random() - 0.5) * 20;
      const offsetY = (Math.random() - 0.5) * 20;
      this.emit(
        fromX + offsetX,
        fromY + offsetY,
        baseVx + (Math.random() - 0.5) * 30,
        baseVy + (Math.random() - 0.5) * 30,
        color,
        size * (0.5 + Math.random() * 0.5),
        life * (0.5 + Math.random() * 0.5)
      );
    }
  }

  /** 每帧更新 */
  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  /** 绘制所有粒子 */
  render(ctx: CanvasRenderingContext2D, offsetX: number = 0, offsetY: number = 0): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      // 像素风格：绘制方形粒子
      ctx.fillRect(
        Math.round(p.x + offsetX - p.size / 2),
        Math.round(p.y + offsetY - p.size / 2),
        Math.round(p.size),
        Math.round(p.size)
      );
    }
    ctx.globalAlpha = 1;
  }

  /** 清空所有粒子 */
  clear(): void {
    this.particles = [];
  }
}
