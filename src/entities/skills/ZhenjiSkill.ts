// ============================================================
// 甄姬 — 洛神
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig, Vec2 } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';

export function injectZhenjiSkill(ball: Ball): void {
  let cardDamage = 40;
  let cardTimer = 0;
  let dashTimer = 0;
  let dashVx = 0;
  let dashVy = 0;
  let exitAfterDash = false;
  let animTimer = 0;
  let animFrame = 0;

  ball.onHitEnemy = function (_target: Ball, _currentTime: number, _ps?: ParticleSystem): void {
    // 普通模式不造成碰撞伤害
  };

  ball.onTick = function (
    dt: number,
    _currentTime: number,
    map: MapConfig,
    ps?: ParticleSystem,
    mapLeft?: number,
    mapRight?: number
  ): Weapon[] {
    const weapons: Weapon[] = [];
    const effectiveLeft = mapLeft ?? 0;
    const effectiveRight = mapRight ?? map.width;

    // 普通形态循环动画
    animTimer += dt;
    if (animTimer >= 0.15) {
      animTimer -= 0.15;
      animFrame = (animFrame + 1) % 4;
      this.sprite = `zhenji_normal_${animFrame + 1}.png`;
    }

    // 快速移动处理
    if (dashTimer > 0) {
      dashTimer -= dt;
      this.vel.x = dashVx;
      this.vel.y = dashVy;

      if (ps) {
        ps.emitBurst(this.pos.x, this.pos.y, '#00b7ffff', 3, 30, 15, 0.3);
      }

      if (dashTimer <= 0) {
        dashTimer = 0;
        const spd = this.getSpeed();
        const dashAngle = Math.atan2(dashVy, dashVx);
        this.vel.x = Math.cos(dashAngle) * spd;
        this.vel.y = Math.sin(dashAngle) * spd;
        if (exitAfterDash) {
          exitAfterDash = false;
          this.skillFormActive = false;
          this.lastSkillTime = _currentTime;
          this.altSprite = undefined;
          this.spriteTimer = 0;
          cardTimer = 0;
          cardDamage = 40;
        }
      }
      return weapons;
    }

    if (this.skillFormActive) {
      this.altSprite = 'zhenji_skill.png';
      this.spriteTimer = 999;

      cardTimer -= dt;
      if (cardTimer <= 0) {
        cardTimer = 1;

        const isRed = Math.random() < 0.5;
        const card = new Weapon(
          { x: this.pos.x, y: this.pos.y },
          { x: 0, y: 0 },
          20,
          isRed ? '#ff4444' : '#444444',
          cardDamage,
          1,
          this.team,
          isRed ? 'zhenji_weapon_red.png' : 'zhenji_weapon_black.png'
        );
        weapons.push(card);

        if (ps) {
          ps.emitBurst(this.pos.x, this.pos.y, isRed ? '#ff4444' : '#888888', 6, 100, 5, 0.4);
        }
        AudioManager.getInstance().playSkillVoice('zhenji');

        if (this.enemy && this.enemy.alive) {
          const dx = this.pos.x - this.enemy.pos.x;
          const dy = this.pos.y - this.enemy.pos.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0.01) {
            let angle = Math.atan2(dy, dx);

            const margin = this.radius + 5;
            let validAngle = angle;
            let foundValid = false;

            const tx = this.pos.x + Math.cos(angle) * 300;
            const ty = this.pos.y + Math.sin(angle) * 300;
            if (tx >= effectiveLeft + margin && tx <= effectiveRight - margin &&
                ty >= margin && ty <= map.height - margin) {
              foundValid = true;
            }

            if (!foundValid) {
              for (let step = 1; step <= 12; step++) {
                let ok = false;
                for (const sign of [1, -1]) {
                  const testAngle = angle + sign * step * (Math.PI / 12);
                  const testX = this.pos.x + Math.cos(testAngle) * 300;
                  const testY = this.pos.y + Math.sin(testAngle) * 300;
                  if (testX >= effectiveLeft + margin && testX <= effectiveRight - margin &&
                      testY >= margin && testY <= map.height - margin) {
                    validAngle = testAngle;
                    ok = true;
                    break;
                  }
                }
                if (ok) { foundValid = true; break; }
              }
            }

            dashVx = Math.cos(validAngle) * 800;
            dashVy = Math.sin(validAngle) * 800;
            dashTimer = 0.2;
            this.vel.x = dashVx;
            this.vel.y = dashVy;
          }
        }

        cardDamage += 15 + Math.floor(Math.random() * 11);

        if (isRed) {
          exitAfterDash = true;
        }
      }
    } else {
      this.altSprite = undefined;

      if (this.skillTimer >= 5) {
        this.skillTimer = 0;
        this.skillFormActive = true;
        cardTimer = 0;
        cardDamage = 33;
      }
    }

    return weapons;
  };
}
