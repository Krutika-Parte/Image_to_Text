import Tesseract, { createWorker } from 'tesseract.js';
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
}

export interface OCRPageResult extends OCRResult {
  pageNumber: number;
}

let worker: Tesseract.Worker | null = null;

export async function initializeOCR() {
  if (!worker) {
    worker = await createWorker('eng');
  }
  return worker;
}

export async function performOCR(imageData: string | File): Promise<OCRResult> {
  await initializeOCR();
  if (!worker) throw new Error('OCR worker not initialized');

  const result = await worker.recognize(imageData);

  const lines: OCRLine[] = result.data.lines.map(line => ({
    text: line.text,
    confidence: line.confidence,
    bbox: {
      x: line.bbox.x0,
      y: line.bbox.y0,
      w: line.bbox.x1 - line.bbox.x0,
      h: line.bbox.y1 - line.bbox.y0,
    },
  }));

  return {
    text: result.data.text,
    confidence: result.data.confidence,
    lines,
  };
}

export async function processPDF(file: File): Promise<OCRPageResult[]> {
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

    await page.render({ canvasContext: context, viewport }).promise;

    const imageData = canvas.toDataURL('image/png');
    const ocrResult = await performOCR(imageData);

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

  normalized = normalized.replace(/([.!?])\s*([a-z])/g, (match, punct, letter) =>
    `${punct} ${letter.toUpperCase()}`
  );

  if (normalized.length > 0) {
    normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  normalized = normalized.replace(/\s+([.,!?;:])/g, '$1');

  return normalized;
}

export async function cleanupOCR() {
  if (worker) {
    await worker.terminate();
    worker = null;
  }
}
