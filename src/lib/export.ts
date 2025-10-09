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

export function exportAsCSV(pages: OCRPageResult[]): string {
  let csv = 'Page,Line,Text,Confidence,X,Y,Width,Height\n';

  pages.forEach(page => {
    page.lines.forEach((line, idx) => {
      const text = `"${line.text.replace(/"/g, '""')}"`;
      csv += `${page.pageNumber},${idx + 1},${text},${line.confidence.toFixed(2)},${line.bbox.x},${line.bbox.y},${line.bbox.w},${line.bbox.h}\n`;
    });
  });

  return csv;
}

export function exportAsHTML(pages: OCRPageResult[]): string {
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OCR Results</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #f5f5f5;
      color: #333;
    }
    .page {
      background: white;
      padding: 30px;
      margin-bottom: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 2px solid #e0e0e0;
    }
    .page-number {
      font-size: 24px;
      font-weight: bold;
      color: #2563eb;
    }
    .confidence {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
    }
    .confidence.high { background: #dcfce7; color: #16a34a; }
    .confidence.medium { background: #fef3c7; color: #ca8a04; }
    .confidence.low { background: #fee2e2; color: #dc2626; }
    .content {
      line-height: 1.8;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <h1>OCR Recognition Results</h1>
  <p style="color: #666; margin-bottom: 30px;">Generated on ${new Date().toLocaleString()}</p>
`;

  pages.forEach(page => {
    const confClass = page.confidence > 85 ? 'high' : page.confidence > 70 ? 'medium' : 'low';
    html += `
  <div class="page">
    <div class="page-header">
      <span class="page-number">Page ${page.pageNumber}</span>
      <span class="confidence ${confClass}">${page.confidence.toFixed(1)}% confidence</span>
    </div>
    <div class="content">${page.text}</div>
  </div>`;
  });

  html += `
</body>
</html>`;

  return html;
}

export function exportAsXML(pages: OCRPageResult[]): string {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<ocrResults timestamp="' + new Date().toISOString() + '">\n';

  pages.forEach(page => {
    xml += `  <page number="${page.pageNumber}" confidence="${page.confidence.toFixed(2)}">\n`;
    xml += `    <text><![CDATA[${page.text}]]></text>\n`;
    xml += '    <lines>\n';

    page.lines.forEach((line, idx) => {
      xml += `      <line index="${idx + 1}" confidence="${line.confidence.toFixed(2)}">\n`;
      xml += `        <text><![CDATA[${line.text}]]></text>\n`;
      xml += `        <bbox x="${line.bbox.x}" y="${line.bbox.y}" width="${line.bbox.w}" height="${line.bbox.h}" />\n`;
      xml += '      </line>\n';
    });

    xml += '    </lines>\n';
    xml += '  </page>\n';
  });

  xml += '</ocrResults>';
  return xml;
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

export function copyToClipboard(content: string): Promise<void> {
  return navigator.clipboard.writeText(content);
}
