import { useState } from 'react';
import PlaygroundBlock from './PlaygroundBlock.jsx';

// Lesson ke code example ke neeche: button dabane par editor khulta hai
export default function TryBlock({ code, language, open: startOpen = false }) {
  const [open, setOpen] = useState(startOpen);
  return open ? (
    <PlaygroundBlock code={code} language={language} persist={false} />
  ) : (
    <button type="button" className="btn btn-outline-success btn-sm mb-3" onClick={() => setOpen(true)}>
      Edit &amp; Run
    </button>
  );
}
