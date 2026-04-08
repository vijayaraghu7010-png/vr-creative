"use server";

import { PDFParse } from "pdf-parse";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getAdminBooks } from "@/lib/books";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadBookAsset, removeBookAsset } from "@/lib/storage";
import { type AdminBookActionState, type Book } from "@/lib/types";
import { slugify } from "@/lib/utils";

const BUCKETS = {
  covers: "book-covers" as const,
  pdfs: "book-pdfs" as const,
};

const allowedCoverTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedPdfTypes = new Set(["application/pdf"]);

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getFile(formData: FormData, key: string) {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

function validateBookFields(formData: FormData, requirePdf: boolean) {
  const title = getString(formData, "title");
  const author = getString(formData, "author");
  const category = getString(formData, "category");
  const description = getString(formData, "description");
  const coverFile = getFile(formData, "cover");
  const pdfFile = getFile(formData, "pdf");
  const isPublished = getString(formData, "isPublished") === "on";

  if (!title || !author || !category || !description) {
    throw new Error("Title, author, category, and description are required.");
  }

  if (coverFile && !allowedCoverTypes.has(coverFile.type)) {
    throw new Error("Cover image must be JPG, PNG, or WebP.");
  }

  if (requirePdf && !pdfFile) {
    throw new Error("A PDF file is required.");
  }

  if (pdfFile && !allowedPdfTypes.has(pdfFile.type)) {
    throw new Error("Content file must be a PDF.");
  }

  return {
    title,
    author,
    category,
    description,
    coverFile,
    pdfFile,
    isPublished,
  };
}

async function parsePdfFile(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const parser = new PDFParse({ data: Buffer.from(arrayBuffer) });
  const parsed = await parser.getText();
  await parser.destroy();

  return {
    pageCount: parsed.total ?? null,
    contentText: parsed.text?.trim() || null,
  };
}

function invalidateBookViews(bookId?: string) {
  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath("/admin");

  if (bookId) {
    revalidatePath(`/library/books/${bookId}`);
  }
}

export async function createBook(
  _: AdminBookActionState,
  formData: FormData,
): Promise<AdminBookActionState> {
  try {
    const { profile } = await requireRole("admin");
    const fields = validateBookFields(formData, true);

    if (!fields.pdfFile) {
      throw new Error("A PDF file is required.");
    }

    const supabase = createAdminClient();
    const id = crypto.randomUUID();
    const slug = slugify(fields.title);

    const pdfPath = `${id}/${slug}.pdf`;
    const coverPath = fields.coverFile
      ? `${id}/${slug}.${fields.coverFile.name.split(".").pop()?.toLowerCase() ?? "jpg"}`
      : null;

    const parsedPdf = await parsePdfFile(fields.pdfFile);

    await uploadBookAsset(BUCKETS.pdfs, pdfPath, fields.pdfFile);

    if (fields.coverFile && coverPath) {
      await uploadBookAsset(BUCKETS.covers, coverPath, fields.coverFile);
    }

    const { error } = await supabase.from("books").insert({
      id,
      title: fields.title,
      author: fields.author,
      category: fields.category,
      description: fields.description,
      cover_path: coverPath,
      pdf_path: pdfPath,
      content_text: parsedPdf.contentText,
      page_count: parsedPdf.pageCount,
      created_by: profile.id,
      is_published: fields.isPublished,
    });

    if (error) {
      throw new Error(error.message);
    }

    invalidateBookViews(id);
    return { success: `Created "${fields.title}".` };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unable to create book.",
    };
  }
}

export async function updateBook(
  _: AdminBookActionState,
  formData: FormData,
): Promise<AdminBookActionState> {
  try {
    await requireRole("admin");
    const bookId = getString(formData, "bookId");

    if (!bookId) {
      throw new Error("Book id is required.");
    }

    const supabase = createAdminClient();
    const { data: existingBook, error: existingError } = await supabase
      .from("books")
      .select("*")
      .eq("id", bookId)
      .maybeSingle<Book>();

    if (existingError || !existingBook) {
      throw new Error(existingError?.message ?? "Book not found.");
    }

    const fields = validateBookFields(formData, false);
    const slug = slugify(fields.title);

    let nextCoverPath = existingBook.cover_path;
    let nextPdfPath = existingBook.pdf_path;
    let nextContentText = existingBook.content_text;
    let nextPageCount = existingBook.page_count;

    if (fields.coverFile) {
      const coverPath = `${bookId}/${slug}.${fields.coverFile.name.split(".").pop()?.toLowerCase() ?? "jpg"}`;
      await uploadBookAsset(BUCKETS.covers, coverPath, fields.coverFile);

      if (existingBook.cover_path && existingBook.cover_path !== coverPath) {
        await removeBookAsset(BUCKETS.covers, existingBook.cover_path);
      }

      nextCoverPath = coverPath;
    }

    if (fields.pdfFile) {
      const pdfPath = `${bookId}/${slug}.pdf`;
      const parsedPdf = await parsePdfFile(fields.pdfFile);

      await uploadBookAsset(BUCKETS.pdfs, pdfPath, fields.pdfFile);

      if (existingBook.pdf_path !== pdfPath) {
        await removeBookAsset(BUCKETS.pdfs, existingBook.pdf_path);
      }

      nextPdfPath = pdfPath;
      nextContentText = parsedPdf.contentText;
      nextPageCount = parsedPdf.pageCount;
    }

    const { error } = await supabase
      .from("books")
      .update({
        title: fields.title,
        author: fields.author,
        category: fields.category,
        description: fields.description,
        cover_path: nextCoverPath,
        pdf_path: nextPdfPath,
        content_text: nextContentText,
        page_count: nextPageCount,
        is_published: fields.isPublished,
      })
      .eq("id", bookId);

    if (error) {
      throw new Error(error.message);
    }

    invalidateBookViews(bookId);
    return { success: `Updated "${fields.title}".` };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unable to update book.",
    };
  }
}

export async function deleteBook(formData: FormData) {
  await requireRole("admin");
  const bookId = getString(formData, "bookId");

  if (!bookId) {
    throw new Error("Book id is required.");
  }

  const supabase = createAdminClient();
  const { data: existingBook, error: existingError } = await supabase
    .from("books")
    .select("*")
    .eq("id", bookId)
    .maybeSingle<Book>();

  if (existingError || !existingBook) {
    throw new Error(existingError?.message ?? "Book not found.");
  }

  const { error } = await supabase.from("books").delete().eq("id", bookId);

  if (error) {
    throw new Error(error.message);
  }

  await Promise.all([
    removeBookAsset(BUCKETS.covers, existingBook.cover_path),
    removeBookAsset(BUCKETS.pdfs, existingBook.pdf_path),
  ]);

  invalidateBookViews(bookId);
}

export async function regenerateBookSummary(formData: FormData) {
  await requireRole("admin");
  const bookId = getString(formData, "bookId");
  revalidatePath(`/library/books/${bookId}`);
  revalidatePath("/admin");
}

export async function refreshAdminBooks() {
  await requireRole("admin");
  getAdminBooks();
  invalidateBookViews();
}
