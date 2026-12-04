@echo off
rem Roda o site da Astros neste PC: instala o que falta na primeira vez, monta o site e abre o navegador.
rem Para parar, feche esta janela.
setlocal
title Astros - site local
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  O Node.js nao esta instalado neste PC.
  echo  Baixe a versao LTS em https://nodejs.org ^(22 ou mais nova^), instale e rode este arquivo de novo.
  echo.
  start "" "https://nodejs.org/pt-br/download"
  pause
  exit /b 1
)

for /f "tokens=1 delims=v." %%v in ('node -v') do set NODE_MAIOR=%%v
if %NODE_MAIOR% LSS 22 (
  echo.
  echo  O Node.js deste PC e antigo ^(versao %NODE_MAIOR%^). O site precisa da 22 ou mais nova: https://nodejs.org
  echo.
  start "" "https://nodejs.org/pt-br/download"
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo.
  echo  Instalando as dependencias ^(so na primeira vez; pode levar alguns minutos^)...
  echo.
  call npm ci
  if errorlevel 1 goto erro
)

echo.
echo  Montando o site...
echo.
call npm run build
if errorlevel 1 goto erro

echo.
echo  Pronto. O site abre em http://127.0.0.1:4330/ ^(se o navegador nao abrir sozinho, copie o endereco^).
echo  Para parar, feche esta janela.
echo.
start "" cmd /c "timeout /t 3 /nobreak >nul & start "" http://127.0.0.1:4330/"
call npm run preview
goto :eof

:erro
echo.
echo  Algo deu errado ^(a mensagem esta acima^). Se for a primeira vez, confira a internet e rode de novo.
echo.
pause
exit /b 1
