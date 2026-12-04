// A abertura nova, parte 3: o quarto (Guilherme, 2026-11-25: "ele vai voltando e voltando até que quebra a 4° parede
// aparecendo a tela de um computador com os sites do lado em um quarto"; 2026-11-26: "já junta com a parte do quarto").
// O quarto é montado e iluminado no Blender (blender/quarto/montar.py e assar.py): só a tela ilumina, e a luz vem pronta
// numa textura (quarto-luz.webp), então aqui não há conta de luz nenhuma. A tela do monitor mostra o túnel ao vivo
// (renderizado numa textura a cada quadro). A câmera começa com a tela enchendo a janela do navegador (o mesmo quadro
// que o túnel mostrava) e recua pelo quarto até atravessar a janela, de costas.

import {
  AgXToneMapping, Box3, CatmullRomCurve3, Color, DoubleSide, HalfFloatType, LinearFilter, Mesh, MeshBasicMaterial,
  PerspectiveCamera, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderTarget, type Texture,
  type WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { poseSubida, SAIDA } from '../sites/caminho';

/** O mesmo campo de visão do túnel: na troca, o quadro é idêntico. */
const FOV = 40;
/** A proporção da tela do monitor (27", 16:9). */
export const ASPECTO_TELA = 16 / 9;

export interface Quarto {
  pronto: Promise<void>;
  /** A textura onde o túnel é desenhado (o que aparece na tela do monitor). */
  alvo: WebGLRenderTarget;
  medir(largura: number, altura: number, dpr: number): void;
  /** seg: segundos desde a troca (0 = a tela enche a janela do navegador; DENTRO = na janela, lá fora a subida). */
  desenhar(seg: number, tempo?: number): void;
  /** Segundos do monitor até a janela (depois disso a câmera é a da subida do prédio, e a cidade pode assumir). */
  readonly dentro: number;
}

export function criarQuarto(renderer: WebGLRenderer): Quarto {
  // o tom do quarto (o mesmo do Blender: AgX, exposição +0,4); a tela e o túnel não passam por ele
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = Math.pow(2, 0.4);
  const cena = new Scene();
  // o céu da noite fria da cidade (src/sites/cidade.ts, prova 2), visto pela janela e por cima do prédio
  cena.background = new Color(0.010, 0.016, 0.040);
  const cam = new PerspectiveCamera(FOV, 1, 0.02, 60);
  const alvo = new WebGLRenderTarget(1920, 1080, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter });
  let tela: Mesh | null = null;
  const centro = new Vector3(), tam = new Vector3();
  let aspecto = 1.6;

  const carregar = (url: string): Promise<Texture> => new Promise((ok) => new TextureLoader().load(url, (t) => {
    t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); ok(t);
  }));
  // o prédio por fora (2026-12-01; blender/quarto/assar_fachada.py): a casca com a luz assada, as cortinas (as acesas
  // brilham com a luz de uma tela atrás; as apagadas ficam escuras), os vidros e a luz vermelha do alto (pisca)
  const cortina = (acesa: boolean, cor: Color): ShaderMaterial => new ShaderMaterial({
    uniforms: { uCor: { value: cor }, uAcesa: { value: acesa ? 1 : 0 } },
    vertexShader: `varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // as dobras do pano (mais claro onde o pano fica mais fino de frente), e o meio mais aceso que as bordas
    fragmentShader: `uniform vec3 uCor; uniform float uAcesa; varying vec3 vP; varying vec2 vUv;
      void main(){
        // dobras irregulares (três ondas de passo diferente), pouco contraste: pano de verdade, não listra
        float x = vP.x;
        float dobra = .84 + .07 * sin(x * 31. + sin(x * 5.3) * 2.4) + .05 * sin(x * 13.7 + 1.3) + .04 * sin(x * 57. + sin(x * 9.) * 3.);
        // a tela que acende o pano fica embaixo, no meio: mais clara ali, apagando para cima
        float h = vP.y - floor(vP.y / 2.9) * 2.9;
        float meio = smoothstep(2.6, .6, h) * .6 + .4;
        vec3 c = uCor * mix(.1 * dobra, .62 * dobra * meio, uAcesa);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
    toneMapped: false, side: DoubleSide,
  });
  let luzVermelha: MeshBasicMaterial | null = null;
  const fachada = Promise.all([
    new GLTFLoader().loadAsync('/ativos/quarto/fachada.glb'),
    carregar('/ativos/quarto/fachada-luz.webp'),
    carregar('/ativos/quarto/resto-luz.webp'),
    fetch('/ativos/quarto/fachada.json').then((r) => r.json() as Promise<{ fator: number; fatorResto: number }>),
  ]).then(([gltf, luz, luzResto, info]) => {
    gltf.scene.traverse((o) => {
      if (!(o as Mesh).isMesh) return;
      const m = o as Mesh;
      const original = m.material as MeshBasicMaterial & { emissive?: Color };
      // (o three troca os espaços dos nomes por _; F = a frente perto do quarto, G = o resto do prédio até o chão)
      const n = m.name.replace(/ /g, '_');
      if (n.startsWith('Fachada')) {
        m.material = new MeshBasicMaterial({ map: luz, color: new Color(info.fator, info.fator, info.fator) });
      } else if (n.startsWith('Resto')) {
        m.material = new MeshBasicMaterial({ map: luzResto, color: new Color(info.fatorResto, info.fatorResto, info.fatorResto) });
      } else if (/^[FG]_Cortina_acesa/.test(n)) {
        const e = original.emissive ?? new Color(0.7, 0.8, 1);
        m.material = cortina(true, new Color(e.r, e.g, e.b).multiplyScalar(0.9));
      } else if (/^[FG]_Cortina/.test(n)) {
        m.material = cortina(false, original.color.clone());
      } else if (/^[FG]_Vidro/.test(n)) {
        // vidro de janela à noite, visto de fora: quase nada (a 8% parecia vidro fosco cinza)
        m.material = new MeshBasicMaterial({ color: 0x6f84a8, transparent: true, opacity: 0.03, depthWrite: false, side: DoubleSide });
      } else if (n.startsWith('G_Portaria')) {
        m.material = new MeshBasicMaterial({ color: new Color(1, 0.78, 0.52).multiplyScalar(0.5), toneMapped: false });
      } else if (n.startsWith('F_Luz')) {
        luzVermelha = new MeshBasicMaterial({ color: new Color(1, 0.05, 0.02), toneMapped: false });
        m.material = luzVermelha;
      }
    });
    cena.add(gltf.scene);
  }).catch((e) => { console.warn('Astros: o prédio por fora não carregou; o quarto segue sem ele.', e); });

  const pronto = Promise.all([
    new GLTFLoader().loadAsync('/ativos/quarto/quarto.glb'),
    carregar('/ativos/quarto/quarto-luz.webp'),
    fetch('/ativos/quarto/quarto.json').then((r) => r.json() as Promise<{ fator: number }>),
  ]).then(([gltf, luz, info]) => {
    gltf.scene.traverse((o) => {
      if (!(o as Mesh).isMesh) return;
      const m = o as Mesh;
      if (m.name === 'Quarto') {
        // a luz assada foi gravada dividida pelo fator (para caber em 8 bits); aqui ela volta ao valor certo
        m.material = new MeshBasicMaterial({ map: luz, color: new Color(info.fator, info.fator, info.fator) });
      } else if (m.name === 'Tela') {
        // a tela mostra o túnel exatamente como ele era na janela (sem o ajuste de tons do quarto)
        m.material = new MeshBasicMaterial({ map: alvo.texture, toneMapped: false });
        // o glTF conta o V de cima para baixo; a textura desenhada pelo site conta de baixo para cima: desvira o V
        const uv = m.geometry.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        uv.needsUpdate = true;
        tela = m;
      } else if (m.name.startsWith('Vidro')) {
        m.material = new MeshBasicMaterial({ color: 0x9fb4d0, transparent: true, opacity: 0.06, depthWrite: false, side: DoubleSide });
      } else {
        // a planta: a textura original (as folhas são recortadas pela transparência), no tom da luz que chega nela
        const original = m.material as MeshBasicMaterial;
        m.material = new MeshBasicMaterial({ map: original.map, color: new Color(0.16, 0.17, 0.2), alphaTest: 0.5, side: DoubleSide });
      }
    });
    cena.add(gltf.scene);
    gltf.scene.updateMatrixWorld(true);
    return fachada;
  }).then(() => {
    // compila os materiais do quarto (e do prédio) antes da troca (a primeira vez travava um quadro)
    return renderer.compileAsync(cena, cam).then(() => {
      const m = tela as Mesh | null;
      if (m) { const caixa = new Box3().setFromObject(m); caixa.getCenter(centro); caixa.getSize(tam); }
    });
  });

  // o caminho da câmera (2026-12-01, Guilherme: "tá demorando muito pra passar pra cima"): de frente para a tela, à
  // distância em que ela enche o quadro, atravessa o quarto e sai pela janela (a reta passa entre o caixilho do meio e a
  // borda direita) em DENTRO s; na janela, ela já está na pose e na velocidade do começo da subida do prédio
  // (src/sites/caminho.ts, poseSubida): dali em diante a câmera é a da subida, e a cidade pode assumir sem salto.
  // Coordenadas: aqui o plano da janela é z = 0 e o piso do quarto y = 0; na cidade, somar ORIGEM.
  const ORIGEM = new Vector3(96, 8 * 2.9, -129.16);
  const s0 = poseSubida(0);
  const fim = new Vector3(s0.x, s0.y, s0.z).sub(ORIGEM);
  const DESCE0 = s0.pitch * Math.PI / 180;
  const dirSaida = new Vector3(0, -Math.sin(DESCE0), -Math.cos(DESCE0));
  const de = new Vector3(), olhar = new Vector3(), olharFim = new Vector3(), dir = new Vector3();
  const suave = (x: number): number => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  let caminho: CatmullRomCurve3 | null = null, chaveCaminho = '';
  let Ltotal = 1, Lfim = 1, Ljanela = 0.5;
  function montarCaminho(): CatmullRomCurve3 {
    const chave = `${de.x.toFixed(3)},${de.y.toFixed(3)},${de.z.toFixed(3)}`;
    if (caminho && chave === chaveCaminho) return caminho;
    chaveCaminho = chave;
    const naJanela = de.clone().lerp(fim, de.z / (de.z - fim.z));   // onde a reta cruza o plano da janela
    // o último ponto (depois da janela, na direção em que a subida começa) só dá a direção de saída
    const depois = fim.clone().addScaledVector(dirSaida, -2);
    caminho = new CatmullRomCurve3([de, naJanela, fim, depois], false, 'centripetal');
    const L = caminho.getLengths(300);
    Ltotal = L[300]; Lfim = L[200]; Ljanela = L[100];
    return caminho;
  }
  /** O tempo de atravessar o quarto, do monitor até a janela. */
  const DENTRO = 2.5;
  const ate = new Vector3();
  return {
    pronto, alvo, dentro: DENTRO,
    medir(largura, altura, dpr) {
      aspecto = largura / altura;
      cam.aspect = aspecto; cam.updateProjectionMatrix();
      // a textura do túnel tem a resolução com que ele aparece na troca (a tela cobre a janela inteira)
      const w = Math.round(largura * dpr * Math.max(1, ASPECTO_TELA / aspecto));
      alvo.setSize(w, Math.round(w / ASPECTO_TELA));
    },
    desenhar(seg, tempo) {
      if (!tela) return;
      // a distância em que a tela cobre o quadro inteiro (sem sobra de moldura)
      const t = Math.tan((FOV / 2) * Math.PI / 180);
      const d = aspecto >= ASPECTO_TELA ? tam.x / (2 * t * aspecto) : tam.y / (2 * t);
      de.set(centro.x, centro.y, centro.z + d);
      const c = montarCaminho();
      olharFim.set(centro.x - 0.25, centro.y + 0.12, centro.z);
      if (seg < DENTRO) {
        // o comprimento andado: sai parado (o túnel ainda recua na tela) e chega à janela na velocidade da subida
        const v = SAIDA.d0 * SAIDA.k, T = DENTRO, x = Math.max(0, seg);
        const A = (3 * Lfim - v * T) / (T * T), B = (v * T - 2 * Lfim) / (T * T * T);
        const sArco = Math.min(Lfim, A * x * x + B * x * x * x);
        c.getPointAt(sArco / Ltotal, cam.position);
        // o olhar: na tela; passando do meio do quarto, vai para a direção em que a subida começa
        olhar.lerpVectors(centro, olharFim, suave((sArco / Lfim) * 1.3));
        dir.subVectors(olhar, cam.position).normalize().lerp(dirSaida, suave((sArco - Ljanela * 0.5) / (Lfim - Ljanela * 0.5))).normalize();
        cam.lookAt(ate.copy(cam.position).add(dir));
      } else {
        // lá fora: a subida do prédio (a mesma conta da cidade); se a cidade ainda não montou, o quarto a desenha
        const p = poseSubida(seg - DENTRO);
        cam.position.set(p.x, p.y, p.z).sub(ORIGEM);
        const q = p.pitch * Math.PI / 180;
        cam.lookAt(ate.set(cam.position.x, cam.position.y - Math.sin(q), cam.position.z - Math.cos(q)));
      }
      // a luz vermelha do alto da casa de máquinas: pisca devagar (como as dos prédios da cidade)
      if (luzVermelha) {
        const f = Math.max(0, Math.sin((tempo ?? performance.now() / 1000) * 2.4));
        (luzVermelha as MeshBasicMaterial).color.setRGB(0.04 + f * f * 1.4, 0.003 + f * f * 0.07, 0.002 + f * f * 0.03);
      }
      renderer.setRenderTarget(null);
      renderer.render(cena, cam);
    },
  };
}
