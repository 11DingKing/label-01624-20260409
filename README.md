# 俄罗斯方块微信小游戏

一款使用 TypeScript 和二进制位运算实现的俄罗斯方块微信小游戏。

## 架构说明

本项目采用 **微信小游戏 (Mini Game)** 架构：
- `compileType: "game"` - 小游戏编译类型
- 基于 Canvas 渲染，无 WXML/WXSS
- `game.ts` 作为入口文件
- 使用 `requestAnimationFrame` 驱动游戏循环

## How to Run

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开微信开发者工具，选择「导入项目」
3. 选择 `frontend-mp` 目录
4. **AppID 留空，勾选「使用测试号」**（无需申请小游戏 AppID）
5. 点击「编译」即可在模拟器中运行
6. 点击「预览」可在手机上体验

> ⚠️ 注意：本项目是小游戏 (Mini Game) 架构，不是小程序。导入时确保开发者工具识别为「小游戏」类型。

### 运行测试

```bash
cd frontend-mp
npm install
npm test
```

## 项目结构

```
frontend-mp/
├── game.ts                 # 小游戏入口
├── game.json               # 小游戏配置
├── js/
│   ├── main.ts             # 游戏主控制器
│   ├── render/
│   │   └── renderer.ts     # Canvas 渲染器
│   ├── input/
│   │   └── touch.ts        # 触摸输入处理
│   └── ui/
│       └── manager.ts      # UI 管理器
├── game_logic/             # 核心游戏逻辑（二进制位运算）
│   ├── engine.ts           # 游戏引擎
│   ├── pieces.ts           # 方块定义
│   ├── board.ts            # 游戏板逻辑
│   ├── collision.ts        # 碰撞检测
│   ├── rotation.ts         # 旋转系统（SRS）
│   └── types.ts            # 类型定义
├── utils/
│   ├── storage.ts          # 本地存储
│   └── logger.ts           # 日志监控
├── tests/                  # 测试用例
├── typings/                # TypeScript 类型声明
├── project.config.json     # 项目配置
├── tsconfig.json
├── jest.config.js
└── package.json
```

## 核心算法设计

### 1. 游戏板表示（二进制）

游戏板使用 `number[]` 数组表示，每行是一个整数：

```typescript
// 游戏板宽度 10，每行用 10 个 bit 表示
// bit = 1 表示有方块，bit = 0 表示空

const board: number[] = new Array(20).fill(0);

// 示例：
// 0b0000000000 = 空行
// 0b1111111111 = 满行（需要消除）
// 0b0000011110 = 中间有4个方块
```

### 2. 方块表示（4x4 二进制矩阵）

每个方块用 4 行 4-bit 数字表示：

```typescript
// I 型方块的 4 种旋转状态
const I_PIECE = {
  rotations: [
    [0b0000, 0b1111, 0b0000, 0b0000], // 水平 ████
    [0b0010, 0b0010, 0b0010, 0b0010], // 垂直
    [0b0000, 0b0000, 0b1111, 0b0000], // 水平（下移）
    [0b0100, 0b0100, 0b0100, 0b0100], // 垂直（左移）
  ]
};
```

### 3. 碰撞检测（位运算 AND）

```typescript
function checkCollision(board: number[], shape: number[], x: number, y: number): boolean {
  for (let row = 0; row < 4; row++) {
    const pieceRow = shape[row];
    if (pieceRow === 0) continue;
    
    const boardY = y + row;
    if (boardY >= BOARD_HEIGHT) return true;
    if (boardY < 0) continue;
    
    // 将方块行左移到正确位置
    const shift = BOARD_WIDTH - 4 - x;
    const shiftedPiece = pieceRow << shift;
    
    // AND 运算：非零表示碰撞
    if ((board[boardY] & shiftedPiece) !== 0) {
      return true;
    }
  }
  return false;
}
```

### 4. 消行检测（满行掩码比较）

```typescript
const FULL_ROW_MASK = (1 << 10) - 1; // 0b1111111111

function clearLines(board: number[]): number {
  let linesCleared = 0;
  
  for (let row = BOARD_HEIGHT - 1; row >= 0; row--) {
    // 满行检测：与掩码相等
    if (board[row] === FULL_ROW_MASK) {
      board.splice(row, 1);  // 删除该行
      board.unshift(0);       // 顶部插入空行
      linesCleared++;
      row++; // 重新检查当前位置
    }
  }
  
  return linesCleared;
}
```

### 5. 方块放置（位运算 OR）

```typescript
function placePiece(board: number[], shape: number[], x: number, y: number): void {
  for (let row = 0; row < 4; row++) {
    const pieceRow = shape[row];
    if (pieceRow === 0) continue;
    
    const boardY = y + row;
    if (boardY < 0 || boardY >= BOARD_HEIGHT) continue;
    
    const shift = BOARD_WIDTH - 4 - x;
    const shiftedPiece = pieceRow << shift;
    
    // OR 运算：合并方块到游戏板
    board[boardY] |= shiftedPiece;
  }
}
```

## 游戏操作

- **左右滑动**：移动方块
- **点击屏幕**：旋转方块
- **下滑**：快速下落
- **底部按钮**：方向控制和旋转

## 技术特点

1. **纯二进制位运算**：游戏板和方块全部使用位运算处理
2. **Canvas 渲染**：小游戏架构，60fps 流畅渲染
3. **SRS 旋转系统**：标准的 Super Rotation System，支持 Wall Kick
4. **7-bag 随机算法**：确保方块分布公平
5. **幽灵方块**：显示落点预览
6. **霓虹风格 UI**：赛博朋克视觉效果

## 测试账号

微信小游戏无需登录，直接使用即可。
