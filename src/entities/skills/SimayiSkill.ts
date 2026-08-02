// ============================================================
// 司马懿 — 暗影吸取
// ============================================================

import { Ball } from '../Ball';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';

export function injectSimayiSkill(ball: Ball): void {
  ball.onHitEnemy = function (target: Ball, currentTime: number, ps?: ParticleSystem): void {
    const dmg = this.rollDamage();
    target.takeDamage(dmg);
    this.totalDamageDealt += dmg;
    this.heal(dmg);
    this.lastAttackTime = currentTime;

    AudioManager.getInstance().playSkillVoice('simayi');

    if (ps) {
      ps.emitStream(
        target.pos.x, target.pos.y,
        this.pos.x, this.pos.y,
        '#bb55ff', 8, 4, 0.5
      );
    }
  };

  ball.onTakeDamage = function (_amount: number, _currentTime: number): void {
    this.speedBuffs.push({ amount: 30, remaining: 3 });
  };
}
