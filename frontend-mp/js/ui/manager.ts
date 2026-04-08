/**
 * UI 管理器 - 顶级游戏 UI
 * 
 * 特性：
 * - 流畅的按钮动画
 * - 霓虹发光效果
 * - 精美的弹窗设计
 * - 动态主页效果
 */

import { GameState, PieceType, PIECE_COLORS } from '../../game_logic/types';
import { getPieceShape } from '../../game_logic/pieces';
import { getHighScore } from '../../utils/storage';

// 场景枚举
export enum GameScene {
  HOME = 'home',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'gameOver'
}

// 主题颜色
const THEME = {
  primary: '#00F5FF',
  secondary: '#FF00FF',
  accent: '#00FF88',
  warning: '#FF6B35',
  danger: '#E74C3C',
  text: '#FFFFFF',
  textDim: 'rgba(255, 255, 255, 0.6)',
  textMuted: 'rgba(255, 255, 255, 0.4)',
  buttonBg: 'rgba(0, 245, 255, 0.15)',
  buttonBgHover: 'rgba(0, 245, 255, 0.25)',
  modalBg: 'rgba(5, 5, 20, 0.95)',
  cardBg: 'rgba(20, 20, 50, 0.8)'
};

/**
 * 绘制圆角矩形
 */
function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.arcTo(x + width, y, x + width, y + radius, radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  ctx.lineTo(x + radius, y + height);
  ctx.arcTo(x, y + height, x, y + height - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

// 按钮区域
interface ButtonRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// 动画状态
interface AnimState {
  homeLogoY: number;
  homeLogoDir: number;
  buttonPulse: number;
  modalScale: number;
  time: number;
}

export class UIManager {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  
  private currentScene: GameScene = GameScene.HOME;
  private gameState: GameState | null = null;
  private showingHelp: boolean = false;
  
  private buttons: Map<string, ButtonRect> = new Map();
  private pressedButton: string | null = null;
  
  // 动画状态
  private anim: AnimState = {
    homeLogoY: 0,
    homeLogoDir: 1,
    buttonPulse: 0,
    modalScale: 0,
    time: 0
  };
  
  // 主页装饰方块
  private decoBlocks: { x: number; y: number; type: PieceType; rotation: number; speed: number }[] = [];
  
  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    
    this.initDecoBlocks();
  }
  
  /**
   * 初始化装饰方块
   */
  private initDecoBlocks(): void {
    const types: PieceType[] = [
      PieceType.I, PieceType.O, PieceType.T, 
      PieceType.S, PieceType.Z, PieceType.J, PieceType.L
    ];
    for (let i = 0; i < 6; i++) {
      this.decoBlocks.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        type: types[Math.floor(Math.random() * types.length)],
        rotation: Math.floor(Math.random() * 4),
        speed: 0.3 + Math.random() * 0.5
      });
    }
  }
  
  /**
   * 更新动画
   */
  update(deltaTime: number): void {
    this.anim.time += deltaTime;
    this.anim.buttonPulse = Math.sin(this.anim.time / 500) * 0.5 + 0.5;
    
    // Logo 浮动
    this.anim.homeLogoY += this.anim.homeLogoDir * deltaTime * 0.02;
    if (Math.abs(this.anim.homeLogoY) > 8) {
      this.anim.homeLogoDir *= -1;
    }
    
    // 弹窗缩放动画
    if (this.currentScene === GameScene.PAUSED || 
        this.currentScene === GameScene.GAME_OVER ||
        this.showingHelp) {
      this.anim.modalScale = Math.min(1, this.anim.modalScale + deltaTime / 150);
    } else {
      this.anim.modalScale = 0;
    }
    
    // 更新装饰方块
    this.decoBlocks.forEach(block => {
      block.y += block.speed;
      if (block.y > this.height + 50) {
        block.y = -50;
        block.x = Math.random() * this.width;
      }
    });
  }
  
  /**
   * 设置按下的按钮
   */
  setPressedButton(id: string | null): void {
    this.pressedButton = id;
  }
  
  setScene(scene: GameScene): void {
    this.currentScene = scene;
    this.anim.modalScale = 0;
    this.updateButtons();
  }
  
  updateGameState(state: GameState): void {
    this.gameState = state;
  }
  
  showHelp(): void {
    this.showingHelp = true;
    this.anim.modalScale = 0;
    // 移除主页按钮，防止点击穿透
    this.buttons.delete('start_game');
    this.buttons.delete('show_help');
  }
  
  hideHelp(): void {
    this.showingHelp = false;
    this.buttons.delete('hide_help');
    // 恢复主页按钮
    this.setupHomeButtons();
  }
  
  getButtons(): Map<string, ButtonRect> {
    return this.buttons;
  }

  private updateButtons(): void {
    this.buttons.clear();
    
    switch (this.currentScene) {
      case GameScene.HOME:
        this.setupHomeButtons();
        break;
      case GameScene.PLAYING:
        this.setupPlayingButtons();
        break;
      case GameScene.PAUSED:
        this.setupPausedButtons();
        break;
      case GameScene.GAME_OVER:
        this.setupGameOverButtons();
        break;
    }
  }
  
  private setupHomeButtons(): void {
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const btnWidth = 200;
    const btnHeight = 55;
    
    this.buttons.set('start_game', {
      x: centerX - btnWidth / 2,
      y: centerY + 60,
      width: btnWidth,
      height: btnHeight
    });
    
    this.buttons.set('show_help', {
      x: centerX - btnWidth / 2,
      y: centerY + 135,
      width: btnWidth,
      height: btnHeight
    });
  }
  
  private setupPlayingButtons(): void {
    const btnSize = 60;
    const margin = 15;
    const gap = 10;
    const bottomY = this.height - btnSize - margin - 25;
    
    // 左侧：方向控制区（靠左）
    this.buttons.set('move_left', {
      x: margin,
      y: bottomY,
      width: btnSize,
      height: btnSize
    });
    
    this.buttons.set('move_down', {
      x: margin + btnSize + gap,
      y: bottomY,
      width: btnSize,
      height: btnSize
    });
    
    this.buttons.set('move_right', {
      x: margin + (btnSize + gap) * 2,
      y: bottomY,
      width: btnSize,
      height: btnSize
    });
    
    // 右侧：动作按钮区（靠右）
    this.buttons.set('rotate', {
      x: this.width - margin - btnSize * 2 - gap,
      y: bottomY,
      width: btnSize,
      height: btnSize
    });
    
    this.buttons.set('hard_drop', {
      x: this.width - margin - btnSize,
      y: bottomY,
      width: btnSize,
      height: btnSize
    });
    
    // 暂停按钮（底部控制区上方，居中）
    const pauseSize = 40;
    this.buttons.set('pause', {
      x: this.width / 2 - pauseSize / 2,
      y: bottomY - pauseSize - 15,
      width: pauseSize,
      height: pauseSize
    });
  }
  
  private setupPausedButtons(): void {
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const btnWidth = 180;
    const btnHeight = 45;
    const gap = 12;
    
    // 按钮在卡片内，从中心开始
    const startY = centerY - 10;
    
    this.buttons.set('resume', {
      x: centerX - btnWidth / 2,
      y: startY,
      width: btnWidth,
      height: btnHeight
    });
    
    this.buttons.set('restart', {
      x: centerX - btnWidth / 2,
      y: startY + btnHeight + gap,
      width: btnWidth,
      height: btnHeight
    });
    
    this.buttons.set('go_home', {
      x: centerX - btnWidth / 2,
      y: startY + (btnHeight + gap) * 2,
      width: btnWidth,
      height: btnHeight
    });
  }
  
  private setupGameOverButtons(): void {
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const btnWidth = 180;
    const btnHeight = 50;
    const gap = 15;
    
    // 按钮在卡片内，从中心偏下开始
    const startY = centerY + 40;
    
    this.buttons.set('restart', {
      x: centerX - btnWidth / 2,
      y: startY,
      width: btnWidth,
      height: btnHeight
    });
    
    this.buttons.set('go_home', {
      x: centerX - btnWidth / 2,
      y: startY + btnHeight + gap,
      width: btnWidth,
      height: btnHeight
    });
  }
  
  /**
   * 渲染主页 UI
   */
  renderHomeUI(): void {
    const ctx = this.ctx;
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    
    // 渲染装饰方块
    this.renderDecoBlocks();
    
    // Logo 区域背景
    const logoY = centerY - 100 + this.anim.homeLogoY;
    
    // 主标题
    ctx.font = 'bold 42px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = THEME.primary;
    ctx.shadowColor = THEME.primary;
    ctx.shadowBlur = 20;
    ctx.fillText('俄罗斯方块', centerX, logoY);
    ctx.shadowBlur = 0;
    
    // 副标题
    ctx.font = 'bold 14px Arial';
    ctx.fillStyle = THEME.textMuted;
    ctx.letterSpacing = '8px';
    ctx.fillText('T E T R I S', centerX, logoY + 35);
    
    // 最高分卡片
    const highScore = getHighScore();
    this.renderScoreCard(centerX, centerY - 10, highScore);
    
    // 按钮
    this.renderHomeButton('start_game', '开始游戏', THEME.primary, true);
    this.renderHomeButton('show_help', '游戏说明', THEME.secondary, false);
    
    // 版本信息
    ctx.font = '11px Arial';
    ctx.fillStyle = THEME.textMuted;
    ctx.fillText('v1.0.0', centerX, this.height - 30);
    
    // 帮助弹窗
    if (this.showingHelp) {
      this.renderHelpModal();
    }
  }
  
  /**
   * 渲染装饰方块
   */
  private renderDecoBlocks(): void {
    const ctx = this.ctx;
    const blockSize = 12;
    
    ctx.globalAlpha = 0.15;
    
    this.decoBlocks.forEach(block => {
      const shape = getPieceShape(block.type, block.rotation);
      const color = PIECE_COLORS[block.type];
      
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          if ((shape[row] >> (3 - col)) & 1) {
            ctx.fillStyle = color;
            ctx.fillRect(
              block.x + col * blockSize,
              block.y + row * blockSize,
              blockSize - 1,
              blockSize - 1
            );
          }
        }
      }
    });
    
    ctx.globalAlpha = 1;
  }
  
  /**
   * 渲染分数卡片
   */
  private renderScoreCard(x: number, y: number, score: number): void {
    const ctx = this.ctx;
    const cardWidth = 120;
    const cardHeight = 48;
    
    // 卡片背景
    ctx.fillStyle = THEME.cardBg;
    drawRoundRect(ctx, x - cardWidth / 2, y - cardHeight / 2, cardWidth, cardHeight, 8);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 标签
    ctx.font = '9px Arial';
    ctx.fillStyle = THEME.textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('BEST SCORE', x, y - 10);
    
    // 分数
    ctx.font = 'bold 18px Arial';
    ctx.fillStyle = THEME.warning;
    ctx.shadowColor = THEME.warning;
    ctx.shadowBlur = 5;
    ctx.fillText(score.toLocaleString(), x, y + 8);
    ctx.shadowBlur = 0;
  }

  /**
   * 渲染主页按钮
   */
  private renderHomeButton(id: string, text: string, color: string, isPrimary: boolean): void {
    const btn = this.buttons.get(id);
    if (!btn) return;
    
    const ctx = this.ctx;
    const isPressed = this.pressedButton === id;
    const pulse = isPrimary ? this.anim.buttonPulse * 0.15 : 0;
    
    // 按钮缩放
    const scale = isPressed ? 0.95 : 1;
    const w = btn.width * scale;
    const h = btn.height * scale;
    const x = btn.x + (btn.width - w) / 2;
    const y = btn.y + (btn.height - h) / 2;
    
    // 外发光
    if (isPrimary) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 15 + pulse * 10;
    }
    
    // 背景
    const bgAlpha = isPressed ? 0.3 : 0.15 + pulse * 0.1;
    ctx.fillStyle = color.replace(')', `, ${bgAlpha})`).replace('rgb', 'rgba').replace('#', '');
    
    // 转换 hex 到 rgba
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${bgAlpha})`;
    
    drawRoundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    
    // 边框
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // 文字
    ctx.font = 'bold 17px Arial';
    ctx.fillStyle = THEME.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, btn.x + btn.width / 2, btn.y + btn.height / 2);
  }
  
  /**
   * 渲染
   */
  render(): void {
    switch (this.currentScene) {
      case GameScene.PLAYING:
        this.renderPlayingUI();
        break;
      case GameScene.PAUSED:
        this.renderPlayingUI();
        this.renderPausedModal();
        break;
      case GameScene.GAME_OVER:
        this.renderPlayingUI();
        this.renderGameOverModal();
        break;
    }
  }
  
  /**
   * 渲染游戏中 UI
   */
  private renderPlayingUI(): void {
    // 左侧：方向控制按钮
    this.renderGameButton('move_left', '◀', THEME.primary);
    this.renderGameButton('move_down', '▼', THEME.primary);
    this.renderGameButton('move_right', '▶', THEME.primary);
    
    // 右侧：动作按钮
    this.renderGameButton('rotate', '↻', THEME.secondary);
    this.renderGameButton('hard_drop', '⬇', THEME.warning);
    
    // 暂停按钮
    this.renderPauseButton();
  }
  
  /**
   * 渲染游戏按钮（统一样式）
   */
  private renderGameButton(id: string, icon: string, color: string): void {
    const btn = this.buttons.get(id);
    if (!btn) return;
    
    const ctx = this.ctx;
    const isPressed = this.pressedButton === id;
    
    const scale = isPressed ? 0.92 : 1;
    const w = btn.width * scale;
    const h = btn.height * scale;
    const x = btn.x + (btn.width - w) / 2;
    const y = btn.y + (btn.height - h) / 2;
    
    // 外发光
    ctx.shadowColor = color;
    ctx.shadowBlur = isPressed ? 10 : 5;
    
    // 背景
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${isPressed ? 0.35 : 0.18})`;
    
    drawRoundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    
    // 边框
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // 图标
    ctx.font = 'bold 22px Arial';
    ctx.fillStyle = THEME.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, btn.x + btn.width / 2, btn.y + btn.height / 2);
  }
  
  /**
   * 渲染暂停按钮
   */
  private renderPauseButton(): void {
    const btn = this.buttons.get('pause');
    if (!btn) return;
    
    const ctx = this.ctx;
    const isPressed = this.pressedButton === 'pause';
    const cx = btn.x + btn.width / 2;
    const cy = btn.y + btn.height / 2;
    const radius = (btn.width / 2) * (isPressed ? 0.9 : 1);
    
    // 背景
    ctx.fillStyle = isPressed ? 'rgba(0, 245, 255, 0.3)' : 'rgba(0, 245, 255, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = THEME.primary;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 暂停图标
    ctx.fillStyle = THEME.text;
    const barWidth = 5;
    const barHeight = 14;
    const gap = 4;
    
    ctx.fillRect(cx - gap - barWidth, cy - barHeight / 2, barWidth, barHeight);
    ctx.fillRect(cx + gap, cy - barHeight / 2, barWidth, barHeight);
  }

  /**
   * 渲染暂停弹窗
   */
  private renderPausedModal(): void {
    const ctx = this.ctx;
    const scale = this.easeOutBack(this.anim.modalScale);
    
    // 遮罩
    ctx.fillStyle = THEME.modalBg;
    ctx.fillRect(0, 0, this.width, this.height);
    
    if (scale <= 0) return;
    
    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-this.width / 2, -this.height / 2);
    
    // 弹窗卡片
    const cardWidth = 260;
    const cardHeight = 320;
    const cardX = (this.width - cardWidth) / 2;
    const cardY = (this.height - cardHeight) / 2;
    
    ctx.fillStyle = THEME.cardBg;
    drawRoundRect(ctx, cardX, cardY, cardWidth, cardHeight, 20);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 标题
    ctx.font = 'bold 24px Arial';
    ctx.fillStyle = THEME.primary;
    ctx.textAlign = 'center';
    ctx.shadowColor = THEME.primary;
    ctx.shadowBlur = 15;
    ctx.fillText('游戏暂停', this.width / 2, cardY + 45);
    ctx.shadowBlur = 0;
    
    // 暂停图标
    ctx.font = '36px Arial';
    ctx.fillText('⏸', this.width / 2, cardY + 90);
    
    ctx.restore();
    
    // 按钮（不受缩放影响）
    if (scale > 0.8) {
      this.renderModalButton('resume', '继续游戏', THEME.primary);
      this.renderModalButton('restart', '重新开始', THEME.secondary);
      this.renderModalButton('go_home', '返回主页', THEME.danger);
    }
  }
  
  /**
   * 渲染游戏结束弹窗
   */
  private renderGameOverModal(): void {
    const ctx = this.ctx;
    const scale = this.easeOutBack(this.anim.modalScale);
    
    // 遮罩
    ctx.fillStyle = THEME.modalBg;
    ctx.fillRect(0, 0, this.width, this.height);
    
    if (scale <= 0) return;
    
    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-this.width / 2, -this.height / 2);
    
    // 弹窗卡片
    const cardWidth = 280;
    const cardHeight = 360;
    const cardX = (this.width - cardWidth) / 2;
    const cardY = (this.height - cardHeight) / 2;
    
    ctx.fillStyle = THEME.cardBg;
    drawRoundRect(ctx, cardX, cardY, cardWidth, cardHeight, 20);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(231, 76, 60, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 标题
    ctx.font = 'bold 28px Arial';
    ctx.fillStyle = THEME.danger;
    ctx.textAlign = 'center';
    ctx.shadowColor = THEME.danger;
    ctx.shadowBlur = 15;
    ctx.fillText('游戏结束', this.width / 2, cardY + 45);
    ctx.shadowBlur = 0;
    
    // 分数显示
    if (this.gameState) {
      // 本次分数
      ctx.font = '12px Arial';
      ctx.fillStyle = THEME.textMuted;
      ctx.fillText('SCORE', this.width / 2, cardY + 80);
      
      ctx.font = 'bold 36px Arial';
      ctx.fillStyle = THEME.primary;
      ctx.shadowColor = THEME.primary;
      ctx.shadowBlur = 10;
      ctx.fillText(this.gameState.score.toLocaleString(), this.width / 2, cardY + 120);
      ctx.shadowBlur = 0;
      
      // 新纪录
      const isNewHighScore = this.gameState.score >= this.gameState.highScore && this.gameState.score > 0;
      if (isNewHighScore) {
        ctx.font = 'bold 16px Arial';
        ctx.fillStyle = THEME.warning;
        ctx.shadowColor = THEME.warning;
        ctx.shadowBlur = 10;
        ctx.fillText('🎉 新纪录！', this.width / 2, cardY + 155);
        ctx.shadowBlur = 0;
      }
      
      // 统计
      ctx.font = '11px Arial';
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(`等级 ${this.gameState.level}  ·  消行 ${this.gameState.lines}`, this.width / 2, cardY + 185);
    }
    
    ctx.restore();
    
    // 按钮
    if (scale > 0.8) {
      this.renderModalButton('restart', '再来一局', THEME.primary);
      this.renderModalButton('go_home', '返回主页', THEME.secondary);
    }
  }
  
  /**
   * 渲染弹窗按钮
   */
  private renderModalButton(id: string, text: string, color: string): void {
    const btn = this.buttons.get(id);
    if (!btn) return;
    
    const ctx = this.ctx;
    const isPressed = this.pressedButton === id;
    
    const scale = isPressed ? 0.95 : 1;
    const w = btn.width * scale;
    const h = btn.height * scale;
    const x = btn.x + (btn.width - w) / 2;
    const y = btn.y + (btn.height - h) / 2;
    
    // 背景
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${isPressed ? 0.35 : 0.2})`;
    
    drawRoundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = isPressed ? 10 : 5;
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // 文字
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = THEME.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, btn.x + btn.width / 2, btn.y + btn.height / 2);
  }
  
  /**
   * 渲染帮助弹窗
   */
  private renderHelpModal(): void {
    const ctx = this.ctx;
    const scale = this.easeOutBack(this.anim.modalScale);
    
    // 遮罩
    ctx.fillStyle = THEME.modalBg;
    ctx.fillRect(0, 0, this.width, this.height);
    
    if (scale <= 0) return;
    
    // 弹窗卡片尺寸（基准值）
    const cardWidth = 280;
    const cardHeight = 340;
    const cardX = (this.width - cardWidth) / 2;
    const cardY = (this.height - cardHeight) / 2;
    
    // 关闭按钮位置（基准坐标）
    const btnWidth = 120;
    const btnHeight = 40;
    const btnX = this.width / 2 - btnWidth / 2;
    const btnY = cardY + cardHeight - 55;
    
    // 始终设置按钮点击区域（使用原始坐标）
    this.buttons.set('hide_help', {
      x: btnX,
      y: btnY,
      width: btnWidth,
      height: btnHeight
    });
    
    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-this.width / 2, -this.height / 2);
    
    // 绘制卡片背景
    ctx.fillStyle = THEME.cardBg;
    drawRoundRect(ctx, cardX, cardY, cardWidth, cardHeight, 16);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 标题
    ctx.font = 'bold 18px Arial';
    ctx.fillStyle = THEME.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('操作说明', this.width / 2, cardY + 35);
    
    // 操作列表 - 水平垂直居中
    const items = [
      { icon: '◀ ▶', action: '左右移动' },
      { icon: '▼', action: '向下移动' },
      { icon: '↻', action: '旋转方块' },
      { icon: '⬇', action: '快速下落' },
    ];
    
    const rowHeight = 42;
    const contentHeight = items.length * rowHeight;
    const contentWidth = 180;
    const contentStartX = (this.width - contentWidth) / 2;
    const contentStartY = cardY + (cardHeight - contentHeight) / 2 - 15;
    
    items.forEach((item, index) => {
      const y = contentStartY + index * rowHeight + rowHeight / 2;
      
      // 图标（左侧）
      ctx.font = '18px Arial';
      ctx.fillStyle = THEME.primary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.icon, contentStartX + 35, y);
      
      // 说明（右侧）
      ctx.font = '14px Arial';
      ctx.fillStyle = THEME.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.action, contentStartX + 80, y);
    });
    
    // 提示文字
    ctx.font = '11px Arial';
    ctx.fillStyle = THEME.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('也可以通过滑动屏幕来操作', this.width / 2, cardY + cardHeight - 75);
    
    // 绘制关闭按钮
    const isPressed = this.pressedButton === 'hide_help';
    
    ctx.fillStyle = isPressed ? 'rgba(0, 245, 255, 0.35)' : 'rgba(0, 245, 255, 0.18)';
    drawRoundRect(ctx, btnX, btnY, btnWidth, btnHeight, 10);
    ctx.fill();
    
    ctx.strokeStyle = THEME.primary;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 按钮文字
    ctx.font = 'bold 15px Arial';
    ctx.fillStyle = THEME.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('知道了', this.width / 2, btnY + btnHeight / 2);
    
    ctx.restore();
  }
  
  /**
   * 缓动函数 - 弹性效果
   */
  private easeOutBack(t: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
}
