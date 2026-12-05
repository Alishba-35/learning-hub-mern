// "Edit & Run" ka engine: har run ek naye sandboxed iframe mein hota hai.
const PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/';

const BY_LESSON = { javascript: 'javascript', typescript: 'typescript', python: 'python', dsa: 'python', html: 'html', css: 'css' };
export const RUNNABLE = new Set(['javascript', 'typescript', 'python', 'html', 'css']);

const isJson = (text) => {
  if (!/^[{[]/.test(text)) return false;
  try { JSON.parse(text); return true; } catch { return false; }
};

// array lesson ke kuch examples upar wale `numbers` par depend karte hain: akele chalne ke liye wo line jor do
export const standalone = (code) =>
  /\bnumbers\./.test(code) && !/(let|const|var)\s+numbers\b/.test(code) ? `let numbers = [1, 2, 3];\n${code}` : code;

// <pre> ka code kis zaban mein chalana hai ('' = chalane wala code nahi)
export function languageFor(lessonSlug, code) {
  const base = BY_LESSON[lessonSlug];
  const text = code.trim();
  if (!base || !text) return '';
  if (/^(\$ |mkdir |cd |npm |npx |pip |git |node |tsc |python3? )/.test(text)) return '';
  if (isJson(text)) return '';
  // import/require ko files aur Node chahiye, browser mein nahi chal sakte
  if ((base === 'javascript' || base === 'typescript') && /^\s*import[\s{]|\brequire\(/m.test(text)) return '';
  if (/^<[!a-zA-Z]/.test(text)) return 'html';
  return base;
}

export const usesDom = (code) => /\bdocument\.|\.addEventListener\(/.test(code);

// DOM wale JS example ko jin elements ki zaroorat hai wo bana do (student inhe badal bhi sakta hai)
export function sampleHtml(language, code) {
  if (language === 'css') {
    return '<div class="container box card">\n  <h1 class="title">Heading</h1>\n  <p class="text">A paragraph with a <a href="#">link</a>.</p>\n  <button class="btn button">Button</button>\n  <ul><li>One</li><li>Two</li><li>Three</li></ul>\n</div>';
  }
  const ids = new Set();
  for (const m of code.matchAll(/getElementById\(\s*["']([\w-]+)["']|querySelector\(\s*["']#([\w-]+)/g)) ids.add(m[1] || m[2]);
  for (const m of code.matchAll(/(?<![.\w])([A-Za-z_]\w*)\.addEventListener\(/g)) {
    if (!['window', 'document', 'element'].includes(m[1]) && !new RegExp(`(const|let|var)\\s+${m[1]}\\b`).test(code)) ids.add(m[1]);
  }
  return [...ids]
    .map((id) => {
      if (/input|box|note|field/i.test(id)) return `<input id="${id}" placeholder="${id}">`;
      if (/form/i.test(id)) return `<form id="${id}"><input placeholder="name"> <button>Submit</button></form>`;
      if (/list/i.test(id)) return `<ul id="${id}"><li>Item A</li><li>Item B</li></ul>`;
      if (/btn|button/i.test(id)) return `<button id="${id}">${id}</button>`;
      return `<div id="${id}">${id}</div>`;
    })
    .join('\n');
}

// "<" escape: user ka code </script> likh kar script tag se bahar nahi nikal sakta
const embed = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const bridge = (runId) => `<script>
const send = (type, text) => parent.postMessage({ runId: ${Number(runId)}, type, text }, '*');
const fmt = (v) => {
  if (typeof v === 'string') return v;
  try { const s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch { return String(v); }
};
for (const m of ['log', 'info', 'warn', 'error']) {
  console[m] = (...a) => send(m === 'error' ? 'error' : 'log', a.map(fmt).join(' '));
}
// alert/confirm/prompt khula ho to timeout ki ginti rok do
for (const m of ['alert', 'confirm', 'prompt']) {
  const native = window[m].bind(window);
  window[m] = (...a) => {
    send('pause', '');
    try { return native(...a); } finally { send('resume', ''); }
  };
}
// sandbox mein asli storage band hai, is liye examples ke liye aarzi (memory wali) storage
for (const name of ['localStorage', 'sessionStorage']) {
  const data = new Map();
  Object.defineProperty(window, name, { value: {
    getItem: (k) => (data.has(String(k)) ? data.get(String(k)) : null),
    setItem: (k, v) => { data.set(String(k), String(v)); },
    removeItem: (k) => { data.delete(String(k)); },
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
    get length() { return data.size; },
  } });
}
addEventListener('error', (e) => send('error', e.message));
addEventListener('unhandledrejection', (e) => send('error', String(e.reason)));
</script>`;

export function buildRunnerDoc({ language, code, html = '', runId }) {
  const start = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:sans-serif;background:#fff;color:#111}</style></head><body>${bridge(runId)}`;
  const end = '</body></html>';

  if (language === 'html') return `${start}${code}<script>send('done', '')</script>${end}`;
  if (language === 'css') {
    return `${start}<style>${code.replace(/<\/style/gi, '<\\/style')}</style>${html}<script>send('done', '')</script>${end}`;
  }
  if (language === 'python') {
    return `${start}<script src="${PYODIDE}pyodide.js" onerror="send('error', 'Python could not load. Check your internet.'); send('done', '')"></script>
<script>
(async () => {
  if (!window.loadPyodide) return;
  send('pause', '');
  try {
    const py = await loadPyodide({ indexURL: '${PYODIDE}' });
    py.setStdout({ batched: (t) => send('log', t) });
    py.setStderr({ batched: (t) => send('error', t) });
    py.setStdin({ stdin: () => window.prompt('input(): (Cancel = stop)') }); // Cancel = EOF, loop ruk jata hai
    send('resume', '');
    await py.runPythonAsync(${embed(code)});
  } catch (e) {
    send('error', String(e.message || e).trim().split('\\n').slice(-3).join('\\n'));
  }
  send('done', '');
})();
</script>${end}`;
  }
  // javascript (TypeScript pehle hi JavaScript ban chuka hota hai)
  // new Function mein `export` allowed nahi
  const script = code.replace(/^\s*export\s+(default\s+)?/gm, '');
  return `${start}${html}<script>
try { new Function(${embed(script)})(); } catch (e) { send('error', e.message); }
send('done', '');
</script>${end}`;
}
