/**
 * 本地存储工具
 * 
 * 封装微信小程序的本地存储 API
 */

// 声明 wx 全局变量（用于测试环境）
declare const wx: {
  getStorageSync: (key: string) => any;
  setStorageSync: (key: string, data: any) => void;
  removeStorageSync: (key: string) => void;
};

const STORAGE_KEYS = {
  HIGH_SCORE: 'tetris_high_score',
  SETTINGS: 'tetris_settings'
};

/**
 * 默认设置
 */
const DEFAULT_SETTINGS = {
  soundEnabled: true,
  vibrationEnabled: true,
  ghostEnabled: true
};

/**
 * 保存最高分
 */
export function saveHighScore(score: number): void {
  try {
    wx.setStorageSync(STORAGE_KEYS.HIGH_SCORE, score);
  } catch (e) {
    console.error('保存最高分失败:', e);
  }
}

/**
 * 获取最高分
 */
export function getHighScore(): number {
  try {
    const score = wx.getStorageSync(STORAGE_KEYS.HIGH_SCORE);
    return typeof score === 'number' ? score : 0;
  } catch (e) {
    console.error('获取最高分失败:', e);
    return 0;
  }
}

/**
 * 保存设置
 */
export function saveSettings(settings: typeof DEFAULT_SETTINGS): void {
  try {
    wx.setStorageSync(STORAGE_KEYS.SETTINGS, settings);
  } catch (e) {
    console.error('保存设置失败:', e);
  }
}

/**
 * 获取设置
 */
export function getSettings(): typeof DEFAULT_SETTINGS {
  try {
    const settings = wx.getStorageSync(STORAGE_KEYS.SETTINGS);
    return settings ? { ...DEFAULT_SETTINGS, ...settings } : DEFAULT_SETTINGS;
  } catch (e) {
    console.error('获取设置失败:', e);
    return DEFAULT_SETTINGS;
  }
}

/**
 * 清除所有游戏数据
 */
export function clearAllData(): void {
  try {
    wx.removeStorageSync(STORAGE_KEYS.HIGH_SCORE);
    wx.removeStorageSync(STORAGE_KEYS.SETTINGS);
  } catch (e) {
    console.error('清除数据失败:', e);
  }
}
