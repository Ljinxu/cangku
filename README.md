# 仓库货物管理系统 — 使用说明

## 系统简介

仓库货物管理系统是一个面向生产型企业的库存管理解决方案，支持货物信息管理、扫描设备入库/出库、库存实时查询和进出货统计报表。

**技术栈：**
- 前端：React 18 + TypeScript + Vite + ECharts
- 后端：Node.js + Express + TypeScript + Prisma ORM
- 数据库：SQLite（零配置，无需安装数据库服务）
- 桌面端：Electron（可打包为 macOS / Windows 桌面应用）

---

## 环境要求

| 软件 | 最低版本 |
|------|----------|
| Node.js | 18+ |
| npm | 9+ |

> SQLite 为内嵌数据库，无需额外安装。

---

## 一键启动

克隆项目后，运行启动脚本即可自动安装依赖、初始化数据库并启动服务：

**macOS / Linux：**
```bash
chmod +x start.sh
./start.sh
```

**Windows：**
双击 `start.bat`

启动成功后浏览器会自动打开 `http://localhost:5173`。

---

## 手动启动

### 1. 安装依赖

```bash
# 后端
cd server
npm install

# 前端
cd ../client
npm install
```

### 2. 初始化数据库

```bash
cd server
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
```

数据库文件会自动创建在 `server/prisma/dev.db`，无需手动配置。

### 3. 启动服务

**启动后端**（默认端口 3000）：

```bash
cd server
npm run dev
```

**启动前端**（默认端口 5173，自动代理 `/api` 到后端）：

```bash
cd client
npm run dev
```

打开浏览器访问 `http://localhost:5173` 即可使用系统。

---

## 打包为桌面应用

项目支持通过 Electron 打包为独立桌面应用，双击即可运行，无需安装 Node.js。

```bash
# 安装顶层依赖（Electron + electron-builder）
npm install

# 打包 macOS 版本（.dmg）
npm run dist:mac

# 打包 Windows 版本（.exe 安装包）
npm run dist:win
```

打包产物在 `release/` 目录下。

---

## 功能模块说明

### 货物管理（/products）

管理仓库中的货物基本信息。

- **新增货物**：点击「新增货物」按钮，填写货物编码、名称、类别、计量单位和备注
- **编辑货物**：在列表中点击「编辑」修改货物信息（编码不可修改）
- **删除货物**：点击「删除」移除货物记录
- **搜索**：在搜索框输入关键词，支持按编码、名称、类别模糊搜索

> 货物编码是唯一标识，重复添加会提示「货物编码已存在」。

### 货物入库（/inbound）

记录货物入库操作，自动累加库存。

1. 使用扫描枪扫描货物条码，或在手动输入框中输入货物编码
2. 系统自动显示货物信息（编码、名称、类别、单位）
3. 输入入库数量和操作员姓名
4. 点击「确认入库」完成操作

入库成功后库存立即更新，页面下方显示最近入库记录。

### 货物出库（/outbound）

记录货物出库操作，自动扣减库存。

1. 扫描或手动输入货物编码
2. 系统显示货物信息及**当前库存数量**
3. 输入出库数量和操作员姓名
4. 点击「确认出库」完成操作

> 如果出库数量超过当前库存，系统会提示「库存不足，当前库存为 X」并阻止操作。

### 库存总览（/inventory）

实时查看所有货物的库存状态。

- **类别筛选**：在输入框中输入类别名称进行筛选
- **数量排序**：点击「数量排序」按钮切换升序/降序
- **分页浏览**：使用底部分页按钮翻页
- **扫描查询**：扫描货物编码可直接查看该货物的库存详情

### 统计报表（/statistics）

查看进出货统计数据，支持图表和表格两种展示形式。

1. 选择开始日期和结束日期
2. 选择统计粒度：日 / 周 / 月
3. 点击「查询」查看统计结果
4. 图表以柱状图显示入库量和出库量，折线图显示净变化量
5. 表格展示每个时间段的详细数据
6. 点击「导出 Excel」下载统计报表文件

---

## 扫描设备使用

系统支持通过 USB 或蓝牙连接的条码/二维码扫描枪。扫描枪被操作系统识别为键盘输入设备（HID），无需安装额外驱动。

**工作原理：**
- 扫描枪快速输入字符序列并以 Enter 键结束
- 系统通过检测输入速度（50ms 内连续输入）区分扫描输入和手动键入
- 扫描成功后自动查询并显示货物信息

**设备状态：**
- 绿色指示器「扫描设备已连接」：最近 30 秒内有扫描输入
- 橙色警告「扫描设备已断开」：超过 30 秒未收到扫描输入，自动显示手动输入框

> 手动输入货物编码与扫描输入执行完全相同的查询流程。

---

## 项目结构

```
├── start.sh / start.bat       # 一键启动脚本
├── package.json               # Electron 打包配置
├── electron/                  # Electron 桌面端入口
│   └── main.ts
├── client/                    # 前端项目
│   ├── src/
│   │   ├── api/               # API 调用函数
│   │   ├── components/        # 通用组件
│   │   ├── contexts/          # React Context（ScannerProvider）
│   │   ├── pages/             # 页面组件
│   │   ├── types/             # TypeScript 类型定义
│   │   ├── App.tsx            # 路由配置
│   │   └── main.tsx           # 应用入口
│   └── package.json
├── server/                    # 后端项目
│   ├── prisma/
│   │   ├── schema.prisma      # 数据模型定义
│   │   └── migrations/        # 数据库迁移文件
│   ├── src/
│   │   ├── lib/               # Prisma 客户端单例
│   │   ├── routes/            # Express 路由
│   │   ├── services/          # 业务逻辑服务
│   │   ├── errors.ts          # 统一错误处理
│   │   └── app.ts             # Express 应用入口
│   └── package.json
└── README.md
```

---

## 注意事项

1. 首次运行使用 `start.sh`（或 `start.bat`）会自动完成所有初始化
2. 数据库文件存储在 `server/prisma/dev.db`，删除此文件可重置所有数据
3. 前端开发服务器会自动将 `/api` 请求代理到后端（端口 3000），无需手动配置跨域
4. 扫描枪需要在浏览器页面获得焦点时才能正常工作
5. 导出的 Excel 文件包含选定时间范围内的完整统计数据
6. 上传到 GitHub 时不要包含 `node_modules` 文件夹
