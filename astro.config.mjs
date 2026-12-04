// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // TODO: trocar pelo dominio real antes de gerar canonical e sitemap.
  site: "https://example.com",
  output: "static",
  vite: { plugins: [tailwindcss()] },
  // 4321 e do BarbeariaDudu; a Astros usa 4330 para os dois poderem rodar juntos.
  server: { host: "127.0.0.1", port: 4330 },
  devToolbar: { enabled: false },
});
