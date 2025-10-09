import { Upload, X, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useState, useRef } from 'react';
import { OCRConfig, ProcessingProgress, processBatch } from '../lib/ocr';

interface FileStatus {
  file: File;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: ProcessingProgress | null;
  error?: string;
}

interface BatchUploadProps {
  isOpen: boolean;
  onClose: () => void;
  config: OCRConfig;
  onComplete: (results: Map<string, any[]>) => void;
}

export function BatchUpload({ isOpen, onClose, config, onComplete }: BatchUploadProps) {
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overallProgress, setOverallProgress] = useState({ completed: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: FileStatus[] = Array.from(selectedFiles).map(file => ({
      file,
      status: 'pending',
      progress: null,
    }));

    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleStartProcessing = async () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setOverallProgress({ completed: 0, total: files.length });

    try {
      const results = await processBatch(
        files.map(f => f.file),
        config,
        (fileIndex, _fileName, progress) => {
          setFiles(prev =>
            prev.map((f, i) =>
              i === fileIndex
                ? {
                    ...f,
                    status: progress.status === 'error' ? 'error' : 'processing',
                    progress,
                    error: progress.status === 'error' ? progress.message : undefined,
                  }
                : f
            )
          );
        },
        (completed, total) => {
          setOverallProgress({ completed, total });
          setFiles(prev =>
            prev.map((f, i) =>
              i < completed && f.status === 'processing'
                ? { ...f, status: 'completed', progress: null }
                : f
            )
          );
        }
      );

      onComplete(results);
      setIsProcessing(false);
    } catch (error) {
      console.error('Batch processing failed:', error);
      setIsProcessing(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-violet-600 to-cyan-600 rounded-lg">
              <Upload className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Batch Processing</h2>
              <p className="text-sm text-slate-400">Process multiple files at once</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-all disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {files.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-600 rounded-xl p-12 text-center cursor-pointer hover:border-cyan-500 hover:bg-slate-800/30 transition-all"
            >
              <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <p className="text-slate-300 font-medium mb-2">Add files to process</p>
              <p className="text-slate-500 text-sm">Click to browse or drag files here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {files.map((fileStatus, index) => (
                <div
                  key={index}
                  className="relative overflow-hidden rounded-xl bg-slate-800/50 border border-slate-700/50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {fileStatus.status === 'pending' && (
                        <FileText className="w-5 h-5 text-slate-400" />
                      )}
                      {fileStatus.status === 'processing' && (
                        <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                      )}
                      {fileStatus.status === 'completed' && (
                        <CheckCircle className="w-5 h-5 text-green-400" />
                      )}
                      {fileStatus.status === 'error' && (
                        <AlertCircle className="w-5 h-5 text-red-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {fileStatus.file.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatFileSize(fileStatus.file.size)}
                          </p>
                        </div>
                        {!isProcessing && fileStatus.status === 'pending' && (
                          <button
                            onClick={() => removeFile(index)}
                            className="p-1 hover:bg-slate-700 rounded transition-all"
                          >
                            <X className="w-4 h-4 text-slate-400" />
                          </button>
                        )}
                      </div>

                      {fileStatus.progress && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">{fileStatus.progress.message}</span>
                            <span className="text-slate-500">{fileStatus.progress.progress.toFixed(0)}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-all duration-300"
                              style={{ width: `${fileStatus.progress.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {fileStatus.error && (
                        <p className="text-xs text-red-400 mt-1">{fileStatus.error}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-6 border-t border-slate-700">
          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="px-4 py-2 bg-slate-800 border border-slate-600 rounded-xl text-slate-300 text-sm font-medium hover:bg-slate-700 transition-all disabled:opacity-50"
            >
              Add More Files
            </button>
            {isProcessing && (
              <div className="text-sm text-slate-400">
                {overallProgress.completed} / {overallProgress.total} completed
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={isProcessing}
              className="px-6 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-slate-300 text-sm font-medium hover:bg-slate-700 transition-all disabled:opacity-50"
            >
              {isProcessing ? 'Processing...' : 'Cancel'}
            </button>
            <button
              onClick={handleStartProcessing}
              disabled={files.length === 0 || isProcessing}
              className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl text-white text-sm font-medium hover:shadow-lg transition-all disabled:opacity-50"
            >
              {isProcessing ? 'Processing...' : `Process ${files.length} File${files.length !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/jpg,image/tiff,application/pdf"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />
    </div>
  );
}
