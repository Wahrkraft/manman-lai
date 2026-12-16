@echo off
setlocal
set "MANMAN_MODEL=%~dp0Mandarin"
if "%~1"=="" goto help
set "RUNTIME="
if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\selected-framework" set /p RUNTIME=<"%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\selected-framework"
if exist "%RUNTIME%\dependencies\python\python.exe" (
 "%RUNTIME%\dependencies\python\python.exe" -B "%~dp0Kokoro.py" "%~1"
) else (
 py -3.12 -B "%~dp0Kokoro.py" "%~1"
)
pause
exit /b
:help
echo Bitte die Auftragsdatei auf KI-Audio.cmd ziehen.
pause
