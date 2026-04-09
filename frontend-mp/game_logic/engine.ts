/**
 * 俄罗斯方块 - 游戏引擎
 *
 * 核心游戏逻辑控制器，负责：
 * - 游戏状态管理
 * - 方块生成与控制
 * - 分数计算
 * - 游戏循环
 */

import {
  GameState,
  GameStatus,
  ActivePiece,
  PieceType,
  BOARD_HEIGHT,
  SCORE_TABLE,
  getLevelSpeed,
} from "./types";
import { PieceBag, getPieceShape, getSpawnPosition } from "./pieces";
import {
  createBoard,
  createColorBoard,
  placePiece,
  clearLines,
  boardToGrid,
} from "./board";
import {
  checkCollision,
  canMoveDown,
  canMoveLeft,
  canMoveRight,
  getHardDropY,
  isGameOver,
} from "./collision";
import { tryRotate } from "./rotation";
import { getHighScore, saveHighScore } from "../utils/storage";
import { logger } from "../utils/logger";

const TAG = "TetrisEngine";

/**
 * 游戏引擎类
 */
export class TetrisEngine {
  // 游戏状态
  private status: GameStatus = GameStatus.IDLE;
  private board: number[] = [];
  private colorBoard: (PieceType | null)[][] = [];
  private currentPiece: ActivePiece | null = null;
  private nextPieceType: PieceType = PieceType.I;

  // 分数相关
  private score: number = 0;
  private level: number = 1;
  private lines: number = 0;
  private highScore: number = 0;

  // 方块生成器
  private pieceBag: PieceBag = new PieceBag();

  // 游戏循环
  private gameLoopTimer: number | null = null;
  private lastFrameTime: number = 0;
  private dropAccumulator: number = 0;

  // 销毁标志
  private destroyed: boolean = false;

  // 统计数据
  private stats = {
    totalPieces: 0,
    totalMoves: 0,
    totalRotations: 0,
    gameStartTime: 0,
  };

  // 回调函数
  private onStateChange: ((state: GameState) => void) | null = null;
  private onGameOver: ((score: number) => void) | null = null;
  private onLineClear: ((lines: number) => void) | null = null;

  constructor() {
    logger.info(TAG, "游戏引擎初始化");
    this.init();
  }

  /**
   * 初始化游戏
   */
  private init(): void {
    this.board = createBoard();
    this.colorBoard = createColorBoard();
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.highScore = getHighScore();
    this.pieceBag.reset();
    this.nextPieceType = this.pieceBag.next();
    this.currentPiece = null;
    this.status = GameStatus.IDLE;
    this.stats = {
      totalPieces: 0,
      totalMoves: 0,
      totalRotations: 0,
      gameStartTime: 0,
    };
    logger.debug(TAG, "游戏状态已重置");
  }

  /**
   * 开始游戏
   */
  start(): void {
    logger.info(TAG, "游戏开始");
    logger.markStart("gameSession");

    this.init();
    this.status = GameStatus.PLAYING;
    this.stats.gameStartTime = Date.now();
    this.spawnPiece();
    this.startGameLoop();
    this.notifyStateChange();

    logger.logGameEvent("game_start", { highScore: this.highScore });
  }

  /**
   * 暂停游戏
   */
  pause(): void {
    if (this.status === GameStatus.PLAYING) {
      this.status = GameStatus.PAUSED;
      this.stopGameLoop();
      this.notifyStateChange();

      logger.logGameEvent("game_pause", {
        score: this.score,
        level: this.level,
      });
    }
  }

  /**
   * 继续游戏
   */
  resume(): void {
    if (this.status === GameStatus.PAUSED) {
      this.status = GameStatus.PLAYING;
      this.startGameLoop();
      this.notifyStateChange();

      logger.logGameEvent("game_resume");
    }
  }

  /**
   * 重新开始
   */
  restart(): void {
    logger.info(TAG, "游戏重新开始");
    this.stopGameLoop();
    this.start();
  }

  /**
   * 生成新方块
   */
  private spawnPiece(): void {
    const type = this.nextPieceType;
    this.nextPieceType = this.pieceBag.next();

    const { x, y } = getSpawnPosition(type);
    const shape = getPieceShape(type, 0);

    // 检测游戏是否结束
    if (isGameOver(this.board, shape, x, y)) {
      this.gameOver();
      return;
    }

    this.currentPiece = {
      type,
      rotation: 0,
      x,
      y,
    };

    this.stats.totalPieces++;
    logger.debug(TAG, `生成方块: ${PieceType[type]}`, {
      pieceCount: this.stats.totalPieces,
    });
  }

