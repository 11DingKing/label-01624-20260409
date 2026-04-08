/**
 * 俄罗斯方块 - 旋转系统
 * 
 * 实现 SRS (Super Rotation System) 旋转规则
 * 
 * 旋转原理：
 * 1. 每个方块预计算了所有旋转状态
 * 2. 旋转 = 切换到下一个/上一个旋转状态索引
 * 3. 如果旋转后发生碰撞，尝试 Wall Kick（墙踢）
 * 4. Wall Kick 是一系列预定义的偏移位置
 */

import { PieceType } from './types';
import { getRotationCount, getPieceShape } from './pieces';
import { checkCollision } from './collision';

/**
 * Wall Kick 偏移数据
 * 
 * 标准 SRS Wall Kick 表
 * 格式：[dx, dy]，正 x 向右，正 y 向下
 * 
 * 对于 J, L, S, T, Z 方块
 */
const WALL_KICK_JLSTZ: Record<string, [number, number][]> = {
  // 0->1 (0度顺时针到90度)
  '0->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  // 1->0 (90度逆时针到0度)
  '1->0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  // 1->2 (90度顺时针到180度)
  '1->2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  // 2->1 (180度逆时针到90度)
  '2->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  // 2->3 (180度顺时针到270度)
  '2->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  // 3->2 (270度逆时针到180度)
  '3->2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  // 3->0 (270度顺时针到0度)
  '3->0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  // 0->3 (0度逆时针到270度)
  '0->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
};

/**
 * I 方块的 Wall Kick 数据（特殊处理）
 */
const WALL_KICK_I: Record<string, [number, number][]> = {
  '0->1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1->0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1->2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2->1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2->3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3->2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3->0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0->3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
};

/**
 * 计算新的旋转状态索引
 * 
 * @param type 方块类型
 * @param currentRotation 当前旋转状态
 * @param clockwise 是否顺时针旋转
 * @returns 新的旋转状态索引
 */
export function getNextRotation(
  type: PieceType,
  currentRotation: number,
  clockwise: boolean
): number {
  const rotationCount = getRotationCount(type);
  
  if (clockwise) {
    return (currentRotation + 1) % rotationCount;
  } else {
    return (currentRotation - 1 + rotationCount) % rotationCount;
  }
}

/**
 * 尝试旋转方块
 * 
 * @param board 游戏板
 * @param type 方块类型
 * @param currentRotation 当前旋转状态
 * @param x 当前 x 坐标
 * @param y 当前 y 坐标
 * @param clockwise 是否顺时针
 * @returns 成功返回 { rotation, x, y }，失败返回 null
 */
export function tryRotate(
  board: number[],
  type: PieceType,
  currentRotation: number,
  x: number,
  y: number,
  clockwise: boolean
): { rotation: number; x: number; y: number } | null {
  const newRotation = getNextRotation(type, currentRotation, clockwise);
  const newShape = getPieceShape(type, newRotation);
  
  // O 方块不需要旋转
  if (type === PieceType.O) {
    return { rotation: newRotation, x, y };
  }
  
  // 获取 Wall Kick 数据
  const kickData = getWallKickData(type, currentRotation, newRotation, clockwise);
  
  // 尝试每个 Wall Kick 偏移
  for (const [dx, dy] of kickData) {
    const newX = x + dx;
    const newY = y + dy;
    
    if (!checkCollision(board, newShape, newX, newY)) {
      return { rotation: newRotation, x: newX, y: newY };
    }
  }
  
  // 所有 Wall Kick 都失败
  return null;
}

/**
 * 获取 Wall Kick 偏移数据
 */
function getWallKickData(
  type: PieceType,
  fromRotation: number,
  toRotation: number,
  clockwise: boolean
): [number, number][] {
  const key = `${fromRotation}->${toRotation}`;
  
  if (type === PieceType.I) {
    return WALL_KICK_I[key] || [[0, 0]];
  }
  
  return WALL_KICK_JLSTZ[key] || [[0, 0]];
}

/**
 * 简化版旋转（不使用 Wall Kick）
 * 用于快速检测或简单模式
 */
export function simpleRotate(
  board: number[],
  type: PieceType,
  currentRotation: number,
  x: number,
  y: number,
  clockwise: boolean
): { rotation: number; x: number; y: number } | null {
  const newRotation = getNextRotation(type, currentRotation, clockwise);
  const newShape = getPieceShape(type, newRotation);
  
  // 只尝试原位置和基本偏移
  const simpleKicks: [number, number][] = [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [-1, -1],
    [1, -1]
  ];
  
  for (const [dx, dy] of simpleKicks) {
    const newX = x + dx;
    const newY = y + dy;
    
    if (!checkCollision(board, newShape, newX, newY)) {
      return { rotation: newRotation, x: newX, y: newY };
    }
  }
  
  return null;
}
