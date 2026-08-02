// ============================================================
// 小球基类
// 每个具体小球继承此类并实现各自的技能逻辑
// ============================================================

import { Team, Vec2, MapConfig, BallConfigData, FloatingText } from '../types';
import { resolveWallCollision } from '../core/Physics';
import { ParticleSystem } from '../core/ParticleSystem';
import { AudioManager } from '../audio/AudioManager';
import { Weapon } from './Weapon';

export class Ball {
  // —— 基础属性 ——
  id: string;
  name: string;
  color: string;
  /** 贴图文件名（不含路径） */
  sprite?: string;
  radius: number;
  maxHP: number;
  hp: number;
  config: BallConfigData;
  team: Team;

  // —— 运动 ——
  pos: Vec2;
  vel: Vec2;

  // —— 战斗状态 ——
  /** 攻击碰撞 CD（毫秒时间戳），开局即冷却 */
  lastAttackTime: number = -99999;
  /** 技能 CD（毫秒时间戳），开局需等待冷却 */
  lastSkillTime: number = 0;
  alive: boolean = true;
  /** 死亡渐隐计时（秒），> 0 表示正在死亡动画中 */
  deathTimer: number = 0;
  /** 当前攻击伤害倍率（受技能影响） */
  damageMultiplier: number = 1;
  /** 当前速度倍率（受技能影响） */
  speedMultiplier: number = 1;
  /** 当前攻击冷却倍率（受技能影响，越小越快） */
  cdMultiplier: number = 1;

  // —— 技能状态 ——
  /** 技能计时器（秒） */
  skillTimer: number = 0;
  /** 红怒模式剩余时间（秒），仅关羽使用 */
  furyTime: number = 0;
  /** 形态切换贴图（如黄盖苦肉形态），spriteTimer > 0 时替代 sprite */
  altSprite?: string;
  /** 形态切换剩余时间（秒） */
  spriteTimer: number = 0;
  /** 速度增益 buff 列表（可叠加） */
  speedBuffs: { amount: number; remaining: number }[] = [];
  /** 怒气值（张飞专用） */
  rage: number = 0;
  /** 是否免疫伤害（张飞愤怒模式） */
  immune: boolean = false;
  /** 累计失血计数器（张飞怒气生成用） */
  cumulativeHpLoss: number = 0;
  /** 敌方小球引用（技能需要朝向敌人时用） */
  enemy?: Ball;
  /** 是否处于技能形态（技能形态期间不累计 CD） */
  skillFormActive: boolean = false;

  // —— 浮动数字 ——
  floatingTexts: FloatingText[] = [];
  /** 当前帧浮动数字累计数（用于分散位置避免重叠） */
  floatingTextFrameCount: number = 0;

  // —— 战斗统计 ——
  /** 本局累计造成伤害 */
  totalDamageDealt: number = 0;
  /** 本局累计受到伤害 */
  totalDamageReceived: number = 0;
  /** 本局累计治疗量 */
  totalHealingReceived: number = 0;
  /** 击退剩余位移（逐帧衰减，null=无击退） */
  knockbackRemaining: Vec2 | null = null;
  /** 背部长枪渲染数据（马超专用 - {x, y, rotation}[]） */
  backSpears?: { x: number; y: number; rotation: number }[];
  /** CD 进度覆盖（马超专用：无枪时隐藏 CD 条） */
  cdProgressOverride: number | undefined = undefined;

  constructor(config: BallConfigData, team: Team, spawnPos: Vec2, spawnVel: Vec2) {
    this.config = config;
    this.id = config.id;
    this.name = config.name;
    this.color = config.color;
    this.sprite = config.sprite;
    this.radius = config.radius;
    this.maxHP = config.maxHP;
    this.hp = config.maxHP;
    this.team = team;
    this.pos = { ...spawnPos };
    this.vel = { ...spawnVel };
  }

  /** 获取当前速度（考虑倍率 + 增益 buff） */
  getSpeed(): number {
    let buffTotal = 0;
    for (const b of this.speedBuffs) {
      buffTotal += b.amount;
    }
    return (this.config.spd + buffTotal) * this.speedMultiplier;
  }

  /** 获取当前伤害范围（考虑倍率） */
  getDamage(): [number, number] | number {
    const dmg = this.config.attackDamage;
    if (typeof dmg === 'number') {
      return dmg * this.damageMultiplier;
    }
    return [dmg[0] * this.damageMultiplier, dmg[1] * this.damageMultiplier];
  }

  /** 获取当前攻击冷却（考虑倍率） */
  getCD(): number {
    return this.config.attackCD * this.cdMultiplier;
  }

  /** 计算技能 CD 进度（0~1），0=就绪，1=满 CD */
  calcCDProgress(currentTimeMs: number): number {
    if (this.cdProgressOverride !== undefined) return this.cdProgressOverride;
    if (this.id === 'zhangfei') return 0; // 张飞用怒气条代替
    if (this.id === 'guanyu') {
      // 关羽的 CD 周期由 skillTimer (8s) 控制，技能形态期间不计 CD
      if (this.skillFormActive) return 0;
      return Math.max(0, Math.min(1, 1 - this.skillTimer / 8));
    }
    // 其他角色按 lastSkillTime 计算
    const cd = this.getCD();
    if (cd <= 0) return 0;
    const elapsed = currentTimeMs - this.lastSkillTime;
    return Math.max(0, Math.min(1, 1 - elapsed / cd));
  }

