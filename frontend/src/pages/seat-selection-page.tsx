import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, CalendarDays, Clock, MapPin, Timer } from "lucide-react"
import { toast } from "sonner"
import { FilmPoster } from "@/components/film-poster"
import { PageContainer } from "@/components/layout/public-layout"
import { ErrorState, LoadingState } from "@/components/page-state"
import { AgeRatingBadge } from "@/components/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { api, errorMessage } from "@/lib/api"
import { formatDate, formatTime, rupiah, seatLabel } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Booking, Schedule, Seat } from "@/types"

interface SeatMapResponse {
  schedule: Schedule
  seats: Seat[]
  hold_minutes: number
  max_seats: number
}

export default function SeatSelectionPage() {
  const { scheduleId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<number[]>([])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["seat-map", scheduleId],
    queryFn: () => api.get<SeatMapResponse>(`/schedules/${scheduleId}/seats`).then((r) => r.data),
    refetchInterval: 15_000, // status kursi diperbarui berkala
  })

  // Buang pilihan yang ternyata sudah diambil orang lain
  const seats = useMemo(() => data?.seats ?? [], [data])
  const validSelected = selected.filter((id) => seats.find((s) => s.id === id)?.status === "available")

  const rows = useMemo(() => {
    const map = new Map<string, Seat[]>()
    for (const seat of seats) {
      if (!map.has(seat.row_label)) map.set(seat.row_label, [])
      map.get(seat.row_label)!.push(seat)
    }
    return [...map.entries()]
  }, [seats])

  const book = useMutation({
    mutationFn: () => api.post<Booking>("/bookings", { schedule_id: Number(scheduleId), seat_ids: validSelected }).then((r) => r.data),
    onSuccess: (booking) => {
      queryClient.invalidateQueries({ queryKey: ["seat-map", scheduleId] })
      navigate(`/payment/${booking.booking_code}`)
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      setSelected([])
      refetch()
    },
  })

  if (isLoading) return <LoadingState />
  if (error || !data) return <PageContainer><ErrorState error={error} onRetry={refetch} /></PageContainer>

  const { schedule, max_seats, hold_minutes } = data
  const film = schedule.film!
  const started = new Date(schedule.start_time) < new Date()
  const selectedSeats = seats.filter((s) => validSelected.includes(s.id))
  const total = selectedSeats.length * schedule.price

  const toggle = (seat: Seat) => {
    if (seat.status !== "available") return
    setSelected((prev) => {
      const current = prev.filter((id) => validSelected.includes(id))
      if (current.includes(seat.id)) return current.filter((id) => id !== seat.id)
      if (current.length >= max_seats) {
        toast.warning(`Maksimal ${max_seats} kursi per pemesanan.`)
        return current
      }
      return [...current, seat.id]
    })
  }

  const checkout = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/booking/${scheduleId}`)}`)
      return
    }
    book.mutate()
  }

  return (
    <PageContainer className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to={`/films/${film.slug}`}>
          <ArrowLeft /> Kembali ke {film.title}
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Pilih Kursi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            {started && (
              <Alert variant="destructive">
                <AlertDescription>Jadwal ini sudah dimulai dan tidak dapat dipesan lagi.</AlertDescription>
              </Alert>
            )}

            {/* Layar */}
            <div className="mx-auto max-w-md space-y-2 text-center">
              <div className="h-1.5 rounded-full bg-gradient-to-r from-transparent via-foreground/40 to-transparent" />
              <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Layar</p>
            </div>

            {/* Denah kursi */}
            <div className="overflow-x-auto pb-2">
              <div className="mx-auto flex w-max flex-col gap-2">
                {rows.map(([label, rowSeats]) => {
                  const half = Math.ceil(rowSeats.length / 2)
                  return (
                    <div key={label} className="flex items-center gap-2">
                      <span className="w-4 text-center text-xs font-medium text-muted-foreground">{label}</span>
                      <div className="flex gap-1.5">
                        {rowSeats.map((seat, i) => (
                          <SeatButton key={seat.id} seat={seat} selected={validSelected.includes(seat.id)} onClick={() => toggle(seat)} disabled={started} className={i === half ? "ml-4" : ""} />
                        ))}
                      </div>
                      <span className="w-4 text-center text-xs font-medium text-muted-foreground">{label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-5 text-xs text-muted-foreground">
              <Legend className="border bg-background" label="Tersedia" />
              <Legend className="bg-primary" label="Dipilih" />
              <Legend className="bg-amber-200 dark:bg-amber-900" label="Sedang dipesan" />
              <Legend className="bg-muted-foreground/25" label="Terisi" />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardContent className="flex gap-4">
              <FilmPoster film={film} className="w-20 shrink-0" />
              <div className="min-w-0 space-y-2 text-sm">
                <div>
                  <p className="font-semibold leading-tight">{film.title}</p>
                  <div className="mt-1">
                    <AgeRatingBadge rating={film.age_rating} />
                  </div>
                </div>
                <p className="flex items-start gap-1.5 text-muted-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" />
                  {schedule.studio?.cinema?.name} · {schedule.studio?.name}
                </p>
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="size-3.5" /> {formatDate(schedule.start_time)}
                </p>
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="size-3.5" /> {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ringkasan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Kursi</span>
                <span className="text-right font-medium">{selectedSeats.length ? selectedSeats.map(seatLabel).join(", ") : "–"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Harga tiket</span>
                <span>
                  {selectedSeats.length} × {rupiah(schedule.price)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{rupiah(total)}</span>
              </div>
            </CardContent>
            <CardFooter className="flex-col gap-3 border-t pt-4">
              <Button className="w-full" size="lg" disabled={!selectedSeats.length || book.isPending || started} onClick={checkout}>
                {book.isPending && <Spinner />}
                {user ? "Lanjut ke Pembayaran" : "Masuk untuk melanjutkan"}
              </Button>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Timer className="size-3.5" /> Kursi akan dikunci selama {hold_minutes} menit untuk pembayaran.
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}

function SeatButton({ seat, selected, onClick, disabled, className }: { seat: Seat; selected: boolean; onClick: () => void; disabled?: boolean; className?: string }) {
  const unavailable = seat.status !== "available"
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={unavailable || disabled}
      aria-pressed={selected}
      aria-label={`Kursi ${seatLabel(seat)}${unavailable ? " (tidak tersedia)" : ""}`}
      title={seatLabel(seat)}
      className={cn(
        "flex size-8 items-center justify-center rounded-t-lg rounded-b-sm text-[10px] font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9",
        seat.status === "booked" && "cursor-not-allowed bg-muted-foreground/25 text-transparent",
        seat.status === "locked" && "cursor-not-allowed bg-amber-200 text-transparent dark:bg-amber-900",
        seat.status === "available" && !selected && "border bg-background hover:border-primary hover:bg-muted",
        selected && "scale-105 bg-primary text-primary-foreground shadow-sm",
        className,
      )}
    >
      {seat.seat_number}
    </button>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-4 rounded-t-md rounded-b-sm", className)} />
      {label}
    </span>
  )
}
