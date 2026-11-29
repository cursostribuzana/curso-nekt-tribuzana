import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Há outros projetos acima desta pasta; a raiz é esta.
  turbopack: { root: __dirname },
  poweredByHeader: false,
  // o gerador de PDF precisa levar o Chromium junto na Vercel
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  outputFileTracingIncludes: {
    // em padrão glob, colchetes não valem como texto: por isso o asterisco
    "/api/relatorios/*/pdf": [
      "./node_modules/@sparticuz/chromium/bin/**",
      // o Playwright lê este arquivo ao ser carregado, num caminho que o rastreamento
      // não enxerga; sem ele a rota inteira responde 500
      "./node_modules/playwright-core/browsers.json",
    ],
  },
  // o envio da logo (até 2 MB) passa do limite padrão de 1 MB das ações
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
