import { OCRPageResult } from './ocr';

export function exportAsText(pages: OCRPageResult[]): string {
  return pages
    .map(page => `=== Page ${page.pageNumber} ===\n\n${page.text}`)
    .join('\n\n');
}

export function exportAsMarkdown(pages: OCRPageResult[]): string {
  let markdown = '# OCR Results\n\n';

  pages.forEach(page => {
    markdown += `## Page ${page.pageNumber}\n\n`;
    markdown += `**Confidence:** ${page.confidence.toFixed(2)}%\n\n`;
    markdown += `${page.text}\n\n`;
    markdown += '---\n\n';
  });

  return markdown;
}

export function exportAsJSON(pages: OCRPageResult[]): string {
  return JSON.stringify(
    {
      status: 'completed',
      timestamp: new Date().toISOString(),
      pages: pages.map(page => ({
        pageNumber: page.pageNumber,
        text: page.text,
        confidence: page.confidence,
        lines: page.lines.map(line => ({
          text: line.text,
          confidence: line.confidence,
          bbox: line.bbox,
        })),
      })),
    },
    null,
    2
  );
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
