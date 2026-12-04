// Um triangulo que cobre a tela inteira: os planos do filme sao desenhados pixel a pixel por shader.

import { BufferAttribute, BufferGeometry } from 'three';

export function trianguloDeTela(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

/** vNdc vai de -1 a 1 nos dois eixos (x para a direita, y para cima). */
export const VERTICE_DE_TELA = /* glsl */ `
varying vec2 vNdc;
void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0., 1.); }
`;
