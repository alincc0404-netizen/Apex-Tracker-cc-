@echo off
rem ApexTracker 数据库备份（Windows）— 配合任务计划程序使用
rem 任务计划：schtasks /create /tn "ApexTrackerBackup" /tr "%~dp0backup.bat" /sc daily /st 03:30
cd /d "%~dp0\.."
node scripts\backup-db.mjs data\backups
if %errorlevel% neq 0 exit /b %errorlevel%
rem 清理 14 天前的备份
forfiles /p "data\backups" /m "apex-tracker-*.db" /d -14 /c "cmd /c del @path" 2>nul
echo [backup] 完成