  /** 计算一个伤害范围内的随机值 */
  rollDamage(): number {
    const dmg = this.getDamage();
    if (typeof dmg === 'number') return dmg;
    return dmg[0] + Math.random() * (dmg[1] - dmg[0]);
  }

  /**
   * 每帧更新
   * @param dt 时间增量（秒）
   * @param map 地图配置
   * @param particleSystem 粒子系统（子类技能可调用）
   * @param mapLeft 左墙边界（默认 0）
   * @param mapRight 右墙边界（默认 map.width）
   */
  update(dt: number, map: MapConfig, particleSystem?: ParticleSystem, mapLeft: number = 0, mapRight: number = map.width): void {
    // 每帧重置浮动数字计数器，用于分散位置
    this.floatingTextFrameCount = 0;

    // 死亡渐隐中：不移动、不碰撞、不攻击
    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        this.deathTimer = 0;
        this.alive = false;
      }
      return;
    }

    // 移动
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    // 墙体碰撞
    resolveWallCollision(this.pos, this.vel, this.radius, mapLeft, mapRight, map.height);

    // 更新技能计时（技能形态期间不累计）
    if (!this.skillFormActive) {
      this.skillTimer += dt;
    }

    // 更新形态切换计时
    if (this.spriteTimer > 0) {
      this.spriteTimer -= dt;
      if (this.spriteTimer <= 0) {
        this.spriteTimer = 0;
        this.altSprite = undefined;
      }
    }

    // 更新速度 buff 计时
    for (let i = this.speedBuffs.length - 1; i >= 0; i--) {
      this.speedBuffs[i].remaining -= dt;
      if (this.speedBuffs[i].remaining <= 0) {
        this.speedBuffs.splice(i, 1);
      }
    }
  }

  /** 受到伤害 */
  takeDamage(amount: number): void {
    if (this.immune) return;
    this.hp = Math.max(0, this.hp - amount);
    this.totalDamageReceived += amount;
    this.cumulativeHpLoss += amount;

    // 播放伤害音效
    if (amount > 0) {
      AudioManager.getInstance().playEffect('damage', 0.4);
    }
    // 添加浮动伤害数字（使用计数器分散位置）
    if (amount > 0) {
      const idx = this.floatingTextFrameCount++;
      const row = Math.floor(idx / 2);
      const col = idx % 2;
      this.floatingTexts.push({
        x: this.pos.x + (col === 0 ? -20 : 20) + (Math.random() - 0.5) * 10,
        y: this.pos.y - this.radius - 20 - row * 22,
        text: `-${Math.round(amount)}`,
        color: '#ff4444',
        life: 1.0,
        maxLife: 1.0,
        isHeal: false,
      });
    }
    if (this.hp <= 0 && this.deathTimer === 0) {
      this.deathTimer = 1; // 1 秒渐隐
      // 死亡语音
      AudioManager.getInstance().playDeadVoice(this.config.id);
    }
    // 触发受到伤害回调
    this.onTakeDamage(amount, Date.now());
  }

  /** 治疗（无上限，可超出初始最大血量） */
  heal(amount: number): void {
    this.hp += amount;
    this.totalHealingReceived += amount;
    // 添加浮动治疗数字（使用计数器分散位置）
    if (amount > 0) {
      const idx = this.floatingTextFrameCount++;
      const row = Math.floor(idx / 2);
      const col = idx % 2;
      this.floatingTexts.push({
        x: this.pos.x + (col === 0 ? -25 : 25) + (Math.random() - 0.5) * 10,
        y: this.pos.y - this.radius - 20 - row * 22,
        text: `+${Math.round(amount)}`,
        color: '#44ff44',
        life: 1.0,
        maxLife: 1.0,
        isHeal: true,
      });
    }
  }

  /** 攻击命中对手时调用（由 BattleManager 触发） */
  onHitEnemy(_target: Ball, _currentTime: number, _particleSystem?: ParticleSystem): void {
    // 由子类覆写
  }

  /** 受到伤害时调用（由 takeDamage 触发） */
  onTakeDamage(_amount: number, _currentTime: number, _particleSystem?: ParticleSystem): void {
    // 由子类覆写
  }

  /** 定时技能（由 BattleManager 每帧调用） */
  onTick(_dt: number, _currentTime: number, _map: MapConfig, _particleSystem?: ParticleSystem, _mapLeft?: number, _mapRight?: number): Weapon[] {
    // 由子类覆写，返回生成的武器实体列表
    return [];
  }

  /** 重置到初始状态 */
  reset(spawnPos: Vec2, spawnVel: Vec2): void {
    this.hp = this.maxHP;
    this.pos = { ...spawnPos };
    this.vel = { ...spawnVel };
    this.alive = true;
    this.deathTimer = 0;
    this.lastAttackTime = -99999;
    this.lastSkillTime = 0;
    this.damageMultiplier = 1;
    this.speedMultiplier = 1;
    this.cdMultiplier = 1;
    this.skillTimer = 0;
    this.furyTime = 0;
    this.altSprite = undefined;
    this.spriteTimer = 0;
    this.speedBuffs = [];
    this.rage = 0;
    this.immune = false;
    this.skillFormActive = false;
    this.cumulativeHpLoss = 0;
    this.floatingTexts = [];
    this.knockbackRemaining = null;
  }
}
