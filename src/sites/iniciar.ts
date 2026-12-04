// Liga tudo: tela, texturas, mundo, camera, relogio do filme, rolagem e as partes em HTML (o site, a frase, a marca).
//
//   ?t=<s>              congela o filme num instante (para conferir e fotografar)
//   ?nivel=alto|medio|baixo   escolhe a qualidade (qualidade.ts diz o que cada uma corta)
//   ?rua[=x,y,z,pitch,yaw]  conferencia da rua: filme parado na cidade, camera na altura da rua; arrastar o mouse
//                       gira, roda/WASD anda, Q/E sobe e desce (o mobiliario e as pracas: rua.ts)
//   ?cidade[=a,b]       so o trecho da cidade do filme (de a a b segundos; padrao 24 a 31), repetindo, com a camera
//                       do site; ?sem=rua compara com a rua de antes
//   ?troca=antiga       a troca de antes para a regua (fusao de 1,6 s no fim do filme); sem ele, a regua assume
//                       dentro das nuvens e desenha o resto da subida (2026-11-24)
//   ?medir              imprime no console o tempo medio de quadro a cada 120 quadros
//   ?predio             a abertura nova (2026-12-01): o prédio do quarto e os vizinhos no centro da cidade, e o filme
//                       começa na saída da janela (INICIO_PREDIO), subindo pela frente do prédio até as nuvens
//
// Quem pediu menos movimento no sistema nao assiste ao recuo: ve o quadro da frase parado.