  /**
   * 游戏结束
   */
  private gameOver(): void {
    this.status = GameStatus.GAME_OVER;
    this.stopGameLoop();

    const gameDuration = logger.markEnd("gameSession");
    const isNewHighScore = this.score > this.highScore;

    // 更新最高分
    if (isNewHighScore) {
      this.highScore = this.score;
      saveHighScore(this.score);
      logger.info(TAG, "新最高分！", { score: this.score });
    }

    logger.logGameEvent("game_over", {
      score: this.score,
      level: this.level,
      lines: this.lines,
      duration: gameDuration,
      isNewHighScore,
      stats: this.stats,
    });

    this.notifyStateChange();
    this.onGameOver?.(this.score);
  }

  /**
   * 开始游戏循环
   */
  private startGameLoop(): void {
    this.lastFrameTime = Date.now();
    this.dropAccumulator = 0;
    this.gameLoop();
  }

  /**
   * 停止游戏循环
   */
  private stopGameLoop(): void {
    if (this.gameLoopTimer !== null) {
      clearTimeout(this.gameLoopTimer);
      this.gameLoopTimer = null;
    }
  }

  /**
   * 游戏主循环
   */
  private gameLoop = (): void => {
    if (this.destroyed || this.status !== GameStatus.PLAYING) return;

    const now = Date.now();
    const deltaTime = now - this.lastFrameTime;
    this.lastFrameTime = now;

    const dropInterval = getLevelSpeed(this.level);
    this.dropAccumulator += deltaTime;

    while (this.dropAccumulator >= dropInterval) {
      this.tick();
      this.dropAccumulator -= dropInterval;
    }

    // 使用 setTimeout 模拟 requestAnimationFrame
    this.gameLoopTimer = setTimeout(this.gameLoop, 16) as unknown as number;
  };

  /**
   * 游戏 tick（方块自动下落）
   */
  private tick(): void {
    if (!this.currentPiece) return;

    if (!this.moveDown()) {
      this.lockPiece();
    }
  }

  /**
   * 锁定当前方块
   */
  private lockPiece(): void {
    if (!this.currentPiece) return;

    const { type, rotation, x, y } = this.currentPiece;
    const shape = getPieceShape(type, rotation);

    logger.debug(TAG, `锁定方块: ${PieceType[type]}`, { x, y, rotation });

    // 放置方块到游戏板
    placePiece(this.board, this.colorBoard, shape, type, x, y);

    // 消行
    const clearedLines = clearLines(this.board, this.colorBoard);
    if (clearedLines > 0) {
      this.addScore(clearedLines);
      logger.logGameEvent("lines_cleared", {
        lines: clearedLines,
        totalLines: this.lines,
        score: this.score,
      });
      this.onLineClear?.(clearedLines);
    }

    // 生成新方块
    this.spawnPiece();
    this.notifyStateChange();
  }

  /**
   * 添加分数
   */
  private addScore(clearedLines: number): void {
    const baseScore = SCORE_TABLE[clearedLines] || 0;
    const addedScore = baseScore * this.level;
    this.score += addedScore;
    this.lines += clearedLines;

    // 每消除 10 行升一级
    const newLevel = Math.floor(this.lines / 10) + 1;
    if (newLevel > this.level) {
      this.level = newLevel;
      logger.logGameEvent("level_up", { level: this.level });
    }
  }

  // ==================== 玩家操作 ====================

  /**
   * 向左移动
   */
  moveLeft(): boolean {
    if (
      this.destroyed ||
      !this.currentPiece ||
      this.status !== GameStatus.PLAYING
    ) {
      return false;
    }

    const { type, rotation, x, y } = this.currentPiece;
    const shape = getPieceShape(type, rotation);

    if (canMoveLeft(this.board, shape, x, y)) {
      this.currentPiece.x--;
      this.stats.totalMoves++;
      this.notifyStateChange();
      logger.logUserAction("move_left");
      return true;
    }

    return false;
  }

  /**
   * 向右移动
   */
  moveRight(): boolean {
    if (
      this.destroyed ||
      !this.currentPiece ||
      this.status !== GameStatus.PLAYING
    ) {
      return false;
    }

    const { type, rotation, x, y } = this.currentPiece;
    const shape = getPieceShape(type, rotation);

    if (canMoveRight(this.board, shape, x, y)) {
      this.currentPiece.x++;
      this.stats.totalMoves++;
      this.notifyStateChange();
      logger.logUserAction("move_right");
      return true;
    }

    return false;
  }

