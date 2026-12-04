# Creditos do material que vai ao ar (parte 1)

Tudo aqui e de dominio publico ou de licenca aberta. Nada exige pagamento. Licencas anotadas em 2026-11-10 a partir
das paginas de origem; conferir de novo a linha de credito antes de publicar o site.

## Imagens (public/ativos/)

| Arquivo | O que e | Fonte e autor | Licenca | Link |
|---|---|---|---|---|
| `terra-luzes-8k.jpg`, `terra-luzes-4k.jpg` | Brilho das cidades a noite, planeta inteiro (so o brilho, em cinza) | NASA Earth Observatory, "Black Marble 2016". Imagens de Joshua Stevens com dados Suomi NPP VIIRS de Miguel Roman (NASA GSFC) | Dominio publico (material da NASA). Credito pedido: "NASA Earth Observatory" | https://earthobservatory.nasa.gov/features/NightLights |
| `terra-luzes-sp-4k.jpg` | O mesmo mapa em 500 m por pixel, recorte de 17 graus em volta de Sao Paulo | idem (azulejo `BlackMarble_2016_B2.jpg`) | idem | idem |
| `terra-base-2k.jpg` | Continentes e oceano a noite, sem as luzes | idem (`BlackMarble_2016_3km.jpg`, com as luzes retiradas por nos) | idem | idem |
| `ceu-8k.jpg`, `ceu-4k.jpg` | A Via Lactea e as estrelas, ceu inteiro, coordenadas galacticas | NASA/Goddard Space Flight Center Scientific Visualization Studio, "Deep Star Maps 2020" (Ernie Wright). Dados Gaia DR2: ESA/Gaia/DPAC | Dominio publico (material da NASA). Credito pedido: "NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC" | https://svs.gsfc.nasa.gov/4851 |

Os originais (centenas de MB) nao ficam no projeto. Enderecos exatos e o passo a passo para refazer os arquivos:
cabecalho de `scripts/preparar-ativos.py`. O que fizemos neles: separar o brilho do fundo, reduzir, recortar,
alisar o recorte de Sao Paulo e revelar o mapa de estrelas (que vem em EXR) para JPG.

Nao entrou nada do Solar System Scope (CC BY 4.0) nem das texturas do repositorio three.js usadas no esboco 11:
foram trocadas pelos originais da NASA, como o `esbocos/ativos/CREDITOS.md` pedia.

## Fonte (public/fontes/)

| Arquivo | Fonte e autor | Licenca | Link |
|---|---|---|---|
| `jost-latin.woff2`, `jost-latin-ext.woff2` | Jost, de Owen Earl (indestructible type*), arquivos servidos pelo Google Fonts | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Jost |

## Codigo de terceiros dentro dos shaders

| Trecho | Onde | Autor | Licenca |
|---|---|---|---|
| Ruido simplex 3D (`snoise`) | `src/cena/estrela.ts` (veio do esboco 07) | Ian McEwan, Ashima Arts | MIT |
| Curva de filme ACES (`RRTAndODTFit`) | `src/cena/revelacao.ts` | three.js (a partir de Stephen Hill) | MIT |
| `hash12` ("hash without sine") | `src/cena/glsl.ts` | Dave Hoskins | MIT |

## Referencia (nao vai ao ar)

`referencias/parte-1/ref-sao-paulo-noite-iss.jpg`: Sao Paulo a noite fotografada da Estacao Espacial (NASA, dominio
publico, via Wikimedia Commons, "São Paulo metropolitan area at night"). Serviu so para olhar: de onde vieram as
arterias claras, os bairros de cor diferente e os vazios escuros da cidade desenhada.

## A regua (public/ativos/regua/)

Material da pagina `/regua` (Terra lavada e ceu limpo). Tudo preparado por `scripts/regua/preparar-regua.py`, que
traz no cabecalho o endereco exato de cada original. Licencas lidas na pagina da fonte em 2026-11-14 (o endereco
de cada leitura esta na ultima coluna).

