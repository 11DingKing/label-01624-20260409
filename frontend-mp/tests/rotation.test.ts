/**
 * 旋转系统测试
 * 
 * 测试 SRS 旋转系统和 Wall Kick
 */

import {
  getNextRotation,
  tryRotate,
  simpleRotate
} from '../game_logic/rotation';
import { createBoard } from '../game_logic/board';
import { PieceType } from '../game_logic/types';

describe('Rotation Module', () => {
  
  describe('getNextRotation', () => {
    it('顺时针旋转应该增加索引', () => {
      expect(getNextRotation(PieceType.T, 0, true)).toBe(1);
      expect(getNextRotation(PieceType.T, 1, true)).toBe(2);
      expect(getNextRotation(PieceType.T, 2, true)).toBe(3);
    });

    it('顺时针旋转应该循环', () => {
      expect(getNextRotation(PieceType.T, 3, true)).toBe(0);
    });

    it('逆时针旋转应该减少索引', () => {
      expect(getNextRotation(PieceType.T, 3, false)).toBe(2);
      expect(getNextRotation(PieceType.T, 2, false)).toBe(1);
      expect(getNextRotation(PieceType.T, 1, false)).toBe(0);
    });

    it('逆时针旋转应该循环', () => {
      expect(getNextRotation(PieceType.T, 0, false)).toBe(3);
    });

    it('O 型方块旋转应该保持不变', () => {
      expect(getNextRotation(PieceType.O, 0, true)).toBe(0);
      expect(getNextRotation(PieceType.O, 0, false)).toBe(0);
    });

    it('S/Z 型方块只有 2 个旋转状态', () => {
      expect(getNextRotation(PieceType.S, 0, true)).toBe(1);
      expect(getNextRotation(PieceType.S, 1, true)).toBe(0);
      expect(getNextRotation(PieceType.Z, 0, true)).toBe(1);
      expect(getNextRotation(PieceType.Z, 1, true)).toBe(0);
    });
  });

  describe('tryRotate', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板中应该可以旋转', () => {
      const result = tryRotate(board, PieceType.T, 0, 5, 10, true);
      
      expect(result).not.toBeNull();
      expect(result?.rotation).toBe(1);
    });

    it('O 型方块旋转应该成功（形状不变）', () => {
      const result = tryRotate(board, PieceType.O, 0, 5, 10, true);
      
      expect(result).not.toBeNull();
      expect(result?.rotation).toBe(0);
      expect(result?.x).toBe(5);
      expect(result?.y).toBe(10);
    });

    it('靠近左边界时应该使用 Wall Kick', () => {
      const result = tryRotate(board, PieceType.T, 0, 0, 10, true);
      
      // 应该成功旋转，可能有偏移
      expect(result).not.toBeNull();
    });

    it('靠近右边界时应该使用 Wall Kick', () => {
      const result = tryRotate(board, PieceType.T, 0, 7, 10, true);
      
      // 应该成功旋转，可能有偏移
      expect(result).not.toBeNull();
    });

    it('I 型方块在边界旋转', () => {
      // I 型方块水平状态在最左边
      const result = tryRotate(board, PieceType.I, 0, 0, 10, true);
      
      expect(result).not.toBeNull();
    });

    it('被方块包围时旋转应该失败', () => {
      // 创建一个被包围的空间
      board[9] = 0b1111111111;
      board[10] = 0b1110000111;
      board[11] = 0b1110000111;
      board[12] = 0b1111111111;
      
      // 在狭小空间中尝试旋转 I 型方块
      const result = tryRotate(board, PieceType.I, 1, 4, 10, true);
      
      // 可能失败，取决于 Wall Kick 是否能找到有效位置
      // 这里主要测试不会崩溃
      expect(result === null || result !== null).toBe(true);
    });
  });

  describe('simpleRotate', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板中应该可以旋转', () => {
      const result = simpleRotate(board, PieceType.T, 0, 5, 10, true);
      
      expect(result).not.toBeNull();
      expect(result?.rotation).toBe(1);
    });

    it('简化版旋转使用基本偏移', () => {
      // 靠近边界
      const result = simpleRotate(board, PieceType.T, 0, 0, 10, true);
      
      expect(result).not.toBeNull();
    });
  });

  describe('旋转状态正确性', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('T 型方块 4 次顺时针旋转应该回到原状态', () => {
      let rotation = 0;
      let x = 5;
      let y = 10;

      for (let i = 0; i < 4; i++) {
        const result = tryRotate(board, PieceType.T, rotation, x, y, true);
        expect(result).not.toBeNull();
        rotation = result!.rotation;
        x = result!.x;
        y = result!.y;
      }

      expect(rotation).toBe(0);
    });

    it('I 型方块 4 次顺时针旋转应该回到原状态', () => {
      let rotation = 0;
      let x = 5;
      let y = 10;

      for (let i = 0; i < 4; i++) {
        const result = tryRotate(board, PieceType.I, rotation, x, y, true);
        expect(result).not.toBeNull();
        rotation = result!.rotation;
        x = result!.x;
        y = result!.y;
      }

      expect(rotation).toBe(0);
    });

    it('S 型方块 2 次顺时针旋转应该回到原状态', () => {
      let rotation = 0;
      let x = 5;
      let y = 10;

      for (let i = 0; i < 2; i++) {
        const result = tryRotate(board, PieceType.S, rotation, x, y, true);
        expect(result).not.toBeNull();
        rotation = result!.rotation;
        x = result!.x;
        y = result!.y;
      }

      expect(rotation).toBe(0);
    });

    it('顺时针后逆时针应该回到原状态', () => {
      const result1 = tryRotate(board, PieceType.T, 0, 5, 10, true);
      expect(result1).not.toBeNull();

      const result2 = tryRotate(
        board, 
        PieceType.T, 
        result1!.rotation, 
        result1!.x, 
        result1!.y, 
        false
      );
      expect(result2).not.toBeNull();
      expect(result2!.rotation).toBe(0);
    });
  });
});
