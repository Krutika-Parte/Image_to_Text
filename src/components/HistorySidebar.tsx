import { History, Clock, FileText, Trash2, Search, X } from 'lucide-react';
import { useState, useEffect } from 'react';

export interface DocumentHistory {
  id: string;
  filename: string;
  timestamp: number;
  pageCount: number;
  avgConfidence: number;
  previewText: string;
  fileSize: number;
}

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
}

export function HistorySidebar({ isOpen, onClose, onSelect }: HistorySidebarProps) {
  const [documents, setDocuments] = useState<DocumentHistory[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    try {
      const stored = localStorage.getItem('ocr_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        setDocuments(parsed);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const deleteDocument = (id: string) => {
    const updated = documents.filter(doc => doc.id !== id);
    setDocuments(updated);
    localStorage.setItem('ocr_history', JSON.stringify(updated));
  };

  const clearAll = () => {
    if (confirm('Are you sure you want to clear all history?')) {
      setDocuments([]);
      localStorage.removeItem('ocr_history');
    }
  };

  const filteredDocuments = documents.filter(doc =>
    doc.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.previewText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-slate-900 border-l border-slate-700 shadow-2xl flex flex-col">
      <div className="flex items-center justify-between p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-violet-600 to-cyan-600 rounded-lg">
            <History className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">Processing History</h2>
            <p className="text-sm text-slate-400">{documents.length} documents</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 border-b border-slate-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-200 text-sm placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <FileText className="w-16 h-16 text-slate-600 mb-4" />
            <p className="text-slate-400 text-sm">
              {documents.length === 0
                ? 'No documents processed yet'
                : 'No documents match your search'}
            </p>
          </div>
        ) : (
          filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="relative overflow-hidden rounded-xl backdrop-blur-xl bg-slate-800/50 border border-slate-700/50 p-4 hover:border-cyan-500/50 transition-all cursor-pointer group"
              onClick={() => onSelect(doc.id)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

              <div className="relative space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-white truncate">{doc.filename}</h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>{formatTimestamp(doc.timestamp)}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteDocument(doc.id);
                    }}
                    className="p-1.5 bg-slate-700/50 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2">{doc.previewText}</p>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">{doc.pageCount} page{doc.pageCount !== 1 ? 's' : ''}</span>
                    <span className="text-slate-500">{formatFileSize(doc.fileSize)}</span>
                  </div>
                  <div
                    className={`px-2 py-1 rounded ${
                      doc.avgConfidence > 85
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}
                  >
                    {doc.avgConfidence.toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {documents.length > 0 && (
        <div className="p-4 border-t border-slate-700">
          <button
            onClick={clearAll}
            className="w-full px-4 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all"
          >
            Clear All History
          </button>
        </div>
      )}
    </div>
  );
}

export function saveToHistory(history: DocumentHistory) {
  try {
    const stored = localStorage.getItem('ocr_history');
    const documents: DocumentHistory[] = stored ? JSON.parse(stored) : [];
    documents.unshift(history);
    const limited = documents.slice(0, 50);
    localStorage.setItem('ocr_history', JSON.stringify(limited));
  } catch (error) {
    console.error('Failed to save history:', error);
  }
}
