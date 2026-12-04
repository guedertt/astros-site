// Converte um EXR (mapa de estrelas da NASA) em float32 cru (RGB), para o preparar-ativos.py revelar em JPG.
// Uso: node scripts/exr-para-bin.mjs <entrada.exr> <saida.bin>   (imprime largura e altura)
import fs from 'node:fs';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { FloatType } from 'three';

const [, , entrada, saida] = process.argv;
const buf = fs.readFileSync(entrada);
const exr = new EXRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const { width, height, data } = exr;
const canais = data.length / (width * height);
const rgb = new Float32Array(width * height * 3);
for (let i = 0, j = 0; i < data.length; i += canais, j += 3) { rgb[j] = data[i]; rgb[j + 1] = data[i + 1]; rgb[j + 2] = data[i + 2]; }
fs.writeFileSync(saida, Buffer.from(rgb.buffer));
console.log(width, height, canais);
