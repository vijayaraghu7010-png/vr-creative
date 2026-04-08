"use client";

import { Document, Page, pdfjs } from "react-pdf";
import { LoaderCircle } from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

type PdfDocumentViewerProps = {
  signedPdfUrl: string;
  effectivePageCount: number;
  pageWidth: number;
  onLoadSuccess: (payload: { numPages: number }) => void;
};

export function PdfDocumentViewer({
  signedPdfUrl,
  effectivePageCount,
  pageWidth,
  onLoadSuccess,
}: PdfDocumentViewerProps) {
  return (
    <Document
      file={signedPdfUrl}
      onLoadSuccess={onLoadSuccess}
      loading={
        <div className="flex h-80 items-center justify-center text-slate-500 dark:text-slate-300">
          <LoaderCircle className="h-6 w-6 animate-spin" />
        </div>
      }
    >
      {Array.from(new Array(effectivePageCount), (_, index) => (
        <div key={`page-${index + 1}`} className="mb-4 flex justify-center">
          <Page
            pageNumber={index + 1}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            width={pageWidth}
            className="overflow-hidden rounded-xl shadow-xl"
          />
        </div>
      ))}
    </Document>
  );
}
