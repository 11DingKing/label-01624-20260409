/**
 * 日志监控模块
 * 
 * 提供统一的日志记录功能，支持：
 * - 日志分级（DEBUG, INFO, WARN, ERROR）
 * - 日志持久化（本地存储）
 * - 日志上报（预留接口）
 * - 性能监控
 */

// 声明 wx 全局变量（用于测试环境）
declare const wx: {
  getStorageSync: (key: string) => any;
  setStorageSync: (key: string, data: any) => void;
  removeStorageSync: (key: string) => void;
};

/** 日志级别 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

/** 日志条目 */
export interface LogEntry {
  timestamp: number;
  level: LogLevel;
  tag: string;
  message: string;
  data?: any;
}

/** 日志配置 */
interface LoggerConfig {
  minLevel: LogLevel;
  enableConsole: boolean;
  enableStorage: boolean;
  maxStorageEntries: number;
  enableReport: boolean;
}

const STORAGE_KEY = 'tetris_logs';
const DEFAULT_CONFIG: LoggerConfig = {
  minLevel: LogLevel.DEBUG,
  enableConsole: true,
  enableStorage: true,
  maxStorageEntries: 100,
  enableReport: false
};

class Logger {
  private config: LoggerConfig;
  private logs: LogEntry[] = [];
  private performanceMarks: Map<string, number> = new Map();

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.loadLogs();
  }

  /**
   * 设置配置
   */
  setConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * DEBUG 级别日志
   */
  debug(tag: string, message: string, data?: any): void {
    this.log(LogLevel.DEBUG, tag, message, data);
  }

  /**
   * INFO 级别日志
   */
  info(tag: string, message: string, data?: any): void {
    this.log(LogLevel.INFO, tag, message, data);
  }

  /**
   * WARN 级别日志
   */
  warn(tag: string, message: string, data?: any): void {
    this.log(LogLevel.WARN, tag, message, data);
  }

  /**
   * ERROR 级别日志
   */
  error(tag: string, message: string, data?: any): void {
    this.log(LogLevel.ERROR, tag, message, data);
  }

  /**
   * 记录日志
   */
  private log(level: LogLevel, tag: string, message: string, data?: any): void {
    if (level < this.config.minLevel) return;

    const entry: LogEntry = {
      timestamp: Date.now(),
      level,
      tag,
      message,
      data
    };

    // 控制台输出
    if (this.config.enableConsole) {
      this.printToConsole(entry);
    }

    // 存储日志
    if (this.config.enableStorage) {
      this.storeLog(entry);
    }

    // 上报日志（ERROR 级别自动上报）
    if (this.config.enableReport && level === LogLevel.ERROR) {
      this.reportLog(entry);
    }
  }

  /**
   * 控制台输出
   */
  private printToConsole(entry: LogEntry): void {
    const levelNames = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
    const levelColors = ['#888', '#2196F3', '#FF9800', '#F44336'];
    const time = new Date(entry.timestamp).toLocaleTimeString();
    const prefix = `[${time}] [${levelNames[entry.level]}] [${entry.tag}]`;

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(prefix, entry.message, entry.data || '');
        break;
      case LogLevel.INFO:
        console.info(prefix, entry.message, entry.data || '');
        break;
      case LogLevel.WARN:
        console.warn(prefix, entry.message, entry.data || '');
        break;
      case LogLevel.ERROR:
        console.error(prefix, entry.message, entry.data || '');
        break;
    }
  }

  /**
   * 存储日志
   */
  private storeLog(entry: LogEntry): void {
    this.logs.push(entry);

    // 限制日志数量
    if (this.logs.length > this.config.maxStorageEntries) {
      this.logs = this.logs.slice(-this.config.maxStorageEntries);
    }

    this.saveLogs();
  }

  /**
   * 上报日志（预留接口）
   */
  private reportLog(entry: LogEntry): void {
    // TODO: 实现日志上报到服务器
    // wx.request({
    //   url: 'https://your-log-server.com/api/logs',
    //   method: 'POST',
    //   data: entry
    // });
  }

  /**
   * 加载本地日志
   */
  private loadLogs(): void {
    try {
      const logs = wx.getStorageSync(STORAGE_KEY);
      if (Array.isArray(logs)) {
        this.logs = logs;
      }
    } catch (e) {
      console.error('加载日志失败:', e);
    }
  }

  /**
   * 保存日志到本地
   */
  private saveLogs(): void {
    try {
      wx.setStorageSync(STORAGE_KEY, this.logs);
    } catch (e) {
      console.error('保存日志失败:', e);
    }
  }

  /**
   * 获取所有日志
   */
  getLogs(level?: LogLevel): LogEntry[] {
    if (level !== undefined) {
      return this.logs.filter(log => log.level >= level);
    }
    return [...this.logs];
  }

  /**
   * 清除日志
   */
  clearLogs(): void {
    this.logs = [];
    try {
      wx.removeStorageSync(STORAGE_KEY);
    } catch (e) {
      console.error('清除日志失败:', e);
    }
  }

  /**
   * 性能标记开始
   */
  markStart(name: string): void {
    this.performanceMarks.set(name, Date.now());
  }

  /**
   * 性能标记结束并记录
   */
  markEnd(name: string): number {
    const startTime = this.performanceMarks.get(name);
    if (startTime === undefined) {
      this.warn('Logger', `性能标记 "${name}" 未找到开始时间`);
      return 0;
    }

    const duration = Date.now() - startTime;
    this.performanceMarks.delete(name);
    this.debug('Performance', `${name} 耗时: ${duration}ms`);
    return duration;
  }

  /**
   * 记录游戏事件
   */
  logGameEvent(event: string, data?: any): void {
    this.info('GameEvent', event, data);
  }

  /**
   * 记录用户操作
   */
  logUserAction(action: string, data?: any): void {
    this.info('UserAction', action, data);
  }

  /**
   * 记录错误并返回格式化信息
   */
  logError(tag: string, error: Error | string, context?: any): string {
    const message = error instanceof Error ? error.message : error;
    const stack = error instanceof Error ? error.stack : undefined;
    
    this.error(tag, message, { stack, context });
    return message;
  }
}

// 导出单例
export const logger = new Logger();

// 导出便捷方法
export const logDebug = (tag: string, message: string, data?: any) => logger.debug(tag, message, data);
export const logInfo = (tag: string, message: string, data?: any) => logger.info(tag, message, data);
export const logWarn = (tag: string, message: string, data?: any) => logger.warn(tag, message, data);
export const logError = (tag: string, message: string, data?: any) => logger.error(tag, message, data);
