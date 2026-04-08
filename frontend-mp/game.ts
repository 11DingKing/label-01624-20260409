/**
 * 俄罗斯方块 - 微信小游戏入口
 * 
 * 小游戏架构：基于 Canvas 渲染，无 WXML/WXSS
 */

import { GameMain } from './js/main';

// 获取 Canvas
const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

// 获取屏幕信息
const { windowWidth, windowHeight, pixelRatio } = wx.getSystemInfoSync();

// 设置 Canvas 尺寸
canvas.width = windowWidth * pixelRatio;
canvas.height = windowHeight * pixelRatio;

// 缩放以适应高清屏
ctx.scale(pixelRatio, pixelRatio);

// 创建游戏主控制器
const game = new GameMain(canvas, ctx, windowWidth, windowHeight);

// 启动游戏
game.start();
