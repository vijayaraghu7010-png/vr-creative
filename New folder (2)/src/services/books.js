const { ApiError } = require("../lib/api-error");
const { slugify } = require("../utils/slugify");
const { removePublicAsset, uploadPublicAsset } = require("../utils/storage");

async function fetchCategoriesByBookIds(supabase, bookIds) {
  if (!bookIds.length) {
    return {};
  }

  const { data, error } = await supabase
    .from("book_categories")
    .select("book_id,categories(id,name,slug)")
    .in("book_id", bookIds);

  if (error) {
    throw new ApiError(500, "BOOK_CATEGORY_FETCH_FAILED", error.message);
  }

  return data.reduce((acc, row) => {
    if (!acc[row.book_id]) {
      acc[row.book_id] = [];
    }

    if (row.categories) {
      acc[row.book_id].push(row.categories);
    }

    return acc;
  }, {});
}

async function ensureCategories(supabase, categoryNames) {
  const uniqueNames = [...new Set(categoryNames.map((item) => item.trim()).filter(Boolean))];

  if (!uniqueNames.length) {
    return [];
  }

  const rows = uniqueNames.map((name) => ({
    name,
    slug: slugify(name)
  }));

  const { data, error } = await supabase
    .from("categories")
    .upsert(rows, { onConflict: "slug" })
    .select("id,name,slug");

  if (error) {
    throw new ApiError(500, "CATEGORY_UPSERT_FAILED", error.message);
  }

  return data;
}

async function replaceBookCategories(supabase, bookId, categoryNames) {
  const categories = await ensureCategories(supabase, categoryNames);

  const { error: deleteError } = await supabase.from("book_categories").delete().eq("book_id", bookId);

  if (deleteError) {
    throw new ApiError(500, "BOOK_CATEGORY_DELETE_FAILED", deleteError.message);
  }

  if (!categories.length) {
    return [];
  }

  const links = categories.map((category) => ({
    book_id: bookId,
    category_id: category.id
  }));

  const { error: insertError } = await supabase.from("book_categories").insert(links);

  if (insertError) {
    throw new ApiError(500, "BOOK_CATEGORY_INSERT_FAILED", insertError.message);
  }

  return categories;
}

async function replaceBookContentBlocks(supabase, bookId, blocks) {
  const { error: deleteError } = await supabase.from("book_content_blocks").delete().eq("book_id", bookId);

  if (deleteError) {
    throw new ApiError(500, "BLOCK_DELETE_FAILED", deleteError.message);
  }

  if (!blocks.length) {
    return [];
  }

  const payload = blocks.map((block, index) => ({
    book_id: bookId,
    block_type: block.block_type,
    content: block.content || null,
    asset_url: block.asset_url || null,
    sort_order: Number.isInteger(block.sort_order) ? block.sort_order : index,
    meta: block.meta || {}
  }));

  const { data, error } = await supabase
    .from("book_content_blocks")
    .insert(payload)
    .select("id,book_id,block_type,content,asset_url,sort_order,meta,created_at,updated_at");

  if (error) {
    throw new ApiError(500, "BLOCK_INSERT_FAILED", error.message);
  }

  return data;
}

