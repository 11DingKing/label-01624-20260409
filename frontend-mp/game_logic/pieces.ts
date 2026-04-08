/**
 * 俄罗斯方块 - 方块定义
 * 
 * 使用二进制表示每个方块的形状
 * 每个方块是 4x4 的矩阵，每行用 4 bit 表示
 * 
 * 二进制位从右到左：bit0 是最右边
 * 例如：0b1111 表示 ████
 *       0b0110 表示  ██
 * 
 * 旋转：预计算所有旋转状态，旋转时直接切换索引
 */

import { PieceDefinition, PieceType } from './types';

/**
 * I 型方块
 * 
 * 状态0:        状态1:        状态2:        状态3:
 * ....          ..█.          ....          .█..
 * ████          ..█.          ....          .█..
 * ....          ..█.          ████          .█..
 * ....          ..█.          ....          .█..
 */
const I_PIECE: PieceDefinition = {
  type: PieceType.I,
  rotations: [
    [0b0000, 0b1111, 0b0000, 0b0000],
    [0b0010, 0b0010, 0b0010, 0b0010],
    [0b0000, 0b0000, 0b1111, 0b0000],
    [0b0100, 0b0100, 0b0100, 0b0100]
  ]
};

/**
 * O 型方块（正方形，旋转不变）
 * 
 * ██
 * ██
 */
const O_PIECE: PieceDefinition = {
  type: PieceType.O,
  rotations: [
    [0b0110, 0b0110, 0b0000, 0b0000]
  ]
};

/**
 * T 型方块
 * 
 * 状态0:        状态1:        状态2:        状态3:
 * .█.           .█.           ...           .█.
 * ███           .██           ███           ██.
 * ...           .█.           .█.           .█.
 * ...           ...           ...           ...
 */
const T_PIECE: PieceDefinition = {
  type: PieceType.T,
  rotations: [
    [0b0100, 0b1110, 0b0000, 0b0000],
    [0b0100, 0b0110, 0b0100, 0b0000],
    [0b0000, 0b1110, 0b0100, 0b0000],
    [0b0100, 0b1100, 0b0100, 0b0000]
  ]
};

/**
 * S 型方块
 * 
 * 状态0:        状态1:
 * .██           █..
 * ██.           ██.
 * ...           .█.
 * ...           ...
 */
const S_PIECE: PieceDefinition = {
  type: PieceType.S,
  rotations: [
    [0b0110, 0b1100, 0b0000, 0b0000],
    [0b1000, 0b1100, 0b0100, 0b0000]
  ]
};

/**
 * Z 型方块
 * 
 * 状态0:        状态1:
 * ██.           .█.
 * .██           ██.
 * ...           █..
 * ...           ...
 */
const Z_PIECE: PieceDefinition = {
  type: PieceType.Z,
  rotations: [
    [0b1100, 0b0110, 0b0000, 0b0000],
    [0b0100, 0b1100, 0b1000, 0b0000]
  ]
};

/**
 * J 型方块
 * 
 * 状态0:        状态1:        状态2:        状态3:
 * █..           .██           ...           .█.
 * ███           .█.           ███           .█.
 * ...           .█.           ..█           ██.
 * ...           ...           ...           ...
 */
const J_PIECE: PieceDefinition = {
  type: PieceType.J,
  rotations: [
    [0b1000, 0b1110, 0b0000, 0b0000],
    [0b0110, 0b0100, 0b0100, 0b0000],
    [0b0000, 0b1110, 0b0010, 0b0000],
    [0b0100, 0b0100, 0b1100, 0b0000]
  ]
};

/**
 * L 型方块
 * 
 * 状态0:        状态1:        状态2:        状态3:
 * ..█           .█.           ...           ██.
 * ███           .█.           ███           .█.
 * ...           .██           █..           .█.
 * ...           ...           ...           ...
 */
const L_PIECE: PieceDefinition = {
  type: PieceType.L,
  rotations: [
    [0b0010, 0b1110, 0b0000, 0b0000],
    [0b0100, 0b0100, 0b0110, 0b0000],
    [0b0000, 0b1110, 0b1000, 0b0000],
    [0b1100, 0b0100, 0b0100, 0b0000]
  ]
};

/** 所有方块定义数组，索引对应 PieceType */
export const PIECES: PieceDefinition[] = [
  I_PIECE,
  O_PIECE,
  T_PIECE,
  S_PIECE,
  Z_PIECE,
  J_PIECE,
  L_PIECE
];

/**
 * 获取方块的当前形状（二进制行数组）
 */
export function getPieceShape(type: PieceType, rotation: number): number[] {
  const piece = PIECES[type];
  const rotationIndex = rotation % piece.rotations.length;
  return piece.rotations[rotationIndex];
}

/**
 * 获取方块的旋转状态数量
 */
export function getRotationCount(type: PieceType): number {
  return PIECES[type].rotations.length;
}

/**
 * 获取方块的初始生成位置
 * 方块从顶部中央生成
 */
export function getSpawnPosition(type: PieceType): { x: number; y: number } {
  // 所有方块从 x=3 开始（居中）
  // y 从 -2 开始，让方块从顶部滑入
  return {
    x: 3,
    y: type === PieceType.I ? -1 : 0
  };
}

/**
 * 获取方块实际占用的边界框
 * 返回 { minX, maxX, minY, maxY } 相对于 4x4 矩阵
 */
export function getPieceBounds(shape: number[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = 4, maxX = -1, minY = 4, maxY = -1;
  
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      // 检查从左数第 x 位（需要从右边数）
      const bit = (shape[y] >> (3 - x)) & 1;
      if (bit) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  
  return { minX, maxX, minY, maxY };
}

/**
 * 随机生成方块类型
 * 使用 7-bag 随机算法确保公平性
 */
export class PieceBag {
  private bag: PieceType[] = [];
  
  constructor() {
    this.refillBag();
  }
  
  /**
   * 获取下一个方块
   */
  next(): PieceType {
    if (this.bag.length === 0) {
      this.refillBag();
    }
    return this.bag.pop()!;
  }
  
  /**
   * 预览下一个方块（不取出）
   */
  peek(): PieceType {
    if (this.bag.length === 0) {
      this.refillBag();
    }
    return this.bag[this.bag.length - 1];
  }
  
  /**
   * 重新填充袋子
   * 包含所有 7 种方块，随机打乱
   */
  private refillBag(): void {
    this.bag = [
      PieceType.I,
      PieceType.O,
      PieceType.T,
      PieceType.S,
      PieceType.Z,
      PieceType.J,
      PieceType.L
    ];
    
    // Fisher-Yates 洗牌算法
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
    }
  }
  
  /**
   * 重置袋子
   */
  reset(): void {
    this.bag = [];
    this.refillBag();
  }
}
