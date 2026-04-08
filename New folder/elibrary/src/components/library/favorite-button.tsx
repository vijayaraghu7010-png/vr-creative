"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  bookId: string;
  initialFavorite: boolean;
};

export function FavoriteButton({
  bookId,
  initialFavorite,
}: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isPending, startTransition] = useTransition();

  const toggleFavorite = () => {
    const nextValue = !isFavorite;
    setIsFavorite(nextValue);

    startTransition(async () => {
      const response = await fetch(`/api/books/${bookId}/favorite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isFavorite: nextValue }),
      });

      if (!response.ok) {
        setIsFavorite(!nextValue);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      disabled={isPending}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/80 bg-white/70 text-slate-500 shadow-sm backdrop-blur transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/10 dark:text-slate-200",
        isFavorite && "border-rose-500/30 bg-rose-500/10 text-rose-500",
      )}
      aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart className={cn("h-5 w-5", isFavorite && "fill-current")} />
    </button>
  );
}
