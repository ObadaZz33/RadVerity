import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Preserve the hosted page's script order. Its UMD libraries share the same React instance.
const libraries = [
  'react/umd/react.production.min.js',
  'react-dom/umd/react-dom.production.min.js',
  'prop-types/prop-types.min.js',
  'recharts/umd/Recharts.js',
  'lucide-react/dist/umd/lucide-react.min.js',
];

export function renderClient(root, output) {
  const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');
  const vendor = libraries.map((path) => {
    const source = read('node_modules', path).replace(/^\/\/# sourceMappingURL=.*$/gm, '');
    return `<script>${source}</script>`;
  });
  vendor.splice(4, 0, '<script>window.react=window.React;</script>');
  const styles = ['utilities', 'layout', 'theme'].map(
    (name) => `<style>${read('client', name + '.css')}</style>`,
  );
  const app = ['strings.js', 'workspace.js'].map((file) => read('client', file)).join('\n');
  const html = read('public-site', 'index.html')
    .replace('<!-- vendor -->', () => vendor.join('\n'))
    .replace('<!-- styles -->', () => styles.join('\n'))
    .replace('<!-- workspace -->', () => `<script>(function(){\n${app}\n})();</script>`);
  writeFileSync(join(output, 'index.html'), html);

  const notices = libraries.map((path) => {
    const name = path.split('/')[0];
    return name + '\n' + read('node_modules', name, 'LICENSE');
  });
  notices.push(read('node_modules', 'recharts/umd/Recharts.js.LICENSE.txt'));
  writeFileSync(join(output, 'licenses.txt'), notices.join('\n\n'));
}
