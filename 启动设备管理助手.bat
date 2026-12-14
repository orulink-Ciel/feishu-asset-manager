@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "" wscript.exe //nologo "%~dp0启动设备管理助手.vbs"
exit /b 0
