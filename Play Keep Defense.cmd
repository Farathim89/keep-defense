@echo off
rem Starts Keep Defense: checks GitHub for a newer version (tools\launch.ps1), then opens the game
rem in its own window. Keep this file short: the updater replaces every file except this one.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\launch.ps1"
