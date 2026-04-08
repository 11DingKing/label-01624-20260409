/**
 * 碰撞检测模块测试
 * 
 * 测试位运算碰撞检测的正确性
 */

import {
  checkCollision,
  canMoveDown,
  canMoveLeft,
  canMoveRight,
  getHardDropY,
  isGameOver
} from '../game_logic/collision';
import { getPieceShape } from '../game_logic/pieces';
import { createBoard } from '../game_logic/board';
import { PieceType, BOARD_WIDTH, BOARD_HEIGHT } from '../game_logic/types';

describe('Collision Module', () => {
  
  describe('checkCollision', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板中央位置不应该碰撞', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, 3, 0)).toBe(false);
    });

    it('方块超出左边界应该碰撞', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, -2, 5)).toBe(true);
    });

    it('方块超出右边界应该碰撞', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, 8, 5)).toBe(true);
    });

    it('方块超出底部应该碰撞', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, 3, 19)).toBe(true);
    });

    it('方块与已有方块重叠应该碰撞', () => {
      // 在游戏板底部放置一行
      board[19] = 0b1111111111;
      
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, 3, 18)).toBe(true);
    });

    it('方块与已有方块不重叠不应该碰撞', () => {
      // 在游戏板底部放置一行
      board[19] = 0b1111111111;
      
      const shape = getPieceShape(PieceType.T, 0);
      expect(checkCollision(board, shape, 3, 16)).toBe(false);
    });

    it('I 型方块水平状态边界检测', () => {
      const shape = getPieceShape(PieceType.I, 0); // 水平 ████
      
      // 最左边位置
      expect(checkCollision(board, shape, 0, 5)).toBe(false);
      expect(checkCollision(board, shape, -1, 5)).toBe(true);
      
      // 最右边位置
      expect(checkCollision(board, shape, 6, 5)).toBe(false);
      expect(checkCollision(board, shape, 7, 5)).toBe(true);
    });

    it('I 型方块垂直状态边界检测', () => {
      const shape = getPieceShape(PieceType.I, 1); // 垂直
      
      // 底部检测
      expect(checkCollision(board, shape, 3, 16)).toBe(false);
      expect(checkCollision(board, shape, 3, 17)).toBe(true);
    });

    it('O 型方块边界检测', () => {
      const shape = getPieceShape(PieceType.O, 0);
      
      // O 型方块在 4x4 矩阵中占据 (1,0)-(2,1)
      expect(checkCollision(board, shape, 0, 5)).toBe(false);
      expect(checkCollision(board, shape, 7, 5)).toBe(false);
      expect(checkCollision(board, shape, 8, 5)).toBe(true);
    });
  });

  describe('canMoveDown', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板中可以向下移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveDown(board, shape, 3, 5)).toBe(true);
    });

    it('到达底部不能向下移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveDown(board, shape, 3, 18)).toBe(false);
    });

    it('下方有方块不能向下移动', () => {
      board[10] = 0b0001110000; // 在第 10 行放置方块
      
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveDown(board, shape, 3, 8)).toBe(false);
    });
  });

  describe('canMoveLeft', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('中央位置可以向左移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveLeft(board, shape, 5, 5)).toBe(true);
    });

    it('到达左边界不能向左移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveLeft(board, shape, 0, 5)).toBe(false);
    });

    it('左侧有方块不能向左移动', () => {
      board[5] = 0b1000000000; // 在最左边放置方块
      
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveLeft(board, shape, 1, 4)).toBe(false);
    });
  });

  describe('canMoveRight', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('中央位置可以向右移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveRight(board, shape, 3, 5)).toBe(true);
    });

    it('到达右边界不能向右移动', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(canMoveRight(board, shape, 7, 5)).toBe(false);
    });
  });

  describe('getHardDropY', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板应该落到底部', () => {
      const shape = getPieceShape(PieceType.T, 0);
      const dropY = getHardDropY(board, shape, 3, 0);
      expect(dropY).toBe(18); // T 型方块占 2 行，所以最低是 18
    });

    it('有障碍物应该落到障碍物上方', () => {
      board[15] = 0b1111111111; // 在第 15 行放置满行
      
      const shape = getPieceShape(PieceType.T, 0);
      const dropY = getHardDropY(board, shape, 3, 0);
      expect(dropY).toBe(13); // 应该落在第 15 行上方
    });

    it('I 型方块垂直状态硬降', () => {
      const shape = getPieceShape(PieceType.I, 1); // 垂直
      const dropY = getHardDropY(board, shape, 3, 0);
      expect(dropY).toBe(16); // I 型垂直占 4 行
    });
  });

  describe('isGameOver', () => {
    let board: number[];

    beforeEach(() => {
      board = createBoard();
    });

    it('空游戏板不应该游戏结束', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(isGameOver(board, shape, 3, 0)).toBe(false);
    });

    it('顶部有方块应该游戏结束', () => {
      board[0] = 0b0001110000; // 在顶部放置方块
      board[1] = 0b0001110000;
      
      const shape = getPieceShape(PieceType.T, 0);
      expect(isGameOver(board, shape, 3, 0)).toBe(true);
    });
  });
});
