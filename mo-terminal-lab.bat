@echo off
title Phong Lab Thuc Hanh - Web Giao Tiep Nhu The Nao
echo ============================================================
echo   CHAO MUNG DEN VOI PHONG LAB - WEB GIAO TIEP NHU THE NAO
echo ============================================================
echo Thu muc hien tai: %~dp0labs
echo.
echo Goi y thu ngay:
echo   ipconfig
echo   ping 8.8.8.8
echo   nslookup shopee.vn
echo   node m1-03-tcp-server\solution\verify.mjs
echo   node m1-06-measure-timing\solution\measure.mjs https://vnexpress.net
echo ============================================================
powershell.exe -NoExit -Command "Set-Location '%~dp0labs'"
