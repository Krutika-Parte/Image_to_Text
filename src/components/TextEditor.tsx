import { useState, useRef, useEffect } from 'react';
import { Undo, Redo, Type, Eye, Save, Search, Replace } from 'lucide-react';

interface TextEditorProps {
  initialText: string;
  onSave?: (text: string) => void;
}

export function TextEditor({ initialText, onSave }: TextEditorProps) {
  const [text, setText] = useState(initialText);
  const [history, setHistory] = useState<string[]>([initialText]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [showDiff, setShowDiff] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setShowSearch(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, text]);

  const handleTextChange = (newText: string) => {
    setText(newText);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newText);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setText(history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setText(history[newIndex]);
    }
  };

  const handleSave = () => {
    onSave?.(text);
  };

  const handleReplace = () => {
    if (searchTerm) {
      const replaced = text.split(searchTerm).join(replaceTerm);
      handleTextChange(replaced);
    }
  };

  const getDiff = () => {
    const originalLines = initialText.split('\n');
    const currentLines = text.split('\n');
    const maxLength = Math.max(originalLines.length, currentLines.length);
    const diff: Array<{ original: string; current: string; changed: boolean }> = [];

    for (let i = 0; i < maxLength; i++) {
      const original = originalLines[i] || '';
      const current = currentLines[i] || '';
      diff.push({
        original,
        current,
        changed: original !== current,
      });
    }

    return diff;
  };


  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
        <div className="flex items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={historyIndex === 0}
            className="p-2 bg-slate-700 rounded-lg text-slate-300 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            title="Undo (Ctrl+Z)"
          >
            <Undo className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex === history.length - 1}
            className="p-2 bg-slate-700 rounded-lg text-slate-300 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            title="Redo (Ctrl+Y)"
          >
            <Redo className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-slate-600" />
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-2 rounded-lg text-slate-300 transition-all ${
              showSearch ? 'bg-cyan-600' : 'bg-slate-700 hover:bg-slate-600'
            }`}
            title="Find & Replace (Ctrl+F)"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowDiff(!showDiff)}
            className={`p-2 rounded-lg text-slate-300 transition-all ${
              showDiff ? 'bg-cyan-600' : 'bg-slate-700 hover:bg-slate-600'
            }`}
            title="Show Diff View"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-lg text-white text-sm font-medium hover:shadow-lg transition-all"
          title="Save (Ctrl+S)"
        >
          <Save className="w-4 h-4" />
          Save
        </button>
      </div>

      {showSearch && (
        <div className="mb-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
            />
            <input
              type="text"
              placeholder="Replace with..."
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
            />
            <button
              onClick={handleReplace}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 rounded-lg text-white text-sm font-medium hover:bg-cyan-500 transition-all"
            >
              <Replace className="w-4 h-4" />
              Replace All
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 relative overflow-hidden rounded-xl border border-slate-700/50 bg-slate-800/50">
        {showDiff ? (
          <div className="h-full overflow-y-auto p-4 space-y-1">
            {getDiff().map((line, i) => (
              <div
                key={i}
                className={`grid grid-cols-2 gap-2 p-2 rounded text-sm font-mono ${
                  line.changed ? 'bg-amber-500/10' : ''
                }`}
              >
                <div className="text-red-400 line-through">{line.original || '—'}</div>
                <div className="text-green-400">{line.current || '—'}</div>
              </div>
            ))}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            className="w-full h-full p-4 bg-transparent text-slate-200 text-sm leading-relaxed font-mono resize-none focus:outline-none"
            spellCheck={true}
            placeholder="Start editing..."
          />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <div className="flex gap-4">
          <span>Characters: {text.length}</span>
          <span>Words: {text.trim().split(/\s+/).filter(Boolean).length}</span>
          <span>Lines: {text.split('\n').length}</span>
        </div>
        <div className="flex items-center gap-2">
          <Type className="w-3 h-3" />
          <span>Changes: {historyIndex} edits</span>
        </div>
      </div>
    </div>
  );
}
