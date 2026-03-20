#!/bin/bash
# 仓库进销存管理系统 - 一键启动脚本
# 用法: chmod +x start.sh && ./start.sh

set -e

echo "========================================="
echo "  仓库进销存管理系统 - 启动中..."
echo "========================================="

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 18+ (https://nodejs.org)"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 版本过低 (当前: $(node -v))，需要 18+"
    exit 1
fi

echo "✅ Node.js $(node -v)"

# 安装后端依赖
echo ""
echo "📦 安装后端依赖..."
cd server

# 自动创建 .env 文件
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ 已创建 server/.env 配置文件"
fi

npm install --silent
echo "✅ 后端依赖安装完成"

# 生成 Prisma Client
echo ""
echo "🔧 生成 Prisma Client..."
npx prisma generate
echo "✅ Prisma Client 生成完成"

# 初始化数据库
echo ""
echo "🗄️  初始化数据库..."
npx prisma migrate deploy 2>/dev/null || npx prisma migrate dev --name init
echo "✅ 数据库初始化完成"

cd ..

# 安装前端依赖
echo ""
echo "📦 安装前端依赖..."
cd client
npm install --silent
echo "✅ 前端依赖安装完成"
cd ..

# 启动后端
echo ""
echo "🚀 启动后端服务 (端口 3000)..."
cd server
npx tsx src/app.ts &
SERVER_PID=$!
cd ..

# 等待后端启动
sleep 2

# 启动前端
echo "🚀 启动前端服务 (端口 5173)..."
cd client
npx vite --open &
CLIENT_PID=$!
cd ..

echo ""
echo "========================================="
echo "  ✅ 启动成功!"
echo "  前端: http://localhost:5173"
echo "  后端: http://localhost:3000"
echo "  按 Ctrl+C 停止所有服务"
echo "========================================="

# 捕获退出信号，关闭所有进程
trap "echo ''; echo '正在停止服务...'; kill $SERVER_PID $CLIENT_PID 2>/dev/null; echo '已停止'; exit 0" SIGINT SIGTERM

# 等待子进程
wait
