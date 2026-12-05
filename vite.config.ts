import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const HTML_PAGES = [
  'index',
  'call',
  'check',
  'story',
  'pay',
  'rescue',
  'circle',
  'academy',
  'ask',
];

function collectHtmlInputs() {
  const inputs: Record<string, string> = {};
  for (const name of HTML_PAGES) {
    const filePath = path.resolve(__dirname, `${name}.html`);
    if (fs.existsSync(filePath)) {
      inputs[name] = filePath;
    }
  }
  return inputs;
}

export default defineConfig(() => {
  return {
    appType: 'mpa' as const,
    build: {
      rollupOptions: {
        input: collectHtmlInputs(),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
