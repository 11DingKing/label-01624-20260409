/**
 * 方块模块测试
 * 
 * 测试方块定义、形状获取、旋转状态
 */

import { 
  PIECES, 
  getPieceShape, 
  getRotationCount, 
  getSpawnPosition,
  getPieceBounds,
  PieceBag 
} from '../game_logic/pieces';
import { PieceType } from '../game_logic/types';

describe('Pieces Module', () => {
  
  describe('PIECES 定义', () => {
    it('应该定义 7 种方块', () => {
      expect(PIECES.length).toBe(7);
    });

    it('每种方块应该有正确的类型', () => {
      expect(PIECES[0].type).toBe(PieceType.I);
      expect(PIECES[1].type).toBe(PieceType.O);
      expect(PIECES[2].type).toBe(PieceType.T);
      expect(PIECES[3].type).toBe(PieceType.S);
      expect(PIECES[4].type).toBe(PieceType.Z);
      expect(PIECES[5].type).toBe(PieceType.J);
      expect(PIECES[6].type).toBe(PieceType.L);
    });

    it('每种方块应该至少有 1 个旋转状态', () => {
      PIECES.forEach(piece => {
        expect(piece.rotations.length).toBeGreaterThanOrEqual(1);
      });
    });

    it('每个旋转状态应该有 4 行', () => {
      PIECES.forEach(piece => {
        piece.rotations.forEach(rotation => {
          expect(rotation.length).toBe(4);
        });
      });
    });
  });

  describe('getPieceShape', () => {
    it('应该返回正确的 I 型方块形状（水平）', () => {
      const shape = getPieceShape(PieceType.I, 0);
      expect(shape).toEqual([0b0000, 0b1111, 0b0000, 0b0000]);
    });

    it('应该返回正确的 I 型方块形状（垂直）', () => {
      const shape = getPieceShape(PieceType.I, 1);
      expect(shape).toEqual([0b0010, 0b0010, 0b0010, 0b0010]);
    });

    it('应该返回正确的 O 型方块形状', () => {
      const shape = getPieceShape(PieceType.O, 0);
      expect(shape).toEqual([0b0110, 0b0110, 0b0000, 0b0000]);
    });

    it('应该返回正确的 T 型方块形状', () => {
      const shape = getPieceShape(PieceType.T, 0);
      expect(shape).toEqual([0b0100, 0b1110, 0b0000, 0b0000]);
    });

    it('旋转索引应该循环', () => {
      const shape0 = getPieceShape(PieceType.T, 0);
      const shape4 = getPieceShape(PieceType.T, 4);
      expect(shape0).toEqual(shape4);
    });
  });

  describe('getRotationCount', () => {
    it('I 型方块应该有 4 个旋转状态', () => {
      expect(getRotationCount(PieceType.I)).toBe(4);
    });

    it('O 型方块应该有 1 个旋转状态', () => {
      expect(getRotationCount(PieceType.O)).toBe(1);
    });

    it('T 型方块应该有 4 个旋转状态', () => {
      expect(getRotationCount(PieceType.T)).toBe(4);
    });

    it('S 型方块应该有 2 个旋转状态', () => {
      expect(getRotationCount(PieceType.S)).toBe(2);
    });

    it('Z 型方块应该有 2 个旋转状态', () => {
      expect(getRotationCount(PieceType.Z)).toBe(2);
    });
  });

  describe('getSpawnPosition', () => {
    it('所有方块应该从 x=3 生成', () => {
      Object.values(PieceType)
        .filter(v => typeof v === 'number')
        .forEach(type => {
          const pos = getSpawnPosition(type as PieceType);
          expect(pos.x).toBe(3);
        });
    });

    it('I 型方块应该从 y=-1 生成', () => {
      const pos = getSpawnPosition(PieceType.I);
      expect(pos.y).toBe(-1);
    });

    it('其他方块应该从 y=0 生成', () => {
      const types = [PieceType.O, PieceType.T, PieceType.S, PieceType.Z, PieceType.J, PieceType.L];
      types.forEach(type => {
        const pos = getSpawnPosition(type);
        expect(pos.y).toBe(0);
      });
    });
  });

  describe('getPieceBounds', () => {
    it('应该正确计算 I 型方块（水平）的边界', () => {
      const shape = getPieceShape(PieceType.I, 0);
      const bounds = getPieceBounds(shape);
      expect(bounds.minX).toBe(0);
      expect(bounds.maxX).toBe(3);
      expect(bounds.minY).toBe(1);
      expect(bounds.maxY).toBe(1);
    });

    it('应该正确计算 O 型方块的边界', () => {
      const shape = getPieceShape(PieceType.O, 0);
      const bounds = getPieceBounds(shape);
      expect(bounds.minX).toBe(1);
      expect(bounds.maxX).toBe(2);
      expect(bounds.minY).toBe(0);
      expect(bounds.maxY).toBe(1);
    });
  });

  describe('PieceBag', () => {
    it('应该生成所有 7 种方块', () => {
      const bag = new PieceBag();
      const pieces: PieceType[] = [];
      
      for (let i = 0; i < 7; i++) {
        pieces.push(bag.next());
      }
      
      // 检查是否包含所有 7 种方块
      const uniquePieces = new Set(pieces);
      expect(uniquePieces.size).toBe(7);
    });

    it('peek 不应该消耗方块', () => {
      const bag = new PieceBag();
      const peeked = bag.peek();
      const next = bag.next();
      expect(peeked).toBe(next);
    });

    it('reset 应该重新填充袋子', () => {
      const bag = new PieceBag();
      
      // 取出一些方块
      for (let i = 0; i < 5; i++) {
        bag.next();
      }
      
      bag.reset();
      
      // 重置后应该能取出 7 个不同的方块
      const pieces: PieceType[] = [];
      for (let i = 0; i < 7; i++) {
        pieces.push(bag.next());
      }
      
      const uniquePieces = new Set(pieces);
      expect(uniquePieces.size).toBe(7);
    });

    it('连续 14 个方块应该包含每种方块至少 2 次', () => {
      const bag = new PieceBag();
      const counts = new Map<PieceType, number>();
      
      for (let i = 0; i < 14; i++) {
        const piece = bag.next();
        counts.set(piece, (counts.get(piece) || 0) + 1);
      }
      
      // 每种方块应该出现 2 次
      counts.forEach((count, type) => {
        expect(count).toBe(2);
      });
    });
  });
});
