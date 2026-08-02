# 三国杀小球大战 (sgsBalls)

基于 TypeScript + Vite 的自动化 1v1 小球碰撞对战游戏。选择三国武将，观看他们自动战斗！

## 技术栈

- **TypeScript** (ES2023)
- **Vite** 8 (构建工具)
- HTML5 Canvas 2D (渲染)
- 纯原生 DOM (UI，无框架)

## 本地运行

### 环境要求

- Node.js >= 18
- npm >= 9

### 步骤

```bash
# 1. 克隆仓库
git clone <仓库地址>
cd sgsBalls

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
```

浏览器打开终端提示的地址（默认 `http://localhost:5173`）即可。

### 构建生产版本

```bash
npm run build     # 编译到 dist/
npm run preview   # 本地预览构建产物
```

## 项目结构

```
src/
├── data/           # JSON 数据层（英雄配置、技能数值、UI 文字、地图）
├── entities/       # 实体（Ball、Weapon、BallFactory、skills/）
├── core/           # 核心引擎（GameEngine、Renderer、Physics、ParticleSystem）
├── battle/         # 战斗逻辑（BattleManager）
├── audio/          # 音频管理（AudioManager）
├── maps/           # 地图配置
├── ui/             # 页面（Menu、Select、Game）+ 组件 + 样式
├── types/          # 类型定义
└── main.ts         # 入口
public/assets/      # 贴图、音频、字体资源
```

## 可用武将

司马懿、黄盖、关羽、张飞、甄姬、徐盛、马超

## 玩法

1. 主菜单点击「开始对战」
2. 双方各选一名武将 + 选择地图
3. 点击 FIGHT 观看自动对战
4. 结算后可「再来一局」或返回主菜单
