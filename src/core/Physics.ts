// ============================================================
// 物理引擎 — 碰撞检测与响应
// ============================================================

import { Vec2 } from '../types';

/** 两点距离的平方（避免开根号开销） */
export function distSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** 两点距离 */
export function dist(a: Vec2, b: Vec2): number {
  return Math.sqrt(distSq(a, b));
}

/** 向量归一化 */
export function normalize(v: Vec2): Vec2 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/** 墙体碰撞检测与反弹（考虑半径） */
export function resolveWallCollision(
  pos: Vec2,
  vel: Vec2,
  radius: number,
  mapLeft: number,
  mapRight: number,
  mapHeight: number,
  restitution: number = 1
): boolean {
  let collided = false;

  // 左墙
  if (pos.x - radius < mapLeft) {
    pos.x = mapLeft + radius;
    vel.x = -vel.x * restitution;
    applyWallBounceRandom(vel, 'x');
    collided = true;
  }
  // 右墙
  if (pos.x + radius > mapRight) {
    pos.x = mapRight - radius;
    vel.x = -vel.x * restitution;
    applyWallBounceRandom(vel, 'x');
    collided = true;
  }
  // 上墙
  if (pos.y - radius < 0) {
    pos.y = radius;
    vel.y = -vel.y * restitution;
    applyWallBounceRandom(vel, 'y');
    collided = true;
  }
  // 下墙
  if (pos.y + radius > mapHeight) {
    pos.y = mapHeight - radius;
    vel.y = -vel.y * restitution;
    applyWallBounceRandom(vel, 'y');
    collided = true;
  }

  return collided;
}

/**
 * 墙体反弹后对角度施加随机 ±20° 偏移（不越过法线）
 * @param vel 反弹后的速度向量
 * @param axis 碰撞的轴向：'x'=左右墙，'y'=上下墙
 */
function applyWallBounceRandom(vel: Vec2, axis: 'x' | 'y'): void {
  const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
  if (speed < 0.01) return;
  const angle = Math.atan2(vel.y, vel.x);
  const offset = (Math.random() - 0.5) * (Math.PI * 2 / 9); // ±20°
  const newAngle = angle + offset;

  // 确保不越过法线（即远离墙的方向分量符号不变）
  if (axis === 'x') {
    // 左右墙：cos(angle) 的符号必须与 vel.x 一致（朝内）
    if (Math.cos(newAngle) * vel.x >= 0) {
      vel.x = Math.cos(newAngle) * speed;
      vel.y = Math.sin(newAngle) * speed;
    }
  } else {
    // 上下墙：sin(angle) 的符号必须与 vel.y 一致（朝内）
    if (Math.sin(newAngle) * vel.y >= 0) {
      vel.x = Math.cos(newAngle) * speed;
      vel.y = Math.sin(newAngle) * speed;
    }
  }
}

export interface CollisionResult {
  /** 两球中心连线法线方向（从 a 指向 b，归一化） */
  normal: Vec2;
  /** 重叠深度 */
  overlap: number;
}

/**
 * 检测两个圆形是否碰撞
 * 返回碰撞信息，或 null
 */
export function detectCircleCollision(
  posA: Vec2,
  radiusA: number,
  posB: Vec2,
  radiusB: number
): CollisionResult | null {
  const dx = posB.x - posA.x;
  const dy = posB.y - posA.y;
  const dSq = dx * dx + dy * dy;
  const sumR = radiusA + radiusB;

  if (dSq >= sumR * sumR) return null;

  const d = Math.sqrt(dSq);
  // 防止除以 0
  if (d === 0) {
    return { normal: { x: 1, y: 0 }, overlap: sumR };
  }

  return {
    normal: { x: dx / d, y: dy / d },
    overlap: sumR - d,
  };
}

/**
 * 解决两个小球的碰撞（位置分离 + 速度反弹）
 *
 * 核心思路：碰撞后确保两球沿法线方向互相远离，像台球一样干净弹开。
 * 位置：推开至刚好不重叠 + 3px 缓冲。
 * 速度：只反转朝向对方的法线分量，切向分量保持不变。
 */
export function resolveBallCollision(
  posA: Vec2, velA: Vec2, massA: number,
  posB: Vec2, velB: Vec2, massB: number,
  _restitution: number = 1
): boolean {
  const dx = posB.x - posA.x;
  const dy = posB.y - posA.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const minDist = massA + massB; // radiusA + radiusB
  if (dist >= minDist) return false;

  const nx = dx / dist;
  const ny = dy / dist;

  // 1. 位置分离：推开至刚好不重叠 + 3px 缓冲
  const pushLen = (minDist - dist) / 2 + 3;
  posA.x -= nx * pushLen;
  posA.y -= ny * pushLen;
  posB.x += nx * pushLen;
  posB.y += ny * pushLen;

  // 2. 速度分离：反转指向对方的法线速度分量
  // 法线 n 从 A→B，所以：
  //   - 若 velA·n > 0，说明 A 正在朝 B 移动 → 反转该分量
  //   - 若 velB·n < 0，说明 B 正在朝 A 移动 → 反转该分量
  // 切向速度保持不变，确保台球般的斜碰效果
  const vnA = velA.x * nx + velA.y * ny;
  const vnB = velB.x * nx + velB.y * ny;

  if (vnA > 0) {
    velA.x -= 2 * vnA * nx;
    velA.y -= 2 * vnA * ny;
  }
  if (vnB < 0) {
    velB.x -= 2 * vnB * nx;
    velB.y -= 2 * vnB * ny;
  }

  return true;
}

/**
 * 矩形与圆形碰撞检测
 * 将圆形中心变换到矩形局部坐标系后，找矩形上最近点判断距离
 */
export function checkRectCircleOverlap(
  rectPos: Vec2,
  rectW: number,
  rectH: number,
  rectRotation: number,
  circlePos: Vec2,
  circleR: number
): boolean {
  // 圆形中心 → 矩形局部坐标（反向旋转）
  const dx = circlePos.x - rectPos.x;
  const dy = circlePos.y - rectPos.y;
  const cos = Math.cos(-rectRotation);
  const sin = Math.sin(-rectRotation);
  const localX = dx * cos - dy * sin;
  const localY = dy * cos + dx * sin;

  // 矩形上距离局部坐标点最近的点
  const halfW = rectW / 2;
  const halfH = rectH / 2;
  const closestX = Math.max(-halfW, Math.min(halfW, localX));
  const closestY = Math.max(-halfH, Math.min(halfH, localY));

  const distX = localX - closestX;
  const distY = localY - closestY;
  return (distX * distX + distY * distY) <= (circleR * circleR);
}

/**
 * 圆与圆碰撞检测（仅检测，不解决）
 * 用于触发器场景（如攻击判定）
 */
export function checkCircleOverlap(
  posA: Vec2,
  radiusA: number,
  posB: Vec2,
  radiusB: number
): boolean {
  return distSq(posA, posB) < (radiusA + radiusB) * (radiusA + radiusB);
}
