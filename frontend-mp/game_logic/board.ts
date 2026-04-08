/**
 * 俄罗斯方块 - 游戏板模块
 * 
 * 游戏板使用二进制数组表示：
 * - board[row] 是一个数字，每个 bit 代表一个格子
 * - bit = 1 表示有方块，bit = 0 表示空
 * - 游戏板宽度 10，所以每行使用 10 个 bit
 * 
 * 消行算法：
 * - 满行 = 所有 bit 都是 1 = (1 << 10) - 1 = 0b1111111111
 * - 检测满行：board[row] === FULL_ROW_MASK
 * - 消除：删除该行，顶部插入空行
 */

import { 
  BOARD_WIDTH, 
  BOARD_HEIGHT, 
  FULL_ROW_MASK, 
  PieceType,
  PIECE_COLORS 
} from './types';

/**
 * 创建空游戏板
 * @returns 初始化的游戏板数组
 */
export function createBoard(): number[] {
  return new Array(BOARD_HEIGHT).fill(0);
}

/**
 * 创建颜色板（用于渲染）
 * @returns 初始化的颜色数组
 */
export function createColorBoard(): (PieceType | null)[][] {
  return Array.from({ length: BOARD_HEIGHT }, () => 
    new Array(BOARD_WIDTH).fill(null)
  );
}

/**
 * 将方块放置到游戏板上
 * 
 * @param board 游戏板
 * @param colorBoard 颜色板
 * @param shape 方块形状
 * @param type 方块类型（用于颜色）
 * @param x 方块 x 坐标
 * @param y 方块 y 坐标
 * 
 * 位运算原理：
 * 使用 OR 运算将方块合并到游戏板
 * board[row] |= shiftedPiece
 */
export function placePiece(
  board: number[],
  colorBoard: (PieceType | null)[][],
  shape: number[],
  type: PieceType,
  x: number,
  y: number
): void {
  for (let row = 0; row < 4; row++) {
    const pieceRow = shape[row];
    if (pieceRow === 0) continue;
    
    const boardY = y + row;
    if (boardY < 0 || boardY >= BOARD_HEIGHT) continue;
    
    // 将方块行移动到游戏板坐标系
    const shift = BOARD_WIDTH - 4 - x;
    const shiftedPiece = shift >= 0 
      ? pieceRow << shift 
      : pieceRow >> (-shift);
    
    // OR 运算合并到游戏板
    board[boardY] |= shiftedPiece;
    
    // 更新颜色板
    for (let col = 0; col < 4; col++) {
      if ((pieceRow >> (3 - col)) & 1) {
        const boardX = x + col;
        if (boardX >= 0 && boardX < BOARD_WIDTH) {
          colorBoard[boardY][boardX] = type;
        }
      }
    }
  }
}

/**
 * 消除满行
 * 
 * @param board 游戏板
 * @param colorBoard 颜色板
 * @returns 消除的行数
 * 
 * 算法：
 * 1. 从底部向上扫描
 * 2. 检测满行：board[row] === FULL_ROW_MASK
 * 3. 消除：删除该行，顶部插入空行
 * 4. 重新检查当前位置（因为上面的行下移了）
 */
export function clearLines(
  board: number[],
  colorBoard: (PieceType | null)[][]
): number {
  let linesCleared = 0;
  
  // 从底部向上扫描
  for (let row = BOARD_HEIGHT - 1; row >= 0; row--) {
    // 检测满行
    if (board[row] === FULL_ROW_MASK) {
      // 消除该行
      board.splice(row, 1);
      board.unshift(0);
      
      // 更新颜色板
      colorBoard.splice(row, 1);
      colorBoard.unshift(new Array(BOARD_WIDTH).fill(null));
      
      linesCleared++;
      row++; // 重新检查当前位置
    }
  }
  
  return linesCleared;
}

/**
 * 检测指定行是否为满行
 */
export function isFullRow(board: number[], row: number): boolean {
  return board[row] === FULL_ROW_MASK;
}

/**
 * 检测指定行是否为空行
 */
export function isEmptyRow(board: number[], row: number): boolean {
  return board[row] === 0;
}

/**
 * 获取游戏板中已填充的最高行
 * @returns 最高行索引，-1 表示游戏板为空
 */
export function getHighestRow(board: number[]): number {
  for (let row = 0; row < BOARD_HEIGHT; row++) {
    if (board[row] !== 0) {
      return row;
    }
  }
  return -1;
}

/**
 * 将游戏板转换为渲染用的二维数组
 */
export function boardToGrid(
  board: number[],
  colorBoard: (PieceType | null)[][]
): { filled: boolean; color: string }[][] {
  const grid: { filled: boolean; color: string }[][] = [];
  
  for (let row = 0; row < BOARD_HEIGHT; row++) {
    const rowData: { filled: boolean; color: string }[] = [];
    
    for (let col = 0; col < BOARD_WIDTH; col++) {
      // 检查该位置是否有方块
      const bit = (board[row] >> (BOARD_WIDTH - 1 - col)) & 1;
      const filled = bit === 1;
      
      // 获取颜色
      const pieceType = colorBoard[row][col];
      const color = pieceType !== null 
        ? PIECE_COLORS[pieceType] 
        : 'transparent';
      
      rowData.push({ filled, color });
    }
    
    grid.push(rowData);
  }
  
  return grid;
}

/**
 * 获取即将消除的行（用于动画）
 */
export function getFullRows(board: number[]): number[] {
  const fullRows: number[] = [];
  
  for (let row = 0; row < BOARD_HEIGHT; row++) {
    if (board[row] === FULL_ROW_MASK) {
      fullRows.push(row);
    }
  }
  
  return fullRows;
}

/**
 * 打印游戏板（调试用）
 */
export function printBoard(board: number[]): void {
  console.log('='.repeat(BOARD_WIDTH + 2));
  for (let row = 0; row < BOARD_HEIGHT; row++) {
    let line = '|';
    for (let col = 0; col < BOARD_WIDTH; col++) {
      const bit = (board[row] >> (BOARD_WIDTH - 1 - col)) & 1;
      line += bit ? '█' : ' ';
    }
    line += '|';
    console.log(line);
  }
  console.log('='.repeat(BOARD_WIDTH + 2));
}

/**
 * 复制游戏板
 */
export function cloneBoard(board: number[]): number[] {
  return [...board];
}

/**
 * 复制颜色板
 */
export function cloneColorBoard(
  colorBoard: (PieceType | null)[][]
): (PieceType | null)[][] {
  return colorBoard.map(row => [...row]);
}
