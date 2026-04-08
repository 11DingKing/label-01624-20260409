/**
 * 游戏主控制器
 * 
 * 负责协调渲染、输入、游戏逻辑
 * 支持顶级视觉效果和流畅动画
 */

import { TetrisEngine } from '../game_logic/engine';
import { GameRenderer } from './render/renderer';
import { InputHandler } from './input/touch';
import { UIManager, GameScene } from './ui/manager';
import { GameState, GameStatus } from '../game_logic/types';
import { logger } from '../utils/logger';

const TAG = 'GameMain';

export class GameMain {
  private canvas: WechatMinigame.Canvas;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  
  private engine: TetrisEngine | null = null;
  private renderer: GameRenderer;
  private inputHandler: InputHandler;
  private uiManager: UIManager;
  
  private currentScene: GameScene = GameScene.HOME;
  private animationId: number = 0;
  private lastTime: number = 0;
  private lastLineClearRows: number[] = [];
  
  constructor(
    canvas: WechatMinigame.Canvas,
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    
    // 初始化渲染器
    this.renderer = new GameRenderer(ctx, width, height);
    
    // 初始化 UI 管理器
    this.uiManager = new UIManager(ctx, width, height);
    
    // 初始化输入处理器
    this.inputHandler = new InputHandler(canvas, this.onInput.bind(this));
    
    logger.info(TAG, '游戏主控制器初始化完成', { width, height });
  }
  
  /**
   * 启动游戏
   */
  start(): void {
    logger.info(TAG, '游戏启动');
    this.showHomeScene();
    this.startRenderLoop();
  }
  
  /**
   * 显示主页场景
   */
  private showHomeScene(): void {
    this.currentScene = GameScene.HOME;
    this.uiManager.setScene(GameScene.HOME);
  }
  
  /**
   * 开始游戏场景
   */
  private startGameScene(): void {
    this.currentScene = GameScene.PLAYING;
    this.uiManager.setScene(GameScene.PLAYING);
    
    // 创建游戏引擎
    this.engine = new TetrisEngine();
    this.engine.setOnStateChange(this.onGameStateChange.bind(this));
    this.engine.setOnGameOver(this.onGameOver.bind(this));
    this.engine.setOnLineClear(this.onLineClear.bind(this));
    this.engine.start();
    
    logger.logGameEvent('game_scene_start');
  }
  
  /**
   * 暂停游戏
   */
  private pauseGame(): void {
    if (this.engine) {
      this.engine.pause();
      this.currentScene = GameScene.PAUSED;
      this.uiManager.setScene(GameScene.PAUSED);
    }
  }
  
  /**
   * 继续游戏
   */
  private resumeGame(): void {
    if (this.engine) {
      this.engine.resume();
      this.currentScene = GameScene.PLAYING;
      this.uiManager.setScene(GameScene.PLAYING);
    }
  }
  
  /**
   * 重新开始游戏
   */
  private restartGame(): void {
    if (this.engine) {
      this.engine.destroy();
    }
    this.startGameScene();
  }
  
  /**
   * 返回主页
   */
  private goHome(): void {
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
    this.showHomeScene();
  }
  
  /**
   * 游戏状态变化回调
   */
  private onGameStateChange(state: GameState): void {
    this.uiManager.updateGameState(state);
  }
  
  /**
   * 游戏结束回调
   */
  private onGameOver(score: number): void {
    this.currentScene = GameScene.GAME_OVER;
    this.uiManager.setScene(GameScene.GAME_OVER);
    wx.vibrateShort({ type: 'heavy' });
    logger.logGameEvent('game_over', { score });
  }
  
  /**
   * 消行回调
   */
  private onLineClear(lines: number, rows?: number[]): void {
    // 触发消行动画
    if (rows && rows.length > 0) {
      this.renderer.triggerLineClear(rows);
    }
    
    // 添加分数飘字
    const scoreMap: { [key: number]: number } = { 1: 100, 2: 300, 3: 500, 4: 800 };
    const score = scoreMap[lines] || lines * 100;
    this.renderer.addScorePopup(score);
    
    wx.vibrateShort({ type: 'medium' });
    logger.logGameEvent('lines_cleared', { lines });
  }
  
  /**
   * 输入处理
   */
  private onInput(action: string, data?: any): void {
    logger.debug(TAG, `输入: ${action}`, data);
    
    // 设置按下状态
    if (data?.pressed !== undefined) {
      this.uiManager.setPressedButton(data.pressed ? action : null);
    }
    
    switch (action) {
      // 主页操作
      case 'start_game':
        this.startGameScene();
        break;
      case 'show_help':
        this.uiManager.showHelp();
        break;
      case 'hide_help':
        this.uiManager.hideHelp();
        break;
        
      // 游戏操作
      case 'move_left':
        this.engine?.moveLeft();
        break;
      case 'move_right':
        this.engine?.moveRight();
        break;
      case 'move_down':
        this.engine?.moveDown();
        break;
      case 'hard_drop':
        this.engine?.hardDrop();
        wx.vibrateShort({ type: 'medium' });
        break;
      case 'rotate':
        this.engine?.rotate(true);
        wx.vibrateShort({ type: 'light' });
        break;
      case 'pause':
        this.pauseGame();
        break;
        
      // 暂停菜单操作
      case 'resume':
        this.resumeGame();
        break;
      case 'restart':
        this.restartGame();
        break;
      case 'go_home':
        this.goHome();
        break;
    }
  }
  
  /**
   * 启动渲染循环
   */
  private startRenderLoop(): void {
    const loop = (time: number) => {
      const deltaTime = this.lastTime ? time - this.lastTime : 16;
      this.lastTime = time;
      
      this.update(deltaTime);
      this.render(deltaTime);
      this.animationId = requestAnimationFrame(loop);
    };
    
    this.animationId = requestAnimationFrame(loop);
  }
  
  /**
   * 更新
   */
  private update(deltaTime: number): void {
    // 更新渲染器动画
    this.renderer.update(deltaTime);
    
    // 更新 UI 动画
    this.uiManager.update(deltaTime);
  }
  
  /**
   * 渲染
   */
  private render(deltaTime: number): void {
    // 清空画布
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    // 更新输入处理器的按钮区域
    this.inputHandler.setButtons(this.uiManager.getButtons());
    
    // 根据场景渲染
    switch (this.currentScene) {
      case GameScene.HOME:
        this.renderer.renderHomeBackground();
        this.uiManager.renderHomeUI();
        break;
        
      case GameScene.PLAYING:
      case GameScene.PAUSED:
      case GameScene.GAME_OVER:
        this.renderer.renderGameBackground();
        if (this.engine) {
          const renderData = this.engine.getRenderData();
          const state = this.engine.getState();
          this.renderer.renderGame(renderData, state);
        }
        this.uiManager.render();
        break;
    }
  }
  
  /**
   * 销毁
   */
  destroy(): void {
    cancelAnimationFrame(this.animationId);
    this.inputHandler.destroy();
    if (this.engine) {
      this.engine.destroy();
    }
    logger.info(TAG, '游戏主控制器销毁');
  }
}
