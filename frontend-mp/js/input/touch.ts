/**
 * 触摸输入处理器
 * 
 * 处理小游戏的触摸事件，转换为游戏操作
 */

import { logger } from '../../utils/logger';

const TAG = 'InputHandler';

// 触摸配置
const SWIPE_THRESHOLD = 30;
const TAP_THRESHOLD = 15;
const LONG_PRESS_DURATION = 200;
const REPEAT_INTERVAL = 80;

type InputCallback = (action: string, data?: any) => void;

interface TouchState {
  startX: number;
  startY: number;
  startTime: number;
  lastMoveX: number;
  lastMoveY: number;
  moved: boolean;
}

export class InputHandler {
  private canvas: WechatMinigame.Canvas;
  private callback: InputCallback;
  private touchState: TouchState | null = null;
  
  // 长按定时器
  private longPressTimer: number | null = null;
  private repeatTimer: number | null = null;
  private currentAction: string | null = null;
  
  // 按钮区域（由 UI 管理器设置）
  private buttons: Map<string, { x: number; y: number; width: number; height: number }> = new Map();
  
  constructor(canvas: WechatMinigame.Canvas, callback: InputCallback) {
    this.canvas = canvas;
    this.callback = callback;
    
    this.bindEvents();
    logger.info(TAG, '输入处理器初始化');
  }
  
  /**
   * 绑定触摸事件
   */
  private bindEvents(): void {
    wx.onTouchStart(this.onTouchStart.bind(this));
    wx.onTouchMove(this.onTouchMove.bind(this));
    wx.onTouchEnd(this.onTouchEnd.bind(this));
    wx.onTouchCancel(this.onTouchEnd.bind(this));
  }
  
  /**
   * 设置按钮区域
   */
  setButtons(buttons: Map<string, { x: number; y: number; width: number; height: number }>): void {
    this.buttons = buttons;
  }
  
  /**
   * 检测点击的按钮
   */
  private hitTestButton(x: number, y: number): string | null {
    for (const [action, rect] of this.buttons) {
      if (x >= rect.x && x <= rect.x + rect.width &&
          y >= rect.y && y <= rect.y + rect.height) {
        return action;
      }
    }
    return null;
  }
  
  /**
   * 触摸开始
   */
  private onTouchStart(e: WechatMiniprogram.GameTouchEvent): void {
    const touch = e.touches[0];
    if (!touch) return;
    
    this.touchState = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      lastMoveX: touch.clientX,
      lastMoveY: touch.clientY,
      moved: false
    };
    
    // 检测按钮点击
    const buttonAction = this.hitTestButton(touch.clientX, touch.clientY);
    if (buttonAction) {
      this.currentAction = buttonAction;
      this.callback(buttonAction);
      
      // 对于移动按钮，启动长按重复
      if (buttonAction === 'move_left' || buttonAction === 'move_right') {
        this.startLongPress(buttonAction);
      }
      return;
    }
  }
  
  /**
   * 触摸移动
   */
  private onTouchMove(e: WechatMiniprogram.GameTouchEvent): void {
    if (!this.touchState) return;
    
    const touch = e.touches[0];
    if (!touch) return;
    
    // 如果正在按按钮，忽略移动
    if (this.currentAction) return;
    
    const deltaX = touch.clientX - this.touchState.lastMoveX;
    const deltaY = touch.clientY - this.touchState.lastMoveY;
    
    // 标记已移动
    if (Math.abs(touch.clientX - this.touchState.startX) > TAP_THRESHOLD ||
        Math.abs(touch.clientY - this.touchState.startY) > TAP_THRESHOLD) {
      this.touchState.moved = true;
    }
    
    // 水平滑动移动方块
    const cellSize = 30; // 大约的格子大小
    if (Math.abs(deltaX) >= cellSize) {
      if (deltaX > 0) {
        this.callback('move_right');
      } else {
        this.callback('move_left');
      }
      this.touchState.lastMoveX = touch.clientX;
    }
    
    // 向下滑动软降
    if (deltaY > cellSize) {
      this.callback('move_down');
      this.touchState.lastMoveY = touch.clientY;
    }
  }
  
  /**
   * 触摸结束
   */
  private onTouchEnd(e: WechatMiniprogram.GameTouchEvent): void {
    this.stopLongPress();
    
    if (!this.touchState) return;
    
    const touch = e.changedTouches[0];
    if (!touch) {
      this.touchState = null;
      this.currentAction = null;
      return;
    }
    
    // 如果是按钮操作，直接返回
    if (this.currentAction) {
      this.currentAction = null;
      this.touchState = null;
      return;
    }
    
    const deltaX = touch.clientX - this.touchState.startX;
    const deltaY = touch.clientY - this.touchState.startY;
    const deltaTime = Date.now() - this.touchState.startTime;
    
    // 判断手势
    if (!this.touchState.moved && deltaTime < 300) {
      // 点击 - 旋转
      this.callback('rotate');
    } else if (deltaY > SWIPE_THRESHOLD * 3 && Math.abs(deltaY) > Math.abs(deltaX) * 2) {
      // 快速下滑 - 硬降
      this.callback('hard_drop');
    }
    
    this.touchState = null;
  }
  
  /**
   * 开始长按
   */
  private startLongPress(action: string): void {
    this.longPressTimer = setTimeout(() => {
      this.repeatTimer = setInterval(() => {
        this.callback(action);
      }, REPEAT_INTERVAL) as unknown as number;
    }, LONG_PRESS_DURATION) as unknown as number;
  }
  
  /**
   * 停止长按
   */
  private stopLongPress(): void {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    if (this.repeatTimer) {
      clearInterval(this.repeatTimer);
      this.repeatTimer = null;
    }
  }
  
  /**
   * 销毁
   */
  destroy(): void {
    this.stopLongPress();
    wx.offTouchStart(this.onTouchStart.bind(this));
    wx.offTouchMove(this.onTouchMove.bind(this));
    wx.offTouchEnd(this.onTouchEnd.bind(this));
    wx.offTouchCancel(this.onTouchEnd.bind(this));
    logger.info(TAG, '输入处理器销毁');
  }
}
