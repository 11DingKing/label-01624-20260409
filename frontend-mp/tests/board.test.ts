/**
 * 游戏板模块测试
 * 
 * 测试游戏板操作、消行逻辑
 */

import {
  createBoard,
  createColorBoard,
  placePiece,
  clearLines,
  isFullRow,
  isEmptyRow,
  getHighestRow,
  getFullRows,
  cloneBoard
} from '../game_logic/board';
import { getPieceShape } from '../game_logic/pieces';
import { 
  PieceType, 
  BOARD_WIDTH, 
  BOARD_HEIGHT, 
  FULL_ROW_MASK 
} from '../game_logic/types';

describe('Board Module', () => {
  
  describe('createBoard', () => {
    it('应该创建 20 行的游戏板', () => {
      const board = createBoard();
      expect(board.length).toBe(BOARD_HEIGHT);
    });

    it('所有行应该初始化为 0', () => {
      const board = createBoard();
      board.forEach(row => {
        expect(row).toBe(0);
      });
    });
  });

  describe('createColorBoard', () => {
    it('应该创建 20x10 的颜色板', () => {
      const colorBoard = createColorBoard();
      expect(colorBoard.length).toBe(BOARD_HEIGHT);
      colorBoard.forEach(row => {
        expect(row.length).toBe(BOARD_WIDTH);
      });
    });

    it('所有单元格应该初始化为 null', () => {
      const colorBoard = createColorBoard();
      colorBoard.forEach(row => {
        row.forEach(cell => {
          expect(cell).toBeNull();
        });
      });
    });
  });

  describe('placePiece', () => {
    it('应该正确放置 T 型方块', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      const shape = getPieceShape(PieceType.T, 0);
      
      placePiece(board, colorBoard, shape, PieceType.T, 3, 18);
      
      // T 型方块形状:
      //  █   -> 0b0100 -> 在 x=3 时，对应 board 的 bit 6
      // ███  -> 0b1110 -> 在 x=3 时，对应 board 的 bit 5,6,7
      
      // 检查游戏板
      expect(board[18]).not.toBe(0);
      expect(board[19]).not.toBe(0);
      
      // 检查颜色板
      expect(colorBoard[18][4]).toBe(PieceType.T);
      expect(colorBoard[19][3]).toBe(PieceType.T);
      expect(colorBoard[19][4]).toBe(PieceType.T);
      expect(colorBoard[19][5]).toBe(PieceType.T);
    });

    it('应该正确放置 I 型方块（水平）', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      const shape = getPieceShape(PieceType.I, 0);
      
      placePiece(board, colorBoard, shape, PieceType.I, 3, 18);
      
      // I 型方块水平: ████ 在第 1 行（索引 1）
      expect(board[19]).not.toBe(0);
      
      // 检查颜色板
      expect(colorBoard[19][3]).toBe(PieceType.I);
      expect(colorBoard[19][4]).toBe(PieceType.I);
      expect(colorBoard[19][5]).toBe(PieceType.I);
      expect(colorBoard[19][6]).toBe(PieceType.I);
    });

    it('应该正确放置 O 型方块', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      const shape = getPieceShape(PieceType.O, 0);
      
      placePiece(board, colorBoard, shape, PieceType.O, 4, 18);
      
      // O 型方块: 2x2 正方形
      expect(board[18]).not.toBe(0);
      expect(board[19]).not.toBe(0);
      
      // 检查颜色板
      expect(colorBoard[18][5]).toBe(PieceType.O);
      expect(colorBoard[18][6]).toBe(PieceType.O);
      expect(colorBoard[19][5]).toBe(PieceType.O);
      expect(colorBoard[19][6]).toBe(PieceType.O);
    });

    it('使用 OR 运算合并方块', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 先放置一个方块
      board[19] = 0b0000001111; // 右边 4 个格子
      
      // 再放置一个方块
      const shape = getPieceShape(PieceType.I, 0);
      placePiece(board, colorBoard, shape, PieceType.I, 3, 18);
      
      // 应该合并
      expect(board[19] & 0b0000001111).toBe(0b0000001111); // 原有的保留
    });
  });

  describe('clearLines', () => {
    it('应该消除满行', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 设置满行
      board[19] = FULL_ROW_MASK;
      colorBoard[19] = new Array(BOARD_WIDTH).fill(PieceType.I);
      
      const cleared = clearLines(board, colorBoard);
      
      expect(cleared).toBe(1);
      expect(board[19]).toBe(0); // 消除后变成空行
    });

    it('应该消除多个满行', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 设置 2 个满行
      board[18] = FULL_ROW_MASK;
      board[19] = FULL_ROW_MASK;
      colorBoard[18] = new Array(BOARD_WIDTH).fill(PieceType.I);
      colorBoard[19] = new Array(BOARD_WIDTH).fill(PieceType.I);
      
      const cleared = clearLines(board, colorBoard);
      
      expect(cleared).toBe(2);
    });

    it('应该消除 4 行（Tetris）', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 设置 4 个满行
      for (let i = 16; i < 20; i++) {
        board[i] = FULL_ROW_MASK;
        colorBoard[i] = new Array(BOARD_WIDTH).fill(PieceType.I);
      }
      
      const cleared = clearLines(board, colorBoard);
      
      expect(cleared).toBe(4);
    });

    it('不应该消除非满行', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 设置非满行
      board[19] = 0b1111111110; // 缺一个
      
      const cleared = clearLines(board, colorBoard);
      
      expect(cleared).toBe(0);
      expect(board[19]).toBe(0b1111111110);
    });

    it('消除后上方行应该下移', () => {
      const board = createBoard();
      const colorBoard = createColorBoard();
      
      // 在第 17 行放置一些方块
      board[17] = 0b0000111000;
      colorBoard[17][4] = PieceType.T;
      colorBoard[17][5] = PieceType.T;
      colorBoard[17][6] = PieceType.T;
      
      // 设置满行
      board[18] = FULL_ROW_MASK;
      board[19] = FULL_ROW_MASK;
      
      clearLines(board, colorBoard);
      
      // 第 17 行的内容应该下移到第 19 行
      expect(board[19]).toBe(0b0000111000);
      expect(colorBoard[19][4]).toBe(PieceType.T);
    });
  });

  describe('isFullRow', () => {
    it('满行应该返回 true', () => {
      const board = createBoard();
      board[19] = FULL_ROW_MASK;
      expect(isFullRow(board, 19)).toBe(true);
    });

    it('非满行应该返回 false', () => {
      const board = createBoard();
      board[19] = 0b1111111110;
      expect(isFullRow(board, 19)).toBe(false);
    });

    it('空行应该返回 false', () => {
      const board = createBoard();
      expect(isFullRow(board, 19)).toBe(false);
    });
  });

  describe('isEmptyRow', () => {
    it('空行应该返回 true', () => {
      const board = createBoard();
      expect(isEmptyRow(board, 0)).toBe(true);
    });

    it('非空行应该返回 false', () => {
      const board = createBoard();
      board[19] = 1;
      expect(isEmptyRow(board, 19)).toBe(false);
    });
  });

  describe('getHighestRow', () => {
    it('空游戏板应该返回 -1', () => {
      const board = createBoard();
      expect(getHighestRow(board)).toBe(-1);
    });

    it('应该返回最高行的索引', () => {
      const board = createBoard();
      board[15] = 1;
      board[19] = 1;
      expect(getHighestRow(board)).toBe(15);
    });
  });

  describe('getFullRows', () => {
    it('应该返回所有满行的索引', () => {
      const board = createBoard();
      board[17] = FULL_ROW_MASK;
      board[19] = FULL_ROW_MASK;
      
      const fullRows = getFullRows(board);
      
      expect(fullRows).toContain(17);
      expect(fullRows).toContain(19);
      expect(fullRows.length).toBe(2);
    });

    it('没有满行应该返回空数组', () => {
      const board = createBoard();
      expect(getFullRows(board)).toEqual([]);
    });
  });

  describe('cloneBoard', () => {
    it('应该创建游戏板的深拷贝', () => {
      const board = createBoard();
      board[19] = 123;
      
      const cloned = cloneBoard(board);
      
      expect(cloned).toEqual(board);
      expect(cloned).not.toBe(board);
      
      // 修改原数组不应该影响克隆
      board[19] = 456;
      expect(cloned[19]).toBe(123);
    });
  });
});
