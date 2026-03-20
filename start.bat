@echo off
chcp 65001 >nul
echo =========================================
echo   仓库进销存管理系统 - 启动中...
echo =========================================

:: 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js 18+ (https://nodejs.org)
    pause
    exit /b 1
)

echo ✅ Node.js 已检测到

:: 安装后端依赖
echo.
echo 📦 安装后端依赖...
cd server

:: 自动创建 .env 文件
if not exist .env (
    copy .env.example .env >nul
    echo ✅ 已创建 server/.env 配置文件
)

call npm install --silent
echo ✅ 后端依赖安装完成

:: 生成 Prisma Client
echo.
echo 🔧 生成 Prisma Client...
call npx prisma generate
echo ✅ Prisma Client 生成完成

:: 初始化数据库
echo.
echo 🗄️  初始化数据库...
call npx prisma migrate deploy 2>nul || call npx prisma migrate dev --name init
echo ✅ 数据库初始化完成

cd ..

:: 安装前端依赖
echo.
echo 📦 安装前端依赖...
cd client
call npm install --silent
echo ✅ 前端依赖安装完成
cd ..

:: 启动后端
echo.
echo 🚀 启动后端服务 (端口 3000)...
start "后端服务" cmd /c "cd server && npx tsx src/app.ts"

:: 等待后端启动
timeout /t 3 /nobreak >nul

:: 启动前端
echo 🚀 启动前端服务 (端口 5173)...
start "前端服务" cmd /c "cd client && npx vite --open"

echo.
echo =========================================
echo   ✅ 启动成功!
echo   前端: http://localhost:5173
echo   后端: http://localhost:3000
echo   关闭此窗口或按 Ctrl+C 停止
echo =========================================
pause
