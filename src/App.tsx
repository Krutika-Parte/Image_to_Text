import { useState } from 'react';
import { FileText, Sparkles } from 'lucide-react';
import { UploadZone } from './components/UploadZone';
import { ProcessingIndicator } from './components/ProcessingIndicator';
import { ResultViewer } from './components/ResultViewer';
import { performOCR, processPDF, normalizeText, OCRPageResult } from './lib/ocr';

type AppState = 'idle' | 'processing' | 'completed';

function App() {
  const [state, setState] = useState<AppState>('idle');
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [results, setResults] = useState<OCRPageResult[]>([]);
  const [originalFile, setOriginalFile] = useState<File | null>(null);

  const handleFileSelect = async (file: File) => {
    setOriginalFile(file);
    setState('processing');
    setProgress(0);
    setResults([]);

    try {
      if (file.type === 'application/pdf') {
        const pdfResults = await processPDF(file);
        setTotalPages(pdfResults.length);

        const normalizedResults = pdfResults.map((result, idx) => {
          setCurrentPage(idx + 1);
          setProgress(((idx + 1) / pdfResults.length) * 100);

          return {
            ...result,
            text: normalizeText(result.text),
          };
        });

        setResults(normalizedResults);
      } else {
        setTotalPages(1);
        setCurrentPage(1);
        setProgress(50);

        const result = await performOCR(file);
        setProgress(100);

        setResults([
          {
            ...result,
            pageNumber: 1,
            text: normalizeText(result.text),
          },
        ]);
      }

      setState('completed');
    } catch (error) {
      console.error('OCR processing failed:', error);
      alert('Failed to process the file. Please try again.');
      setState('idle');
    }
  };

  const handleReset = () => {
    setState('idle');
    setProgress(0);
    setCurrentPage(0);
    setTotalPages(0);
    setResults([]);
    setOriginalFile(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(124,58,237,0.1),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(6,182,212,0.1),transparent_50%)]" />

      <div className="relative min-h-screen">
        <header className="border-b border-slate-800/50 backdrop-blur-xl bg-slate-900/30">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-cyan-500 rounded-lg blur-lg opacity-50" />
                  <div className="relative bg-gradient-to-br from-violet-600 to-cyan-600 rounded-lg p-2">
                    <FileText className="w-6 h-6 text-white" strokeWidth={2} />
                  </div>
                </div>
                <div>
                  <h1 className="text-2xl font-light text-white tracking-wide">
                    Vision<span className="font-semibold bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">OCR</span>
                  </h1>
                  <p className="text-xs text-slate-400 tracking-wide">Image to Text Converter</p>
                </div>
              </div>

              {state === 'completed' && (
                <button
                  onClick={handleReset}
                  className="px-6 py-2.5 bg-slate-800 border border-slate-600 rounded-xl
                           text-slate-300 text-sm font-medium tracking-wide
                           hover:bg-slate-700 hover:border-cyan-500
                           transition-all duration-300"
                >
                  New Upload
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-12">
          {state === 'idle' && (
            <div className="flex flex-col items-center gap-8">
              <div className="text-center space-y-4 mb-8">
                <div className="flex items-center justify-center gap-2 text-cyan-400">
                  <Sparkles className="w-5 h-5" />
                  <span className="text-sm font-medium tracking-widest uppercase">
                    Advanced OCR Technology
                  </span>
                </div>
                <h2 className="text-4xl md:text-5xl font-light text-white tracking-tight">
                  Transform Images into
                  <br />
                  <span className="font-semibold bg-gradient-to-r from-violet-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
                    Editable Text
                  </span>
                </h2>
                <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
                  Upload any image or PDF document and extract text with high accuracy using
                  state-of-the-art optical character recognition.
                </p>
              </div>

              <UploadZone onFileSelect={handleFileSelect} />

              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
                {[
                  {
                    title: 'High Accuracy',
                    description: 'Advanced OCR engine with confidence scoring',
                  },
                  {
                    title: 'Multiple Formats',
                    description: 'Export as TXT, Markdown, or JSON',
                  },
                  {
                    title: 'Visual Analysis',
                    description: 'See bounding boxes and confidence heatmaps',
                  },
                ].map((feature, idx) => (
                  <div
                    key={idx}
                    className="relative overflow-hidden rounded-2xl backdrop-blur-xl bg-slate-900/40 border border-slate-700/50 p-6"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />
                    <div className="relative">
                      <h3 className="text-white font-medium mb-2">{feature.title}</h3>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state === 'processing' && (
            <div className="flex items-center justify-center min-h-[60vh]">
              <ProcessingIndicator
                progress={progress}
                currentPage={currentPage}
                totalPages={totalPages}
              />
            </div>
          )}

          {state === 'completed' && originalFile && (
            <ResultViewer pages={results} originalFile={originalFile} />
          )}
        </main>

        <footer className="border-t border-slate-800/50 backdrop-blur-xl bg-slate-900/30 mt-20">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <div className="text-center text-slate-500 text-sm">
              <p>Powered by Tesseract.js OCR Engine</p>
              <p className="mt-1">© 2025 VisionOCR. Production-ready OCR solution.</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
