// A placa de video e o ritmo dos quadros: o que a entrada (src/sites) e a Terra (src/regua) dividem.
//
// Por que existe (Guilherme, 2026-11-18: "o site está travando bastante, precisamos achar um jeito de otimizar ele").
// Medido numa Intel Iris Xe (placa integrada, comum em notebook), a 1920x1080: o nivel "alto", que os dois trechos
// escolhiam para qualquer computador, levava 43 a 66 ms por quadro (15 a 23 por segundo). Duas pecas resolvem:
//   1. placaIntegrada(): pelo nome que o navegador informa, separa placa integrada (Intel, AMD de processador,
//      celular) de placa dedicada. A integrada comeca num nivel mais leve.
//   2. criarEscala(): mede o tempo de cada quadro e baixa a resolucao do desenho em degraus quando ele passa do
//      alvo; devolve quando sobra folga. O navegador estica a imagem: fica um pouco mais macia, mas anda.

/** O nome da placa, quando o navegador informa (o Chrome informa; o Firefox e o Safari dao um nome generico). */
export function nomeDaPlaca(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const nome = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  return String(nome ?? '');
}

/**
 * Placa integrada ou de celular: divide a memoria com o processador e tem bem menos forca que uma dedicada.
 * Na duvida (nome generico), responde que nao e: a escala dinamica cuida do resto.
 */
export function placaIntegrada(nome: string): boolean {
  if (/NVIDIA|GeForce|RTX|GTX|Quadro|Radeon RX|Radeon Pro|Radeon \(TM\) RX|Arc\(TM\)|Intel\(R\) Arc/i.test(nome)) return false;
  return /Intel|Iris|UHD Graphics|HD Graphics|Radeon\(TM\) Graphics|AMD Radeon Graphics|Radeon Vega|Vega \d|Mali|Adreno|PowerVR|Apple GPU|Apple M\d|SwiftShader|llvmpipe|Basic Render/i.test(nome);
}

export interface EscalaDinamica {
  /** Fator da resolucao do desenho, de `minimo` a 1. */
  readonly valor: number;
  /** Conta mais um quadro (dt em segundos). Devolve true quando o valor mudou (quem chama redimensiona). */
  medir(dt: number): boolean;
}

/**
 * Resolucao que se ajusta ao que a placa aguenta.
 * A cada janela de 1,2 s olha o tempo medio dos quadros (sem os soluços acima de 150 ms, que sao carga de arquivo
 * e nao peso do desenho). Passou de `alvoMs` em 15%: baixa um degrau (12% de lado). Ficou colado no ritmo da tela
 * (abaixo de 18 ms) por tres janelas seguidas: sobe um degrau. Depois de baixar, espera 6 s antes de tentar subir;
 * se subir e logo ter de baixar de novo, a espera dobra (nao fica pulando entre dois degraus).
 */
export function criarEscala(alvoMs = 24, minimo = 0.55, inicial = 1): EscalaDinamica {
  // ?escala=0.8 trava a resolucao nesse valor (conferencia: medir e comparar sem a escala se mexer)
  const travada = Number.parseFloat(new URLSearchParams(location.search).get('escala') ?? '');
  if (travada > 0) return { valor: Math.min(1, travada), medir: () => false };
  let valor = Math.min(1, Math.max(minimo, inicial));
  let soma = 0;
  let quadros = 0;
  let janela = 0;
  let folgadas = 0;
  let travaSubir = 0;
  let espera = 6;
  let subiuAgora = false;
  return {
    get valor() { return valor; },
    medir(dt) {
      janela += dt;
      travaSubir = Math.max(0, travaSubir - dt);
      if (dt > 0 && dt < 0.15) { soma += dt; quadros++; }
      if (janela < 1.2) return false;
      const media = quadros > 0 ? (soma / quadros) * 1000 : 0;
      janela = 0; soma = 0; quadros = 0;
      if (media === 0) return false;
      if (media > alvoMs * 1.15 && valor > minimo) {
        valor = Math.max(minimo, valor * 0.88);
        if (subiuAgora) espera = Math.min(espera * 2, 60);
        travaSubir = espera; folgadas = 0; subiuAgora = false;
        return true;
      }
      subiuAgora = false;
      if (media < 18 && valor < 1 && travaSubir <= 0) {
        folgadas++;
        if (folgadas >= 3) { valor = Math.min(1, valor / 0.88); folgadas = 0; subiuAgora = true; return true; }
      } else folgadas = 0;
      return false;
    },
  };
}
