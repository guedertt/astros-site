// Junta as grades de pontos das versoes (200x125 RGB cada, geradas para os esbocos em esbocos/ativos/tempo-pontos.js)
// num arquivo binario so, que a galeria do site carrega: public/ativos/versoes-pontos.bin.
// Uso: node scripts/versoes-para-bin.mjs
import fs from 'node:fs';
const fonte = fs.readFileSync(new URL('../esbocos/ativos/tempo-pontos.js', import.meta.url), 'utf8');
const grades = [...fonte.matchAll(/"([A-Za-z0-9+/=]{1000,})"/g)].map((m) => Buffer.from(m[1], 'base64'));
for (const g of grades) if (g.length !== 200 * 125 * 3) throw new Error('grade com tamanho inesperado: ' + g.length);
const saida = new URL('../public/ativos/versoes-pontos.bin', import.meta.url);
fs.writeFileSync(saida, Buffer.concat(grades));
console.log(grades.length, 'versoes,', Buffer.concat(grades).length, 'bytes');
