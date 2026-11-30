// Build step of the Jamstack module: fetches data from the TaskFlow API once
// and writes a fully prebuilt static site to jamstack/dist.
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

const API_URL = process.env.API_URL || 'http://localhost:3000';
const src = new URL('./src/', import.meta.url);
const dist = new URL('./dist/', import.meta.url);

const escape = (v) =>
  String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const response = await fetch(`${API_URL}/api/public/stats`);
if (!response.ok) throw new Error(`API returned HTTP ${response.status}`);
const { projects } = await response.json();

const rows = projects
  .map(
    (p) =>
      `          <tr><td>${escape(p.name)}</td><td>${escape(p.status.replace('_', ' '))}</td><td>${p.doneTasks}/${p.totalTasks}</td><td>${p.progress}%</td></tr>`,
  )
  .join('\n');

const template = await readFile(new URL('index.html', src), 'utf8');
const html = template
  .replace('{{BUILT_AT}}', new Date().toISOString())
  .replace('{{ROWS}}', rows)
  .replace('{{API_URL}}', escape(API_URL));

await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), html);
await copyFile(new URL('app.js', src), new URL('app.js', dist));
await copyFile(new URL('styles.css', src), new URL('styles.css', dist));
console.log(`Static site built in jamstack/dist with ${projects.length} projects from ${API_URL}`);
