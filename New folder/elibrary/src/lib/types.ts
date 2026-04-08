export type UserRole = "user" | "admin";

export type Profile = {
  id: string;
  email: string;
  username: string | null;
  role: UserRole;
  avatar_url: string | null;
  total_reading_time_minutes: number;
  books_read_count: number;
  created_at?: string;
  updated_at?: string;
};

export type AuthActionState = {
  error?: string;
  success?: string;
};

export type Book = {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  cover_path: string | null;
  pdf_path: string;
  content_text: string | null;
  ai_summary: string | null;
  page_count: number | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ReadingProgress = {
  user_id: string;
  book_id: string;
  scroll_top: number;
  scroll_progress: number;
  current_page: number;
  reading_time_seconds: number;
  is_completed: boolean;
  completed_at: string | null;
  last_read_at: string;
  updated_at: string;
};

export type Bookmark = {
  id: string;
  user_id: string;
  book_id: string;
  label: string;
  scroll_top: number;
  scroll_progress: number;
  current_page: number;
  created_at: string;
};

export type Favorite = {
  user_id: string;
  book_id: string;
  created_at: string;
};

export type BookListItem = Book & {
  favorite_count?: number;
  is_favorite?: boolean;
  reading_progress?: ReadingProgress | null;
};

export type AdminBookActionState = {
  error?: string;
  success?: string;
};
