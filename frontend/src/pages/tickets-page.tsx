import { Link } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { ChevronRight, Ticket } from "lucide-react"
import { FilmPoster } from "@/components/film-poster"
import { PageContainer } from "@/components/layout/public-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { BookingStatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import { formatDate, formatTime, rupiah } from "@/lib/format"
import type { Booking } from "@/types"

export default function TicketsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api.get<Booking[]>("/bookings").then((r) => r.data),
  })

  const now = new Date()
  const active = (data ?? []).filter((b) => b.status === "pending" || (b.status === "paid" && new Date(b.schedule.end_time) > now))
  const history = (data ?? []).filter((b) => !active.includes(b))

  return (
    <PageContainer className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Tiket Saya</h1>
        <p className="text-muted-foreground">Tiket aktif dan riwayat pemesanan Anda.</p>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Tabs defaultValue="active">
          <TabsList>
            <TabsTrigger value="active">Aktif ({active.length})</TabsTrigger>
            <TabsTrigger value="history">Riwayat ({history.length})</TabsTrigger>
          </TabsList>
          {(["active", "history"] as const).map((tab) => {
            const list = tab === "active" ? active : history
            return (
              <TabsContent key={tab} value={tab} className="mt-4 space-y-3">
                {isLoading ? (
                  Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28" />)
                ) : list.length === 0 ? (
                  <EmptyState
                    icon={<Ticket />}
                    title={tab === "active" ? "Belum ada tiket aktif" : "Belum ada riwayat"}
                    description={tab === "active" ? "Yuk, cari film yang ingin Anda tonton." : undefined}
                    action={
                      tab === "active" && (
                        <Button asChild>
                          <Link to="/films">Cari film</Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  list.map((b) => <BookingRow key={b.id} booking={b} />)
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      )}
    </PageContainer>
  )
}

function BookingRow({ booking }: { booking: Booking }) {
  const film = booking.schedule.film!
  const to = booking.status === "pending" ? `/payment/${booking.booking_code}` : `/tickets/${booking.booking_code}`
  const seats = booking.seats.length ? booking.seats.map((s) => `${s.row_label}${s.seat_number}`).join(", ") : "–"

  return (
    <Link to={to} className="flex items-center gap-4 rounded-xl border p-3 transition-colors hover:bg-muted/50">
      <FilmPoster film={film} className="w-16 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-medium">{film.title}</p>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {formatDate(booking.schedule.start_time)} · {formatTime(booking.schedule.start_time)}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {booking.schedule.studio?.cinema?.name} · {booking.schedule.studio?.name} · Kursi {seats}
        </p>
      </div>
      <div className="hidden text-right sm:block">
        <p className="font-medium">{rupiah(booking.total_price)}</p>
        <p className="font-mono text-xs text-muted-foreground">{booking.booking_code}</p>
      </div>
      <ChevronRight className="size-4 text-muted-foreground" />
    </Link>
  )
}
