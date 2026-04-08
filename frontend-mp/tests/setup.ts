/**
 * Jest 测试环境配置
 * 
 * Mock 微信小程序 API
 */

// 声明全局 wx 类型
declare const wx: any;

// Mock wx 全局对象
const mockStorage: Record<string, any> = {};

const mockWx = {
  getStorageSync: jest.fn((key: string) => mockStorage[key]),
  setStorageSync: jest.fn((key: string, data: any) => {
    mockStorage[key] = data;
  }),
  removeStorageSync: jest.fn((key: string) => {
    delete mockStorage[key];
  }),
  getSystemInfoSync: jest.fn(() => ({
    windowWidth: 375,
    windowHeight: 667,
    pixelRatio: 2
  })),
  vibrateShort: jest.fn(),
  showToast: jest.fn(),
  navigateTo: jest.fn(),
  navigateBack: jest.fn()
};

// 设置全局 wx 对象
(global as any).wx = mockWx;

// 清理函数
beforeEach(() => {
  Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
  jest.clearAllMocks();
});

export { mockWx, mockStorage };
