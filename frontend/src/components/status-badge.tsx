import { Badge } from "@/components/ui/badge"
import { BOOKING_STATUS_LABEL, FILM_STATUS_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { BookingStatus, FilmStatus } from "@/types"

const bookingStyles: Record<BookingStatus, string> = {
  paid: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  expired: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
}

export function BookingStatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return <Badge className={cn(bookingStyles[status], className)}>{BOOKING_STATUS_LABEL[status]}</Badge>
}

const filmStyles: Record<FilmStatus, string> = {
  now_showing: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  coming_soon: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ended: "bg-muted text-muted-foreground",
}

export function FilmStatusBadge({ status, className }: { status: FilmStatus; className?: string }) {
  return <Badge className={cn(filmStyles[status], className)}>{FILM_STATUS_LABEL[status]}</Badge>
}

export function AgeRatingBadge({ rating, className }: { rating: string; className?: string }) {
  return (
    <Badge variant="outline" className={cn("font-mono", className)}>
      {rating}
    </Badge>
  )
}
