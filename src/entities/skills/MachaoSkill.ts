// ============================================================
// 马超 — 铁骑
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';
import { checkRectCircleOverlap } from '../../core/Physics';

export function injectMachaoSkill(ball: Ball): void {
  let backSpearCount = 4;
  let throwTimer = 4;
  let skillMode = false;
  let dashTimer = 0;
  let dashVx = 0, dashVy = 0;
  let dashWaitTimer = 0;
  let dashAngle = 0;
  let frontSpear: Weapon | null = null;
  let thrownSpears: Weapon[] = [];
  let pickedUpFirst = false;
  let animTimer = 0;
  let animFrame = 0;

  function updateBackSpears(b: Ball): void {
    const positions: { x: number; y: number; rotation: number }[] = [];
    const cx = b.pos.x;
    const cy = b.pos.y;

    if (backSpearCount === 0) {
      b.backSpears = [];
      return;
    }

    for (let i = 0; i < backSpearCount; i++) {
      const offset = i - (backSpearCount - 1) / 2;
      positions.push({
        x: cx + offset * 5,
        y: cy - 10,
        rotation: offset * 0.4,
      });
    }
    b.backSpears = positions;
  }

  ball.onHitEnemy = function (_target: Ball, _currentTime: number, _ps?: ParticleSystem): void {
    // 不造成碰撞伤害
  };

  ball.onTick = function (
    dt: number,
    currentTime: number,
    _map: MapConfig,
    ps?: ParticleSystem,
    _mapLeft?: number,
    _mapRight?: number
  ): Weapon[] {
    const weapons: Weapon[] = [];

    // 循环动画
    animTimer += dt;
    if (animTimer >= 0.15) {
      animTimer -= 0.15;
      animFrame = (animFrame + 1) % 4;
      this.sprite = `machao_normal_${animFrame + 1}.png`;
    }

    // CD 条控制
    if (backSpearCount > 0) {
      const cdSec = this.getCD() / 1000;
      this.cdProgressOverride = Math.max(0, Math.min(1, throwTimer / cdSec));
    } else {
      this.cdProgressOverride = 0;
    }

    // 冲刺处理
    if (dashTimer > 0) {
      dashTimer -= dt;
      this.vel.x = dashVx;
      this.vel.y = dashVy;

      if (ps) {
        ps.emitBurst(this.pos.x, this.pos.y, '#cc6633', 5, 30, 15, 0.3);
      }

      if (frontSpear) {
        const angle = Math.atan2(dashVy, dashVx);
        frontSpear.pos.x = this.pos.x + Math.cos(angle) * 30;
        frontSpear.pos.y = this.pos.y + Math.sin(angle) * 30;
        frontSpear.rotation = angle + Math.PI / 2;
        frontSpear.vel.x = 0;
        frontSpear.vel.y = 0;
      }

      if (dashTimer <= 0) {
        dashTimer = 0;
        const spd = this.getSpeed();
        const a = Math.atan2(dashVy, dashVx);
        this.vel.x = Math.cos(a) * spd;
        this.vel.y = Math.sin(a) * spd;

        if (frontSpear) {
          frontSpear.alive = false;
          frontSpear = null;
          backSpearCount++;
        }
        skillMode = false;
        this.immune = false;
      }

      updateBackSpears(this);
      return weapons;
    }

    // 技能模式：冲刺前等待
    if (skillMode) {
      dashWaitTimer -= dt;
      this.vel.x = 0;
      this.vel.y = 0;

      if (frontSpear) {
        const dist = 30;
        frontSpear.pos.x = this.pos.x + Math.cos(dashAngle) * dist;
        frontSpear.pos.y = this.pos.y + Math.sin(dashAngle) * dist;
        frontSpear.rotation = dashAngle + Math.PI / 2;
        frontSpear.vel.x = 0;
        frontSpear.vel.y = 0;

        if (ps) {
          const r = frontSpear.rotation;
          const tipX = frontSpear.pos.x + 60 * Math.sin(r);
          const tipY = frontSpear.pos.y - 60 * Math.cos(r);
          ps.emitBurst(tipX, tipY, '#ff3333', 15, 40, 4, 0.3);
        }
      }

      if (dashWaitTimer <= 0) {
        dashWaitTimer = 0;
        if (frontSpear) {
          frontSpear.attackDamage = 60 + Math.floor(Math.random() * 21);
        }
        const dashSpeed = 1200;
        dashVx = Math.cos(dashAngle) * dashSpeed;
        dashVy = Math.sin(dashAngle) * dashSpeed;
        dashTimer = 0.2;
        this.vel.x = dashVx;
        this.vel.y = dashVy;

        if (ps) {
          ps.emitBurst(this.pos.x, this.pos.y, '#cc6633', 8, 120, 8, 0.4);
        }
      }

      updateBackSpears(this);
      return weapons;
    }

    // 普通模式：拾取墙上长枪
    for (let i = thrownSpears.length - 1; i >= 0; i--) {
      const s = thrownSpears[i];
      if (!s.alive) {
        thrownSpears.splice(i, 1);
        continue;
      }
      const speed = Math.sqrt(s.vel.x * s.vel.x + s.vel.y * s.vel.y);
      if (speed < 0.1 && checkRectCircleOverlap(s.pos, s.rectWidth, s.rectHeight, s.rotation, this.pos, this.radius)) {
        s.alive = false;
        thrownSpears.splice(i, 1);
        skillMode = true;
        dashWaitTimer = 0.5;
        this.vel.x = 0;
        this.vel.y = 0;
        if (this.enemy && this.enemy.alive) {
          const dx = this.enemy.pos.x - this.pos.x;
          const dy = this.enemy.pos.y - this.pos.y;
          const eDist = Math.sqrt(dx * dx + dy * dy);
          if (eDist > 0.01) {
            dashAngle = Math.atan2(dy, dx);
          }
        }
        this.immune = true;

        AudioManager.getInstance().playSkillVoice('machao');

        frontSpear = new Weapon(
          { x: this.pos.x, y: this.pos.y },
          { x: 0, y: 0 },
          5, '#cc8844', 0, 99999, this.team, 'machao_weapon.png'
        );
        frontSpear.hitboxType = 'rect';
        frontSpear.rectWidth = 6;
        frontSpear.rectHeight = 120;
        weapons.push(frontSpear);

        if (backSpearCount === 0 && !pickedUpFirst) {
          pickedUpFirst = true;
          throwTimer = 4;
        }

        if (ps) {
          ps.emitBurst(this.pos.x, this.pos.y, '#cc8844', 6, 100, 6, 0.4);
        }

        updateBackSpears(this);
        return weapons;
      }
    }

    // 普通模式：投掷长枪
    if (backSpearCount > 0) {
      throwTimer -= dt;
      if (throwTimer <= 0) {
        throwTimer = 4;
        if (this.enemy && this.enemy.alive) {
          const dx = this.enemy.pos.x - this.pos.x;
          const dy = this.enemy.pos.y - this.pos.y;
          const angle = Math.atan2(dy, dx);
          const atk = 40 + Math.floor(Math.random() * 11);

          const spear = new Weapon(
            { x: this.pos.x, y: this.pos.y },
            { x: Math.cos(angle) * 800, y: Math.sin(angle) * 800 },
            30, '#cc8844', atk, 99999, this.team, 'machao_weapon.png'
          );
          spear.stickToWall = true;
          spear.hitboxType = 'rect';
          spear.rectWidth = 6;
          spear.rectHeight = 120;
          spear.rotation = angle + Math.PI / 2;
          thrownSpears.push(spear);
          weapons.push(spear);
          backSpearCount--;

          this.lastSkillTime = currentTime;

          if (ps) {
            ps.emitBurst(this.pos.x, this.pos.y, '#cc6633', 4, 80, 5, 0.3);
          }
        }
      }
    }

    updateBackSpears(this);
    return weapons;
  };
}
