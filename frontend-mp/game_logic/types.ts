/**
 * 俄罗斯方块游戏 - 类型定义
 * 
 * 核心设计思想：使用二进制位运算表示游戏状态
 * - 游戏板每行用一个数字表示，每个 bit 代表一个格子
 * - 方块用 4x4 的二进制矩阵表示
 */

/** 游戏配置常量 */
export const BOARD_WIDTH = 10;   // 游戏板宽度
export const BOARD_HEIGHT = 20;  // 游戏板高度
export const CELL_BITS = 10;     // 每行使用的 bit 数

/** 满行掩码：0b1111111111 (10个1) */
export const FULL_ROW_MASK = (1 << BOARD_WIDTH) - 1;

/** 方块类型枚举 */
export enum PieceType {
  I = 0,
  O = 1,
  T = 2,
  S = 3,
  Z = 4,
  J = 5,
  L = 6
}

/** 游戏状态枚举 */
export enum GameStatus {
  IDLE = 'idle',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'gameOver'
}

/** 方块颜色映射 */
export const PIECE_COLORS: Record<PieceType, string> = {
  [PieceType.I]: '#00F5FF', // 青色
  [PieceType.O]: '#FFE135', // 黄色
  [PieceType.T]: '#9B59B6', // 紫色
  [PieceType.S]: '#2ECC71', // 绿色
  [PieceType.Z]: '#E74C3C', // 红色
  [PieceType.J]: '#3498DB', // 蓝色
  [PieceType.L]: '#E67E22'  // 橙色
};

/**
 * 方块定义接口
 * rotations: 每个旋转状态的 4 行二进制数据
 */
export interface PieceDefinition {
  type: PieceType;
  rotations: number[][];  // [旋转状态][行] = 二进制行数据
}

/**
 * 当前活动方块状态
 */
export interface ActivePiece {
  type: PieceType;
  rotation: number;       // 当前旋转状态索引
  x: number;              // 左上角 x 坐标（列）
  y: number;              // 左上角 y 坐标（行）
}

/**
 * 游戏板单元格（用于渲染）
 */
export interface Cell {
  filled: boolean;
  color: string;
}

/**
 * 游戏状态快照
 */
export interface GameState {
  status: GameStatus;
  board: number[];              // 游戏板（每行一个数字）
  boardColors: (PieceType | null)[][]; // 颜色信息（用于渲染）
  currentPiece: ActivePiece | null;
  nextPiece: PieceType;
  score: number;
  level: number;
  lines: number;
  highScore: number;
}

/**
 * 游戏设置
 */
export interface GameSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  ghostEnabled: boolean;        // 是否显示落点预览
}

/**
 * Wall Kick 偏移数据
 * 当旋转发生碰撞时，尝试这些偏移位置
 */
export interface WallKickData {
  offset: [number, number];     // [dx, dy]
}

/**
 * 分数计算规则
 */
export const SCORE_TABLE: Record<number, number> = {
  1: 100,   // 消除1行
  2: 300,   // 消除2行
  3: 500,   // 消除3行
  4: 800   // 消除4行（Tetris）
};

/**
 * 等级速度表（毫秒/格）
 */
export const LEVEL_SPEEDS: number[] = [
  800,  // Level 1
  720,  // Level 2
  630,  // Level 3
  550,  // Level 4
  470,  // Level 5
  380,  // Level 6
  300,  // Level 7
  220,  // Level 8
  130,  // Level 9
  100,  // Level 10
  80,   // Level 11
  60,   // Level 12+
];

/**
 * 获取指定等级的下落速度
 */
export function getLevelSpeed(level: number): number {
  const index = Math.min(level - 1, LEVEL_SPEEDS.length - 1);
  return LEVEL_SPEEDS[index];
}
