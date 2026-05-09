@echo off
title AHelpDesk Prime Server
powershell -ExecutionPolicy Bypass -File "%~dp0scripts\start-production.ps1" %*
if errorlevel 1 pause
