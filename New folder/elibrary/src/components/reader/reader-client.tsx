"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useCallback } from "react";
import dynamic from "next/dynamic";
import {
  BookmarkPlus,
  Bot,
  CheckCircle2,
  LoaderCircle,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { FavoriteButton } from "@/components/library/favorite-button";
import { type Bookmark } from "@/lib/types";

const PdfDocumentViewer = dynamic(
  () =>
    import("@/components/reader/pdf-document-viewer").then(
      (module) => module.PdfDocumentViewer,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center text-slate-500 dark:text-slate-300">
        <LoaderCircle className="h-6 w-6 animate-spin" />
      </div>
    ),
  },
);

type ReaderClientProps = {
  bookId: string;
  title: string;
  author: string;
  category: string;
  description: string;
  signedPdfUrl: string;
  initialSummary: string | null;
  initialFavorite: boolean;
  initialProgress: {
    scrollTop: number;
    scrollProgress: number;
    currentPage: number;
  } | null;
  initialBookmarks: Bookmark[];
  pageCount?: number | null;
};

export function ReaderClient({
  bookId,
  title,
  author,
  category,
  description,
  signedPdfUrl,
  initialSummary,
  initialFavorite,
  initialProgress,
  initialBookmarks,
  pageCount,
}: ReaderClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTickRef = useRef(0);
  const [numPages, setNumPages] = useState<number>(pageCount ?? 0);
  const [pageWidth, setPageWidth] = useState(780);
  const [currentPage, setCurrentPage] = useState(initialProgress?.currentPage ?? 1);
  const [scrollProgress, setScrollProgress] = useState(
    initialProgress?.scrollProgress ?? 0,
  );
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [bookmarkLabel, setBookmarkLabel] = useState("");
  const [summary, setSummary] = useState(initialSummary);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAiPending, startAiTransition] = useTransition();
  const [isBookmarkPending, startBookmarkTransition] = useTransition();
  const [isProgressPending, startProgressTransition] = useTransition();

  const effectivePageCount = useMemo(
    () => (numPages > 0 ? numPages : pageCount ?? 1),
    [numPages, pageCount],
  );

  const persistProgress = useCallback(
    async (extra?: { isCompleted?: boolean; readingTimeSecondsDelta?: number }) => {
      const container = containerRef.current;

      if (!container) {
        return;
      }

      const maxScrollTop = Math.max(1, container.scrollHeight - container.clientHeight);
      const nextScrollTop = Math.max(0, container.scrollTop);
      const nextScrollProgress = (nextScrollTop / maxScrollTop) * 100;
      const nextCurrentPage = Math.min(
        effectivePageCount,
        Math.max(1, Math.round((nextScrollProgress / 100) * effectivePageCount + 1)),
      );

      setScrollProgress(nextScrollProgress);
      setCurrentPage(nextCurrentPage);

      await fetch(`/api/books/${bookId}/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          scrollTop: nextScrollTop,
          scrollProgress: nextScrollProgress,
          currentPage: nextCurrentPage,
          readingTimeSecondsDelta: extra?.readingTimeSecondsDelta ?? 0,
          isCompleted: extra?.isCompleted,
        }),
      });
    },
    [bookId, effectivePageCount],
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const targetScroll = initialProgress?.scrollTop ?? 0;

    const frame = window.requestAnimationFrame(() => {
      container.scrollTo({
        top: targetScroll,
        behavior: "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [initialProgress?.scrollTop, signedPdfUrl]);

  useEffect(() => {
    lastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      const now = Date.now();
      const deltaSeconds = Math.max(0, Math.round((now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      startProgressTransition(() => {
        void persistProgress({ readingTimeSecondsDelta: deltaSeconds });
      });
    }, 15000);

    return () => window.clearInterval(interval);
  }, [persistProgress]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setPageWidth(Math.max(260, Math.floor(entry.contentRect.width - 32)));
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  const handleScroll = () => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const maxScrollTop = Math.max(1, container.scrollHeight - container.clientHeight);
    const nextScrollProgress = (container.scrollTop / maxScrollTop) * 100;
    setScrollProgress(nextScrollProgress);
    setCurrentPage(
      Math.min(
        effectivePageCount,
        Math.max(1, Math.round((nextScrollProgress / 100) * effectivePageCount + 1)),
      ),
    );
  };

  const createBookmark = () => {
    const container = containerRef.current;

    if (!container || !bookmarkLabel.trim()) {
      return;
    }

    startBookmarkTransition(async () => {
      const response = await fetch(`/api/books/${bookId}/bookmarks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          label: bookmarkLabel,
          scrollTop: container.scrollTop,
          scrollProgress,
          currentPage,
        }),
      });

      const payload = (await response.json()) as { error?: string; bookmark?: Bookmark };

      if (!response.ok || !payload.bookmark) {
        setError(payload.error ?? "Unable to save bookmark.");
        return;
      }

      const bookmark = payload.bookmark;
      setBookmarks((current) => [bookmark, ...current]);
      setBookmarkLabel("");
      setError(null);
    });
  };

  const removeBookmark = (bookmarkId: string) => {
    startBookmarkTransition(async () => {
      const response = await fetch(
        `/api/books/${bookId}/bookmarks?bookmarkId=${bookmarkId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        setError("Unable to remove bookmark.");
        return;
      }

      setBookmarks((current) =>
        current.filter((bookmark) => bookmark.id !== bookmarkId),
      );
    });
  };

  const generateSummary = () => {
    startAiTransition(async () => {
      setError(null);
      const response = await fetch(`/api/books/${bookId}/ai/summary`, {
        method: "POST",
      });
      const payload = (await response.json()) as { error?: string; summary?: string };

      if (!response.ok || !payload.summary) {
        setError(payload.error ?? "Unable to generate summary.");
        return;
      }

      setSummary(payload.summary);
    });
  };

  const askQuestion = () => {
    if (!question.trim()) {
      return;
    }

    startAiTransition(async () => {
      setError(null);
      const response = await fetch(`/api/books/${bookId}/ai/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });
      const payload = (await response.json()) as { error?: string; answer?: string };

      if (!response.ok || !payload.answer) {
        setError(payload.error ?? "Unable to answer question.");
        return;
      }

      setAnswer(payload.answer);
    });
  };

  const markCompleted = () => {
    startProgressTransition(() => {
      void persistProgress({ isCompleted: true, readingTimeSecondsDelta: 0 });
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_380px]">
      <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-4 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 px-3 pb-4 dark:border-white/10">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-teal-600 dark:text-teal-300">
              {category}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{author}</p>
          </div>

          <div className="flex items-center gap-3">
            <FavoriteButton bookId={bookId} initialFavorite={initialFavorite} />
            <button
              type="button"
              onClick={markCompleted}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-600 transition hover:-translate-y-0.5 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark completed
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-4 text-sm text-slate-500 dark:text-slate-300">
          <p>
            Page {currentPage} of {effectivePageCount}
          </p>
          <p>{Math.round(scrollProgress)}% read</p>
        </div>

        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-[72vh] overflow-y-auto rounded-[1.5rem] bg-slate-100 p-4 dark:bg-slate-950"
        >
          <PdfDocumentViewer
            signedPdfUrl={signedPdfUrl}
            effectivePageCount={effectivePageCount}
            pageWidth={pageWidth}
            onLoadSuccess={({ numPages: loadedPages }) => setNumPages(loadedPages)}
          />
        </div>
      </section>

      <aside className="space-y-5">
        <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
          <p className="text-sm uppercase tracking-[0.24em] text-amber-600 dark:text-amber-300">
            Bookmarks
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Save exact reading positions and jump back to them instantly.
          </p>

          <div className="mt-5 flex gap-3">
            <input
              value={bookmarkLabel}
              onChange={(event) => setBookmarkLabel(event.target.value)}
              placeholder="Bookmark label"
              className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-950 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-white/10 dark:bg-slate-950/40 dark:text-white"
            />
            <button
              type="button"
              onClick={createBookmark}
              disabled={isBookmarkPending}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white dark:bg-white dark:text-slate-950"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {bookmarks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300/70 px-4 py-6 text-sm text-slate-500 dark:border-white/15 dark:text-slate-300">
                No bookmarks yet.
              </div>
            ) : (
              bookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 dark:border-white/10 dark:bg-white/6"
                >
                  <button
                    type="button"
                    onClick={() =>
                      containerRef.current?.scrollTo({
                        top: bookmark.scroll_top,
                        behavior: "smooth",
                      })
                    }
                    className="text-left"
                  >
                    <p className="font-semibold">{bookmark.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">
                      Page {bookmark.current_page} • {Math.round(bookmark.scroll_progress)}%
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBookmark(bookmark.id)}
                    className="rounded-full p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-500">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-amber-600 dark:text-amber-300">
                AI summary
              </p>
              <h3 className="mt-1 text-xl font-semibold">Understand the book faster</h3>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {summary ?? description}
          </p>

          <button
            type="button"
            onClick={generateSummary}
            disabled={isAiPending}
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-600 transition hover:-translate-y-0.5 disabled:opacity-70 dark:text-amber-300"
          >
            {isAiPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
            {summary ? "Refresh summary" : "Generate summary"}
          </button>
        </section>

        <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-500">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-teal-600 dark:text-teal-300">
                Ask this book
              </p>
              <h3 className="mt-1 text-xl font-semibold">Contextual Q&A</h3>
            </div>
          </div>

          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={4}
            placeholder="What should I ask about this book?"
            className="mt-5 w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-950 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-white/10 dark:bg-slate-950/40 dark:text-white"
          />

          <button
            type="button"
            onClick={askQuestion}
            disabled={isAiPending}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-950"
          >
            {isAiPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <MessageSquareText className="h-4 w-4" />}
            Ask AI
          </button>

          {answer ? (
            <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-4 text-sm leading-6 text-slate-700 dark:border-white/10 dark:bg-white/6 dark:text-slate-200">
              {answer}
            </div>
          ) : null}

          {error ? (
            <div className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {error}
            </div>
          ) : null}

          {isProgressPending ? (
            <p className="mt-4 text-xs uppercase tracking-[0.18em] text-slate-400">
              Reader progress syncing...
            </p>
          ) : null}
        </section>
      </aside>
    </div>
  );
}
