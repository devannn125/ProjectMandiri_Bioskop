import { Film as FilmIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Film } from "@/types"

export function FilmPoster({ film, className }: { film: Pick<Film, "title" | "poster_url">; className?: string }) {
  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden rounded-lg bg-muted", className)}>
      {film.poster_url ? (
        <img src={film.poster_url} alt={`Poster ${film.title}`} loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
          <FilmIcon className="size-8" />
          <span className="text-xs font-medium">{film.title}</span>
        </div>
      )}
    </div>
  )
}
