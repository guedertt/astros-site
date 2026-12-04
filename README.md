# Astros

Site da Astros, estúdio de websites: uma experiência artística em 3D, no espaço (Astro + Three.js). Repositório
privado: só quem foi convidado vê.

## Rodar no seu PC (Windows)

1. Instale o **Node.js 22 ou mais novo** (a versão LTS): https://nodejs.org
2. Baixe o repositório (no GitHub: **Code > Download ZIP**, ou `git clone`) e descompacte numa pasta.
3. Dê dois cliques em **`rodar.bat`**. Na primeira vez ele instala as dependências (alguns minutos, precisa de
   internet). Depois monta o site e abre **http://127.0.0.1:4330/** no navegador.
4. Para parar, feche a janela preta.

Em outro sistema (ou para editar o código):

```sh
npm ci
npm run dev        # http://127.0.0.1:4330/ (recarrega sozinho quando o código muda)
npm run build      # monta o site em dist/
npm run preview    # serve o dist/ em http://127.0.0.1:4330/
```

## O que abrir

- **`/`**: o site. A tela de carregamento (clique na estrela quando ela pedir), o site falso, o túnel de sites, o
  filme do quarto até as nuvens (role para andar, para frente e para trás) e a Terra, onde rolar apaga as cidades.
- **`/abertura`**: o mesmo, com a barra de conferência das versões da passagem.
- **`/antiga`**: a entrada antiga (o site falso que vira parede de sites e cidade), guardada para comparar.

Melhor no Chrome ou no Edge, em computador. Celular, Safari e Firefox ainda não foram testados.

## Pastas

| Pasta | O que é |
|---|---|
| `src/` | O site. `src/abertura/` é a abertura (o `/`); `src/regua/` é a Terra; `src/sites/` é a cidade. |
| `public/ativos/` | O vídeo do filme, texturas e modelos. Créditos e licenças: `public/ativos/CREDITOS.md`. |
| `blender/` | Os scripts que montam e renderizam o filme no Blender. As cenas `.blend` e os quadros renderizados não vão para o repositório (são gerados pelos scripts). |
| `scripts/` | Medição, prints e preparo de material (uso no topo de cada arquivo). |
| `esbocos/`, `logo/`, `design/` | Esboços, a logo e os briefs. |

Contexto e regras de trabalho: `CLAUDE.md`. O que foi decidido, com as palavras de quem disse: `VEREDITOS.md`.
O estado do trabalho: `HANDOFF.md` (a última seção). O que falta: `PENDENCIAS.md`.
