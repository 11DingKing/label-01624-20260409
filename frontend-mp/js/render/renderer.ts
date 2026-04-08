/**
 * Canvas 渲染器 - 顶级视觉效果
 * 
 * 特性：
 * - 动态粒子背景
 * - 霓虹发光效果
 * - 方块放置/消行动画
 * - 3D 立体方块渲染
 * - 流畅的视觉反馈
 */

import { 
  GameState, 
  PieceType, 
  PIECE_COLORS, 
  BOARD_WIDTH, 
  BOARD_HEIGHT 
} from '../../game_logic/types';
import { getPieceShape } from '../../game_logic/pieces';

// 高级颜色配置
const THEME = {
  // 背景
  bgGradientTop: '#0d0d1a',
  bgGradientMid: '#1a0a2e',
  bgGradientBottom: '#0a0a1a',
  
  // 游戏板
  boardBg: 'rgba(10, 10, 30, 0.85)',
  boardBorder: '#00F5FF',
  boardGlow: '#00F5FF',
  gridLine: 'rgba(0, 245, 255, 0.08)',
  
  // 霓虹色
  neonCyan: '#00F5FF',
  neonPink: '#FF00FF',
  neonPurple: '#9B59B6',
  neonGreen: '#00FF88',
  neonOrange: '#FF6B35',
  
  // 文字
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.7)',
  textGlow: '#00F5FF'
};

// 粒子类
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

// 消行动画
interface LineClearAnimation {
  rows: number[];
  progress: number;
  flash: number;
}

// 方块放置动画
interface PlaceAnimation {
  cells: { x: number; y: number; color: string }[];
  progress: number;
}

// 分数飘字动画
interface ScorePopup {
  x: number;
  y: number;
  score: number;
  progress: number;
  color: string;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  
  // 布局
  private cellSize: number = 0;
  private boardX: number = 0;
  private boardY: number = 0;
  private boardWidth: number = 0;
  private boardHeight: number = 0;
  private infoPanelX: number = 0;
  private infoPanelY: number = 0;
  private infoPanelWidth: number = 0;
  
  // 动画状态
  private particles: Particle[] = [];
  private lineClearAnim: LineClearAnimation | null = null;
  private placeAnim: PlaceAnimation | null = null;
  private scorePopups: ScorePopup[] = [];
  private time: number = 0;
  private lastScore: number = 0;
  
