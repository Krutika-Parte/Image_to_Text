import { useState } from 'react';
import { FileText, Sparkles, Settings, History, Upload as UploadIcon, Layers } from 'lucide-react';
import { UploadZone } from './components/UploadZone';
import { ProcessingIndicator } from './components/ProcessingIndicator';
import { ResultViewer } from './components/ResultViewer';
import { performOCR, processPDF, normalizeText, OCRPageResult, OCRConfig, ProcessingProgress } from './lib/ocr';
import { ConfigPanel } from './components/ConfigPanel';
import { HistorySidebar, saveToHistory, DocumentHistory } from './components/HistorySidebar';
import { BatchUpload } from './components/BatchUpload';

type AppState = 'idle' | 'processing' | 'completed';

function App() {
  const [state, setState] = useState<AppState>('idle');
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [results, setResults] = useState<OCRPageResult[]>([]);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showBatchUpload, setShowBatchUpload] = useState(false);
  const [ocrConfig, setOcrConfig] = useState<OCRConfig>({
    languages: ['eng'],
    psm: 3,
    oem: 1,
    preprocessImage: true,
    deskew: true,
    removeNoise: true,
    enhanceContrast: true,
  });
  const [processingMessage, setProcessingMessage] = useState('Initializing...');
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setOriginalFile(file);
    setState('processing');
    setProgress(0);
    setResults([]);
    setError(null);

    const startTime = Date.now();

    try {
      if (file.type === 'application/pdf') {
        const pdfResults = await processPDF(
          file,
          ocrConfig,
          (currentPg, totalPgs, pageProgress: ProcessingProgress) => {
            setCurrentPage(currentPg);
            setTotalPages(totalPgs);
            setProcessingMessage(`Page ${currentPg}/${totalPgs}: ${pageProgress.message}`);
            const baseProgress = ((currentPg - 1) / totalPgs) * 100;
            const pageProgressPercent = pageProgress.progress / totalPgs;
            setProgress(baseProgress + pageProgressPercent);
          }
        );

        const normalizedResults = pdfResults.map((result) => ({
          ...result,
          text: normalizeText(result.text),
        }));

        setResults(normalizedResults);

        const avgConfidence =
          normalizedResults.reduce((sum, r) => sum + r.confidence, 0) / normalizedResults.length;

        const history: DocumentHistory = {
          id: `${Date.now()}-${file.name}`,
          filename: file.name,
          timestamp: Date.now(),
          pageCount: normalizedResults.length,
          avgConfidence,
          previewText: normalizedResults[0]?.text.slice(0, 150) || '',
          fileSize: file.size,
        };

        saveToHistory(history);
      } else {
        setTotalPages(1);
        setCurrentPage(1);

        const result = await performOCR(file, ocrConfig, (pageProgress: ProcessingProgress) => {
          setProcessingMessage(pageProgress.message);
          setProgress(pageProgress.progress);
        });

        const normalizedResult = {
          ...result,
          pageNumber: 1,
          text: normalizeText(result.text),
        };

        setResults([normalizedResult]);

        const history: DocumentHistory = {
          id: `${Date.now()}-${file.name}`,
          filename: file.name,
          timestamp: Date.now(),
          pageCount: 1,
          avgConfidence: result.confidence,
          previewText: normalizedResult.text.slice(0, 150),
          fileSize: file.size,
        };

        saveToHistory(history);
      }

      const processingTime = ((Date.now() - startTime) / 1000).toFixed(1);
      setProcessingMessage(`Completed in ${processingTime}s`);
      setState('completed');
    } catch (error) {
      console.error('OCR processing failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process the file';
      setError(errorMessage);
      setProcessingMessage('Processing failed');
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

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowConfig(true)}
                  className="p-2.5 bg-slate-800 border border-slate-600 rounded-xl
                           text-slate-300 hover:bg-slate-700 hover:border-cyan-500
                           transition-all duration-300"
                  title="OCR Settings"
                >
                  <Settings className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setShowHistory(true)}
                  className="p-2.5 bg-slate-800 border border-slate-600 rounded-xl
                           text-slate-300 hover:bg-slate-700 hover:border-cyan-500
                           transition-all duration-300"
                  title="Processing History"
                >
                  <History className="w-5 h-5" />
                </button>
                {state === 'idle' && (
                  <button
                    onClick={() => setShowBatchUpload(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl
                             text-white text-sm font-medium hover:shadow-lg transition-all"
                    title="Batch Processing"
                  >
                    <Layers className="w-5 h-5" />
                    Batch Upload
                  </button>
                )}
                {state === 'completed' && (
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-6 py-2.5 bg-slate-800 border border-slate-600 rounded-xl
                             text-slate-300 text-sm font-medium tracking-wide
                             hover:bg-slate-700 hover:border-cyan-500
                             transition-all duration-300"
                  >
                    <UploadIcon className="w-4 h-4" />
                    New Upload
                  </button>
                )}
              </div>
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
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
              <ProcessingIndicator
                progress={progress}
                currentPage={currentPage}
                totalPages={totalPages}
              />
              <div className="text-center">
                <p className="text-sm text-slate-400">{processingMessage}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center">
                <p className="text-red-400 font-medium mb-2">Processing Error</p>
                <p className="text-slate-300 text-sm">{error}</p>
                <button
                  onClick={handleReset}
                  className="mt-4 px-6 py-2 bg-slate-800 border border-slate-600 rounded-xl
                           text-slate-300 text-sm hover:bg-slate-700 transition-all"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {state === 'completed' && originalFile && (
            <ResultViewer pages={results} originalFile={originalFile} />
          )}
        </main>

        <ConfigPanel
          config={ocrConfig}
          onChange={setOcrConfig}
          isOpen={showConfig}
          onClose={() => setShowConfig(false)}
        />

        <HistorySidebar
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          onSelect={(id) => {
            console.log('Selected document:', id);
            setShowHistory(false);
          }}
        />

        <BatchUpload
          isOpen={showBatchUpload}
          onClose={() => setShowBatchUpload(false)}
          config={ocrConfig}
          onComplete={(results) => {
            console.log('Batch processing completed:', results);
            setShowBatchUpload(false);
            alert(`Successfully processed ${results.size} documents!`);
          }}
        />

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
