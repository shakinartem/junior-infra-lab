@echo off
rem Сторож тренажёра: держит serve.py живым.
rem Запускается из автозагрузки (TrainerAI.vbs) и вручную двойным кликом.
rem Логика: запускаем serve.py и ждём его завершения. Если порт 8890 уже кем-то
rem занят — значит тренажёр работает в другом процессе, копию не плодим.
cd /d "%~dp0"

:loop
netstat -ano | findstr /r /c:"127.0.0.1:8890 .*LISTENING" >nul
if %errorlevel%==0 (
    echo [%date% %time%] сторож: тренажёр уже слушает 8890 — ждём >> "%~dp0watchdog.log"
) else (
    echo [%date% %time%] сторож: поднимаю serve.py >> "%~dp0watchdog.log"
    where pythonw >nul 2>nul
    if %errorlevel%==0 (
        pythonw -I "%~dp0serve.py"
    ) else (
        python -I "%~dp0serve.py"
    )
    echo [%date% %time%] сторож: serve.py завершился, перезапуск через 5 с >> "%~dp0watchdog.log"
)
timeout /t 5 /nobreak >nul
goto loop
