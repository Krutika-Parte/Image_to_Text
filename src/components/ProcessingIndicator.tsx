import { Loader2, Cpu } from 'lucide-react';

interface ProcessingIndicatorProps {
  progress: number;
  currentPage?: number;
  totalPages?: number;
}

export function ProcessingIndicator({ progress, currentPage, totalPages }: ProcessingIndicatorProps) {
  return (
    <div className="w-full max-w-3xl">
      <div className="relative overflow-hidden rounded-3xl backdrop-blur-xl bg-slate-900/40 border border-slate-700/50">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

        <div className="relative p-12 flex flex-col items-center gap-8">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-cyan-500 rounded-full blur-3xl opacity-30 animate-pulse" />
            <div className="relative bg-slate-800/80 rounded-full p-8 backdrop-blur-sm">
              <Loader2 className="w-16 h-16 text-cyan-400 animate-spin" strokeWidth={1.5} />
            </div>
          </div>

          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-slate-300">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span className="text-sm font-medium tracking-wide">OCR Processing</span>
            </div>
            <h3 className="text-2xl font-light text-white tracking-wide">
              Analyzing your document
            </h3>
            {totalPages && totalPages > 1 && (
              <p className="text-slate-400 text-sm">
                Page {currentPage} of {totalPages}
              </p>
            )}
          </div>

          <div className="w-full max-w-md space-y-2">
            <div className="h-2 bg-slate-800/80 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full transition-all duration-500 ease-out
                           shadow-[0_0_20px_rgba(124,58,237,0.5)]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Processing...</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
