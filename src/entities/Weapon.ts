// ============================================================
// 武器实体（如黄盖分裂的小球）
// ============================================================

import { Team, Vec2, MapConfig } from '../types';
import { resolveWallCollision, checkCircleOverlap, checkRectCircleOverlap } from '../core/Physics';
import type { Ball } from './Ball';

export class Weapon {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  color: string;
  attackDamage: number;
  durability: number;
  team: Team;
  alive: boolean = true;
  /** 贴图文件名 */
  sprite?: string;
  /** 碰到墙壁时销毁（卡牌类武器用） */
  destroyOnWall: boolean = false;
  /** 击退力（>0 时命中后将敌人推开） */
  knockbackForce: number = 0;
  /** 自定义击退方向（归一化向量），未设置时默认从武器圆心向外推开 */
  knockbackDir?: Vec2;
  /** 贴图旋转角度（弧度） */
  rotation: number = 0;
  /** 碰到墙壁时停止并停留在墙上（马超长枪用） */
  stickToWall: boolean = false;
  /** 碰撞箱类型：'circle'（默认）| 'rect' */
  hitboxType: 'circle' | 'rect' = 'circle';
  /** 矩形碰撞箱宽度（hitboxType='rect' 时生效） */
  rectWidth: number = 0;
  /** 矩形碰撞箱高度（hitboxType='rect' 时生效） */
  rectHeight: number = 0;
  /** 攻击冷却，防止单帧多次触发 */
  private lastHitTime: number = 0;
  private readonly HIT_CD: number = 300; // ms

  /** 获取上次命中时间 */
  getLastHitTime(): number {
    return this.lastHitTime;
  }

  constructor(
    pos: Vec2,
    vel: Vec2,
    radius: number,
    color: string,
    attackDamage: number,
    durability: number,
    team: Team,
    sprite?: string
  ) {
    this.pos = { ...pos };
    this.vel = { ...vel };
    this.radius = radius;
    this.color = color;
    this.attackDamage = attackDamage;
    this.durability = durability;
    this.team = team;
    this.sprite = sprite;
  }

  update(dt: number, map: MapConfig, mapLeft: number = 0, mapRight: number = map.width): void {
    if (!this.alive) return;

    // 移动
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    if (this.destroyOnWall) {
      // 卡牌类：碰墙即销毁
      if (this.pos.x - this.radius < mapLeft || this.pos.x + this.radius > mapRight ||
          this.pos.y - this.radius < 0 || this.pos.y + this.radius > map.height) {
        this.alive = false;
      }
    } else if (this.stickToWall) {
      // 粘墙类：碰墙停止并固定，同时禁用伤害
      if (this.pos.x - this.radius < mapLeft) {
        this.pos.x = mapLeft + this.radius;
        this.vel.x = 0; this.vel.y = 0;
        this.attackDamage = 0;
      } else if (this.pos.x + this.radius > mapRight) {
        this.pos.x = mapRight - this.radius;
        this.vel.x = 0; this.vel.y = 0;
        this.attackDamage = 0;
      }
      if (this.pos.y - this.radius < 0) {
        this.pos.y = this.radius;
        this.vel.x = 0; this.vel.y = 0;
        this.attackDamage = 0;
      } else if (this.pos.y + this.radius > map.height) {
        this.pos.y = map.height - this.radius;
        this.vel.x = 0; this.vel.y = 0;
        this.attackDamage = 0;
      }
    } else {
      // 常规武器：墙体反弹
      resolveWallCollision(this.pos, this.vel, this.radius, mapLeft, mapRight, map.height);
    }
  }

  /**
   * 检测并处理与敌方小球的碰撞
   * @returns 造成的伤害，0 表示未命中
   */
  tryHit(target: Ball, currentTime: number): number {
    if (!this.alive || !target.alive) return 0;
    if (target.team === this.team) return 0; // 不伤害友方

    // 冷却检查
    if (currentTime - this.lastHitTime < this.HIT_CD) return 0;

    // 碰撞检测（按碰撞箱类型）
    let hit = false;
    if (this.hitboxType === 'rect' && this.rectWidth > 0 && this.rectHeight > 0) {
      hit = checkRectCircleOverlap(this.pos, this.rectWidth, this.rectHeight, this.rotation, target.pos, target.radius);
    } else {
      hit = checkCircleOverlap(this.pos, this.radius, target.pos, target.radius);
    }
    if (!hit) return 0;

    // 命中
    this.lastHitTime = currentTime;
    const dmg = this.attackDamage;
    target.takeDamage(dmg);

    // 击退
    if (this.knockbackForce > 0) {
      if (this.knockbackDir) {
        // 自定义方向：设置逐帧衰减的击退位移
        target.knockbackRemaining = {
          x: this.knockbackDir.x * this.knockbackForce,
          y: this.knockbackDir.y * this.knockbackForce,
        };
      } else {
        // 默认从武器圆心向外推开（速度脉冲）
        const dx = target.pos.x - this.pos.x;
        const dy = target.pos.y - this.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0.01) {
          target.vel.x += (dx / dist) * this.knockbackForce;
          target.vel.y += (dy / dist) * this.knockbackForce;
        }
      }
    }

    // 消耗耐久
    this.durability--;
    if (this.durability <= 0) {
      this.alive = false;
    }

    return dmg;
  }
}
