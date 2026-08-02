// ============================================================
// 小球配置 — 从 JSON 数据层加载
// ============================================================

import type { BallConfigData } from '../types';
import { getBallConfigData, getBallConfigById as getById } from '../data';

/** 所有小球的配置数组（从 JSON 加载） */
export const BALL_CONFIGS: BallConfigData[] = getBallConfigData();

/** 根据 id 查找配置 */
export function getBallConfig(id: string): BallConfigData | undefined {
  return getById(id);
}
