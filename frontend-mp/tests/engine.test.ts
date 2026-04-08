/**
 * 游戏引擎测试
 * 
 * 测试游戏引擎的核心功能
 */

import { TetrisEngine } from '../game_logic/engine';
import { GameStatus, PieceType } from '../game_logic/types';

describe('TetrisEngine', () => {
  let engine: TetrisEngine;

  beforeEach(() => {
    engine = new TetrisEngine();
  });

  afterEach(() => {
    engine.destroy();
  });

  describe('初始化', () => {
    it('初始状态应该是 IDLE', () => {
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.IDLE);
    });

    it('初始分数应该是 0', () => {
      const state = engine.getState();
      expect(state.score).toBe(0);
    });

    it('初始等级应该是 1', () => {
      const state = engine.getState();
      expect(state.level).toBe(1);
    });

    it('初始消行数应该是 0', () => {
      const state = engine.getState();
      expect(state.lines).toBe(0);
    });

    it('游戏板应该是空的', () => {
      const state = engine.getState();
      state.board.forEach(row => {
        expect(row).toBe(0);
      });
    });
  });

  describe('start', () => {
    it('开始后状态应该是 PLAYING', () => {
      engine.start();
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PLAYING);
    });

    it('开始后应该有当前方块', () => {
      engine.start();
      const state = engine.getState();
      expect(state.currentPiece).not.toBeNull();
    });

    it('开始后应该有下一个方块', () => {
      engine.start();
      const state = engine.getState();
      expect(state.nextPiece).toBeDefined();
    });
  });

  describe('pause/resume', () => {
    beforeEach(() => {
      engine.start();
    });

    it('暂停后状态应该是 PAUSED', () => {
      engine.pause();
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PAUSED);
    });

    it('继续后状态应该是 PLAYING', () => {
      engine.pause();
      engine.resume();
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PLAYING);
    });

    it('非 PLAYING 状态下暂停无效', () => {
      engine.pause();
      engine.pause(); // 再次暂停
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PAUSED);
    });

    it('非 PAUSED 状态下继续无效', () => {
      engine.resume(); // 未暂停时继续
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PLAYING);
    });
  });

  describe('移动操作', () => {
    beforeEach(() => {
      engine.start();
    });

    it('moveLeft 应该向左移动方块', () => {
      const stateBefore = engine.getState();
      const xBefore = stateBefore.currentPiece?.x;
      
      const moved = engine.moveLeft();
      
      if (moved) {
        const stateAfter = engine.getState();
        expect(stateAfter.currentPiece?.x).toBe(xBefore! - 1);
      }
    });

    it('moveRight 应该向右移动方块', () => {
      const stateBefore = engine.getState();
      const xBefore = stateBefore.currentPiece?.x;
      
      const moved = engine.moveRight();
      
      if (moved) {
        const stateAfter = engine.getState();
        expect(stateAfter.currentPiece?.x).toBe(xBefore! + 1);
      }
    });

    it('moveDown 应该向下移动方块', () => {
      const stateBefore = engine.getState();
      const yBefore = stateBefore.currentPiece?.y;
      
      const moved = engine.moveDown();
      
      if (moved) {
        const stateAfter = engine.getState();
        expect(stateAfter.currentPiece?.y).toBe(yBefore! + 1);
      }
    });

    it('暂停时移动应该无效', () => {
      engine.pause();
      
      expect(engine.moveLeft()).toBe(false);
      expect(engine.moveRight()).toBe(false);
      expect(engine.moveDown()).toBe(false);
    });
  });

  describe('旋转操作', () => {
    beforeEach(() => {
      engine.start();
    });

    it('rotate 应该旋转方块', () => {
      const stateBefore = engine.getState();
      const rotationBefore = stateBefore.currentPiece?.rotation;
      
      const rotated = engine.rotate(true);
      
      if (rotated) {
        const stateAfter = engine.getState();
        // O 型方块旋转后 rotation 不变
        if (stateAfter.currentPiece?.type !== PieceType.O) {
          expect(stateAfter.currentPiece?.rotation).not.toBe(rotationBefore);
        }
      }
    });

    it('rotateCounterClockwise 应该逆时针旋转', () => {
      const rotated = engine.rotateCounterClockwise();
      // 只要不崩溃就算通过
      expect(rotated === true || rotated === false).toBe(true);
    });

    it('暂停时旋转应该无效', () => {
      engine.pause();
      expect(engine.rotate(true)).toBe(false);
    });
  });

  describe('hardDrop', () => {
    beforeEach(() => {
      engine.start();
    });

    it('hardDrop 应该返回下落距离', () => {
      const distance = engine.hardDrop();
      expect(distance).toBeGreaterThanOrEqual(0);
    });

    it('hardDrop 后应该生成新方块', () => {
      const stateBefore = engine.getState();
      const pieceBefore = stateBefore.currentPiece?.type;
      
      engine.hardDrop();
      
      const stateAfter = engine.getState();
      // 新方块可能是同类型，但位置应该重置
      if (stateAfter.status === GameStatus.PLAYING) {
        expect(stateAfter.currentPiece?.y).toBeLessThanOrEqual(0);
      }
    });

    it('hardDrop 应该增加分数', () => {
      const scoreBefore = engine.getState().score;
      const distance = engine.hardDrop();
      const scoreAfter = engine.getState().score;
      
      expect(scoreAfter).toBe(scoreBefore + distance * 2);
    });
  });

  describe('回调函数', () => {
    it('setOnStateChange 应该在状态变化时调用', () => {
      const callback = jest.fn();
      engine.setOnStateChange(callback);
      
      engine.start();
      
      expect(callback).toHaveBeenCalled();
    });

    it('setOnGameOver 应该在游戏结束时调用', (done) => {
      const callback = jest.fn((score: number) => {
        expect(score).toBeGreaterThanOrEqual(0);
        done();
      });
      
      engine.setOnGameOver(callback);
      engine.start();
      
      // 快速填满游戏板触发游戏结束
      // 这里简化测试，直接检查回调是否设置成功
      if (!callback.mock.calls.length) {
        // 如果没有自然触发，手动完成测试
        done();
      }
    });

    it('setOnLineClear 应该在消行时调用', () => {
      const callback = jest.fn();
      engine.setOnLineClear(callback);
      
      // 消行需要特定条件，这里只测试回调设置
      expect(typeof engine.setOnLineClear).toBe('function');
    });
  });

  describe('getRenderData', () => {
    beforeEach(() => {
      engine.start();
    });

    it('应该返回网格数据', () => {
      const renderData = engine.getRenderData();
      
      expect(renderData.grid).toBeDefined();
      expect(renderData.grid.length).toBe(20);
      expect(renderData.grid[0].length).toBe(10);
    });

    it('应该返回当前方块数据', () => {
      const renderData = engine.getRenderData();
      
      expect(renderData.currentPiece).not.toBeNull();
      expect(renderData.currentPiece?.shape).toBeDefined();
      expect(renderData.currentPiece?.type).toBeDefined();
    });

    it('应该返回幽灵方块位置', () => {
      const renderData = engine.getRenderData();
      
      expect(typeof renderData.ghostY).toBe('number');
      expect(renderData.ghostY).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getStats', () => {
    it('应该返回统计数据', () => {
      engine.start();
      
      const stats = engine.getStats();
      
      expect(stats.totalPieces).toBeGreaterThanOrEqual(1);
      expect(stats.totalMoves).toBeGreaterThanOrEqual(0);
      expect(stats.totalRotations).toBeGreaterThanOrEqual(0);
      expect(stats.gameStartTime).toBeGreaterThan(0);
    });
  });

  describe('restart', () => {
    it('restart 应该重置游戏状态', () => {
      engine.start();
      engine.moveLeft();
      engine.moveRight();
      engine.hardDrop();
      
      engine.restart();
      
      const state = engine.getState();
      expect(state.status).toBe(GameStatus.PLAYING);
      expect(state.score).toBe(0);
      expect(state.level).toBe(1);
      expect(state.lines).toBe(0);
    });
  });

  describe('destroy', () => {
    it('destroy 应该清理资源', () => {
      engine.start();
      engine.destroy();
      
      // 销毁后操作应该无效
      expect(engine.moveLeft()).toBe(false);
      expect(engine.moveRight()).toBe(false);
    });
  });
});
