// ============================================================
// 张飞 — 咆哮
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';

export function injectZhangfeiSkill(ball: Ball): void {
  let rageTimer = 0;
  let angryDuration = 0;
  let cardTimer = 0;
  let prevHpLoss = 0;

  ball.onHitEnemy = function (_target: Ball, _currentTime: number, _ps?: ParticleSystem): void {
    // 普通模式不造成碰撞伤害
  };

  ball.onTick = function (
    dt: number,
    _currentTime: number,
    _map: MapConfig,
    ps?: ParticleSystem
  ): Weapon[] {
    const weapons: Weapon[] = [];

    if (angryDuration > 0) {
      angryDuration -= dt;
      this.immune = true;
      this.vel.x = 0;
      this.vel.y = 0;
      this.altSprite = 'zhangfei_skill.png';
      this.spriteTimer = angryDuration;

      cardTimer -= dt;
      if (cardTimer <= 0) {
        cardTimer = 0.15;
        if (this.enemy && this.enemy.alive) {
          const dx = this.enemy.pos.x - this.pos.x;
          const dy = this.enemy.pos.y - this.pos.y;
          const baseAngle = Math.atan2(dy, dx);
          const offset = (Math.random() - 0.5) * (Math.PI / 3);
          const angle = baseAngle + offset;
          const nx = Math.cos(angle);
          const ny = Math.sin(angle);
          const card = new Weapon(
            { x: this.pos.x, y: this.pos.y },
            { x: nx * 600, y: ny * 600 },
            20, '#ff8800', 15, 1, this.team, 'zhangfei_weapon.png'
          );
          card.destroyOnWall = true;
          weapons.push(card);

          if (ps) ps.emitBurst(this.pos.x, this.pos.y, '#ff8800', 4, 80, 5, 0.3);
        }
      }

      if (angryDuration <= 0) {
        angryDuration = 0;
        this.immune = false;
        this.rage = 0;
        rageTimer = 0;
        cardTimer = 0;
        const angle = Math.random() * Math.PI * 2;
        const spd = this.getSpeed();
        this.vel.x = Math.cos(angle) * spd;
        this.vel.y = Math.sin(angle) * spd;
        if (ps) ps.emitBurst(this.pos.x, this.pos.y, '#ffaa00', 12, 150, 10, 0.6);
      }
    } else {
      this.immune = false;

      rageTimer += dt;
      if (rageTimer >= 3) {
        rageTimer = 0;
        this.rage++;
      }

      const lost = this.cumulativeHpLoss - prevHpLoss;
      if (lost >= 50) {
        const gained = Math.floor(lost / 50);
        this.rage += gained;
        prevHpLoss += gained * 50;
      }

      if (this.rage >= 5) {
        angryDuration = 3;
        cardTimer = 0.15;
        AudioManager.getInstance().playSkillVoice('zhangfei');
      }
    }

    return weapons;
  };
}