  // 背景星星
  private stars: { x: number; y: number; size: number; twinkle: number }[] = [];
  
  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    
    this.calculateLayout();
    this.initStars();
  }
  
  /**
   * 计算布局
   */
  private calculateLayout(): void {
    // 游戏板占屏幕宽度的 50%，高度 55%
    const maxBoardWidth = this.width * 0.50;
    const maxBoardHeight = this.height * 0.55;
    
    // 根据宽高比计算最佳格子大小
    const cellByWidth = Math.floor(maxBoardWidth / BOARD_WIDTH);
    const cellByHeight = Math.floor(maxBoardHeight / BOARD_HEIGHT);
    this.cellSize = Math.min(cellByWidth, cellByHeight);
    
    this.boardWidth = this.cellSize * BOARD_WIDTH;
    this.boardHeight = this.cellSize * BOARD_HEIGHT;
    
    // 信息面板宽度
    this.infoPanelWidth = this.width * 0.30;
    
    // 计算总内容宽度（游戏板 + 间距 + 信息面板）
    const gap = this.width * 0.05;
    const totalWidth = this.boardWidth + gap + this.infoPanelWidth;
    
    // 居中对称布局
    const startX = (this.width - totalWidth) / 2;
    
    this.boardX = startX;
    this.boardY = (this.height - this.boardHeight) / 2 - this.height * 0.08;
    
    this.infoPanelX = startX + this.boardWidth + gap;
    this.infoPanelY = this.boardY;
  }
  
  /**
   * 初始化星星背景
   */
  private initStars(): void {
    for (let i = 0; i < 50; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 2 + 0.5,
        twinkle: Math.random() * Math.PI * 2
      });
    }
  }
  
  /**
   * 更新动画
   */
  update(deltaTime: number): void {
    this.time += deltaTime;
    
    // 更新粒子
    this.updateParticles(deltaTime);
    
    // 更新消行动画
    if (this.lineClearAnim) {
      this.lineClearAnim.progress += deltaTime / 500;
      this.lineClearAnim.flash += deltaTime / 50;
      if (this.lineClearAnim.progress >= 1) {
        this.lineClearAnim = null;
      }
    }
    
    // 更新放置动画
    if (this.placeAnim) {
      this.placeAnim.progress += deltaTime / 200;
      if (this.placeAnim.progress >= 1) {
        this.placeAnim = null;
      }
    }
    
    // 更新分数飘字
    this.scorePopups = this.scorePopups.filter(popup => {
      popup.progress += deltaTime / 1000;
      return popup.progress < 1;
    });
  }

  /**
   * 更新粒子
   */
  private updateParticles(deltaTime: number): void {
    this.particles = this.particles.filter(p => {
      p.x += p.vx * deltaTime / 16;
      p.y += p.vy * deltaTime / 16;
      p.life -= deltaTime;
      p.alpha = Math.max(0, p.life / p.maxLife);
      return p.life > 0;
    });
  }
  
  /**
   * 添加粒子爆炸效果
   */
  addParticleExplosion(x: number, y: number, color: string, count: number = 20): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 2 + Math.random() * 4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        alpha: 1,
        color,
        life: 500 + Math.random() * 500,
        maxLife: 1000
      });
    }
  }
  
  /**
   * 触发消行动画
   */
  triggerLineClear(rows: number[]): void {
    this.lineClearAnim = { rows, progress: 0, flash: 0 };
    
    // 为每行添加粒子效果
    rows.forEach(row => {
      const y = this.boardY + row * this.cellSize + this.cellSize / 2;
      for (let col = 0; col < BOARD_WIDTH; col++) {
        const x = this.boardX + col * this.cellSize + this.cellSize / 2;
        this.addParticleExplosion(x, y, THEME.neonCyan, 5);
      }
    });
  }
  
  /**
   * 添加分数飘字
   */
  addScorePopup(score: number, x?: number, y?: number): void {
    this.scorePopups.push({
      x: x ?? this.boardX + this.boardWidth / 2,
      y: y ?? this.boardY + this.boardHeight / 2,
      score,
      progress: 0,
      color: score >= 800 ? THEME.neonPink : score >= 300 ? THEME.neonOrange : THEME.neonCyan
    });
  }
  
  /**
   * 渲染主页背景
   */
  renderHomeBackground(): void {
    const ctx = this.ctx;
    
    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, THEME.bgGradientTop);
    gradient.addColorStop(0.5, THEME.bgGradientMid);
    gradient.addColorStop(1, THEME.bgGradientBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
    
    // 星星背景
    this.renderStars();
    
    // 装饰性网格
    this.renderDecoGrid();
    
    // 动态光晕
    this.renderAmbientGlow();
  }
  
  /**
   * 渲染游戏背景
   */
  renderGameBackground(): void {
    const ctx = this.ctx;
    
    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, THEME.bgGradientTop);
    gradient.addColorStop(0.4, THEME.bgGradientMid);
    gradient.addColorStop(1, THEME.bgGradientBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
    
    // 星星
    this.renderStars();
    
    // 动态光晕
    this.renderAmbientGlow();
  }
  
  /**
   * 渲染星星
   */
  private renderStars(): void {
    const ctx = this.ctx;
    
    this.stars.forEach(star => {
      const twinkle = Math.sin(this.time / 1000 + star.twinkle) * 0.3 + 0.7;
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * 0.6})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  
  /**
   * 渲染装饰网格
   */
  private renderDecoGrid(): void {
    const ctx = this.ctx;
    const gridSize = 40;
    const pulse = Math.sin(this.time / 2000) * 0.02 + 0.03;
    
    ctx.strokeStyle = `rgba(0, 245, 255, ${pulse})`;
    ctx.lineWidth = 1;
    
    for (let x = 0; x < this.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }
  
  /**
   * 渲染环境光晕
   */
  private renderAmbientGlow(): void {
    const ctx = this.ctx;
    const pulse = Math.sin(this.time / 3000) * 0.1 + 0.15;
    
    // 左上角光晕
    const glow1 = ctx.createRadialGradient(0, 0, 0, 0, 0, this.width * 0.5);
    glow1.addColorStop(0, `rgba(0, 245, 255, ${pulse})`);
    glow1.addColorStop(1, 'rgba(0, 245, 255, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, this.width, this.height);
    
    // 右下角光晕
    const glow2 = ctx.createRadialGradient(
      this.width, this.height, 0,
      this.width, this.height, this.width * 0.5
    );
    glow2.addColorStop(0, `rgba(255, 0, 255, ${pulse * 0.7})`);
    glow2.addColorStop(1, 'rgba(255, 0, 255, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * 渲染游戏
   */
  renderGame(
    renderData: {
      grid: { filled: boolean; color: string }[][];
      currentPiece: { shape: number[]; type: PieceType; x: number; y: number } | null;
      ghostY: number;
    },
    state: GameState
  ): void {
    // 检测分数变化
    if (state.score > this.lastScore) {
      const diff = state.score - this.lastScore;
      if (diff >= 100) {
        this.addScorePopup(diff);
      }
      this.lastScore = state.score;
    }
    
    this.renderBoard(renderData);
    this.renderInfoPanel(state);
    this.renderParticles();
    this.renderScorePopups();
  }
  
  /**
   * 渲染游戏板
   */
  private renderBoard(renderData: {
    grid: { filled: boolean; color: string }[][];
    currentPiece: { shape: number[]; type: PieceType; x: number; y: number } | null;
    ghostY: number;
  }): void {
    const ctx = this.ctx;
    const { grid, currentPiece, ghostY } = renderData;
    
    // 游戏板外发光
    ctx.shadowColor = THEME.boardGlow;
    ctx.shadowBlur = 20;
    ctx.fillStyle = THEME.boardBg;
    ctx.fillRect(this.boardX - 2, this.boardY - 2, this.boardWidth + 4, this.boardHeight + 4);
    ctx.shadowBlur = 0;
    
    // 游戏板背景
    ctx.fillStyle = THEME.boardBg;
    ctx.fillRect(this.boardX, this.boardY, this.boardWidth, this.boardHeight);
    
    // 绘制网格线
    ctx.strokeStyle = THEME.gridLine;
    ctx.lineWidth = 1;
    
    for (let x = 0; x <= BOARD_WIDTH; x++) {
      ctx.beginPath();
      ctx.moveTo(this.boardX + x * this.cellSize, this.boardY);
      ctx.lineTo(this.boardX + x * this.cellSize, this.boardY + this.boardHeight);
      ctx.stroke();
    }
    
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
      ctx.beginPath();
      ctx.moveTo(this.boardX, this.boardY + y * this.cellSize);
      ctx.lineTo(this.boardX + this.boardWidth, this.boardY + y * this.cellSize);
      ctx.stroke();
    }
    
    // 消行动画闪烁效果
    if (this.lineClearAnim) {
      const flash = Math.sin(this.lineClearAnim.flash) > 0;
      if (flash) {
        ctx.fillStyle = 'rgba(0, 245, 255, 0.3)';
        this.lineClearAnim.rows.forEach(row => {
          ctx.fillRect(
            this.boardX,
            this.boardY + row * this.cellSize,
            this.boardWidth,
            this.cellSize
          );
        });
      }
    }
    
    // 绘制已放置的方块
    for (let row = 0; row < BOARD_HEIGHT; row++) {
      for (let col = 0; col < BOARD_WIDTH; col++) {
        const cell = grid[row][col];
        if (cell.filled) {
          // 消行动画中的行特殊处理
          if (this.lineClearAnim?.rows.includes(row)) {
            const scale = 1 - this.lineClearAnim.progress;
            this.renderCell3D(col, row, cell.color, false, scale);
          } else {
            this.renderCell3D(col, row, cell.color, false);
          }
        }
      }
    }
    
    // 绘制幽灵方块
    if (currentPiece && ghostY !== currentPiece.y) {
      const { shape, type, x } = currentPiece;
      const color = PIECE_COLORS[type];
      
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          if ((shape[row] >> (3 - col)) & 1) {
            const boardX = x + col;
            const boardY = ghostY + row;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              this.renderGhostCell(boardX, boardY, color);
            }
          }
        }
      }
    }
    
    // 绘制当前方块
    if (currentPiece) {
      const { shape, type, x, y } = currentPiece;
      const color = PIECE_COLORS[type];
      
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          if ((shape[row] >> (3 - col)) & 1) {
            const boardX = x + col;
            const boardY = y + row;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              this.renderCell3D(boardX, boardY, color, true);
            }
          }
        }
      }
    }
    
    // 游戏板边框（霓虹效果）
    ctx.strokeStyle = THEME.boardBorder;
    ctx.lineWidth = 2;
    ctx.shadowColor = THEME.boardBorder;
    ctx.shadowBlur = 15;
    ctx.strokeRect(this.boardX, this.boardY, this.boardWidth, this.boardHeight);
    ctx.shadowBlur = 0;
    
    // 顶部警告线
    const warningY = this.boardY + this.cellSize * 2;
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(this.boardX, warningY);
    ctx.lineTo(this.boardX + this.boardWidth, warningY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  /**
   * 渲染 3D 立体方块
   */
  private renderCell3D(
    col: number,
    row: number,
    color: string,
    glow: boolean,
    scale: number = 1
  ): void {
    const ctx = this.ctx;
    const baseX = this.boardX + col * this.cellSize;
    const baseY = this.boardY + row * this.cellSize;
    const padding = 1;
    const size = (this.cellSize - padding * 2) * scale;
    const offset = (this.cellSize - padding * 2 - size) / 2;
    const x = baseX + padding + offset;
    const y = baseY + padding + offset;
    
    if (size <= 0) return;
    
    // 发光效果
    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
    }
    
    // 主体颜色
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    
    // 3D 高光（顶部和左侧）
    const highlightGradient = ctx.createLinearGradient(x, y, x + size, y + size);
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    highlightGradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.15)');
    highlightGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.1)');
    highlightGradient.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = highlightGradient;
    ctx.fillRect(x, y, size, size);
    
    // 内部高光条
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x + 2, y + 2, size - 4, 3);
    ctx.fillRect(x + 2, y + 2, 3, size - 4);
    
    // 边框
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, size, size);
    
    ctx.shadowBlur = 0;
  }
  
  /**
   * 渲染幽灵方块
   */
  private renderGhostCell(col: number, row: number, color: string): void {
    const ctx = this.ctx;
    const x = this.boardX + col * this.cellSize;
    const y = this.boardY + row * this.cellSize;
    const padding = 2;
    const size = this.cellSize - padding * 2;
    
    // 虚线边框
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x + padding, y + padding, size, size);
    ctx.setLineDash([]);
    
    // 淡色填充
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.1;
    ctx.fillRect(x + padding, y + padding, size, size);
    
    ctx.globalAlpha = 1;
  }

  /**
   * 渲染信息面板
   */
  private renderInfoPanel(state: GameState): void {
    const ctx = this.ctx;
    const x = this.infoPanelX;
    const y = this.infoPanelY;
    const panelWidth = this.infoPanelWidth;
    const panelHeight = this.boardHeight; // 与游戏板高度一致
    
    // 面板背景 - 与游戏板高度一致
    ctx.fillStyle = 'rgba(10, 10, 30, 0.6)';
    ctx.fillRect(x - 10, y, panelWidth + 20, panelHeight);
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 10, y, panelWidth + 20, panelHeight);
    
    // 分数（大号显示）
    let infoY = y + 20;
    this.renderScoreDisplay(x, infoY, state.score);
    infoY += 90;
    
    // 等级和消行
    this.renderStatItem(x, infoY, '等级', state.level.toString(), THEME.neonPink);
    infoY += 60;
    
    this.renderStatItem(x, infoY, '消行', state.lines.toString(), THEME.neonGreen);
    infoY += 60;
    
    // 最高分
    this.renderStatItem(x, infoY, '最高分', state.highScore.toString(), THEME.neonOrange);
    
    // 下一个方块 - 放在面板底部居中
    const panelBottom = y + panelHeight;
    this.renderNextPiecePreview(x, panelWidth, panelBottom, state.nextPiece);
  }
  
  /**
   * 渲染分数显示
   */
  private renderScoreDisplay(x: number, y: number, score: number): void {
    const ctx = this.ctx;
    
    // 标签
    ctx.font = '12px Arial';
    ctx.fillStyle = THEME.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', x, y + 15);
    
    // 分数值（带动画效果）
    const pulse = Math.sin(this.time / 500) * 0.1 + 1;
    ctx.font = `bold ${28 * pulse}px Arial`;
    ctx.fillStyle = THEME.neonCyan;
    ctx.shadowColor = THEME.neonCyan;
    ctx.shadowBlur = 10;
    ctx.fillText(score.toLocaleString(), x, y + 55);
    ctx.shadowBlur = 0;
  }
  
  /**
   * 渲染统计项
   */
  private renderStatItem(x: number, y: number, label: string, value: string, color: string): void {
    const ctx = this.ctx;
    
    // 标签
    ctx.font = '11px Arial';
    ctx.fillStyle = THEME.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText(label.toUpperCase(), x, y);
    
    // 值
    ctx.font = 'bold 22px Arial';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 5;
    ctx.fillText(value, x, y + 28);
    ctx.shadowBlur = 0;
  }
  
  /**
   * 渲染下一个方块预览
   */
  private renderNextPiecePreview(panelX: number, panelWidth: number, panelBottom: number, type: PieceType): void {
    const ctx = this.ctx;
    
    // 预览框尺寸
    const previewSize = this.cellSize * 0.5;
    const boxWidth = previewSize * 4 + 20;
    const boxHeight = previewSize * 2.5 + 20;
    
    // 居中位置
    const boxX = panelX + (panelWidth - boxWidth) / 2;
    const boxY = panelBottom - boxHeight - 15;
    
    // 标签
    ctx.font = '10px Arial';
    ctx.fillStyle = THEME.textSecondary;
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', boxX + boxWidth / 2, boxY - 8);
    
    // 预览框背景 - 圆角矩形
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.25)';
    ctx.lineWidth = 1;
    
    const radius = 8;
    ctx.beginPath();
    ctx.moveTo(boxX + radius, boxY);
    ctx.lineTo(boxX + boxWidth - radius, boxY);
    ctx.arcTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + radius, radius);
    ctx.lineTo(boxX + boxWidth, boxY + boxHeight - radius);
    ctx.arcTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - radius, boxY + boxHeight, radius);
    ctx.lineTo(boxX + radius, boxY + boxHeight);
    ctx.arcTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - radius, radius);
    ctx.lineTo(boxX, boxY + radius);
    ctx.arcTo(boxX, boxY, boxX + radius, boxY, radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // 绘制方块
    const shape = getPieceShape(type, 0);
    const color = PIECE_COLORS[type];
    
    // 计算方块边界以居中显示
    let minCol = 4, maxCol = 0, minRow = 4, maxRow = 0;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        if ((shape[row] >> (3 - col)) & 1) {
          minCol = Math.min(minCol, col);
          maxCol = Math.max(maxCol, col);
          minRow = Math.min(minRow, row);
          maxRow = Math.max(maxRow, row);
        }
      }
    }
    
    const pieceWidth = (maxCol - minCol + 1) * previewSize;
    const pieceHeight = (maxRow - minRow + 1) * previewSize;
    const offsetX = boxX + (boxWidth - pieceWidth) / 2;
    const offsetY = boxY + (boxHeight - pieceHeight) / 2;
    
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        if ((shape[row] >> (3 - col)) & 1) {
          const cellX = offsetX + (col - minCol) * previewSize;
          const cellY = offsetY + (row - minRow) * previewSize;
          
          ctx.fillStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 6;
          ctx.fillRect(cellX + 1, cellY + 1, previewSize - 2, previewSize - 2);
          
          // 高光
          const gradient = ctx.createLinearGradient(cellX, cellY, cellX, cellY + previewSize);
          gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
          ctx.fillStyle = gradient;
          ctx.fillRect(cellX + 1, cellY + 1, previewSize - 2, previewSize - 2);
          
          ctx.shadowBlur = 0;
        }
      }
    }
  }
  
  /**
   * 渲染粒子
   */
  private renderParticles(): void {
    const ctx = this.ctx;
    
    this.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    ctx.globalAlpha = 1;
  }
  
  /**
   * 渲染分数飘字
   */
  private renderScorePopups(): void {
    const ctx = this.ctx;
    
    this.scorePopups.forEach(popup => {
      const alpha = 1 - popup.progress;
      const y = popup.y - popup.progress * 50;
      const scale = 1 + popup.progress * 0.3;
      
      ctx.font = `bold ${20 * scale}px Arial`;
      ctx.fillStyle = popup.color;
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.shadowColor = popup.color;
      ctx.shadowBlur = 10;
      ctx.fillText(`+${popup.score}`, popup.x, y);
      ctx.shadowBlur = 0;
    });
    
    ctx.globalAlpha = 1;
  }
  
  /**
   * 获取布局信息
   */
  getLayout() {
    return {
      cellSize: this.cellSize,
      boardX: this.boardX,
      boardY: this.boardY,
      boardWidth: this.boardWidth,
      boardHeight: this.boardHeight,
      infoPanelX: this.infoPanelX,
      infoPanelY: this.infoPanelY,
      infoPanelWidth: this.infoPanelWidth
    };
  }
}
