// ============================================================
// 对战管理器 — 1v1 战斗逻辑核心
// ============================================================

import { Ball } from '../entities/Ball';
import { Weapon } from '../entities/Weapon';
import { createBall } from '../entities/BallFactory';
import { Team, MapConfig, AttackType } from '../types';
import { resolveBallCollision, checkCircleOverlap } from '../core/Physics';
import { ParticleSystem } from '../core/ParticleSystem';

export type BattleResult = 'A_win' | 'B_win' | 'draw' | null;

export class BattleManager {
  ballA!: Ball;
  ballB!: Ball;
  weapons: Weapon[] = [];
  map: MapConfig;
  particleSystem: ParticleSystem;
  battleTime: number = 0;
  maxTime: number = 120; // 120 秒
  result: BattleResult = null;
  /** 动态左墙边界（液压机地图使用） */
  mapLeft: number = 0;
  /** 动态右墙边界（液压机地图使用） */
  mapRight: number = 600;

  constructor(map: MapConfig, ballAId: string, ballBId: string) {
    this.map = map;
    this.mapLeft = 0;
    this.mapRight = map.width;
    this.particleSystem = new ParticleSystem();

    // 计算出生方向（朝向对方 + ±30°）
    const spawnA = { ...map.spawnA };
    const spawnB = { ...map.spawnB };

    const velA = this.calculateSpawnVelocity(spawnA, spawnB);
    const velB = this.calculateSpawnVelocity(spawnB, spawnA);

    this.ballA = createBall(ballAId, Team.A, spawnA, velA);
    this.ballB = createBall(ballBId, Team.B, spawnB, velB);
    this.ballA.enemy = this.ballB;
    this.ballB.enemy = this.ballA;
  }

  /** 计算出生速度方向（朝向对方 + ±30° 随机偏移） */
  private calculateSpawnVelocity(from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const baseAngle = Math.atan2(dy, dx);
    const offset = (Math.random() - 0.5) * (Math.PI * 5 / 9); // ±50°
    const angle = baseAngle + offset;
    const speed = 200; // 初始速度基准值（像素/秒），后续由 Ball.speedMultiplier 调控
    return {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed,
    };
  }

  /** 计算液压机地图左右墙边界 */
  private updateBoundaries(): void {
    if (this.map.id === 'hydraulic_press') {
      let speed = 18;
      let totalShrink = 0;
      let remaining = this.battleTime;
      while (remaining > 10 && speed > 0) {
        totalShrink += speed * 10;
        speed -= 2;
        remaining -= 10;
      }
      if (remaining > 0 && speed > 0) {
        totalShrink += speed * remaining;
      }
      const halfShrink = totalShrink / 2;
      this.mapLeft = Math.floor(halfShrink);
      this.mapRight = Math.ceil(this.map.width - halfShrink);
    } else {
      this.mapLeft = 0;
      this.mapRight = this.map.width;
    }
  }

  /** 主更新循环 */
  update(dt: number): void {
    if (this.result) return; // 已结束

    this.battleTime += dt;

    // 0. 更新动态边界
    this.updateBoundaries();

    // 1. 更新小球
    this.ballA.update(dt, this.map, this.particleSystem, this.mapLeft, this.mapRight);
    this.ballB.update(dt, this.map, this.particleSystem, this.mapLeft, this.mapRight);

    // 恢复小球速度标量（确保掉墙后速度不变）
    this.applySpeed(this.ballA);
    this.applySpeed(this.ballB);

    // 2. 小球间碰撞 → 物理反弹 + 攻击
    this.handleBallCollision(this.ballA, this.ballB);

    // 3. 小球定时技能
    const newWeaponsA = this.ballA.onTick(dt, this.battleTime * 1000, this.map, this.particleSystem, this.mapLeft, this.mapRight);
    const newWeaponsB = this.ballB.onTick(dt, this.battleTime * 1000, this.map, this.particleSystem, this.mapLeft, this.mapRight);
    this.weapons.push(...newWeaponsA, ...newWeaponsB);

    // 4. 更新武器
    for (const w of this.weapons) {
      w.update(dt, this.map, this.mapLeft, this.mapRight);
    }

    // 5. 武器碰撞检测
    const currentTimeMs = this.battleTime * 1000;
    for (const w of this.weapons) {
      if (!w.alive) continue;
      // 武器攻击敌方球，tryHit 内部已调用 takeDamage（会记录 totalDamageReceived）
      // 这里补充记录攻击方的 totalDamageDealt
      const dmgToA = w.tryHit(this.ballA, currentTimeMs);
      if (dmgToA > 0) {
        this.ballB.totalDamageDealt += dmgToA; // Team.B 武器攻击了 ballA
      }
      const dmgToB = w.tryHit(this.ballB, currentTimeMs);
      if (dmgToB > 0) {
        this.ballA.totalDamageDealt += dmgToB; // Team.A 武器攻击了 ballB
      }
    }

    // 6. 清除死亡武器
    this.weapons = this.weapons.filter((w) => w.alive);

    // 7. 更新粒子
    this.particleSystem.update(dt);

    // 8. 胜负判定
    this.checkResult();
  }

