import { fileURLToPath } from 'node:url';
import cascadeLayers from '@csstools/postcss-cascade-layers';
import tailwindcss from '@tailwindcss/vite';
import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import postcss, { type Plugin } from 'postcss';
import { defineConfig } from 'vite';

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
  plugins: [react(), tailwindcss(), legacy({ targets: ['chrome >= 53'] })],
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
