@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo   CLIPSZTICK 3D EXACT - RENDER FULL HD (1920x1080, 30fps)
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado! Instale em https://nodejs.org e tente novamente.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] Instalando dependencias pela primeira vez...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERRO] Falha ao instalar dependencias.
    pause
    exit /b 1
  )
) else (
  echo [1/2] Dependencias ja instaladas!
)

echo.
echo [2/2] Renderizando video 3D em qualidade maxima (Full HD H.264 CRF 18)...
call npm.cmd run render -- %*
if errorlevel 1 (
  echo.
  echo [ERRO] Falha na renderizacao.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   PRONTO! Video salvo em: out\clipsztick-exact.mp4
echo ============================================================
pause
