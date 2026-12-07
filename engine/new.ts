#!/usr/bin/env node
// Start a new video (or a new project) from a format pack's template.
//
//   npm run new -- <project> <video-id>                       new video from the project's format template.yaml
//   npm run new -- <project> <video-id> --format <format>     also creates projects/<project>/project.yaml if missing
//
// Never overwrites an existing video.yaml or project.yaml.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ensureDir, exists, readYaml, rel } from './lib/util.ts';

const argv = process.argv.slice(2);
const [project, video] = argv;
const fi = argv.indexOf('--format');
const formatArg = fi >= 0 ? argv[fi + 1] : undefined;
if (!project || !video || video.startsWith('--')) {
  console.error('usage: npm run new -- <project> <video-id> [--format <format>]');
  process.exit(2);
}

const projectDir = path.join(ROOT, 'projects', project);
const pFile = path.join(projectDir, 'project.yaml');
if (!exists(pFile)) {
  if (!formatArg) { console.error(`FAIL no ${rel(pFile)}: add --format <name> to create the project`); process.exit(1); }
  ensureDir(path.join(projectDir, 'characters'));
  fs.writeFileSync(pFile, `# Project "${project}". Shared by every video in projects/${project}/.\nname: ${project}\nformat: ${formatArg}\n` +
    `cast: {}        # key: { character: <id in projects/${project}/characters/ or characters/>, role: <a role from the format> }\n` +
    `overrides: {}   # config overrides for every video in this project\n`);
  console.log(`ok ${rel(pFile)}`);
}
const format = formatArg ?? readYaml(pFile).format;
const tpl = path.join(ROOT, 'formats', format, 'template.yaml');
if (!exists(tpl)) { console.error(`FAIL no ${rel(tpl)}`); process.exit(1); }
const vFile = path.join(projectDir, video, 'video.yaml');
if (exists(vFile)) { console.error(`FAIL ${rel(vFile)} already exists (not overwritten)`); process.exit(1); }
ensureDir(path.dirname(vFile));
const text = fs.readFileSync(tpl, 'utf8').replace(/^id:\s*.*$/m, `id: ${video}`);
fs.writeFileSync(vFile, text);
console.log(`ok ${rel(vFile)} (from ${rel(tpl)}). Next: edit it, then npm run video -- ${project} ${video} audio`);
