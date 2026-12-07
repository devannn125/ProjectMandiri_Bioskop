import { Link, useParams } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { QRCodeSVG } from "qrcode.react"
import { ArrowLeft, CheckCircle2, Printer } from "lucide-react"
import { FilmPoster } from "@/components/film-poster"
import { PageContainer } from "@/components/layout/public-layout"
import { ErrorState, LoadingState } from "@/components/page-state"
import { AgeRatingBadge, BookingStatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatDate, formatDateTime, formatTime, PAYMENT_TYPE_LABEL, rupiah } from "@/lib/format"
import type { Booking } from "@/types"

export default function TicketDetailPage() {
  const { code } = useParams()
  const { data: booking, isLoading, error, refetch } = useQuery({
    queryKey: ["booking", code],
    queryFn: () => api.get<Booking>(`/bookings/${code}`).then((r) => r.data),
  })

  if (isLoading) return <LoadingState />
  if (error || !booking) return <PageContainer><ErrorState error={error} onRetry={refetch} /></PageContainer>

  const { schedule } = booking
  const film = schedule.film!
  const isPaid = booking.status === "paid"
  const seats = booking.seats.map((s) => `${s.row_label}${s.seat_number}`).join(", ")

  return (
    <PageContainer className="max-w-xl space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/tickets">
            <ArrowLeft /> Tiket Saya
          </Link>
        </Button>
        {isPaid && (
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer /> Cetak
          </Button>
        )}
      </div>

      {isPaid && booking.paid_at && new Date(booking.paid_at).getTime() > Date.now() - 5 * 60_000 && (
        <Alert className="border-emerald-500/40 bg-emerald-500/5 print:hidden">
          <CheckCircle2 className="text-emerald-600" />
          <AlertTitle>Pembayaran berhasil</AlertTitle>
          <AlertDescription>E-ticket juga sudah dikirim ke email Anda.</AlertDescription>
        </Alert>
      )}

      <Card className="gap-0 py-0">
        <CardContent className="flex gap-4 p-5">
          <FilmPoster film={film} className="w-20 shrink-0" />
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <BookingStatusBadge status={booking.status} />
              <AgeRatingBadge rating={film.age_rating} />
            </div>
            <h1 className="text-xl font-semibold leading-tight">{film.title}</h1>
            <p className="text-sm text-muted-foreground">
              {schedule.studio?.cinema?.name}
              <br />
              {schedule.studio?.cinema?.address}, {schedule.studio?.cinema?.city}
            </p>
          </div>
        </CardContent>

        {/* Sobekan tiket */}
        <div className="relative flex items-center">
          <span className="absolute -left-3 size-6 rounded-full bg-background ring-1 ring-foreground/10" />
          <div className="mx-5 w-full border-t border-dashed" />
          <span className="absolute -right-3 size-6 rounded-full bg-background ring-1 ring-foreground/10" />
        </div>

        <CardContent className="grid grid-cols-2 gap-x-4 gap-y-4 p-5 text-sm">
          <Info label="Tanggal" value={formatDate(schedule.start_time)} />
          <Info label="Jam" value={`${formatTime(schedule.start_time)} – ${formatTime(schedule.end_time)}`} />
          <Info label="Studio" value={schedule.studio?.name ?? "-"} />
          <Info label="Kursi" value={seats || "-"} strong />
          <Info label="Jumlah tiket" value={`${booking.seat_count} tiket`} />
          <Info label="Total" value={rupiah(booking.total_price)} />
          {booking.payment && isPaid && (
            <>
              <Info label="Metode" value={booking.payment.payment_type ? PAYMENT_TYPE_LABEL[booking.payment.payment_type] : "-"} />
              <Info label="Dibayar" value={booking.paid_at ? formatDateTime(booking.paid_at) : "-"} />
            </>
          )}
        </CardContent>

        {isPaid ? (
          <div className="flex flex-col items-center gap-3 border-t bg-muted/30 p-6">
            <div className="rounded-xl bg-white p-3 ring-1 ring-foreground/10">
              <QRCodeSVG value={booking.booking_code} size={168} />
            </div>
            <p className="font-mono text-lg font-semibold tracking-widest">{booking.booking_code}</p>
            <p className="text-center text-xs text-muted-foreground">Tunjukkan QR code ini kepada petugas di pintu studio.</p>
          </div>
        ) : booking.status === "pending" ? (
          <div className="border-t p-5">
            <Button className="w-full" asChild>
              <Link to={`/payment/${booking.booking_code}`}>Lanjutkan pembayaran</Link>
            </Button>
          </div>
        ) : (
          <div className="border-t p-5 text-center text-sm text-muted-foreground">
            Pemesanan ini {booking.status === "expired" ? "kedaluwarsa karena tidak dibayar" : "telah dibatalkan"}.
          </div>
        )}
      </Card>
    </PageContainer>
  )
}

function Info({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={strong ? "text-base font-semibold" : "font-medium"}>{value}</p>
    </div>
  )
}