| Arquivo | O que e | Fonte e autor | Licenca | Onde a licenca foi lida |
|---|---|---|---|---|
| `luzes-4k.webp`, `luzes-8k.webp`, `luzes-sp-2k.webp`, `luzes-sp-4k.webp` | Brilho das cidades a noite: America do Sul (42 e 85 pontos por grau) e o recorte de perto em volta de Sao Paulo (500 m por ponto) | NASA Earth Observatory, "Black Marble 2016", azulejos de 500 m `B1` e `B2`. Imagens de Joshua Stevens com dados Suomi NPP VIIRS de Miguel Roman (NASA GSFC) | Dominio publico (material da NASA). Credito pedido: "NASA Earth Observatory" | https://earthobservatory.nasa.gov/features/NightLights (anotado na primeira fase do projeto, ver o topo deste arquivo) |
| `brilho-global.jpg` | As luzes do planeta inteiro, borradas (o que o ar "enxerga" de longe) | Derivado de `terra-luzes-4k.jpg` (mesma fonte acima) | idem | idem |
| `chao-2k.webp` | Cor do solo (America do Sul) e, no canal alfa, a mascara de agua | Cor: NASA Earth Observatory, "Blue Marble Next Generation" com topografia e batimetria, dezembro de 2004 (Reto Stockli). Mascara de agua: derivada do relevo da NOAA abaixo (mar = altura menor que zero) | Cor: dominio publico (NASA). Mascara: CC0 1.0 (ver relevo) | https://earthobservatory.nasa.gov/features/BlueMarble |
| `chao-sp-2k.webp`, `chao-sp-1k.webp` | Cor do solo no recorte de perto em volta de Sao Paulo (500 m por ponto no original; mata, campo, serra, rio) e, no canal alfa, a mascara de agua | Cor: NASA Earth Observatory, "Blue Marble Next Generation" com topografia e batimetria, dezembro de 2004, azulejo de 500 m `B2` (Reto Stockli). Mascara de agua: derivada do relevo da NOAA abaixo | Cor: dominio publico (material da NASA). Mascara: CC0 1.0 (ver relevo) | https://earthobservatory.nasa.gov/features/BlueMarble (mesma obra do `chao-2k.webp`; o endereco do azulejo esta no cabecalho de `scripts/regua/preparar-regua.py`) |
| `nuvens-2k.webp`, `nuvens-4k.webp`, `nuvens-sp-2k.webp` | Nuvens de um dia de verdade (2 de julho de 2023), separadas da foto do dia | NASA Worldview Snapshots / GIBS, camada `VIIRS_SNPP_CorrectedReflectance_TrueColor` (satelite Suomi NPP, NASA/NOAA) | Dominio publico (material da NASA). Credito pedido: "We acknowledge the use of imagery from the NASA Worldview application, part of the NASA Earth Observing System Data and Information System (EOSDIS)" | https://worldview.earthdata.nasa.gov |
| `relevo-2k.webp`, `relevo-sp-2k.webp` | Altura do terreno, America do Sul e o recorte de perto | NOAA National Centers for Environmental Information, "ETOPO 2022 15 Arc-Second Global Relief Model", doi:10.25921/fd45-gt74, baixado do servico de imagem `DEM_global_mosaic` da propria NCEI | **CC0 1.0** ("NOAA waives any potential copyright and related rights in these data worldwide"; "SPDX License: Creative Commons Zero v1.0 Universal (CC0-1.0)"). Citacao pedida: "NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model." | https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ngdc.mgg.dem:etopo_2022/html |
| `via-lactea-4k.webp`, `via-lactea-8k.webp`, `ceu-fundo-1k.webp` | A Via Lactea como luz difusa, sem as estrelas brilhantes (a faixa da galaxia em alta resolucao e o ceu inteiro pequeno) | NASA/Goddard Space Flight Center Scientific Visualization Studio, "Deep Star Maps 2020" (Ernie Wright), camada `milkyway_2020`. Dados Gaia DR2: ESA/Gaia/DPAC | Dominio publico (material da NASA). Credito pedido: "NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC" | https://svs.gsfc.nasa.gov/4851 (anotado na primeira fase do projeto, ver o topo deste arquivo) |
| `estrelas-a.bin`, `estrelas-b.bin` | 28 mil estrelas: direcao, brilho e cor de cada uma, tiradas dos picos de luz da imagem | A mesma obra acima, camada de estrelas `hiptyc_2020` (a NASA a desenhou a partir dos catalogos Hipparcos-2 e Tycho-2) | idem (material da NASA, mesmo credito) | https://svs.gsfc.nasa.gov/4851 |

Trocas feitas por causa de licenca (quarta volta):
- O catalogo Hipparcos direto da ESA SAIU. A pagina da ESA diz: "The Hipparcos and Tycho Catalogues are distributed
  under the CC BY-NC 3.0 IGO licence" (https://www.cosmos.esa.int/web/hipparcos/catalogues). "NC" e uso nao
  comercial, e o site de uma empresa e uso comercial. As estrelas passaram a sair da imagem da NASA.
- A mascara de agua derivada do OpenStreetMap SAIU (a licenca ODbL pede credito na pagina). Passou a sair do
  relevo da NOAA, que ja traz o fundo do mar como altura negativa.
