import { Link } from "react-router"
import { Star } from "lucide-react"
import { FilmPoster } from "@/components/film-poster"
import { AgeRatingBadge } from "@/components/status-badge"
import { formatDuration, formatShortDate } from "@/lib/format"
import type { Film } from "@/types"

export function FilmCard({ film }: { film: Film }) {
  return (
    <Link to={`/films/${film.slug}`} className="group flex flex-col gap-3 outline-none">
      <div className="relative">
        <FilmPoster
          film={film}
          className="ring-1 ring-foreground/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-ring"
        />
        <div className="absolute top-2 left-2">
          <AgeRatingBadge rating={film.age_rating} className="border-transparent bg-background/90 shadow-sm backdrop-blur" />
        </div>
      </div>
      <div className="space-y-1">
        <h3 className="line-clamp-1 font-medium">{film.title}</h3>
        <p className="line-clamp-1 text-xs text-muted-foreground">{film.genres.map((g) => g.name).join(", ")}</p>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {film.status === "coming_soon" ? (
            <span>Tayang {formatShortDate(film.release_date)}</span>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                {film.rating_avg?.toFixed(1) ?? "–"}
              </span>
              <span>{formatDuration(film.duration_minutes)}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}

export function FilmCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[2/3] animate-pulse rounded-lg bg-muted" />
      <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
      <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
    </div>
  )
}
