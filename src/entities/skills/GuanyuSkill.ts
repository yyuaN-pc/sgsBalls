// ============================================================
// 关羽 — 红怒
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';

export function injectGuanyuSkill(ball: Ball): void {
  ball.onHitEnemy = function (target: Ball, currentTime: number, ps?: ParticleSystem): void {
    const dmg = this.rollDamage();
    target.takeDamage(dmg);
    this.totalDamageDealt += dmg;
    this.lastAttackTime = currentTime;

    if (ps) {
      const color = this.furyTime > 0 ? '#ff4400' : '#44ff44';
      ps.emitBurst(target.pos.x, target.pos.y, color, 8, 120, 10, 0.4);
    }
  };

  ball.onTick = function (
    dt: number,
    _currentTime: number,
    _map: MapConfig,
    ps?: ParticleSystem
  ): Weapon[] {
    if (this.furyTime > 0) {
      this.furyTime -= dt;
      if (this.furyTime <= 0) {
        this.furyTime = 0;
        this.skillTimer = 0;
        this.skillFormActive = false;
        this.damageMultiplier = 1;
        this.speedMultiplier = 1;
        this.cdMultiplier = 1;
      }
    } else {
      if (this.skillTimer >= 8) {
        this.skillTimer = 0;
        this.furyTime = 2;
        this.skillFormActive = true;
        this.altSprite = 'guanyu_skill.png';
        this.spriteTimer = 2;
        this.damageMultiplier = 3;
        this.speedMultiplier = 3;
        this.cdMultiplier = 0.5;

        AudioManager.getInstance().playSkillVoice('guanyu');

        if (ps) {
          ps.emitBurst(this.pos.x, this.pos.y, '#ff2200', 20, 200, 12, 0.8);
        }
      }
    }

    return [];
  };
}
