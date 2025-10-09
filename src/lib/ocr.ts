import { createWorker, Worker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface OCRLine {
  text: string;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
}

export interface OCRResult {
  text: string;
  confidence: number;
  lines: OCRLine[];
  processingTimeMs?: number;
}

export interface OCRPageResult extends OCRResult {
  pageNumber: number;
}

export interface OCRConfig {
  languages: string[];
  psm?: number;
  oem?: number;
  preprocessImage?: boolean;
  deskew?: boolean;
  removeNoise?: boolean;
  enhanceContrast?: boolean;
}

export interface ProcessingProgress {
  status: 'initializing' | 'preprocessing' | 'recognizing' | 'completed' | 'error';
  progress: number;
  message: string;
}

const workers = new Map<string, Worker>();
const DEFAULT_CONFIG: OCRConfig = {
  languages: ['eng'],
  psm: 3,
  oem: 1,
  preprocessImage: true,
  deskew: true,
  removeNoise: true,
  enhanceContrast: true,
};

export async function initializeOCR(config: OCRConfig = DEFAULT_CONFIG) {
  const langKey = config.languages.join('+');

  if (!workers.has(langKey)) {
    const worker = await createWorker(config.languages, config.oem, {
      logger: () => {},
    });

    if (config.psm !== undefined) {
      await worker.setParameters({
        tessedit_pageseg_mode: config.psm as any,
      });
    }

    workers.set(langKey, worker);
  }

  return workers.get(langKey)!;
}

export async function performOCR(
  imageData: string | File,
  config: OCRConfig = DEFAULT_CONFIG,
  onProgress?: (progress: ProcessingProgress) => void
): Promise<OCRResult> {
  const startTime = performance.now();

  try {
    onProgress?.({
      status: 'initializing',
      progress: 0,
      message: 'Initializing OCR engine...',
    });

    const worker = await initializeOCR(config);

    let processedImage: string | File = imageData;

    if (config.preprocessImage && typeof imageData !== 'string') {
      onProgress?.({
        status: 'preprocessing',
        progress: 20,
        message: 'Preprocessing image...',
      });
      processedImage = await preprocessImage(imageData, config);
    }

    onProgress?.({
      status: 'recognizing',
      progress: 50,
      message: 'Recognizing text...',
    });

    const result = await worker.recognize(processedImage);

    const lines: OCRLine[] = (result.data.lines as any[]).map((line: any) => ({
      text: line.text,
      confidence: line.confidence,
      bbox: {
        x: line.bbox.x0,
        y: line.bbox.y0,
        w: line.bbox.x1 - line.bbox.x0,
        h: line.bbox.y1 - line.bbox.y0,
      },
    }));

    const processingTimeMs = performance.now() - startTime;

    onProgress?.({
      status: 'completed',
      progress: 100,
      message: 'Processing completed',
    });

    return {
      text: result.data.text,
      confidence: result.data.confidence,
      lines,
      processingTimeMs,
    };
  } catch (error) {
    onProgress?.({
      status: 'error',
      progress: 0,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    });
    throw error;
  }
}

export async function processPDF(
  file: File,
  config: OCRConfig = DEFAULT_CONFIG,
  onProgress?: (currentPage: number, totalPages: number, pageProgress: ProcessingProgress) => void
): Promise<OCRPageResult[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const results: OCRPageResult[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get canvas context');

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({ canvasContext: context, viewport } as any).promise;

    const imageData = canvas.toDataURL('image/png');

    const ocrResult = await performOCR(
      imageData,
      config,
      (progress) => onProgress?.(pageNum, pdf.numPages, progress)
    );

    results.push({
      ...ocrResult,
      pageNumber: pageNum,
    });
  }

  return results;
}

export function normalizeText(text: string): string {
  let normalized = text.trim();

  normalized = normalized.replace(/\s+/g, ' ');

  normalized = normalized.replace(/([.!?])\s*([a-z])/g, (_match, punct, letter) =>
    `${punct} ${letter.toUpperCase()}`
  );

  if (normalized.length > 0) {
    normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  normalized = normalized.replace(/\s+([.,!?;:])/g, '$1');

  return normalized;
}

async function preprocessImage(file: File, config: OCRConfig): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      if (config.enhanceContrast) {
        enhanceContrast(data);
      }

      if (config.removeNoise) {
        removeNoise(data, canvas.width, canvas.height);
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function enhanceContrast(data: Uint8ClampedArray) {
  const factor = 1.5;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, (data[i] - 128) * factor + 128);
    data[i + 1] = Math.min(255, (data[i + 1] - 128) * factor + 128);
    data[i + 2] = Math.min(255, (data[i + 2] - 128) * factor + 128);
  }
}

function removeNoise(data: Uint8ClampedArray, _width: number, _height: number) {
  const threshold = 128;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const value = gray > threshold ? 255 : 0;
    data[i] = data[i + 1] = data[i + 2] = value;
  }
}

export async function processBatch(
  files: File[],
  config: OCRConfig = DEFAULT_CONFIG,
  onFileProgress?: (fileIndex: number, fileName: string, progress: ProcessingProgress) => void,
  onOverallProgress?: (completed: number, total: number) => void
): Promise<Map<string, OCRPageResult[]>> {
  const results = new Map<string, OCRPageResult[]>();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    try {
      if (file.type === 'application/pdf') {
        const pdfResults = await processPDF(
          file,
          config,
          (page, total, progress) => {
            onFileProgress?.(i, file.name, {
              ...progress,
              message: `Page ${page}/${total}: ${progress.message}`,
            });
          }
        );
        results.set(file.name, pdfResults);
      } else {
        const result = await performOCR(
          file,
          config,
          (progress) => onFileProgress?.(i, file.name, progress)
        );
        results.set(file.name, [{ ...result, pageNumber: 1 }]);
      }

      onOverallProgress?.(i + 1, files.length);
    } catch (error) {
      console.error(`Failed to process ${file.name}:`, error);
      onFileProgress?.(i, file.name, {
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Processing failed',
      });
    }
  }

  return results;
}

export async function cleanupOCR() {
  for (const [, worker] of workers.entries()) {
    await worker.terminate();
  }
  workers.clear();
}

export const SUPPORTED_LANGUAGES = [
  { code: 'eng', name: 'English' },
  { code: 'spa', name: 'Spanish' },
  { code: 'fra', name: 'French' },
  { code: 'deu', name: 'German' },
  { code: 'ita', name: 'Italian' },
  { code: 'por', name: 'Portuguese' },
  { code: 'rus', name: 'Russian' },
  { code: 'jpn', name: 'Japanese' },
  { code: 'chi_sim', name: 'Chinese (Simplified)' },
  { code: 'chi_tra', name: 'Chinese (Traditional)' },
  { code: 'ara', name: 'Arabic' },
  { code: 'hin', name: 'Hindi' },
  { code: 'kor', name: 'Korean' },
];