async function listBooks(supabase, { page, pageSize, search, category }) {
  let bookIdsFromCategory = null;

  if (category) {
    const { data: categoryMatch, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .or(`slug.eq.${category},name.ilike.%${category}%`);

    if (categoryError) {
      throw new ApiError(500, "CATEGORY_FILTER_FAILED", categoryError.message);
    }

    if (!categoryMatch.length) {
      return {
        data: [],
        pagination: {
          page,
          pageSize,
          total: 0,
          totalPages: 0
        }
      };
    }

    const { data: matches, error: matchError } = await supabase
      .from("book_categories")
      .select("book_id")
      .in(
        "category_id",
        categoryMatch.map((item) => item.id)
      );

    if (matchError) {
      throw new ApiError(500, "BOOK_CATEGORY_FILTER_FAILED", matchError.message);
    }

    bookIdsFromCategory = [...new Set(matches.map((item) => item.book_id))];

    if (!bookIdsFromCategory.length) {
      return {
        data: [],
        pagination: {
          page,
          pageSize,
          total: 0,
          totalPages: 0
        }
      };
    }
  }

  let query = supabase
    .from("books")
    .select("id,title,author,description,cover_url,file_url,created_at,updated_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (search) {
    query = query.or(`title.ilike.%${search}%,author.ilike.%${search}%,description.ilike.%${search}%`);
  }

  if (bookIdsFromCategory) {
    query = query.in("id", bookIdsFromCategory);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw new ApiError(500, "BOOK_LIST_FAILED", error.message);
  }

  const categoryMap = await fetchCategoriesByBookIds(
    supabase,
    data.map((book) => book.id)
  );

  return {
    data: data.map((book) => ({
      ...book,
      categories: categoryMap[book.id] || []
    })),
    pagination: {
      page,
      pageSize,
      total: count || 0,
      totalPages: count ? Math.ceil(count / pageSize) : 0
    }
  };
}

async function getBookDetail(supabase, bookId) {
  const { data: book, error } = await supabase
    .from("books")
    .select("id,title,author,description,cover_url,file_url,created_at,updated_at")
    .eq("id", bookId)
    .single();

  if (error || !book) {
    throw new ApiError(404, "BOOK_NOT_FOUND", "The requested book was not found.");
  }

  const [categoryMap, blocksResult] = await Promise.all([
    fetchCategoriesByBookIds(supabase, [book.id]),
    supabase
      .from("book_content_blocks")
      .select("id,book_id,block_type,content,asset_url,sort_order,meta,created_at,updated_at")
      .eq("book_id", book.id)
      .order("sort_order", { ascending: true })
  ]);

  if (blocksResult.error) {
    throw new ApiError(500, "BOOK_BLOCKS_FAILED", blocksResult.error.message);
  }

  return {
    ...book,
    categories: categoryMap[book.id] || [],
    content_blocks: blocksResult.data
  };
}

async function createBook(supabase, payload, files = {}) {
  let coverUrl = payload.cover_url || null;
  let fileUrl = payload.file_url || null;

  if (files.cover) {
    const uploadedCover = await uploadPublicAsset(supabase.storage, "book-covers", "covers", files.cover);
    coverUrl = uploadedCover.url;
  }

  if (files.file) {
    const uploadedFile = await uploadPublicAsset(supabase.storage, "book-files", "books", files.file);
    fileUrl = uploadedFile.url;
  }

  const { data: book, error } = await supabase
    .from("books")
    .insert({
      title: payload.title,
      author: payload.author,
      description: payload.description,
      cover_url: coverUrl,
      file_url: fileUrl
    })
    .select("id,title,author,description,cover_url,file_url,created_at,updated_at")
    .single();

  if (error) {
    throw new ApiError(500, "BOOK_CREATE_FAILED", error.message);
  }

  await Promise.all([
    replaceBookCategories(supabase, book.id, payload.categories),
    replaceBookContentBlocks(supabase, book.id, payload.content_blocks)
  ]);

  return getBookDetail(supabase, book.id);
}

async function updateBook(supabase, bookId, payload, files = {}) {
  const existing = await getBookDetail(supabase, bookId);

  let coverUrl = payload.cover_url !== undefined ? payload.cover_url : existing.cover_url;
  let fileUrl = payload.file_url !== undefined ? payload.file_url : existing.file_url;

  if (files.cover) {
    if (existing.cover_url) {
      await removePublicAsset(supabase.storage, "book-covers", existing.cover_url);
    }

    const uploadedCover = await uploadPublicAsset(supabase.storage, "book-covers", "covers", files.cover);
    coverUrl = uploadedCover.url;
  }

  if (files.file) {
    if (existing.file_url) {
      await removePublicAsset(supabase.storage, "book-files", existing.file_url);
    }

    const uploadedFile = await uploadPublicAsset(supabase.storage, "book-files", "books", files.file);
    fileUrl = uploadedFile.url;
  }

  const { error } = await supabase
    .from("books")
    .update({
      title: payload.title,
      author: payload.author,
      description: payload.description,
      cover_url: coverUrl,
      file_url: fileUrl,
      updated_at: new Date().toISOString()
    })
    .eq("id", bookId);

  if (error) {
    throw new ApiError(500, "BOOK_UPDATE_FAILED", error.message);
  }

  await Promise.all([
    replaceBookCategories(supabase, bookId, payload.categories),
    replaceBookContentBlocks(supabase, bookId, payload.content_blocks)
  ]);

  return getBookDetail(supabase, bookId);
}

async function deleteBook(supabase, bookId) {
  const book = await getBookDetail(supabase, bookId);

  const imageUrls = book.content_blocks
    .filter((block) => block.block_type === "image" && block.asset_url)
    .map((block) => block.asset_url);

  if (book.cover_url) {
    await removePublicAsset(supabase.storage, "book-covers", book.cover_url);
  }

  if (book.file_url) {
    await removePublicAsset(supabase.storage, "book-files", book.file_url);
  }

  for (const imageUrl of imageUrls) {
    await removePublicAsset(supabase.storage, "book-images", imageUrl);
  }

  const { error } = await supabase.from("books").delete().eq("id", bookId);

  if (error) {
    throw new ApiError(500, "BOOK_DELETE_FAILED", error.message);
  }
}

module.exports = {
  listBooks,
  getBookDetail,
  createBook,
  updateBook,
  deleteBook
};
