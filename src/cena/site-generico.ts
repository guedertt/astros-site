// O site generico de agencia: o "inimigo" do filme. E generico de proposito (fonte de sistema, azul padrao,
// "Potencialize seu negocio", dois botoes, cards, +500 clientes). NAO embelezar e NAO remover o template:
// excecao unica ao contrato, aprovada em 2026-11-09 (CLAUDE.md, secao Avoid).
//
// Fica em texto porque e usado duas vezes com o mesmo conteudo: na pagina (o primeiro plano, nitido) e
// dentro de um SVG que vira a textura de cada azulejo da parede (src/cena/parede.ts). Uma fonte so garante
// que cada azulejo e a miniatura fiel do site. Por isso o HTML precisa ser XHTML valido (toda tag fechada).

export const HTML_SITE = `
<div class="pg">
  <div class="pg-nav"><span class="pg-logo">SuaAgência</span><span class="pg-links"><span>Início</span><span>Serviços</span><span>Sobre</span><span>Blog</span><span>Contato</span></span><span class="pg-orc">Orçamento grátis</span></div>
  <div class="pg-hero">
    <p class="pg-tit">Potencialize seu negócio com um site profissional</p>
    <p class="pg-sub">Soluções digitais completas e inovadoras para alavancar seus resultados e levar sua empresa ao próximo nível.</p>
    <div class="pg-bts"><span class="pg-b1">Saiba mais</span><span class="pg-b2">Fale conosco</span></div>
  </div>
  <div class="pg-cards">
    <div class="pg-card"><i></i><b>Sites</b><span>Modernos e responsivos</span></div>
    <div class="pg-card"><i></i><b>Marketing</b><span>Estratégias que convertem</span></div>
    <div class="pg-card"><i></i><b>SEO</b><span>Primeira página do Google</span></div>
  </div>
  <p class="pg-num">+500 <small>clientes satisfeitos</small></p>
</div>`;

export const CSS_SITE = `
.pg, .pg *, .pg *::before, .pg *::after { box-sizing: border-box; }
.pg { width: 100%; height: 100%; overflow: hidden; background: #fff; color: #0f172a; text-align: left;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 16px; line-height: 1.5; letter-spacing: normal; }
.pg p { margin: 0; }
.pg-nav { display: flex; align-items: center; justify-content: space-between; padding: 14px clamp(16px, 4vw, 48px); border-bottom: 1px solid #e5e7eb; }
.pg-logo { font-weight: 800; font-size: 18px; color: #2563eb; }
.pg-links { display: flex; gap: 22px; font-size: 14px; color: #475569; }
.pg-orc { background: #2563eb; color: #fff; border-radius: 8px; padding: 9px 16px; font-size: 14px; font-weight: 600; }
.pg-hero { text-align: center; padding: clamp(20px, 6vh, 64px) 16px clamp(14px, 3vh, 32px); }
.pg .pg-tit { font-size: clamp(26px, 4.4vw, 54px); line-height: 1.1; font-weight: 800; margin: 0 auto; max-width: 16ch; }
.pg .pg-sub { font-size: clamp(14px, 1.5vw, 19px); color: #475569; max-width: 52ch; margin: 14px auto 22px; }
.pg-bts { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.pg-b1, .pg-b2 { border-radius: 8px; padding: 12px 22px; font-weight: 700; font-size: 15px; }
.pg-b1 { background: #2563eb; color: #fff; }
.pg-b2 { border: 2px solid #2563eb; color: #2563eb; }
.pg-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; max-width: 980px; margin: clamp(10px, 3vh, 30px) auto 0; padding: 0 16px; }
.pg-card { border-radius: 14px; background: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.1); padding: 18px; text-align: center; }
.pg-card i { display: block; width: 42px; height: 42px; border-radius: 50%; background: #dbeafe; margin: 0 auto 10px; }
.pg-card b { display: block; font-size: 16px; }
.pg-card span { font-size: 13px; color: #64748b; }
.pg .pg-num { text-align: center; margin-top: clamp(10px, 3vh, 30px); font-size: clamp(20px, 3vw, 34px); font-weight: 800; color: #2563eb; }
.pg-num small { display: block; font-size: 13px; font-weight: 500; color: #64748b; }
@media (max-width: 720px) {
  .pg-links { display: none; }
  .pg-cards { grid-template-columns: 1fr; gap: 10px; }
  .pg-card { padding: 12px; }
  .pg-card i { display: none; }
}`;
