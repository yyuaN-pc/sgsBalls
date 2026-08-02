// ============================================================
// 类型定义
// ============================================================

/** 攻击类型枚举 */
export enum AttackType {
  Melee = 'melee',       // 近战碰撞
  Range = 'range',       // 远程弹射
  AOE = 'aoe',           // 范围攻击
  Drain = 'drain',       // 吸取
  Summon = 'summon',     // 召唤（如黄盖的武器）
}

/** 小球配置接口 */
export interface BallConfigData {
  id: string;
  name: string;
  color: string;
  radius: number;          // px
  maxHP: number;
  spd: number;             // 像素/秒
  attackType: AttackType;
  attackDamage: [number, number] | number;  // [min, max] 或固定值
  attackCD: number;        // 毫秒
  skill: BallSkill | null;
  /** 贴图文件名（不含路径），如 'guanyu_normal.png'，为空则使用纯色圆形 */
  sprite?: string;
}

/** 技能定义 */
export interface BallSkill {
  name: string;
  description: string;
  type: 'timed' | 'passive' | 'onHit';
  /** 技能具体逻辑由 Ball 子类实现，这里仅做配置描述 */
}

/** 武器实体配置 */
export interface WeaponConfig {
  attackDamage: number;
  durability: number;
  radius: number;
  color: string;
  /** 贴图文件名（不含路径），为空则使用纯色圆形 */
  sprite?: string;
}

/** 地图配置 */
export interface MapConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  spawnA: { x: number; y: number };
  spawnB: { x: number; y: number };
  backgroundColor: string;
}

/** 阵营枚举 */
export enum Team {
  A = 'A',
  B = 'B',
}

/** 向量 */
export interface Vec2 {
  x: number;
  y: number;
}

/** 粒子定义 */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;     // 剩余生命（秒）
  maxLife: number;
  color: string;
  size: number;
}

/** 游戏状态 */
export enum GameState {
  Menu = 'menu',
  Selecting = 'selecting',
  Fighting = 'fighting',
  Result = 'result',
}

/** 页面路由事件 */
export enum PageEvent {
  StartBattle = 'startBattle',
  Fight = 'fight',
  BackToMenu = 'backToMenu',
  Rematch = 'rematch',
}

/** 浮动数字文字 */
export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;      // 剩余显示时间（秒）
  maxLife: number;
  /** 是否表示治疗（数字前加 +） */
  isHeal: boolean;
}