import {
  CanvasTexture, HalfFloatType, Matrix4, SRGBColorSpace, type Mesh, type ShaderMaterial, type Texture, NeutralToneMapping, PerspectiveCamera, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { criarCaminho, destino, destinoDaRegua, DURACAO, INICIO_PREDIO, suave, TEMPO, type Caminho, type Destino, type Instante } from './caminho';
import { criarCentro } from './centro';
import { COBRE, LIGA, poseDaSubida, veuDaSubida } from '../regua/subida';
import type { ReguaMontada } from '../regua/embutir';
import { carregarCapturas, carregarReal } from './capturas';
import { criarMundo } from './cidade';
import { escolherNivel, lerCapacidade } from './qualidade';
import { criarEscala } from '../placa';

const GRAU = Math.PI / 180;

export interface Elementos {
  tela: HTMLCanvasElement;
  site: HTMLElement;
  frase: HTMLElement;
  topo: HTMLElement;
}

/** So na pagina inteira (/inteiro): a regua montada (a promessa de montarRegua) para entregar o ultimo quadro a ela. */
export interface Juncao {
  regua: Promise<ReguaMontada>;
  /** A fracao do curso de rolagem que pertence ao filme dos sites; o resto apaga as cidades da regua. */
  fracaoDoFilme: number;
  /** A tela da regua (para a troca: ela entra por cima, em fusao). */
  telaRegua: HTMLCanvasElement;
  /** A abertura nova (2026-12-01): o filme começa na saída da janela do prédio (como ?predio) e o relógio só anda
   *  quando a abertura entrega (a promessa traz a última imagem do túnel, para o monitor do quarto visto de fora). */
  abertura?: { comecar: Promise<{ imagem: HTMLCanvasElement | null; adiantar: number }> };
}

export async function iniciarSites(el: Elementos, juncao?: Juncao): Promise<void> {
  const raiz = document.documentElement;
  const params = new URLSearchParams(location.search);
  const rua = params.has('rua') ? (params.get('rua') || '-14,7,182,12,28').split(',').map(Number) : null;
  const congelado = rua ? Number(params.get('t') ?? 26) : params.has('t') ? Math.min(DURACAO, Math.max(0, Number(params.get('t')) || 0)) : null;
  const pediuMenos = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const medir = params.has('medir');
  const predio = params.has('predio') || !!juncao?.abertura;
  // ?medir: as etapas da montagem (segundo desde a abertura da página) em window.__marcas
  const marca = (o: string): void => { if (medir) ((window as unknown as { __marcas?: string[] }).__marcas ??= []).push(`sites:${o} ${(performance.now() / 1000).toFixed(1)}`); };
  marca('inicio');
  const celular = matchMedia('(max-width: 720px)').matches;

  const renderer = new WebGLRenderer({ canvas: el.tela, antialias: false, powerPreference: 'high-performance' });
  const cap = lerCapacidade(renderer);
  if (!cap.meiaPrecisao) console.warn('Astros: a placa nao desenha em meia precisao; sem brilho (bloom).');
  const nivel = escolherNivel(cap, params.get('nivel'));
  raiz.dataset.sitesNivel = nivel.nome;
  renderer.toneMapping = NeutralToneMapping;
  // prova de cor (cidade.ts, PROVAS): menos brilho junto com a noite fria
  const prova = params.get('cor') ?? '2';
  const brilho = prova === '1' ? 0.8 : prova === '2' ? 0.72 : prova === '3' ? 0.85 : 1;
  renderer.toneMappingExposure = brilho;
  const aniso = Math.min(nivel.anisotropia, renderer.capabilities.getMaxAnisotropy());

  // ---- o que baixa: as capturas dos sites e as imagens reais do destino
  const [capturas, luz, relevo, nuvens] = await Promise.all([
    carregarCapturas(celular, nivel.texturaSite, aniso),
    carregarReal(nivel.luzes4k ? 'luzes-sp-4k.webp' : 'luzes-sp-2k.webp', aniso),
    carregarReal('relevo-sp-2k.webp', aniso),
    carregarReal('nuvens-sp-2k.webp', aniso),
  ]);
  raiz.dataset.sitesBytes = String(capturas.bytes + luz.bytes + relevo.bytes + nuvens.bytes);
  marca('texturas');

  const mundo = criarMundo({ sites: capturas.textura, quantos: capturas.quantos, luz: luz.textura, relevo: relevo.textura, nuvens: nuvens.textura }, nivel, celular, { centro: predio });
  marca('mundo');
  // a abertura nova: o prédio do quarto e os vizinhos (centro.ts)
  // ?placas (2026-12-02): a cidade sozinha, para o filme da abertura (os prédios vêm do Blender)
  const placas = params.has('placas');
  const centro = predio && !placas ? criarCentro(mundo.u, brilho, renderer) : null;
  if (centro) { mundo.cena.add(centro.grupo); await centro.pronto; marca('predio'); }
  // a luz dos postes e calculada uma vez, aqui, e o desenho so a le (cidade.ts, assarLuz). ?semPronta compara com a
  // conta ao vivo em todo quadro (conferencia).
  if (!params.has('semPronta')) mundo.assarLuz(renderer);
  marca('luz');

  const fov = celular ? 55 : 40;
  const camera = new PerspectiveCamera(fov, 1, 1, 1e7);
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  let alvo: Destino | undefined;
  let yTopo = 30;
  let caminho: Caminho = criarCaminho(celular, yTopo, undefined, predio);
  let W = 0, H = 0;

  // o site generico em HTML tem 1440x900 (390x780 no celular) e cobre a tela; a camera de cima enquadra o MESMO recorte
  const projeto = celular ? { w: 390, h: 780, cx: 18, cz: 36 } : { w: 1440, h: 900, cx: 32, cz: 20 };
  // ?t= congela: sem escala dinamica (o print sai sempre na mesma resolucao)
  // A versao leve (sem MSAA: placa integrada, nivel baixo) aceita ~40 quadros por segundo e nunca desce de 75% da
  // resolucao, com o FXAA alisando as bordas; a forte (MSAA) mira 50 e desce ate 70%. Antes as duas desciam ate 55%:
  // era o pisca-pisca dos pixels (2026-11-24). ?escala=1 continua travando (src/placa.ts).
  const leve = nivel.amostras === 0;
  const escala = leve ? criarEscala(25, 0.75) : criarEscala(20, 0.7);

  function medidas(): void {
    W = el.tela.clientWidth;
    H = el.tela.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, nivel.dprMax);
    // (?placas: a resolução pedida, sem o teto: a placa é desenhada em 2x e reduzida, mais nítida que o site ao vivo)
    if (!placas) while ((W * H * dpr * dpr) / 1e6 > nivel.megapixels && dpr > 0.5) dpr -= 0.1;
    dpr *= escala.valor;   // a resolucao que se ajusta ao que a placa aguenta (src/placa.ts)
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    mundo.definirLente(H * dpr, camera.fov);
    // escala de "cobrir" do HTML e a altura da camera de cima que mostra o mesmo recorte
    const s = Math.max(W / projeto.w, H / projeto.h);
    el.site.style.setProperty('--s', String(s));
    el.site.style.setProperty('--sx', `${(W - projeto.w * s) / 2}px`);
    el.site.style.setProperty('--sy', `${(H - projeto.h * s) / 2}px`);
    const alturaVisivel = (H / s) * (projeto.cz / projeto.h);
    yTopo = alturaVisivel / 2 / Math.tan((fov * GRAU) / 2);
    caminho = criarCaminho(celular, yTopo, alvo, predio);
    if (cap.meiaPrecisao) {
      if (!composer) {
        const alvo = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: nivel.amostras });
        composer = new EffectComposer(renderer, alvo);
        composer.addPass(new RenderPass(mundo.cena, camera));
        bloom = new UnrealBloomPass(new Vector2(W, H), 0.4, 0.8, 1.0);
        composer.addPass(bloom);
        composer.addPass(new OutputPass());
        if (leve) composer.addPass(new FXAAPass());   // depois da cor final: alisa a borda das casas e dos postes
      }
      composer.setPixelRatio(dpr);
      composer.setSize(W, H);
      if (nivel.bloomMeia && bloom) bloom.setSize(Math.round((W * dpr) / 2), Math.round((H * dpr) / 2));
    }
  }

  const base = new Matrix4();
  const f = new Vector3(), d = new Vector3(), c = new Vector3();
  function poeCamera(i: Instante): void {
    const p = i.pitch * GRAU, yw = i.yaw * GRAU;
    f.set(Math.sin(yw) * Math.cos(p), -Math.sin(p), -Math.cos(yw) * Math.cos(p));
    d.set(Math.cos(yw), 0, Math.sin(yw));
    c.crossVectors(d, f);
    base.makeBasis(d, c, f.clone().negate());
    camera.quaternion.setFromRotationMatrix(base);
    camera.position.set(i.x, i.y, i.z);
    if (camera.fov !== i.fov) { camera.fov = i.fov; mundo.definirLente(H * renderer.getPixelRatio(), i.fov); }
    // perto e longe acompanham a altura: de 1 m a 280 km sem a profundidade falhar
    camera.near = Math.max(0.8, i.y * 0.03);
    camera.far = i.y * 250 + 4000;
    camera.updateProjectionMatrix();
  }

  let ultimoSite = -1, ultimaFrase = false, ultimoTopo = false;
  function html(i: Instante): void {
    if (i.siteOpacidade !== ultimoSite) {
      ultimoSite = i.siteOpacidade;
      el.site.style.opacity = String(i.siteOpacidade);
      el.site.style.display = i.siteOpacidade <= 0.001 ? 'none' : '';
    }
    if (i.fraseVisivel !== ultimaFrase) { ultimaFrase = i.fraseVisivel; el.frase.toggleAttribute('data-vis', i.fraseVisivel); }
    if (i.topoVisivel !== ultimoTopo) { ultimoTopo = i.topoVisivel; el.topo.toggleAttribute('data-vis', i.topoVisivel); }
  }

  let quadros = 0, soma = 0;
  function desenhar(t: number, dt: number, pintar = true): Instante {
    const i = caminho.em(t);
    if (rua) { i.x = rua[0]; i.y = rua[1]; i.z = rua[2]; i.pitch = rua[3]; i.yaw = rua[4]; i.fraseVisivel = false; i.topoVisivel = false; i.siteOpacidade = 0; }
    if (!pintar) { html(i); return i; }   // a regua ja cobre a tela: nao gasta a placa com o que ninguem ve
    poeCamera(i);
    mundo.atualizar(i, rua ? t + performance.now() / 1000 % 600 : t, dt, i.y);
    if (composer && bloom) {
      // (2026-11-25: "brilho e nevoa demais") na cidade o halo cai para 35% e so o que e bem claro (a lampada) o tem;
      // nos sites (antes da onda) ele continua como era
      const naCidade = 1 - suave(0.2, 0.8, Math.max(0, Math.min(1, (t - 20) / 3)));
      bloom.strength = i.bloom[0] * (brilho < 1 ? 0.65 : 1) * (0.35 + 0.65 * naCidade); bloom.radius = i.bloom[1] * (0.7 + 0.3 * naCidade); bloom.threshold = i.bloom[2] * (1.25 - 0.25 * naCidade);
      composer.render();
    } else {
      renderer.render(mundo.cena, camera);
    }
    html(i);
    if (medir) {
      soma += dt; quadros++;
      if (quadros === 120) { console.info(`sites: t=${t.toFixed(1)}s, ${((soma / quadros) * 1000).toFixed(1)} ms/quadro (${(quadros / soma).toFixed(0)} fps), nivel ${nivel.nome}, escala ${escala.valor.toFixed(2)}, ${renderer.info.render.triangles} triangulos, ${renderer.info.render.calls} desenhos`); quadros = 0; soma = 0; }
    }
    return i;
  }

  // ---- a passagem da cidade para a Terra (Guilherme, 2026-11-24: "ele fica muito perto do mundo de perto ... preciso
  // que de um tchan"; 2026-11-25: "ele tem que ir subindo passando pelas nuvens, nao elas se desfazendo"). A camera
  // entra na camada de nuvens da cidade (t ~ 32 s); dentro dela a Terra liga por baixo da nevoa e cobre a entrada, e a
  // travessia continua no passe final da regua (src/regua/revelacao.ts, veuDeNuvem): lencois de nuvem ficam para tras
  // e se afastam la embaixo enquanto a camera sobe. Ao sair por cima (33 s) nao nasce mais nenhum: os ultimos vao
  // embora encolhendo e o planeta aparece pelas bordas, ja subindo (desde 80 km, girando e endireitando o olhar) ate
  // frear no quadro da frase, que e exatamente o primeiro quadro da regua (a entrega nao tem salto).
  const trocaNova = params.get('troca') !== 'antiga';
  // (2026-12-02) a pose da câmera da régua e o véu de nuvem moram em src/regua/subida.ts (a abertura nova usa também)
  const poseDe = (t: number) => poseDaSubida(t, alvo ?? destino(celular));
  const veuEm = veuDaSubida;

  medidas();
  // Monta os shaders sem travar a pagina: a placa compila em paralelo (KHR_parallel_shader_compile) enquanto o site
  // em HTML fica na tela. Antes disso a primeira volta do desenho parava a pagina por segundos (2026-11-18). Compila
  // para o alvo onde a cena e desenhada de fato (faixa alta do composer): senao a placa compila outra vez, parando
  // tudo, no primeiro quadro.
  try {
    const comp = composer as EffectComposer | null;   // (o TypeScript nao ve que medidas() o criou)
    renderer.setRenderTarget(comp ? comp.renderTarget1 : null);
    await renderer.compileAsync(mundo.cena, camera);
  } catch (e) {
    console.warn('Astros: a montagem antecipada dos shaders falhou; eles montam no primeiro quadro.', e);
  } finally {
    renderer.setRenderTarget(null);
  }
  marca('compilado');
  // (2026-12-01) as texturas sobem para a placa uma por quadro (antes subiam todas no primeiro quadro: na abertura, que
  // monta a cidade enquanto o túnel anda, isso era uma parada de ~3 s no meio do túnel)
  if (juncao?.abertura) {
    const vistas = new Set<Texture>();
    mundo.cena.traverse((o) => {
      const m = (o as Mesh).material as (ShaderMaterial & { map?: Texture }) | undefined;
      if (!m) return;
      if (m.map) vistas.add(m.map);
      for (const u of Object.values(m.uniforms ?? {})) if ((u.value as Texture | null)?.isTexture) vistas.add(u.value as Texture);
    });
    for (const tx of vistas) { renderer.initTexture(tx); await new Promise((r) => requestAnimationFrame(r)); }
    marca('texturas-na-placa');
  }
  // ---- ?placas (2026-12-02, Guilherme: "a cidade é pra voltar como era antes em sentido de elementos e
  // distruibuição das coisas", com a referência referencias/cidade-2026-11-25/8-subindo-t29.5.png): esta cidade, sem
  // os prédios do centro, desenhada da câmera de cada quadro do filme pré-renderizado (blender/filme). O Blender faz o
  // quarto, o prédio e os vizinhos por cima (com fundo transparente) e scripts/filme/placas.mjs junta os dois. Cada
  // quadro usa a atmosfera (névoa, brilho, luzes reais) que o caminho daqui tinha na mesma altura, sem a nuvem ao vivo
  // (no filme a nuvem é da página: src/regua/glsl.ts, GLSL_VEU).
  if (placas) {
    el.site.style.display = 'none';
    const tabela: { t: number; y: number }[] = [];
    for (let t = INICIO_PREDIO; t <= 30.6; t += 0.02) tabela.push({ t, y: caminho.em(t).y });
    const atmosfera = (y: number): number => {
      // a primeira vez que o caminho passa dessa altura (ele só sobe depois da janela)
      for (const e of tabela) if (e.y >= y) return e.t;
      return tabela[tabela.length - 1].t;
    };
    let relogio = 0;
    const reduzir = Math.max(1, Number(params.get('reduzir') ?? 1));
    let tela2d: HTMLCanvasElement | null = null;
    // os pontos de luz de longe têm um tamanho mínimo em pixels: em 2x ele dobra, para sair igual depois de reduzir
    if (mundo.u.uMinPx) mundo.u.uMinPx.value = 2.0 * reduzir;
    (window as unknown as { __placa: unknown }).__placa = {
      quadro(c: number[]): string {
        const t = atmosfera(c[1]);
        const i = caminho.em(t);
        i.x = c[0]; i.y = c[1]; i.z = c[2];
        i.nuvem = 0; i.siteOpacidade = 0; i.fraseVisivel = false; i.topoVisivel = false;
        camera.position.set(c[0], c[1], c[2]);
        camera.quaternion.set(c[3], c[4], c[5], c[6]);
        if (camera.fov !== c[7]) { camera.fov = c[7]; mundo.definirLente(H * renderer.getPixelRatio(), c[7]); }
        camera.near = Math.max(0.3, c[1] * 0.01);
        camera.far = c[1] * 250 + 4000;
        camera.updateProjectionMatrix();
        relogio += 1 / 24;
        mundo.atualizar(i, t, 1 / 24, i.y);
        if (composer && bloom) {
          const naCidade = 1 - suave(0.2, 0.8, Math.max(0, Math.min(1, (t - 20) / 3)));
          bloom.strength = i.bloom[0] * (brilho < 1 ? 0.65 : 1) * (0.35 + 0.65 * naCidade); bloom.radius = i.bloom[1] * (0.7 + 0.3 * naCidade); bloom.threshold = i.bloom[2] * (1.25 - 0.25 * naCidade);
          composer.render();
        } else renderer.render(mundo.cena, camera);
        if (reduzir <= 1) return el.tela.toDataURL('image/png');
        // desenhada em `reduzir`x e reduzida aqui (a média dos pixels: o serrilhado some e o detalhe fino fica)
        const w = Math.round(el.tela.width / reduzir), h = Math.round(el.tela.height / reduzir);
        if (!tela2d) { tela2d = document.createElement('canvas'); }
        tela2d.width = w; tela2d.height = h;
        const ctx = tela2d.getContext('2d') as CanvasRenderingContext2D;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(el.tela, 0, 0, w, h);
        return tela2d.toDataURL('image/png');
      },
      tamanho: () => [el.tela.width, el.tela.height],
    };
    (window as unknown as { __placaPronta: boolean }).__placaPronta = true;
    marca('placas-prontas');
    return;
  }
  // a regua monta em paralelo; quando chega, o ultimo quadro passa a ser a camera do primeiro quadro dela
  let regua: ReguaMontada | null = null;
  let falhou = false;
  const emBreve = juncao?.regua.then((r) => { regua = r; alvo = destinoDaRegua(r.camera()); medidas(); }).catch((e) => { falhou = true; console.warn('Astros: a regua nao montou; o filme termina no ultimo quadro dos sites.', e); });
  el.tela.addEventListener('webglcontextlost', () => { raiz.classList.remove('sites-viva', 'sites-pronta'); });

  // ---- a troca: a regua liga por cima (a tela dela aparece em fusao, 1,6 s, pelo CSS da regua) e passa a seguir a rolagem
  let entregue = false;
  function entregar(apagar: number, fusao: number | null): void {
    if (!regua || !juncao || entregue) return;
    entregue = true;
    regua.apagar(apagar);
    regua.ligar();
    raiz.classList.add('regua-viva', 'regua-pronta');
    if (fusao !== null) { juncao.telaRegua.style.transition = 'none'; juncao.telaRegua.style.opacity = String(fusao); }
    else setTimeout(() => { el.tela.style.visibility = 'hidden'; }, 2000);   // a nossa sai de baixo quando a dela ja cobre
  }

  // ---- quadro parado: ?t=, ou quem pediu menos movimento (ve o quadro da frase)
  if (rua) {
    el.site.style.display = 'none';
    raiz.classList.add('sites-pronta');
    let arrasta: [number, number] | null = null;
    const teclas = new Set<string>();
    el.tela.style.pointerEvents = 'auto';
    el.tela.addEventListener('pointerdown', (e) => { arrasta = [e.clientX, e.clientY]; });
    addEventListener('pointerup', () => { arrasta = null; });
    addEventListener('pointermove', (e) => {
      if (!arrasta) return;
      rua[4] += (e.clientX - arrasta[0]) * 0.15; rua[3] = Math.min(89, Math.max(-30, rua[3] + (e.clientY - arrasta[1]) * 0.15));
      arrasta = [e.clientX, e.clientY];
    });
    const anda = (frente: number, lado: number, sobe: number): void => {
      const yw = rua[4] * GRAU;
      rua[0] += Math.sin(yw) * frente + Math.cos(yw) * lado; rua[2] += -Math.cos(yw) * frente + Math.sin(yw) * lado;
      rua[1] = Math.max(1.6, rua[1] + sobe);
    };
    addEventListener('wheel', (e) => { e.preventDefault(); anda(-e.deltaY * 0.02, 0, 0); }, { passive: false });
    addEventListener('keydown', (e) => teclas.add(e.key.toLowerCase()));
    addEventListener('keyup', (e) => teclas.delete(e.key.toLowerCase()));
    let antes = performance.now();
    const volta = (agora: number): void => {
      const dt = Math.min(0.1, (agora - antes) / 1000); antes = agora;
      const v = 12 * dt;
      anda((teclas.has('w') ? v : 0) - (teclas.has('s') ? v : 0), (teclas.has('d') ? v : 0) - (teclas.has('a') ? v : 0), (teclas.has('e') ? v : 0) - (teclas.has('q') ? v : 0));
      // o relogio do mundo (semaforo, carros) anda; o do filme fica parado
      desenhar(congelado!, dt);
      requestAnimationFrame(volta);
    };
    requestAnimationFrame(volta);
    addEventListener('resize', medidas);
    return;
  }

  if (congelado !== null || pediuMenos) {
    const t = congelado ?? TEMPO.quadroFrase;
    if (pediuMenos && congelado === null) el.site.style.display = 'none';
    const um = (): void => { desenhar(t, 0); };
    um();
    um(); // o segundo quadro ja com tudo compilado e carregado
    raiz.classList.add('sites-pronta');
    // conferencia da juncao: ?apaga=<0..1> mostra a regua (e ?fusao=<0..1> a deixa so em parte por cima: o momento da troca)
    // conferencia da troca nova: /?t=<s> com s depois da ligacao mostra a regua seguindo a camera do filme
    if (juncao && trocaNova && !params.has('apaga') && t >= LIGA) {
      await emBreve;
      if (regua) {
        const r = regua as ReguaMontada;
        if (t < DURACAO) { r.seguir(poseDe(t)); r.veu(...veuEm(t)); } else r.apagar(0);
        r.ligar();
        raiz.classList.add('regua-viva', 'regua-pronta');
        juncao.telaRegua.style.transition = 'none';
        juncao.telaRegua.style.opacity = String(params.has('fusao') ? Number(params.get('fusao')) : suave(COBRE[0], COBRE[1], t));
      }
    }
    if (juncao && params.has('apaga')) {
      await emBreve;
      if (regua) { um(); entregar(Math.min(1, Math.max(0, Number(params.get('apaga')) || 0)), params.has('fusao') ? Number(params.get('fusao')) : 1); }
    }
    addEventListener('resize', () => { medidas(); um(); });
    if (pediuMenos && congelado === null) {
      el.frase.toggleAttribute('data-vis', true);
      el.topo.toggleAttribute('data-vis', true);
    }
    return;
  }

  // ---- ?cidade: o trecho da cidade em volta (conferencia do mobiliario da rua)
  const trecho = params.has('cidade') ? (params.get('cidade') || '24,31').split(',').map(Number) : null;

  // ---- o filme: anda sozinho; rolar adianta
  let t = trecho ? trecho[0] : predio ? INICIO_PREDIO : 0;
  let ultimo = performance.now();
  const rolagem = (): number => {
    const alto = document.documentElement.scrollHeight - innerHeight;
    return alto > 0 ? Math.min(1, Math.max(0, scrollY / alto)) : 0;
  };
  function quadro(agora: number): void {
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    ultimo = agora;
    // o tempo so anda para frente; a rolagem puxa o relogio para onde o gesto pediu
    t += dt;
    if (trecho) {
      if (t > trecho[1]) t = trecho[0];
      if (escala.medir(dt)) medidas();
      desenhar(t, dt);
      requestAnimationFrame(quadro);
      return;
    }
    const frFilme = juncao ? juncao.fracaoDoFilme : 1;
    const pedido = Math.min(1, rolagem() / frFilme) * DURACAO;
    if (pedido > t) t += (pedido - t) * (1 - Math.exp(-dt * 5));
    t = Math.min(DURACAO, t);
    if (escala.medir(dt)) medidas();
    desenhar(t, dt, cobertura < 1);
    if (trocaNova && juncao && regua && t >= LIGA) {
      if (!entregue) {
        entregue = true;
        regua.apagar(0);
        regua.seguir(poseDe(t));
        regua.veu(...veuEm(t));
        regua.ligar();
        raiz.classList.add('regua-viva', 'regua-pronta');
        juncao.telaRegua.style.transition = 'none';
      }
      if (t < DURACAO) { regua.seguir(poseDe(t)); regua.veu(...veuEm(t)); }
      cobertura = suave(COBRE[0], COBRE[1], t);
      juncao.telaRegua.style.opacity = String(cobertura);
    }
    if (t < DURACAO) requestAnimationFrame(quadro);
    else if (juncao) seguir();
  }
  let cobertura = 0;
  // depois do filme: o resto da rolagem apaga as cidades da regua
  function seguir(): void {
    const apagar = (): number => Math.min(1, Math.max(0, (rolagem() - juncao!.fracaoDoFilme) / (1 - juncao!.fracaoDoFilme)));
    const tenta = (): void => {
      if (falhou) return;
      if (!regua) { requestAnimationFrame(tenta); return; }
      if (entregue) {
        // a regua ja desenhava a subida: so passa a mandar na propria camera (o primeiro quadro dela)
        regua.seguir(null);
        regua.veu(0, 0, 0, 0);
        regua.apagar(apagar());
        juncao!.telaRegua.style.opacity = '1';
        el.tela.style.visibility = 'hidden';
      } else entregar(apagar(), null);
      addEventListener('scroll', () => regua?.apagar(apagar()), { passive: true });
    };
    tenta();
  }
  if (trecho || predio) el.site.style.display = 'none';
  desenhar(t, 0);
  marca('quadro1');
  raiz.classList.add('sites-pronta');
  if (juncao?.abertura) {
    // o primeiro quadro já está desenhado (e compilado); o relógio espera a abertura entregar
    const { imagem, adiantar } = await juncao.abertura.comecar;
    if (imagem && centro) { const tx = new CanvasTexture(imagem); tx.colorSpace = SRGBColorSpace; centro.tela(tx); }
    // a abertura entrega na janela (ou um pouco depois, se a cidade demorou): o filme começa onde a câmera já está
    t = INICIO_PREDIO + Math.max(0, adiantar);
    desenhar(t, 0);
  }
  ultimo = performance.now();
  requestAnimationFrame(quadro);
  addEventListener('resize', () => { medidas(); desenhar(t, 0); });
}
