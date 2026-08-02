// ============================================================
// 小球工厂 — 根据配置创建带有技能逻辑的 Ball 实例
// (技能逻辑委托到 src/entities/skills/ 各文件)
// ============================================================

import { Ball } from './Ball';
import { Team, Vec2 } from '../types';
import { getBallConfig } from './BallConfig';
import { injectSimayiSkill } from './skills/SimayiSkill';
import { injectHuanggaiSkill } from './skills/HuanggaiSkill';
import { injectGuanyuSkill } from './skills/GuanyuSkill';
import { injectZhangfeiSkill } from './skills/ZhangfeiSkill';
import { injectZhenjiSkill } from './skills/ZhenjiSkill';
import { injectXushengSkill } from './skills/XushengSkill';
import { injectMachaoSkill } from './skills/MachaoSkill';

type SkillInjector = (ball: Ball) => void;

/** 技能注册表：英雄 id → 注入函数 */
const skillRegistry: Record<string, SkillInjector> = {
  simayi: injectSimayiSkill,
  huanggai: injectHuanggaiSkill,
  guanyu: injectGuanyuSkill,
  zhangfei: injectZhangfeiSkill,
  zhenji: injectZhenjiSkill,
  xusheng: injectXushengSkill,
  machao: injectMachaoSkill,
};

/**
 * 创建一个小球实例，并注入其特定的技能逻辑
 */
export function createBall(
  configId: string,
  team: Team,
  spawnPos: Vec2,
  spawnVel: Vec2
): Ball {
  const config = getBallConfig(configId);
  if (!config) {
    throw new Error(`未知的小球配置: ${configId}`);
  }

  const ball = new Ball(config, team, spawnPos, spawnVel);

  const injector = skillRegistry[config.id];
  if (injector) {
    injector(ball);
  }

  return ball;
}

/** 注册自定义技能（扩展点） */
export function registerSkill(heroId: string, injector: SkillInjector): void {
  skillRegistry[heroId] = injector;
}
