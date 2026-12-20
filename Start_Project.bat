@echo off
setlocal enabledelayedexpansion
title CVScreen AI - Launcher
echo ===================================================
echo           Starting CVScreen AI System
echo ===================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in your PATH.
    echo Please download and install Node.js LTS from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

if not exist .env.local (
    echo [Setup] Creating .env.local from .env.example...
    copy .env.example .env.local >nul
)

if not exist node_modules (
    echo [1/3] First time setup: Installing dependencies...
    call npm install
)

if not exist storage\data\users.json (
    echo [2/3] Seeding demo database...
    call npm run seed
)

if not exist .next\BUILD_ID (
    echo [3/4] Building optimized app for fast performance...
    call npx next build --webpack
)

echo [4/4] Launching fast local server...
echo.
echo ===================================================
echo Server is starting! Opening http://localhost:3002
echo (Keep this window open while using the software)
echo ===================================================
echo.

start "" http://localhost:3002
call npm run start

pause
