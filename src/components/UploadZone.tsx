import { Upload, Camera } from 'lucide-react';
import { useState, useRef } from 'react';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export function UploadZone({ onFileSelect, disabled }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (file && isValidFile(file)) {
      onFileSelect(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && isValidFile(file)) {
      onFileSelect(file);
    }
  };

  const isValidFile = (file: File): boolean => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/tiff', 'application/pdf'];
    return validTypes.includes(file.type);
  };

  return (
    <div className="w-full max-w-3xl">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative overflow-hidden rounded-3xl border-2 border-dashed
          transition-all duration-300 backdrop-blur-xl
          ${isDragging
            ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_40px_rgba(6,182,212,0.3)]'
            : 'border-slate-600/50 bg-slate-900/40 hover:border-slate-500 hover:bg-slate-900/60'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-cyan-500/5" />

        <div className="relative p-12 flex flex-col items-center justify-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-cyan-500 rounded-full blur-2xl opacity-20 animate-pulse" />
            <div className="relative bg-slate-800/80 rounded-full p-6 backdrop-blur-sm">
              <Upload className="w-12 h-12 text-cyan-400" strokeWidth={1.5} />
            </div>
          </div>

          <div className="text-center space-y-2">
            <h3 className="text-2xl font-light text-white tracking-wide">
              Drop your image or PDF here
            </h3>
            <p className="text-slate-400 text-sm">
              Supports PNG, JPG, TIFF, and multipage PDF files
            </p>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                !disabled && fileInputRef.current?.click();
              }}
              disabled={disabled}
              className="px-6 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl
                       text-white font-medium text-sm tracking-wide
                       hover:shadow-[0_0_30px_rgba(124,58,237,0.4)]
                       transition-all duration-300 disabled:opacity-50"
            >
              Browse Files
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                !disabled && cameraInputRef.current?.click();
              }}
              disabled={disabled}
              className="px-6 py-3 bg-slate-800/80 border border-slate-600 rounded-xl
                       text-slate-300 font-medium text-sm tracking-wide
                       hover:bg-slate-700/80 hover:border-cyan-500
                       transition-all duration-300 disabled:opacity-50
                       flex items-center gap-2"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/tiff,application/pdf"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
}
