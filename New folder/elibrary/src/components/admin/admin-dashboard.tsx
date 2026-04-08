"use client";

import { useActionState } from "react";
import Image from "next/image";
import { PencilLine, Trash2, UploadCloud } from "lucide-react";
import { createBook, deleteBook, updateBook } from "@/app/actions/books";
import { type AdminBookActionState, type Book } from "@/lib/types";

type AdminDashboardProps = {
  books: (Book & { cover_url: string | null })[];
};

const defaultState: AdminBookActionState = {};

export function AdminDashboard({ books }: AdminDashboardProps) {
  const [createState, createAction, createPending] = useActionState(
    createBook,
    defaultState,
  );

  return (
    <div className="space-y-8">
      <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-500">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-amber-600 dark:text-amber-300">
              Create book
            </p>
            <h2 className="mt-1 text-2xl font-semibold">Upload a new title</h2>
          </div>
        </div>

        <BookForm action={createAction} pending={createPending} submitLabel="Create book" />

        {createState.error ? <Message tone="error">{createState.error}</Message> : null}
        {createState.success ? <Message tone="success">{createState.success}</Message> : null}
      </section>

      <section className="space-y-5">
        <div>
          <p className="text-sm uppercase tracking-[0.24em] text-teal-600 dark:text-teal-300">
            Catalog manager
          </p>
          <h2 className="mt-2 text-3xl font-semibold">Edit existing books</h2>
        </div>

        <div className="grid gap-5">
          {books.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-slate-300/70 px-6 py-10 text-center text-slate-500 dark:border-white/15 dark:text-slate-300">
              No books yet. Use the upload form above to publish the first title.
            </div>
          ) : (
            books.map((book) => <EditableBookCard key={book.id} book={book} />)
          )}
        </div>
      </section>
    </div>
  );
}

function EditableBookCard({ book }: { book: Book & { cover_url: string | null } }) {
  const [updateState, updateAction, updatePending] = useActionState(
    updateBook,
    defaultState,
  );

  return (
    <article className="grid gap-6 rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.55)] backdrop-blur dark:border-white/10 dark:bg-white/8 lg:grid-cols-[240px_1fr]">
      <div className="relative h-72 overflow-hidden rounded-[1.5rem] bg-slate-200 dark:bg-slate-900">
        {book.cover_url ? (
          <Image src={book.cover_url} alt={book.title} fill className="object-cover" />
        ) : null}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-500">
            <PencilLine className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-teal-600 dark:text-teal-300">
              Edit book
            </p>
            <h3 className="mt-1 text-2xl font-semibold">{book.title}</h3>
          </div>
        </div>

        <BookForm
          action={updateAction}
          pending={updatePending}
          submitLabel="Save changes"
          book={book}
        />

        {updateState.error ? <Message tone="error">{updateState.error}</Message> : null}
        {updateState.success ? <Message tone="success">{updateState.success}</Message> : null}

        <form action={deleteBook}>
          <input type="hidden" name="bookId" value={book.id} />
          <button className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:-translate-y-0.5 dark:text-rose-300">
            <Trash2 className="h-4 w-4" />
            Delete book
          </button>
        </form>
      </div>
    </article>
  );
}

type BookFormProps = {
  action: (payload: FormData) => void;
  pending: boolean;
  submitLabel: string;
  book?: Book;
};

function BookForm({ action, pending, submitLabel, book }: BookFormProps) {
  return (
    <form action={action} className="mt-6 grid gap-4">
      {book ? <input type="hidden" name="bookId" value={book.id} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title" name="title" defaultValue={book?.title} />
        <Field label="Author" name="author" defaultValue={book?.author} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Category" name="category" defaultValue={book?.category} />
        <label className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-sm dark:border-white/10 dark:bg-slate-950/40">
          <input
            type="checkbox"
            name="isPublished"
            defaultChecked={book?.is_published ?? true}
            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          Published and visible to readers
        </label>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Description
        </span>
        <textarea
          name="description"
          required
          defaultValue={book?.description}
          rows={5}
          className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-white/10 dark:bg-slate-950/40 dark:text-white"
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <FileField
          label={book ? "Replace cover (optional)" : "Cover image"}
          name="cover"
          accept="image/png,image/jpeg,image/webp"
        />
        <FileField
          label={book ? "Replace PDF (optional)" : "Book PDF"}
          name="pdf"
          accept="application/pdf"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-white dark:text-slate-950"
      >
        {pending ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input
        name={name}
        required
        defaultValue={defaultValue}
        className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-white/10 dark:bg-slate-950/40 dark:text-white"
      />
    </label>
  );
}

function FileField({
  label,
  name,
  accept,
}: {
  label: string;
  name: string;
  accept: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input
        type="file"
        name={name}
        accept={accept}
        className="block w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-slate-950 file:px-4 file:py-2 file:font-semibold file:text-white dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-200 dark:file:bg-white dark:file:text-slate-950"
      />
    </label>
  );
}

function Message({
  tone,
  children,
}: {
  tone: "success" | "error";
  children: React.ReactNode;
}) {
  return (
    <p
      className={`rounded-2xl px-4 py-3 text-sm ${
        tone === "success"
          ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
          : "border border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-200"
      }`}
    >
      {children}
    </p>
  );
}
