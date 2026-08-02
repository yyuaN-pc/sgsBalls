// ============================================================
// 竞技场地图 — 从 JSON 数据层加载
// ============================================================

import mapsRaw from '../data/maps.json';
import { MapConfig } from '../types';

export const ARENA_MAP: MapConfig = mapsRaw[0] as MapConfig;

export const HYDRAULIC_PRESS_MAP: MapConfig = mapsRaw[1] as MapConfig;

/** 所有地图列表 */
export const MAP_LIST: MapConfig[] = mapsRaw as MapConfig[];

/** 根据 id 查找地图 */
export function getMapConfig(id: string): MapConfig | undefined {
  return MAP_LIST.find((m) => m.id === id);
}
