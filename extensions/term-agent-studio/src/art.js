import { i as icon, fileIcon } from 'common/art.js';

import {
  LockKeyhole,
  Wrench,
  Network,
  Plug,
  Film,
  Leaf,
  Palette,
  Moon,
  Clapperboard,
  FolderCog,
  ScanEye,
  Radio,
  FileSliders,
} from 'lucide';
const add = {
  LockKeyhole,
  Wrench,
  Network,
  Plug,
  Film,
  Leaf,
  Palette,
  Moon,
  Clapperboard,
  FolderCog,
  ScanEye,
  Radio,
  FileSliders,
};
const i = (name, size = 16, cls = '') =>
  add[name]
    ? `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon ${cls}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${add[
        name
      ]
        .map(
          ([tag, props]) =>
            `<${tag} ${Object.entries(props)
              .filter(([k]) => k !== 'key')
              .map(([k, v]) => `${k}="${v}"`)
              .join(' ')}/>`,
        )
        .join('')}</svg>`
    : icon(name, size, cls);
const art = `<svg class="art" viewBox="0 0 88 78" fill="none" role="img" aria-label="A little owl reading a blue book"><g stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"><path stroke="#8bb5f9" d="M23 73h34m5 0h6M12 28v7m-3.5-3.5h7M74 15v8m-4-4h8"/><circle cx="78" cy="9" r="1.8" fill="#79aff8"/><path stroke="#ffb127" d="m13 7 1.3 4.6L19 13l-4.7 1.4L13 19l-1.3-4.6L7 13l4.7-1.4Z" fill="#ffcf54"/><path d="M20 45c-4-10 1-22 4-25L21 6q9 0 16 6 7-2 14 0 7-6 16-6l-3 14q9 10 4 27l-3 11H25Z" fill="#ffcd6f" stroke="#c67829"/><path d="M25 21q5-5 13-4m11 0q7-1 13 4" stroke="#ffecc4" stroke-width="3"/><path d="M24 46V34a10 10 0 0 1 20-2 10 10 0 0 1 20 2v12L44 60Z" fill="#fff9e9"/><g stroke="#345888" fill="#fffdf8" stroke-width="2.6"><circle cx="32.4" cy="32.4" r="11"/><circle cx="55.6" cy="32.4" r="11"/><path d="M21 31h-3m52 0h-3"/></g><g fill="#253f66"><ellipse cx="34" cy="33.3" rx="3.1" ry="4.2"/><ellipse cx="54" cy="33.3" rx="3.1" ry="4.2"/></g><g fill="#fff"><circle cx="35" cy="31.7" r="1"/><circle cx="55" cy="31.7" r="1"/></g><path d="m40 40 4-2 4 2-4 5Z" stroke="#da8325" fill="#ffa72b" stroke-width="1.8"/><path d="M18 46q15-1 26 6 11-7 26-6l-2 18q-12-2-24 4-12-6-24-4Z" fill="#f3f9ff" stroke="#4d7dba"/><path d="M44 55Q32 49 15 50l2 15q15-1 27 4 12-5 27-4l2-15Q56 49 44 55Z" fill="#a4d2ff" stroke="#3072bd"/><path d="M44 56v12m-17-8 8 1m18-1 7-2" stroke="#3979bf"/><path d="M14 45q-6 3-2 10 4 6 12 1l-4-6Zm60 0q6 3 2 10-4 6-12 1l4-6Z" stroke="#c67829" fill="#ffce71"/></g></svg>`;
const reviewArt = `<svg class="art" viewBox="0 0 88 78" fill="none" role="img" aria-label="Review code"><g stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path stroke="#82afea" d="M20 71h26m6 0h4M74 8v8m-4-4h8M7 42h5"/><path d="M9 5v9m-4.5-4.5h9" stroke="#ffb026"/><rect x="15" y="13" width="51" height="50" rx="7" fill="#f3f9ff" stroke="#3976bf"/><path d="M15 26h51v-6q0-7-7-7H22q-7 0-7 7Z" fill="#badbff" stroke="#3976bf"/><path stroke="#3976bf" d="M22 20h.5m6 0h.5m6 0h.5M29 37l-7 6 7 6m15-12 7 6-7 6m-5-15-5 18"/><path d="M64 34q8 6 16 7 2 19-16 28-18-9-16-28 8-1 16-7Z" fill="#9aead3" stroke="#18876c"/><path d="m57 51 5 5 10-12" stroke="#18876c" stroke-width="3.5"/></g></svg>`;

const symbols = {
  reviewer: ['ShieldCheck', '#138b70'],
  developer: ['CodeXml', '#7151cd'],
  codebase: ['GitBranch', '#4074d9'],
  'web-researcher': ['Globe', '#098692'],
  planner: ['ClipboardList', '#c47529'],
  artist: ['Palette', '#c33d80'],
  'active-review': ['GitPullRequest', '#347fc1'],
  'agent-builder': ['Bot', '#805acf'],
  changelog: ['History', '#3872bb'],
  'commit-message': ['MessageSquare', '#9d61cf'],
  contain: ['Box', '#4376bb'],
  editor: ['SquarePen', '#168865'],
  'extension-builder': ['Blocks', '#8153cc'],
  'extension-reviewer': ['ScanEye', '#c56834'],
  'file-organizer': ['FolderCog', '#148c71'],
  shell: ['SquareTerminal', '#a45cce'],
  sysadmin: ['Cpu', '#3973cc'],
  'video-editor': ['Clapperboard', '#cf477d'],
  'widget-builder': ['LayoutGrid', '#d08328'],
};
const roles = [
  [/research|papers|librar/i, 'BookOpen', '#3779df'],
  [/playlist|music/i, 'Headphones', '#bd4d7a'],
  [/movie|film/i, 'Film', '#8e5cda'],
  [/wine|cellar/i, 'Wine', '#bf4a61'],
  [/restaurant|cook|recipe/i, 'Leaf', '#198762'],
  [/podcast/i, 'Radio', '#cb761c'],
];
export function symbol(a, large = false) {
  const [, role, color] = roles.find(([test]) => test.test(a.name + ' ' + a.description)) || [];
  const [n, c] = Object.hasOwn(symbols, a.name)
    ? symbols[a.name]
    : [role || 'Bot', color || '#4578c3'];
  return large
    ? n === 'BookOpen'
      ? art
      : a.name === 'reviewer'
        ? reviewArt
        : `<div class="otherArt" style="--ink:${c}">${i(n, 33)}</div>`
    : `<span class="skill-icon" style="color:${c}">${i(n, 17)}</span>`;
}
export { i, fileIcon };
