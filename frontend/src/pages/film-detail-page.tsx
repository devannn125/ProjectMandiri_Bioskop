import { useMemo, useState, type FormEvent } from "react"
import { Link, useParams } from "react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { addDays, format, isSameDay } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { CalendarDays, CalendarX2, Clock, MapPin, MessageSquareText, Pencil, PlayCircle, Star, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { FilmPoster } from "@/components/film-poster"
import { PageContainer } from "@/components/layout/public-layout"
import { EmptyState, ErrorState, LoadingState } from "@/components/page-state"
import { StarInput, StarRating } from "@/components/star-rating"
import { AgeRatingBadge, FilmStatusBadge } from "@/components/status-badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { initials } from "@/components/layout/site-header"
import { useAuth } from "@/hooks/use-auth"
import { api, errorMessage, fieldErrors } from "@/lib/api"
import { formatDate, formatDuration, formatShortDate, formatTime, rupiah, toApiDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Cinema, Film, Review, Schedule } from "@/types"

export default function FilmDetailPage() {
  const { slug } = useParams()
  const { data: film, isLoading, error, refetch } = useQuery({
    queryKey: ["film", slug],
    queryFn: () => api.get<Film>(`/films/${slug}`).then((r) => r.data),
  })

  if (isLoading) return <LoadingState />
  if (error || !film) return <PageContainer><ErrorState error={error} onRetry={refetch} /></PageContainer>

  return (
    <>
      <section className="border-b bg-muted/30">
        <PageContainer className="grid gap-8 md:grid-cols-[220px_1fr]">
          <FilmPoster film={film} className="mx-auto w-48 shadow-lg ring-1 ring-foreground/10 md:w-full" />
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <FilmStatusBadge status={film.status} />
              <AgeRatingBadge rating={film.age_rating} />
              {film.genres.map((g) => (
                <Badge key={g.id} variant="secondary">
                  {g.name}
                </Badge>
              ))}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{film.title}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                <span className="font-medium text-foreground">{film.rating_avg?.toFixed(1) ?? "–"}</span>
                <span>({film.reviews_count} review)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" /> {formatDuration(film.duration_minutes)}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4" /> Rilis {formatShortDate(film.release_date)}
              </span>
            </div>
            <p className="max-w-2xl leading-relaxed text-pretty">{film.synopsis}</p>
            <div className="flex flex-wrap gap-2">
              {film.status === "now_showing" && (
                <Button asChild>
                  <a href="#jadwal">Beli Tiket</a>
                </Button>
              )}
              {film.trailer_url && (
                <Button variant="outline" asChild>
                  <a href={film.trailer_url} target="_blank" rel="noreferrer">
                    <PlayCircle /> Tonton Trailer
                  </a>
                </Button>
              )}
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer className="space-y-12">
        {film.status === "now_showing" ? (
          <ScheduleSection film={film} />
        ) : (
          <EmptyState icon={<CalendarDays />} title="Belum ada jadwal" description={`Film ini mulai tayang ${formatDate(film.release_date)}.`} />
        )}
        <ReviewSection film={film} />
      </PageContainer>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*                                   Jadwal                                   */
/* -------------------------------------------------------------------------- */

function ScheduleSection({ film }: { film: Film }) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i)), [])
  const [date, setDate] = useState(days[0])
  const [cinemaId, setCinemaId] = useState("all")

  const { data: cinemas } = useQuery({ queryKey: ["cinemas"], queryFn: () => api.get<Cinema[]>("/cinemas").then((r) => r.data) })

  const { data: schedules, isLoading } = useQuery({
    queryKey: ["film-schedules", film.slug, toApiDate(date), cinemaId],
    queryFn: () =>
      api
        .get<Schedule[]>(`/films/${film.slug}/schedules`, {
          params: { date: toApiDate(date), cinema_id: cinemaId === "all" ? undefined : cinemaId },
        })
        .then((r) => r.data),
  })

  // Kelompokkan jadwal: bioskop → studio → daftar jam
  const grouped = useMemo(() => {
    const map = new Map<number, { cinema: Cinema; studios: Map<number, { name: string; items: Schedule[] }> }>()
    for (const s of schedules ?? []) {
      const cinema = s.studio!.cinema!
      if (!map.has(cinema.id)) map.set(cinema.id, { cinema, studios: new Map() })
      const studios = map.get(cinema.id)!.studios
      if (!studios.has(s.studio_id)) studios.set(s.studio_id, { name: s.studio!.name, items: [] })
      studios.get(s.studio_id)!.items.push(s)
    }
    return [...map.values()]
  }, [schedules])

  return (
    <section id="jadwal" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Jadwal Tayang</h2>
          <p className="text-sm text-muted-foreground">Pilih tanggal, bioskop, lalu jam tayang.</p>
        </div>
        <Select value={cinemaId} onValueChange={setCinemaId}>
          <SelectTrigger className="w-full sm:w-64" aria-label="Pilih bioskop">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua bioskop</SelectItem>
            {cinemas?.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name} · {c.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {days.map((d, i) => {
          const active = isSameDay(d, date)
          return (
            <button
              key={d.toISOString()}
              onClick={() => setDate(d)}
              className={cn(
                "flex min-w-16 flex-col items-center rounded-lg border px-3 py-2 text-sm transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              <span className={cn("text-xs", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {i === 0 ? "Hari ini" : format(d, "EEE", { locale: localeId })}
              </span>
              <span className="font-semibold">{format(d, "d MMM", { locale: localeId })}</span>
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : grouped.length === 0 ? (
        <EmptyState icon={<CalendarX2 />} title="Tidak ada jadwal" description="Belum ada jadwal tersisa untuk tanggal dan bioskop ini. Coba tanggal lain." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {grouped.map(({ cinema, studios }) => (
            <Card key={cinema.id}>
              <CardHeader>
                <CardTitle>{cinema.name}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="size-3.5" /> {cinema.address}, {cinema.city}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[...studios.entries()].map(([studioId, studio]) => (
                  <div key={studioId} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{studio.name}</span>
                      <span className="text-muted-foreground">{rupiah(studio.items[0].price)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {studio.items.map((s) => {
                        const left = (s.studio?.capacity ?? 0) - (s.booked_seats_count ?? 0)
                        return (
                          <Button key={s.id} variant="outline" className="h-auto flex-col gap-0 px-3 py-1.5" disabled={left <= 0} asChild={left > 0}>
                            {left > 0 ? (
                              <Link to={`/booking/${s.id}`}>
                                <span className="font-semibold">{formatTime(s.start_time)}</span>
                                <span className={cn("text-[11px] font-normal", left < 15 ? "text-amber-600" : "text-muted-foreground")}>{left} kursi</span>
                              </Link>
                            ) : (
                              <>
                                <span className="font-semibold">{formatTime(s.start_time)}</span>
                                <span className="text-[11px] font-normal">Penuh</span>
                              </>
                            )}
                          </Button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                                   Review                                   */
/* -------------------------------------------------------------------------- */

interface ReviewsResponse {
  data: Review[]
  my_review: Review | null
  can_review: boolean
}

function ReviewSection({ film }: { film: Film }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["film-reviews", film.slug, user?.id],
    queryFn: () => api.get<ReviewsResponse>(`/films/${film.slug}/reviews`).then((r) => r.data),
  })

  const refresh = () => {
    setEditing(false)
    queryClient.invalidateQueries({ queryKey: ["film-reviews", film.slug] })
    queryClient.invalidateQueries({ queryKey: ["film", film.slug] })
    queryClient.invalidateQueries({ queryKey: ["films"] })
  }

  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/reviews/${id}`),
    onSuccess: () => {
      toast.success("Review dihapus.")
      refresh()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const reviews = data?.data ?? []
  const others = reviews.filter((r) => r.id !== data?.my_review?.id)
  const distribution = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }))

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Review Penonton</h2>
        <p className="text-sm text-muted-foreground">Pendapat dari penonton yang sudah menonton film ini.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <div className="flex items-end gap-3">
            <span className="text-5xl font-semibold tracking-tight">{film.rating_avg?.toFixed(1) ?? "–"}</span>
            <div className="pb-1.5">
              <StarRating value={film.rating_avg ?? 0} />
              <p className="text-xs text-muted-foreground">{film.reviews_count} review</p>
            </div>
          </div>
          <div className="space-y-1.5">
            {distribution.map(({ star, count }) => (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-muted-foreground">{star}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} />
                </div>
                <span className="w-5 text-right text-muted-foreground">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {!user ? (
            <Card size="sm" className="bg-muted/40">
              <CardContent className="text-sm text-muted-foreground">
                <Link to={`/login?redirect=/films/${film.slug}`} className="font-medium text-foreground underline underline-offset-4">
                  Masuk
                </Link>{" "}
                untuk menulis review setelah menonton film ini.
              </CardContent>
            </Card>
          ) : data?.my_review && !editing ? (
            <ReviewItem
              review={data.my_review}
              mine
              actions={
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => setEditing(true)} aria-label="Edit review">
                    <Pencil />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Hapus review">
                        <Trash2 />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Hapus review?</AlertDialogTitle>
                        <AlertDialogDescription>Review Anda untuk film ini akan dihapus permanen.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => remove.mutate(data.my_review!.id)}>
                          Hapus
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              }
            />
          ) : data?.can_review || editing ? (
            <ReviewForm film={film} existing={editing ? data?.my_review ?? null : null} onDone={refresh} onCancel={editing ? () => setEditing(false) : undefined} />
          ) : (
            !isLoading && (
              <Card size="sm" className="bg-muted/40">
                <CardContent className="text-sm text-muted-foreground">
                  Anda dapat menulis review setelah menonton film ini melalui BioskopOnline.
                </CardContent>
              </Card>
            )
          )}

          {isLoading ? (
            <Skeleton className="h-24" />
          ) : others.length === 0 && !data?.my_review ? (
            <EmptyState icon={<MessageSquareText />} title="Belum ada review" description="Jadilah yang pertama memberikan review." />
          ) : (
            <div className="divide-y rounded-xl border">
              {others.map((r) => (
                <ReviewItem key={r.id} review={r} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function ReviewItem({ review, mine, actions }: { review: Review; mine?: boolean; actions?: React.ReactNode }) {
  return (
    <div className={cn("flex gap-3 p-4", mine && "rounded-xl border bg-muted/40")}>
      <Avatar className="size-9">
        <AvatarFallback className="text-xs">{initials(review.user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium">
              {review.user.name} {mine && <Badge variant="secondary" className="ml-1">Review Anda</Badge>}
            </p>
            <div className="flex items-center gap-2">
              <StarRating value={review.rating} />
              <span className="text-xs text-muted-foreground">{formatShortDate(review.created_at)}</span>
            </div>
          </div>
          {actions}
        </div>
        <p className="text-sm leading-relaxed text-pretty">{review.content}</p>
      </div>
    </div>
  )
}

function ReviewForm({ film, existing, onDone, onCancel }: { film: Film; existing: Review | null; onDone: () => void; onCancel?: () => void }) {
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [content, setContent] = useState(existing?.content ?? "")
  const [errors, setErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () =>
      existing ? api.put(`/reviews/${existing.id}`, { rating, content }) : api.post(`/films/${film.slug}/reviews`, { rating, content }),
    onSuccess: () => {
      toast.success(existing ? "Review diperbarui." : "Terima kasih atas review Anda!")
      onDone()
    },
    onError: (e) => {
      const fe = fieldErrors(e)
      setErrors(Object.keys(fe).length ? fe : { content: errorMessage(e) })
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!rating) return setErrors({ rating: "Pilih rating 1–5 bintang." })
    setErrors({})
    save.mutate()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{existing ? "Edit review Anda" : "Tulis review"}</CardTitle>
        <CardDescription>Bagikan pendapat Anda tentang {film.title}.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <Field data-invalid={!!errors.rating}>
              <FieldLabel>Rating</FieldLabel>
              <StarInput value={rating} onChange={setRating} />
              {errors.rating && <FieldError>{errors.rating}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.content}>
              <FieldLabel htmlFor="content">Review</FieldLabel>
              <Textarea id="content" rows={4} maxLength={500} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Ceritakan pengalaman menonton Anda..." aria-invalid={!!errors.content} />
              <FieldDescription className="flex justify-between">
                <span>Minimal 20 karakter.</span>
                <span>{content.length}/500</span>
              </FieldDescription>
              {errors.content && <FieldError>{errors.content}</FieldError>}
            </Field>
            <Separator />
            <div className="flex justify-end gap-2">
              {onCancel && (
                <Button type="button" variant="ghost" onClick={onCancel}>
                  Batal
                </Button>
              )}
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Spinner />} {existing ? "Simpan" : "Kirim review"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
