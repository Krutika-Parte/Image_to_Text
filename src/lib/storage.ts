import { OCRPageResult } from './ocr';

export interface StoredDocument {
  id: string;
  filename: string;
  timestamp: number;
  results: OCRPageResult[];
  metadata: {
    fileSize: number;
    fileType: string;
    processingTimeMs?: number;
    avgConfidence: number;
  };
}

const STORAGE_KEY = 'ocr_documents';
const MAX_STORED_DOCUMENTS = 100;
const MAX_STORAGE_SIZE = 50 * 1024 * 1024;

export class DocumentStorage {
  private static calculateSize(data: any): number {
    return new Blob([JSON.stringify(data)]).size;
  }

  static saveDocument(doc: StoredDocument): boolean {
    try {
      const stored = this.getAllDocuments();
      stored.unshift(doc);

      let totalSize = this.calculateSize(stored);
      while (totalSize > MAX_STORAGE_SIZE && stored.length > 1) {
        stored.pop();
        totalSize = this.calculateSize(stored);
      }

      const limited = stored.slice(0, MAX_STORED_DOCUMENTS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(limited));
      return true;
    } catch (error) {
      console.error('Failed to save document:', error);
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        this.clearOldestDocuments(10);
        return false;
      }
      return false;
    }
  }

  static getAllDocuments(): StoredDocument[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to retrieve documents:', error);
      return [];
    }
  }

  static getDocument(id: string): StoredDocument | null {
    const documents = this.getAllDocuments();
    return documents.find(doc => doc.id === id) || null;
  }

  static deleteDocument(id: string): boolean {
    try {
      const documents = this.getAllDocuments();
      const filtered = documents.filter(doc => doc.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      return true;
    } catch (error) {
      console.error('Failed to delete document:', error);
      return false;
    }
  }

  static clearAll(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  static clearOldestDocuments(count: number): void {
    try {
      const documents = this.getAllDocuments();
      const keep = documents.slice(0, Math.max(0, documents.length - count));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(keep));
    } catch (error) {
      console.error('Failed to clear old documents:', error);
    }
  }

  static searchDocuments(query: string): StoredDocument[] {
    const documents = this.getAllDocuments();
    const lowerQuery = query.toLowerCase();

    return documents.filter(doc => {
      const filenameMatch = doc.filename.toLowerCase().includes(lowerQuery);
      const textMatch = doc.results.some(page =>
        page.text.toLowerCase().includes(lowerQuery)
      );
      return filenameMatch || textMatch;
    });
  }

  static getStorageStats(): { used: number; total: number; count: number } {
    const documents = this.getAllDocuments();
    const used = this.calculateSize(documents);

    return {
      used,
      total: MAX_STORAGE_SIZE,
      count: documents.length,
    };
  }

  static exportDocuments(): string {
    const documents = this.getAllDocuments();
    return JSON.stringify(documents, null, 2);
  }

  static importDocuments(jsonString: string): boolean {
    try {
      const documents: StoredDocument[] = JSON.parse(jsonString);

      if (!Array.isArray(documents)) {
        throw new Error('Invalid format: expected array');
      }

      documents.forEach(doc => {
        if (!doc.id || !doc.filename || !doc.results) {
          throw new Error('Invalid document structure');
        }
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
      return true;
    } catch (error) {
      console.error('Failed to import documents:', error);
      return false;
    }
  }
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}
