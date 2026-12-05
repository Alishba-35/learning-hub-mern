import { useCallback, useEffect, useRef, useState } from 'react';
import { useLesson } from '../../context/lessonContext.js';
import { clearLocalDraft, readLocalDraft, writeLocalDraft } from '../../services/draftStore.js';
import { buildRunnerDoc, sampleHtml, usesDom } from '../../services/runner.js';

const TIMEOUT_MS = 5000;

const STATUS_TEXT = {
  saving: 'Saving...',
  saved: 'Saved',
  offline: 'Offline: saved on this device',
  restored: 'Your draft was restored',
};

// Server aur is device ki copy mein se jo nayi ho wohi wapas aati hai
function findDraft(lesson, index) {
  const server = lesson.drafts[`${lesson.topic}__${index}`];
  const local = readLocalDraft(lesson.userId, lesson.slug, lesson.topic, index);
  if (!server && !local) return null;
  const serverTime = server ? Date.parse(server.updatedAt) || 0 : -1;
  const localTime = local ? local.savedAt : -1;
  return localTime > serverTime ? { code: local.code, fromLocal: true } : { code: server.code, fromLocal: false };
}

// User ka code ek sandboxed iframe mein chalta hai: wo is app ke cookies, tokens ya page tak pahunch hi nahi sakta.
// persist = false: "Edit & Run" wale examples, in ka draft save nahi hota
export default function PlaygroundBlock({ code: original, draftIndex = 0, language = 'javascript', persist = true }) {
  const context = useLesson();
  const lesson = persist ? context : null;
  const markup = language === 'html' || language === 'css';
  const needsHtml = language === 'css' || ((language === 'javascript' || language === 'typescript') && usesDom(original));
  const visible = markup || needsHtml;
  const [html, setHtml] = useState(() => (needsHtml ? sampleHtml(language, original) : ''));
  const [restored] = useState(() => (lesson ? findDraft(lesson, draftIndex) : null));
  const [code, setCode] = useState(restored ? restored.code : original);
  const [status, setStatus] = useState(restored ? 'restored' : '');
  const [lines, setLines] = useState([]);
  const [run, setRun] = useState({ id: 0, running: false });
  const frameRef = useRef(null);
  const runIdRef = useRef(0);

  // Agar is device ki copy server se nayi thi (offline likha tha) to ab server ko bhi bhej do
  useEffect(() => {
    if (lesson && restored?.fromLocal) lesson.saveDraft(lesson.topic, draftIndex, restored.code, setStatus);
    // sirf pehli baar (mount par)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeCode = (value) => {
    setCode(value);
    if (!lesson) return;
    if (value === original) {
      // original jaisa ho gaya: draft ki zaroorat nahi, server se bhi hata do
      clearLocalDraft(lesson.userId, lesson.slug, lesson.topic, draftIndex);
      lesson.saveDraft(lesson.topic, draftIndex, '', setStatus);
    } else {
      writeLocalDraft(lesson.userId, lesson.slug, lesson.topic, draftIndex, value);
      lesson.saveDraft(lesson.topic, draftIndex, value, setStatus);
    }
  };

  const onMessage = useCallback((e) => {
    const d = e.data;
    if (!d || e.source !== frameRef.current?.contentWindow || d.runId !== runIdRef.current) return;
    if (d.type === 'done') setRun((r) => ({ ...r, running: false }));
    else if (d.type === 'pause' || d.type === 'resume') setRun((r) => ({ ...r, paused: d.type === 'pause' }));
    else setLines((l) => [...l, { error: d.type === 'error', text: d.text }]);
  }, []);

  useEffect(() => {
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onMessage]);

  // Agar code kabhi khatam na ho (jaise infinite loop wala async kaam) to 5 second baad rok do
  useEffect(() => {
    if (!run.running || run.paused) return undefined;
    const t = setTimeout(() => {
      setLines((l) => [...l, { error: true, text: 'Execution timed out' }]);
      setRun((r) => ({ ...r, running: false }));
    }, TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [run.running, run.paused, run.id]);

  const execute = async () => {
    runIdRef.current += 1;
    const id = runIdRef.current;
    setLines([]);
    let source = code;
    if (language === 'typescript') {
      try {
        const { transform } = await import('sucrase');
        source = transform(code, { transforms: ['typescript'] }).code;
      } catch (e) {
        setLines([{ error: true, text: e.message }]);
        setRun({ id: 0, running: false });
        return;
      }
    }
    setRun({ id, running: true, doc: buildRunnerDoc({ language, code: source, html, runId: id }) });
  };

  return (
    <div className="playground">
      <textarea
        className="w-100 p-2 text-light rounded"
        rows={8}
        style={{ backgroundColor: '#343a40' }}
        value={code}
        spellCheck={false}
        aria-label="Code editor"
        onChange={(e) => changeCode(e.target.value)}
      />
      {needsHtml && (
        <label className="d-block mt-2">
          HTML used by this example (you can change it too)
          <textarea className="form-control font-monospace" rows={4} value={html} spellCheck={false} onChange={(e) => setHtml(e.target.value)} />
        </label>
      )}
      <div className="d-flex align-items-center flex-wrap gap-2 mt-2">
        <button type="button" className="btn btn-success" onClick={execute} disabled={run.running}>
          {run.running ? 'Running...' : 'Run Code'}
        </button>
        {code !== original && (
          <button type="button" className="btn btn-outline-light btn-sm" onClick={() => changeCode(original)}>
            Reset code
          </button>
        )}
        <span className="draft-status" role="status">
          {STATUS_TEXT[status] || ''}
        </span>
      </div>
      {language === 'python' && run.paused && <p className="small mt-2">Loading Python (first time takes a little longer)...</p>}
      <h3 className="mt-3">Console Output:</h3>
      <div
        className="bg-dark p-3 rounded"
        style={{ height: 150, overflowY: 'auto', color: 'white', whiteSpace: 'pre-wrap' }}
        aria-live="polite"
      >
        {run.id === 0 && 'Your console messages will appear here...'}
        {lines.map((l, i) => (
          <div key={i} style={l.error ? { color: '#f87171' } : undefined}>
            {l.error ? `Error: ${l.text}` : l.text}
          </div>
        ))}
      </div>
      {run.id > 0 && (
        <iframe
          key={run.id}
          ref={frameRef}
          title={visible ? 'live preview' : 'code runner'}
          className={visible ? 'w-100 mt-2 border rounded bg-white' : undefined}
          style={visible ? { height: 240 } : undefined}
          sandbox={visible ? 'allow-scripts allow-modals allow-forms' : 'allow-scripts allow-modals'}
          srcDoc={run.doc}
          hidden={!visible}
        />
      )}
    </div>
  );
}
