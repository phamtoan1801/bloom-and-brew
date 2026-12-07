import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const base = process.env.VITE_BASE_PATH || '/';

function rewritePublicPaths(targetBase: string): Plugin {
  const normalized = targetBase.endsWith('/') ? targetBase : `${targetBase}/`;
  return {
    name: 'rewrite-public-paths',
    transformIndexHtml(html) {
      if (normalized === '/') return html;
      return html
        .replaceAll('href="/manifest.json"', `href="${normalized}manifest.json"`)
        .replaceAll('href="/images/', `href="${normalized}images/`)
        .replaceAll('content="/images/', `content="${normalized}images/`)
        .replaceAll('src="/images/', `src="${normalized}images/`);
    },
    generateBundle(_options, bundle) {
      if (normalized === '/') return;
      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk') {
          item.code = item.code
            .replaceAll('"/images/', `"${normalized}images/`)
            .replaceAll("'/images/", `'${normalized}images/`)
            .replaceAll('"/models/', `"${normalized}models/`)
            .replaceAll("'/models/", `'${normalized}models/`);
        }
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), rewritePublicPaths(base)],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 750,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (d) =>
            !d.includes('three') &&
            !d.includes('drei') &&
            !d.includes('r3f') &&
            !d.includes('Scene3DCanvas') &&
            !d.includes('BouquetBuilderModal') &&
            !d.includes('FlowerMesh'),
        ),
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@react-three/drei') || id.includes('three-stdlib')) return 'drei';
          if (id.includes('@react-three/fiber')) return 'r3f';
          if (id.includes('three/examples')) return 'three-addons';
          if (id.includes('/three/') || id.includes('\\three\\')) return 'three';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('react') || id.includes('scheduler') || id.includes('zustand')) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
});
