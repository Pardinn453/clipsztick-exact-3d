# Clipsztick Exact 3D — Full HD (1920x1080, 30fps)

Recriação fiel em **3D cel-shaded** (Three.js + Remotion) no estilo exato do `@clipsztick`:
- **Personagens 100% 3D articulados** com contorno índigo fino (`inverted-hull`), esqueleto 2-bone em braços/pernas, mãos de 5 dedos articuladas, moletom/jaqueta/mochila 3D e rostos animados em esfera 3D.
- **Cenários 3D realistas com reflexo real (`Reflector`):** corredor escolar com armários vermelhos 3D individuais, piso espelhado, vitrine de troféus 3D, banheiro verde-menta com espelho funcional real, barra de aço inox 3D que entorta e desentorta, e porta de carvalho em 2 peças que racha ao meio.

## Como renderizar no Windows (CMD)

Só precisa ter o **Node.js** instalado (narração e efeitos sonoros já vêm prontos em `public/audio/`).

### 1 clique:
1. Extraia este ZIP em uma pasta (ex: `C:\Videos\clipsztick-exact`).
2. Dê duplo clique em **`render.bat`**.
3. Para abrir o preview interativo antes, dê duplo clique em **`preview.bat`**.

### Pelo Prompt de Comando (`cmd.exe`):
```bat
cd C:\Videos\clipsztick-exact
npm.cmd install
npm.cmd run render
```

O vídeo final Full HD (H.264 CRF 18, 30fps, áudio 192 kbps) será salvo em `out\clipsztick-exact.mp4`.
