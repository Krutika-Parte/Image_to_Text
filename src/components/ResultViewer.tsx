import { Download, Copy, FileText, FileJson, CheckCircle, AlertCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { OCRPageResult } from '../lib/ocr';
import { exportAsText, exportAsMarkdown, exportAsJSON, downloadFile } from '../lib/export';

interface ResultViewerProps {
  pages: OCRPageResult[];
  originalFile: File;
}

export function ResultViewer({ pages, originalFile }: ResultViewerProps) {
  const [selectedPage, setSelectedPage] = useState(0);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [showCopied, setShowCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const currentPage = pages[selectedPage];
  const avgConfidence = pages.reduce((sum, p) => sum + p.confidence, 0) / pages.length;

  useEffect(() => {
    const url = URL.createObjectURL(originalFile);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [originalFile]);

  useEffect(() => {
    if (!canvasRef.current || !imageUrl) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = imageUrl;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      currentPage.lines.forEach(line => {
        ctx.strokeStyle = line.confidence > 80 ? '#06b6d4' : '#f59e0b';
        ctx.lineWidth = 3;
        ctx.strokeRect(line.bbox.x, line.bbox.y, line.bbox.w, line.bbox.h);
      });
    };
  }, [imageUrl, currentPage, selectedPage]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentPage.text);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  const handleExport = (format: 'txt' | 'md' | 'json') => {
    const basename = originalFile.name.replace(/\.[^/.]+$/, '');
    let content: string;
    let filename: string;
    let mimeType: string;

    switch (format) {
      case 'txt':
        content = exportAsText(pages);
        filename = `${basename}_ocr.txt`;
        mimeType = 'text/plain';
        break;
      case 'md':
        content = exportAsMarkdown(pages);
        filename = `${basename}_ocr.md`;
        mimeType = 'text/markdown';
        break;
      case 'json':
        content = exportAsJSON(pages);
        filename = `${basename}_ocr.json`;
        mimeType = 'application/json';
        break;
    }

    downloadFile(content, filename, mimeType);
  };

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl backdrop-blur-xl bg-slate-900/40 border border-slate-700/50">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

            <div className="relative p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-white tracking-wide">Original Image</h3>
                {pages.length > 1 && (
                  <select
                    value={selectedPage}
                    onChange={(e) => setSelectedPage(Number(e.target.value))}
                    className="px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-300 text-sm"
                  >
                    {pages.map((_, idx) => (
                      <option key={idx} value={idx}>
                        Page {idx + 1}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="relative bg-slate-800/50 rounded-xl overflow-hidden">
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto max-h-[600px] object-contain"
                />
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-cyan-500 rounded-sm" />
                  <span className="text-slate-400">High confidence (&gt;80%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-amber-500 rounded-sm" />
                  <span className="text-slate-400">Low confidence (&lt;80%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl backdrop-blur-xl bg-slate-900/40 border border-slate-700/50">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

            <div className="relative p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-medium text-white tracking-wide">Recognized Text</h3>
                  {avgConfidence > 85 ? (
                    <div className="flex items-center gap-1 text-xs text-cyan-400">
                      <CheckCircle className="w-4 h-4" />
                      <span>{avgConfidence.toFixed(1)}%</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-xs text-amber-400">
                      <AlertCircle className="w-4 h-4" />
                      <span>{avgConfidence.toFixed(1)}%</span>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg
                           text-slate-300 text-sm hover:bg-slate-700 hover:border-cyan-500 transition-all"
                >
                  {showCopied ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-800/50 rounded-xl p-6 min-h-[500px] max-h-[600px] overflow-y-auto">
                <pre className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-mono">
                  {currentPage.text}
                </pre>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => handleExport('txt')}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg
                           text-slate-300 text-sm hover:bg-slate-700 hover:border-cyan-500 transition-all"
                >
                  <FileText className="w-4 h-4" />
                  Export TXT
                </button>

                <button
                  onClick={() => handleExport('md')}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg
                           text-slate-300 text-sm hover:bg-slate-700 hover:border-cyan-500 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Export MD
                </button>

                <button
                  onClick={() => handleExport('json')}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg
                           text-slate-300 text-sm hover:bg-slate-700 hover:border-cyan-500 transition-all"
                >
                  <FileJson className="w-4 h-4" />
                  Export JSON
                </button>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl backdrop-blur-xl bg-slate-900/40 border border-slate-700/50 p-4">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

            <div className="relative">
              <h4 className="text-sm font-medium text-slate-300 mb-3">Line Confidence Details</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {currentPage.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 text-xs bg-slate-800/30 rounded-lg p-2"
                  >
                    <span className="text-slate-500 font-mono">L{idx + 1}</span>
                    <div className="flex-1 truncate text-slate-400">{line.text}</div>
                    <div
                      className={`px-2 py-1 rounded ${
                        line.confidence > 80
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {line.confidence.toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
