import { fileURLToPath } from 'node:url';
import cascadeLayers from '@csstools/postcss-cascade-layers';
import tailwindcss from '@tailwindcss/vite';
import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import postcss, { type Plugin } from 'postcss';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pwa = VitePWA({
  injectRegister: false,
  registerType: 'autoUpdate',
  manifest: {
    id: '/',
    name: 'DartsApp',
    short_name: 'DartsApp',
    description: 'Licznik do darta: gra X01 na wielu urządzeniach, statystyki i widok na telewizor',
    lang: 'pl',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b0c0e',
    theme_color: '#0b0c0e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,woff2}'],
    globIgnores: ['**/*-legacy*'],
    directoryIndex: null,
    navigateFallback: null,
    runtimeCaching: [
      {
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkOnly',
        options: {
          precacheFallback: { fallbackURL: 'index.html' },
        },
      },
    ],
  },
});

const OLDEST_TV_BROWSER = 'chrome53';

const applyTailwindDefaultsEverywhere: Plugin = {
  postcssPlugin: 'apply-tailwind-defaults-everywhere',
  AtRule: {
    supports: (rule) => {
      if (rule.params.includes('-webkit-hyphens') && rule.nodes) rule.replaceWith(rule.nodes);
    },
  },
};

const sides: Record<string, string[]> = {
  inline: ['left', 'right'],
  block: ['top', 'bottom'],
};

const usePhysicalSides: Plugin = {
  postcssPlugin: 'use-physical-sides',
  Declaration: (declaration) => {
    const [, name, axis] = /^(padding|margin)-(inline|block)$/.exec(declaration.prop) ?? [];
    const { value } = declaration;
    if (!name || !axis || postcss.list.space(value).length > 1) return;
    declaration.replaceWith(
      sides[axis]?.map((side) => declaration.clone({ prop: `${name}-${side}` })) ?? [],
    );
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), legacy({ targets: ['chrome >= 53'] }), pwa],
  css: {
    postcss: { plugins: [applyTailwindDefaultsEverywhere, usePhysicalSides, cascadeLayers()] },
  },
  build: { cssTarget: OLDEST_TV_BROWSER },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    allowedHosts: ['dev.oldziej.pl'],
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
});
