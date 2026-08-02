// ============================================================
// 徐盛 — 破军
// ============================================================

import { Ball } from '../Ball';
import { Weapon } from '../Weapon';
import { MapConfig, Vec2 } from '../../types';
import { ParticleSystem } from '../../core/ParticleSystem';
import { AudioManager } from '../../audio/AudioManager';
import { checkCircleOverlap } from '../../core/Physics';

export function injectXushengSkill(ball: Ball): void {
  let hadInitialSword = false;
  let hadInitialWine = false;
  let swordWeapon: Weapon | null = null;
  let wineWeapon: Weapon | null = null;
  let swordActive = false;
  let swordAngle = 0;
  let skillState = false;
  let damageBonus = 0;
  let lastHitDetectedTime = 0;
  let lastVoiceTime = 0;
  let speedBuffIndex = -1;

  function randomSpawnPos(effectiveLeft: number, effectiveRight: number, mapHeight: number): Vec2 {
    const margin = 60;
    const effectiveW = effectiveRight - effectiveLeft;
    return {
      x: effectiveLeft + margin + Math.random() * (effectiveW - margin * 2),
      y: margin + Math.random() * (mapHeight - margin * 2),
    };
  }

  ball.onHitEnemy = function (_target: Ball, _currentTime: number, _ps?: ParticleSystem): void {};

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

    // 初始生成
    if (!hadInitialSword) {
      hadInitialSword = true;
      const sp = randomSpawnPos(effectiveLeft, effectiveRight, map.height);
      swordWeapon = new Weapon(sp, { x: 0, y: 0 }, 20, '#888888', 0, 99999, this.team, 'gudingdao.png');
      weapons.push(swordWeapon);
    }
    if (!hadInitialWine) {
      hadInitialWine = true;
      const sp = randomSpawnPos(effectiveLeft, effectiveRight, map.height);
      wineWeapon = new Weapon(sp, { x: 0, y: 0 }, 15, '#ffcc00', 0, 99999, this.team, 'wine.png');
      weapons.push(wineWeapon);
    }

    // 拾取检测
    if (swordWeapon && swordWeapon.alive && !swordActive) {
      if (checkCircleOverlap(this.pos, this.radius, swordWeapon.pos, swordWeapon.radius)) {
        swordActive = true;
        swordWeapon.attackDamage = 80 + Math.floor(Math.random() * 21);
        swordWeapon.knockbackForce = 200;
        if (ps) ps.emitBurst(this.pos.x, this.pos.y, '#ffcc66', 8, 120, 8, 0.5);
      }
    }

    if (wineWeapon && wineWeapon.alive) {
      if (checkCircleOverlap(this.pos, this.radius, wineWeapon.pos, wineWeapon.radius)) {
        wineWeapon.alive = false;
        wineWeapon = null;
        skillState = true;
        lastHitDetectedTime = _currentTime;
        damageBonus = 40 + Math.floor(Math.random() * 11);
        this.altSprite = 'xusheng_skill.png';
        this.spriteTimer = 999;
        this.speedBuffs.push({ amount: 30, remaining: 99999 });
        speedBuffIndex = this.speedBuffs.length - 1;
        if (ps) ps.emitBurst(this.pos.x, this.pos.y, '#ffcc00', 10, 150, 8, 0.6);
      }
    }

    // 古锭刀旋转
    if (swordActive && swordWeapon && swordWeapon.alive) {
      swordAngle += (2 * Math.PI) * dt;
      const orbitR = 75;
      swordWeapon.pos.x = this.pos.x + Math.cos(swordAngle) * orbitR;
      swordWeapon.pos.y = this.pos.y + Math.sin(swordAngle) * orbitR;
      swordWeapon.rotation = swordAngle + Math.PI;
      if (this.enemy) {
        const dx = this.enemy.pos.x - this.pos.x;
        const dy = this.enemy.pos.y - this.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0.01) {
          swordWeapon.knockbackDir = { x: dx / dist, y: dy / dist };
        }
      }
      const baseDmg = 80 + Math.floor(Math.random() * 21);
      swordWeapon.attackDamage = baseDmg + (skillState ? damageBonus : 0);
    }

    // 命中检测
    if (skillState && swordWeapon && swordWeapon.getLastHitTime() > lastHitDetectedTime) {
      lastHitDetectedTime = swordWeapon.getLastHitTime();
      skillState = false;
      damageBonus = 0;
      this.altSprite = undefined;
      this.spriteTimer = 0;
      if (speedBuffIndex >= 0 && speedBuffIndex < this.speedBuffs.length) {
        this.speedBuffs.splice(speedBuffIndex, 1);
        speedBuffIndex = -1;
      }
      const sp = randomSpawnPos(effectiveLeft, effectiveRight, map.height);
      wineWeapon = new Weapon(sp, { x: 0, y: 0 }, 15, '#ffcc00', 0, 99999, this.team, 'wine.png');
      weapons.push(wineWeapon);
      if (ps) ps.emitBurst(this.pos.x, this.pos.y, '#ffaa44', 8, 100, 8, 0.4);
    }

    // 语音触发
    if (swordActive && swordWeapon && swordWeapon.getLastHitTime() > lastVoiceTime) {
      lastVoiceTime = swordWeapon.getLastHitTime();
      AudioManager.getInstance().playSkillVoice('xusheng');
    }

    return weapons;
  };
}
