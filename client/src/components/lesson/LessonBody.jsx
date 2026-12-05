import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { sanitizeLessonHtml } from '../../services/sanitize.js';
import { useLesson } from '../../context/lessonContext.js';
import { OPERATOR_DEMOS } from '../../data/operatorDemos.js';
import { languageFor, RUNNABLE, standalone } from '../../services/runner.js';
import DemoBlock from './DemoBlock.jsx';
import PlaygroundBlock from './PlaygroundBlock.jsx';
import TryBlock from './TryBlock.jsx';

// HTML ke andar ke code examples ke neeche "Edit & Run" ki jagah banao
function addTryBlocks(html, slug, widgets) {
  const box = document.createElement('template');
  box.innerHTML = html;
  const root = box.content;
  const place = (block) => {
    const host = document.createElement('div');
    host.setAttribute('data-widget', widgets.length);
    widgets.push({ block, draftIndex: 0 });
    return host;
  };
  // purane "Run demo" cards: bekaar buttons hata kar seedha editor
  if (slug === 'javascript') {
    for (const [id, code] of Object.entries(OPERATOR_DEMOS)) {
      const card = root.querySelector(`#${id}`);
      if (!card?.querySelector('.btn-row')) continue;
      const old = card.querySelectorAll('.code, .btn-row, .out');
      old[0].before(place({ kind: 'try', language: 'javascript', code, open: true }));
      old.forEach((n) => n.remove());
    }
  }
  for (const pre of root.querySelectorAll('pre')) {
    const code = pre.textContent.replace(/^\n+/, '').trimEnd();
    const language = languageFor(slug, code);
    // table ke andar editor ke liye jagah nahi hoti
    if (language && !pre.closest('table')) pre.after(place({ kind: 'try', language, code: language === 'javascript' ? standalone(code) : code }));
  }
  return box.innerHTML;
}

function Widget({ block, draftIndex, slug }) {
  if (block.kind === 'try') return <TryBlock code={block.code} language={block.language} open={block.open} />;
  if (block.kind === 'demo') {
    // jo zaban browser mein chal sakti hai wo editable, baqi (C++, Java...) pehle jaisi
    return RUNNABLE.has(block.language) && languageFor(slug, block.code) ? (
      <PlaygroundBlock code={block.code} language={block.language} persist={false} />
    ) : (
      <DemoBlock code={block.code} output={block.output} />
    );
  }
  return <PlaygroundBlock code={block.code} draftIndex={draftIndex} />;
}

// Lesson ka HTML ek hi tukde mein render hota hai (taake cards/sections ki nesting na tootay).
// Demo aur playground us HTML ke andar khali jagah (placeholder) par React se lagte hain.
export default function LessonBody({ blocks }) {
  const slug = useLesson()?.slug;
  const { html, widgets } = useMemo(() => {
    const widgets = [];
    let raw = '';
    let playgrounds = 0;
    for (const b of blocks) {
      if (b.kind === 'html') raw += b.html;
      else {
        raw += `<div data-widget="${widgets.length}"></div>`;
        // draftIndex: lesson ke kitne-wein playground ka draft hai (server isi se pehchanta hai)
        widgets.push({ block: b, draftIndex: b.kind === 'playground' ? playgrounds++ : 0 });
      }
    }
    return { html: addTryBlocks(sanitizeLessonHtml(raw), slug, widgets), widgets };
  }, [blocks, slug]);

  const [hosts, setHosts] = useState([]);
  // html badalne par naya ref callback chalta hai aur placeholders dobara dhoonde jate hain
  const setRoot = useCallback(
    (node) => setHosts(node ? Array.from(node.querySelectorAll('[data-widget]')) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [html]
  );

  return (
    <>
      <div ref={setRoot} dangerouslySetInnerHTML={{ __html: html }} />
      {hosts.map((host, i) => widgets[i] && createPortal(<Widget {...widgets[i]} slug={slug} />, host, i))}
    </>
  );
}
