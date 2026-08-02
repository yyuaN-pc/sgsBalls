// ============================================================
// 数据中心 — 类型化访问所有 JSON 配置
// ============================================================

import ballsRaw from './balls.json';
import heroStatsRaw from './hero-stats.json';
import uiTextRaw from './ui-text.json';
import type { BallConfigData, BallSkill, AttackType } from '../types';

// ---- 类型定义 ----

export interface ParticleConfig {
  color: string;
  count: number;
  speed: number;
  size: number;
  life: number;
}

export interface HeroStats {
  [heroId: string]: Record<string, any>;
}

// ---- 从 JSON 映射 AttackType ----

const attackTypeMap: Record<string, AttackType> = {
  melee: 0 as any, // AttackType.Melee
  range: 1 as any,
  aoe: 2 as any,
  drain: 3 as any,
  summon: 4 as any,
};

function parseAttackType(raw: string): AttackType {
  return attackTypeMap[raw] as unknown as AttackType;
}

// ---- Ball 配置 ----

const ballsData: BallConfigData[] = (ballsRaw as any[]).map((item) => ({
  ...item,
  attackType: parseAttackType(item.attackType),
  skill: item.skill as BallSkill,
}));

export function getBallConfigData(): BallConfigData[] {
  return ballsData;
}

export function getBallConfigById(id: string): BallConfigData | undefined {
  return ballsData.find((c) => c.id === id);
}

// ---- 英雄数值参数 ----

const heroStats = heroStatsRaw as HeroStats;

export function getHeroStats(heroId: string): Record<string, any> | undefined {
  return heroStats[heroId];
}

export function getHeroStat<T = number>(heroId: string, key: string): T | undefined {
  return heroStats[heroId]?.[key] as T;
}

export function getHeroParticle(heroId: string, key: string): ParticleConfig | undefined {
  const data = heroStats[heroId]?.[key];
  if (!data) return undefined;
  return data as ParticleConfig;
}

// ---- UI 文字 ----

export const UI_TEXT = uiTextRaw as any;

export function getHeroDisplayName(id: string): string {
  return (UI_TEXT.heroNames as Record<string, string>)[id] || id;
}

export function getHeroAnimFrames(id: string): string[] | undefined {
  return (UI_TEXT.heroAnimFrames as Record<string, string[]>)[id];
}

export function isWeaponHideNumber(sprite: string | undefined): boolean {
  if (!sprite) return false;
  return (UI_TEXT.weaponHideNumbers as string[]).includes(sprite);
}
