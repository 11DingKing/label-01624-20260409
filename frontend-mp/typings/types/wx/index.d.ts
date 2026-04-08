/**
 * 微信小程序/小游戏类型声明
 */

declare namespace WechatMiniprogram {
  interface SystemInfo {
    brand: string;
    model: string;
    pixelRatio: number;
    screenWidth: number;
    screenHeight: number;
    windowWidth: number;
    windowHeight: number;
    statusBarHeight: number;
    language: string;
    version: string;
    system: string;
    platform: string;
    fontSizeSetting: number;
    SDKVersion: string;
    benchmarkLevel: number;
  }

  interface TouchEvent {
    type: string;
    timeStamp: number;
    target: {
      id: string;
      dataset: Record<string, any>;
    };
    currentTarget: {
      id: string;
      dataset: Record<string, any>;
    };
    touches: Array<{
      identifier: number;
      pageX: number;
      pageY: number;
      clientX: number;
      clientY: number;
    }>;
    changedTouches: Array<{
      identifier: number;
      pageX: number;
      pageY: number;
      clientX: number;
      clientY: number;
    }>;
  }

  interface Animation {
    opacity(value: number): Animation;
    translateY(value: number): Animation;
    step(options?: { duration?: number; timingFunction?: string }): Animation;
    export(): any;
  }

  // 小游戏 Canvas
  interface Canvas {
    width: number;
    height: number;
    getContext(contextType: '2d'): CanvasRenderingContext2D;
    getContext(contextType: 'webgl'): WebGLRenderingContext;
  }

  // 小游戏触摸事件
  interface GameTouchEvent {
    touches: Array<{
      identifier: number;
      clientX: number;
      clientY: number;
      pageX: number;
      pageY: number;
    }>;
    changedTouches: Array<{
      identifier: number;
      clientX: number;
      clientY: number;
      pageX: number;
      pageY: number;
    }>;
    timeStamp: number;
  }
}

declare const wx: {
  // 系统信息
  getSystemInfoSync(): WechatMiniprogram.SystemInfo;
  
  // 存储
  setStorageSync(key: string, data: any): void;
  getStorageSync(key: string): any;
  removeStorageSync(key: string): void;
  
  // 小程序导航
  navigateTo(options: { url: string; success?: () => void; fail?: () => void }): void;
  navigateBack(options?: { delta?: number }): void;
  
  // UI
  showToast(options: { title: string; icon?: 'success' | 'loading' | 'none'; duration?: number }): void;
  showModal(options: {
    title?: string;
    content?: string;
    showCancel?: boolean;
    cancelText?: string;
    confirmText?: string;
    success?: (res: { confirm: boolean; cancel: boolean }) => void;
  }): void;
  
  // 震动
  vibrateShort(options: { type: 'heavy' | 'medium' | 'light' }): void;
  
  // 动画
  createAnimation(options?: { duration?: number; timingFunction?: string }): WechatMiniprogram.Animation;
  
  // 小游戏 Canvas
  createCanvas(): WechatMiniprogram.Canvas;
  
  // 小游戏触摸事件
  onTouchStart(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  onTouchMove(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  onTouchEnd(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  onTouchCancel(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  offTouchStart(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  offTouchMove(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  offTouchEnd(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  offTouchCancel(callback: (event: WechatMiniprogram.GameTouchEvent) => void): void;
  
  // 分享
  shareAppMessage(options: {
    title?: string;
    imageUrl?: string;
    query?: string;
  }): void;
};

// 小程序框架函数
declare function App(options: any): void;
declare function Page(options: any): void;
declare function Component(options: any): void;
declare function getApp(): IAppOption;

// 小游戏全局函数
declare function requestAnimationFrame(callback: (time: number) => void): number;
declare function cancelAnimationFrame(id: number): void;

// Canvas 2D Context 扩展
interface CanvasRenderingContext2D {
  roundRect(x: number, y: number, width: number, height: number, radii: number | number[]): void;
}