  /** 确保小球速度维持在设定值（否则碰撞会改变速度大小） */
  private applySpeed(ball: Ball): void {
    // 处理逐帧衰减的击退位移
    if (ball.knockbackRemaining) {
      const kb = ball.knockbackRemaining;
      const factor = 0.5; // 每帧衰减50%，约 6 帧完成 ~97%
      ball.pos.x += kb.x * factor;
      ball.pos.y += kb.y * factor;
      kb.x *= (1 - factor);
      kb.y *= (1 - factor);
      if (Math.abs(kb.x) < 0.5 && Math.abs(kb.y) < 0.5) {
        ball.knockbackRemaining = null;
      }
    }

    const targetSpeed = ball.getSpeed();
    const currentSpeed = Math.sqrt(ball.vel.x * ball.vel.x + ball.vel.y * ball.vel.y);
    if (currentSpeed > 0.01 && Math.abs(currentSpeed - targetSpeed) > 1) {
      const ratio = targetSpeed / currentSpeed;
      ball.vel.x *= ratio;
      ball.vel.y *= ratio;
    } else if (currentSpeed < 0.01) {
      // 如果速度几乎为 0，给一个随机方向
      const angle = Math.random() * Math.PI * 2;
      ball.vel.x = Math.cos(angle) * targetSpeed;
      ball.vel.y = Math.sin(angle) * targetSpeed;
    }
  }

  /** 处理两球碰撞（物理反弹 + 攻击） */
  private handleBallCollision(ballA: Ball, ballB: Ball): void {
    if (!ballA.alive || !ballB.alive) return;

    if (!checkCircleOverlap(ballA.pos, ballA.radius, ballB.pos, ballB.radius)) return;

    // 物理反弹
    resolveBallCollision(
      ballA.pos, ballA.vel, ballA.radius,
      ballB.pos, ballB.vel, ballB.radius,
      1
    );

    // 攻击判定（检查攻击冷却）
    const currentTimeMs = this.battleTime * 1000;

    // ballA 攻击 ballB
    if (currentTimeMs - ballA.lastAttackTime >= ballA.getCD()) {
      ballA.onHitEnemy(ballB, currentTimeMs, this.particleSystem);
    }

    // ballB 攻击 ballA
    if (currentTimeMs - ballB.lastAttackTime >= ballB.getCD()) {
      ballB.onHitEnemy(ballA, currentTimeMs, this.particleSystem);
    }
  }

  /** 检查胜负 */
  private checkResult(): void {
    const aDead = this.ballA.deathTimer > 0;
    const bDead = this.ballB.deathTimer > 0;

    if (aDead && bDead) {
      this.result = 'draw';
    } else if (aDead) {
      this.result = 'B_win';
    } else if (bDead) {
      this.result = 'A_win';
    } else if (this.battleTime >= this.maxTime) {
      // 超时，按 HP 百分比判定
      const aPercent = this.ballA.hp / this.ballA.maxHP;
      const bPercent = this.ballB.hp / this.ballB.maxHP;
      if (aPercent > bPercent) {
        this.result = 'A_win';
      } else if (bPercent > aPercent) {
        this.result = 'B_win';
      } else {
        this.result = 'draw';
      }
    }
  }

  /** 获取倒计时剩余秒数 */
  getRemainingTime(): number {
    return Math.max(0, this.maxTime - this.battleTime);
  }

  /** 死亡动画更新（仅在游戏结束后调用，用于渐隐渲染） */
  updateDeathAnim(dt: number): void {
    for (const b of [this.ballA, this.ballB]) {
      if (b.deathTimer > 0) {
        b.deathTimer -= dt;
        if (b.deathTimer <= 0) {
          b.deathTimer = 0;
          b.alive = false;
        }
      }
    }
    this.particleSystem.update(dt);
  }

  /** 重置 */
  reset(ballAId: string, ballBId: string): void {
    this.weapons = [];
    this.particleSystem.clear();
    this.battleTime = 0;
    this.result = null;
    this.mapLeft = 0;
    this.mapRight = this.map.width;

    const velA = this.calculateSpawnVelocity(this.map.spawnA, this.map.spawnB);
    const velB = this.calculateSpawnVelocity(this.map.spawnB, this.map.spawnA);

    this.ballA = createBall(ballAId, Team.A, { ...this.map.spawnA }, velA);
    this.ballB = createBall(ballBId, Team.B, { ...this.map.spawnB }, velB);
  }

  /** 释放资源 */
  destroy(): void {
    this.weapons = [];
    this.particleSystem.clear();
  }
}
