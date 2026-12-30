#!/bin/sh
# junta o código do jogo num arquivo só (public/jogo.bundle.js)
npx esbuild src/jogo.js --bundle --minify --format=esm --target=chrome100 --outfile=public/jogo.bundle.js
