// ============================================================
// 黄盖 — 苦肉计
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';

export function injectHuanggaiSkill(ball: Ball): void {
  ball.onTick = function (
    _dt: number,
    currentTime: number,
    _map: MapConfig,
    ps?: ParticleSystem
  ): Weapon[] {
    const weapons: Weapon[] = [];
    const cd = this.getCD();

    if (currentTime - this.lastSkillTime >= cd) {
      this.takeDamage(20);
      this.lastSkillTime = currentTime;
      AudioManager.getInstance().playSkillVoice('huanggai');
      this.altSprite = 'huanggai_skill.png';
      this.spriteTimer = 0.5;

      for (let i = 0; i < 2; i++) {
        const atk = 20 + Math.floor(Math.random() * 31);
        const angle = Math.random() * Math.PI * 2;
        const speed = 100 + Math.random() * 200;
        const weapon = new Weapon(
          { x: this.pos.x, y: this.pos.y },
          { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
          20, '#ff6666', atk, 1, this.team, 'huanggai_weapon.png'
        );
        weapons.push(weapon);
      }

      if (ps) {
        ps.emitBurst(this.pos.x, this.pos.y, '#ff4444', 12, 150, 10, 0.6);
        ps.emitBurst(this.pos.x, this.pos.y, '#ffaa00', 8, 100, 8, 0.4);
      }
    }

    return weapons;
  };
}