  /**
   * 向下移动（软降）
   */
  moveDown(): boolean {
    if (
      this.destroyed ||
      !this.currentPiece ||
      this.status !== GameStatus.PLAYING
    ) {
      return false;
    }

    const { type, rotation, x, y } = this.currentPiece;
    const shape = getPieceShape(type, rotation);

    if (canMoveDown(this.board, shape, x, y)) {
      this.currentPiece.y++;
      this.notifyStateChange();
      return true;
    }

    return false;
  }

  /**
   * 硬降（直接落到底部）
   */
  hardDrop(): number {
    if (
      this.destroyed ||
      !this.currentPiece ||
      this.status !== GameStatus.PLAYING
    ) {
      return 0;
    }

    const { type, rotation, x, y } = this.currentPiece;
    const shape = getPieceShape(type, rotation);

    const dropY = getHardDropY(this.board, shape, x, y);
    const dropDistance = dropY - y;

    this.currentPiece.y = dropY;
    this.score += dropDistance * 2; // 硬降加分

    logger.logUserAction("hard_drop", { distance: dropDistance });

    this.lockPiece();
    return dropDistance;
  }

  /**
   * 旋转（顺时针）
   */
  rotate(clockwise: boolean = true): boolean {
    if (
      this.destroyed ||
      !this.currentPiece ||
      this.status !== GameStatus.PLAYING
    ) {
      return false;
    }

    const { type, rotation, x, y } = this.currentPiece;

    const result = tryRotate(this.board, type, rotation, x, y, clockwise);

    if (result) {
      this.currentPiece.rotation = result.rotation;
      this.currentPiece.x = result.x;
      this.currentPiece.y = result.y;
      this.stats.totalRotations++;
      this.notifyStateChange();
      logger.logUserAction("rotate", { clockwise });
      return true;
    }

    return false;
  }

  /**
   * 逆时针旋转
   */
  rotateCounterClockwise(): boolean {
    return this.rotate(false);
  }

  // ==================== 状态获取 ====================

  /**
   * 获取当前游戏状态
   */
  getState(): GameState {
    return {
      status: this.status,
      board: [...this.board],
      boardColors: this.colorBoard.map((row) => [...row]),
      currentPiece: this.currentPiece ? { ...this.currentPiece } : null,
      nextPiece: this.nextPieceType,
      score: this.score,
      level: this.level,
      lines: this.lines,
      highScore: this.highScore,
    };
  }

  /**
   * 获取渲染用的游戏板数据
   */
  getRenderData(): {
    grid: { filled: boolean; color: string }[][];
    currentPiece: {
      shape: number[];
      type: PieceType;
      x: number;
      y: number;
    } | null;
    ghostY: number;
  } {
    const grid = boardToGrid(this.board, this.colorBoard);

    let currentPieceData = null;
    let ghostY = 0;

    if (this.currentPiece) {
      const { type, rotation, x, y } = this.currentPiece;
      const shape = getPieceShape(type, rotation);

      currentPieceData = { shape, type, x, y };
      ghostY = getHardDropY(this.board, shape, x, y);
    }

    return { grid, currentPiece: currentPieceData, ghostY };
  }

  /**
   * 获取游戏统计
   */
  getStats() {
    return { ...this.stats };
  }

  // ==================== 回调设置 ====================

  /**
   * 设置状态变化回调
   */
  setOnStateChange(callback: (state: GameState) => void): void {
    this.onStateChange = callback;
  }

  /**
   * 设置游戏结束回调
   */
  setOnGameOver(callback: (score: number) => void): void {
    this.onGameOver = callback;
  }

  /**
   * 设置消行回调
   */
  setOnLineClear(callback: (lines: number) => void): void {
    this.onLineClear = callback;
  }

  /**
   * 通知状态变化
   */
  private notifyStateChange(): void {
    this.onStateChange?.(this.getState());
  }

  /**
   * 销毁引擎
   */
  destroy(): void {
    logger.info(TAG, "游戏引擎销毁");
    this.destroyed = true;
    this.stopGameLoop();
    this.onStateChange = null;
    this.onGameOver = null;
    this.onLineClear = null;
  }
}

// 导出单例工厂函数
let engineInstance: TetrisEngine | null = null;

export function getEngine(): TetrisEngine {
  if (!engineInstance) {
    engineInstance = new TetrisEngine();
  }
  return engineInstance;
}

export function destroyEngine(): void {
  if (engineInstance) {
    engineInstance.destroy();
    engineInstance = null;
  }
}