- Ressalva sobre o relevo: o servico `DEM_global_mosaic` junta varios modelos da NCEI; sobre a America do Sul o
  que ele entrega e o ETOPO 2022. A licenca lida e a do ETOPO 2022.

Codigo de terceiros dentro dos shaders da regua (`src/regua/`):

| Trecho | Onde | Autor | Licenca |
|---|---|---|---|
| `hash12` ("hash without sine") | `glsl.ts` | Dave Hoskins | MIT |
| Curva de filme ACES (`RRTAndODTFit`) | `revelacao.ts` | three.js (a partir de Stephen Hill) | MIT |
| Metodo do bloom (reducao e ampliacao progressivas) | `revelacao.ts` | Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare" (SIGGRAPH 2014). So o metodo; o codigo foi escrito aqui | (metodo publicado) |
| Cor de corpo negro a partir da temperatura | `estrelas.ts` | Tanner Helland (ajuste), com a formula de temperatura de Ballesteros (2012) | (formulas publicadas) |


## Fotos dos dez sites da parede (src/sites, public/ativos/sites/)

Os dez sites genericos (nomes inventados) foram desenhados pelo agente de design e usam fotos do Wikimedia Commons, licenca lida
no campo de licenca de cada arquivo pela API em 2026-11-15. Nenhuma mostra rosto. Aparecem pequenas, sob uma camada de cor, dentro
das capturas site-NN-pc.webp e site-NN-cel.webp.

| Usada em | Titulo no Commons | Autor | Licenca | Link |
|---|---|---|---|---|
| site de advocacia | File:Courtroom One Gavel - Flickr - Joe Gratz.jpg | Joe Gratz | CC0 | https://commons.wikimedia.org/wiki/File:Courtroom_One_Gavel_-_Flickr_-_Joe_Gratz.jpg |
| site de clinica | File:Stethoscope and Laptop Computer - Nci-vol-9713-300.jpg | Daniel Sone | Dominio publico | https://commons.wikimedia.org/wiki/File:Stethoscope_and_Laptop_Computer_-_Nci-vol-9713-300.jpg |
| site de energia solar | File:Solar panels on a roof.jpg | Pujanak | Dominio publico | https://commons.wikimedia.org/wiki/File:Solar_panels_on_a_roof.jpg |
| site de contabilidade | File:Calculator-385506 1280.jpg | Steve Buissinne | CC0 | https://commons.wikimedia.org/wiki/File:Calculator-385506_1280.jpg |
| site de agencia | File:Ruler and laptop on a desk (Unsplash).jpg | Oli Dale olidale | CC0 | https://commons.wikimedia.org/wiki/File:Ruler_and_laptop_on_a_desk_(Unsplash).jpg |
| site de academia | File:Two Miles Ahead of the Curve- 86 MXSO Airman embraces new fitness standards (9782534).jpg | U.S. Air Force photo by Airman 1st Class Paden Henry | Dominio publico | https://commons.wikimedia.org/wiki/File:Two_Miles_Ahead_of_the_Curve-_86_MXSO_Airman_embraces_new_fitness_standards_(9782534).jpg |
| site de imobiliaria | File:Artchapiz1 artchapiz.es apartment rental granada 01.jpg | Artchapiz | CC0 | https://commons.wikimedia.org/wiki/File:Artchapiz1_artchapiz.es_apartment_rental_granada_01.jpg |
| site de odontologia (recortada) | File:Dentist tool - dental equipment 01.jpg | Neva79 | CC0 | https://commons.wikimedia.org/wiki/File:Dentist_tool_-_dental_equipment_01.jpg |
| site de seguros | File:Glass building corner (Unsplash).jpg | Jonathan Simcoe jdsimcoe | CC0 | https://commons.wikimedia.org/wiki/File:Glass_building_corner_(Unsplash).jpg |
| site de consultoria | File:Minimalist meeting room (Unsplash).jpg | Breather breather | CC0 | https://commons.wikimedia.org/wiki/File:Minimalist_meeting_room_(Unsplash).jpg |

## Quarto da abertura (`public/ativos/quarto/`, 2026-11-26)

Montado e iluminado no Blender (`blender/quarto/`). Usa material do Poly Haven (https://polyhaven.com), licença CC0
(domínio público; crédito não exigido): modelos Desk Lamp Arm 01, Calathea Orbifolia 01, Steel Frame Shelves 03;
texturas Plastered Wall 04, Laminate Floor 02, Ceiling Interior, Waffle Pique Cotton, Cotton Jersey, Knitted Fleece,
Fabric Leather 02. O resto foi modelado no projeto. Lista completa: `blender/quarto/CREDITOS.md`.
