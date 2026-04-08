/**
 * 俄罗斯方块 - 碰撞检测模块
 * 
 * 核心思想：使用位运算进行高效碰撞检测
 * 
 * 游戏板表示：
 * - board[row] 是一个数字，每个 bit 代表一个格子
 * - bit = 1 表示有方块，bit = 0 表示空
 * - bit 0 是最右边的格子
 * 
 * 碰撞检测：
 * - 将方块的行数据左移到正确位置
 * - 与游戏板行进行 AND 运算
 * - 结果非零表示碰撞
 */

import { BOARD_WIDTH, BOARD_HEIGHT } from './types';

/**
 * 检测方块是否与游戏板或边界碰撞
 * 
 * @param board 游戏板数组
 * @param shape 方块形状（4行二进制数据）
 * @param x 方块左上角 x 坐标
 * @param y 方块左上角 y 坐标
 * @returns 是否发生碰撞
 * 
 * 位运算原理：
 * 1. 方块的每行是 4 bit，从左到右是 bit3 到 bit0
 * 2. 游戏板每行是 10 bit，从左到右是 bit9 到 bit0
 * 3. 将方块行左移 (BOARD_WIDTH - 4 - x) 位对齐
 * 4. 与游戏板行 AND，非零即碰撞
 */
export function checkCollision(
  board: number[],
  shape: number[],
  x: number,
  y: number
): boolean {
  for (let row = 0; row < 4; row++) {
    const pieceRow = shape[row];
    if (pieceRow === 0) continue; // 空行跳过
    
    const boardY = y + row;
    
    // 检查是否超出底部
    if (boardY >= BOARD_HEIGHT) {
      return true;
    }
    
    // 顶部以上的行暂时不检查碰撞（允许方块从顶部进入）
    if (boardY < 0) continue;
    
    // 检查左右边界
    // 需要找到方块行中最左和最右的 bit
    const leftMost = getLeftMostBit(pieceRow);
    const rightMost = getRightMostBit(pieceRow);
    
    // 方块在 4x4 矩阵中的实际位置
    // leftMost = 3 表示最左边的 bit（bit3）有方块
    const actualLeft = x + (3 - leftMost);
    const actualRight = x + (3 - rightMost);
    
    if (actualLeft < 0 || actualRight >= BOARD_WIDTH) {
      return true;
    }
    
    // 将方块行移动到游戏板坐标系
    // 方块的 bit3 对应 x 位置，需要移动到游戏板的正确位置
    const shift = BOARD_WIDTH - 4 - x;
    const shiftedPiece = shift >= 0 
      ? pieceRow << shift 
      : pieceRow >> (-shift);
    
    // 与游戏板进行 AND 运算检测碰撞
    if ((board[boardY] & shiftedPiece) !== 0) {
      return true;
    }
  }
  
  return false;
}

/**
 * 获取数字中最左边（最高位）的 1 的位置
 * 对于 4 bit 数字，返回 0-3
 */
function getLeftMostBit(n: number): number {
  for (let i = 3; i >= 0; i--) {
    if ((n >> i) & 1) return i;
  }
  return -1;
}

/**
 * 获取数字中最右边（最低位）的 1 的位置
 * 对于 4 bit 数字，返回 0-3
 */
function getRightMostBit(n: number): number {
  for (let i = 0; i <= 3; i++) {
    if ((n >> i) & 1) return i;
  }
  return -1;
}

/**
 * 检测方块是否可以向下移动
 */
export function canMoveDown(
  board: number[],
  shape: number[],
  x: number,
  y: number
): boolean {
  return !checkCollision(board, shape, x, y + 1);
}

/**
 * 检测方块是否可以向左移动
 */
export function canMoveLeft(
  board: number[],
  shape: number[],
  x: number,
  y: number
): boolean {
  return !checkCollision(board, shape, x - 1, y);
}

/**
 * 检测方块是否可以向右移动
 */
export function canMoveRight(
  board: number[],
  shape: number[],
  x: number,
  y: number
): boolean {
  return !checkCollision(board, shape, x + 1, y);
}

/**
 * 计算硬降位置（方块直接落到底部的 y 坐标）
 */
export function getHardDropY(
  board: number[],
  shape: number[],
  x: number,
  y: number
): number {
  let dropY = y;
  while (!checkCollision(board, shape, x, dropY + 1)) {
    dropY++;
  }
  return dropY;
}

/**
 * 检测游戏是否结束
 * 当新方块生成时就发生碰撞，游戏结束
 */
export function isGameOver(
  board: number[],
  shape: number[],
  x: number,
  y: number
): boolean {
  return checkCollision(board, shape, x, y);
}
