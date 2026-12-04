@echo off
rem Запуск тренажёра целиком: статика 8890 + ИИ-мост 8891.
rem Этот файл вызывается автоматически при входе в Windows (задача "TrainerAI")
rem и может быть запущен вручную двойным кликом.
cd /d "%~dp0"
where pythonw >nul 2>nul
if %errorlevel%==0 (
    start "" pythonw -I "%~dp0serve.py"
) else (
    start "" python -I "%~dp0serve.py"
)
exit /b 0
