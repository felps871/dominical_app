const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const oldAssetsNm = path.join(distDir, 'assets', 'node_modules');
const newAssetsNm = path.join(distDir, 'assets', 'vendor');

if (fs.existsSync(oldAssetsNm)) {
  fs.cpSync(oldAssetsNm, newAssetsNm, { recursive: true });
  fs.rmSync(oldAssetsNm, { recursive: true, force: true });
  console.log('[fix-web-assets] Renomeado assets/node_modules -> assets/vendor');
}

function substituirNosArquivos(dir) {
  const itens = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of itens) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      substituirNosArquivos(fullPath);
    } else if (/\.(js|html|css|json)$/.test(item.name)) {
      const conteudo = fs.readFileSync(fullPath, 'utf8');
      if (conteudo.includes('assets/node_modules')) {
        const atualizado = conteudo.replace(/assets\/node_modules/g, 'assets/vendor');
        fs.writeFileSync(fullPath, atualizado, 'utf8');
      }
    }
  }
}

if (fs.existsSync(distDir)) {
  substituirNosArquivos(distDir);
  console.log('[fix-web-assets] Referências atualizadas no bundle!');
}