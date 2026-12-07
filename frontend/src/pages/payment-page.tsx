import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { QRCodeSVG } from "qrcode.react"
import { Copy, CreditCard, FlaskConical, Landmark, QrCode, TimerOff, Wallet, XCircle } from "lucide-react"
import { toast } from "sonner"
import { PageContainer } from "@/components/layout/public-layout"
import { EmptyState, ErrorState, LoadingState } from "@/components/page-state"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { api, errorMessage } from "@/lib/api"
import { formatDate, formatTime, PAYMENT_TYPE_LABEL, rupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Booking, Payment, PaymentType } from "@/types"

interface PaymentResponse {
  booking: Booking
  driver: string
  server_time: string
}

const METHODS: { value: PaymentType; label: string; description: string; icon: typeof QrCode }[] = [
  { value: "qris", label: "QRIS", description: "Scan dengan aplikasi bank atau e-wallet apa pun", icon: QrCode },
  { value: "virtual_account", label: "Virtual Account", description: "Transfer melalui ATM / mobile banking", icon: Landmark },
  { value: "ewallet", label: "E-Wallet", description: "GoPay, OVO, DANA, ShopeePay", icon: Wallet },
  { value: "credit_card", label: "Kartu Kredit / Debit", description: "Visa, Mastercard, JCB", icon: CreditCard },
]

export default function PaymentPage() {
  const { code } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const queryKey = ["payment", code]

  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () =>
      api.get<PaymentResponse>(`/payments/${code}`).then((r) => ({
        ...r.data,
        // Selisih jam server vs browser agar hitung mundur akurat
        offset: new Date(r.data.server_time).getTime() - Date.now(),
      })),
  })
  const offset = data?.offset ?? 0

  const setPayment = (payment: Payment) =>
    queryClient.setQueryData<PaymentResponse>(queryKey, (old) => (old ? { ...old, booking: { ...old.booking, payment } } : old))

  const selectMethod = useMutation({
    mutationFn: (payment_type: PaymentType) => api.post<Payment>(`/payments/${code}/method`, { payment_type }).then((r) => r.data),
    onSuccess: setPayment,
    onError: (e) => toast.error(errorMessage(e)),
  })

  const simulate = useMutation({
    mutationFn: (result: "success" | "failed") => api.post<{ booking: Booking }>(`/payments/${code}/simulate`, { result }).then((r) => r.data.booking),
    onSuccess: (booking, result) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] })
      if (result === "success" && booking.status === "paid") {
        toast.success("Pembayaran berhasil! E-ticket sudah dikirim ke email Anda.")
        navigate(`/tickets/${booking.booking_code}`, { replace: true })
      } else {
        toast.error("Pembayaran gagal. Silakan pilih metode dan coba lagi.")
        refetch()
      }
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      refetch()
    },
  })

  const cancel = useMutation({
    mutationFn: () => api.post(`/bookings/${code}/cancel`),
    onSuccess: () => {
      toast.success("Pemesanan dibatalkan.")
      queryClient.invalidateQueries({ queryKey: ["bookings"] })
      navigate(`/films/${data?.booking.schedule.film?.slug ?? ""}`, { replace: true })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const remaining = useCountdown(data?.booking.expires_at, offset)

  if (isLoading) return <LoadingState />
  if (error || !data) return <PageContainer><ErrorState error={error} onRetry={refetch} /></PageContainer>

  const { booking } = data
  if (booking.status === "paid") return <Navigate to={`/tickets/${booking.booking_code}`} replace />

  const film = booking.schedule.film!
  const expired = booking.status !== "pending" || remaining <= 0

  if (expired) {
    return (
      <PageContainer className="py-16">
        <EmptyState
          icon={<TimerOff />}
          title={booking.status === "cancelled" ? "Pemesanan dibatalkan" : "Waktu pembayaran habis"}
          description="Kursi sudah dilepas dan dapat dipesan kembali. Silakan ulangi pemesanan."
          action={
            <Button asChild>
              <Link to={`/films/${film.slug}`}>Pesan ulang</Link>
            </Button>
          }
        />
      </PageContainer>
    )
  }

  const payment = booking.payment
  const busy = simulate.isPending || selectMethod.isPending

  return (
    <PageContainer className="max-w-4xl space-y-6">
      <Alert className="border-amber-500/40 bg-amber-500/5">
        <FlaskConical className="text-amber-600" />
        <AlertTitle>Mode Simulasi</AlertTitle>
        <AlertDescription>Halaman ini meniru payment gateway. Tidak ada uang sungguhan yang ditransfer dan tidak ada data kartu yang diminta.</AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pilih metode pembayaran</CardTitle>
              <CardDescription>Kode booking {booking.booking_code}</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={payment?.payment_type ?? ""} onValueChange={(v) => selectMethod.mutate(v as PaymentType)} className="gap-2" disabled={busy}>
                {METHODS.map((m) => (
                  <label
                    key={m.value}
                    htmlFor={m.value}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
                      payment?.payment_type === m.value && "border-primary bg-muted/50",
                    )}
                  >
                    <RadioGroupItem value={m.value} id={m.value} />
                    <div className="flex size-9 items-center justify-center rounded-md bg-muted">
                      <m.icon className="size-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {payment?.payment_type && (
            <Card>
              <CardHeader>
                <CardTitle>Instruksi {PAYMENT_TYPE_LABEL[payment.payment_type]}</CardTitle>
                <CardDescription>Ikuti langkah di bawah, lalu tekan "Bayar Sekarang" untuk mensimulasikan pembayaran berhasil.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <PaymentInstructions payment={payment} />
                <Separator />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button size="lg" className="flex-1" disabled={busy} onClick={() => simulate.mutate("success")}>
                    {simulate.isPending && simulate.variables === "success" && <Spinner />} Bayar Sekarang · {rupiah(booking.total_price)}
                  </Button>
                  <Button size="lg" variant="outline" disabled={busy} onClick={() => simulate.mutate("failed")}>
                    {simulate.isPending && simulate.variables === "failed" && <Spinner />} Simulasikan Gagal
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4 md:sticky md:top-20 md:self-start">
          <Card className={cn(remaining < 120_000 && "ring-amber-500/50")}>
            <CardContent className="space-y-1 text-center">
              <p className="text-xs text-muted-foreground">Selesaikan pembayaran dalam</p>
              <p className={cn("font-mono text-3xl font-semibold tabular-nums", remaining < 120_000 && "text-amber-600")}>{formatRemaining(remaining)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{film.title}</CardTitle>
              <CardDescription>
                {booking.schedule.studio?.cinema?.name} · {booking.schedule.studio?.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Jadwal" value={`${formatDate(booking.schedule.start_time)}, ${formatTime(booking.schedule.start_time)}`} />
              <Row label="Kursi" value={booking.seats.map((s) => `${s.row_label}${s.seat_number}`).join(", ")} />
              <Row label="Tiket" value={`${booking.seat_count} × ${rupiah(booking.schedule.price)}`} />
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{rupiah(booking.total_price)}</span>
              </div>
            </CardContent>
          </Card>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="w-full text-muted-foreground" disabled={busy || cancel.isPending}>
                <XCircle /> Batalkan pemesanan
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Batalkan pemesanan?</AlertDialogTitle>
                <AlertDialogDescription>Kursi yang Anda pilih akan dilepas dan dapat dipesan orang lain.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Kembali</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => cancel.mutate()}>
                  Ya, batalkan
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </PageContainer>
  )
}

function PaymentInstructions({ payment }: { payment: Payment }) {
  const [wallet, setWallet] = useState("GoPay")

  switch (payment.payment_type) {
    case "qris":
      return (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-6">
          <div className="rounded-xl border bg-white p-3">
            <QRCodeSVG value={`SIMULASI-QRIS:${payment.gateway_order_id}:${payment.amount}`} size={160} />
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
            <li>Buka aplikasi bank atau e-wallet Anda.</li>
            <li>Pilih menu scan QR / QRIS.</li>
            <li>Scan kode QR di samping (kode tiruan).</li>
            <li>Konfirmasi pembayaran sebesar {rupiah(payment.amount)}.</li>
          </ol>
        </div>
      )
    case "virtual_account":
      return (
        <div className="space-y-4">
          <div className="rounded-lg bg-muted p-4">
            <p className="text-xs text-muted-foreground">Nomor Virtual Account (Bank Simulasi)</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="font-mono text-xl font-semibold tracking-wider">{payment.va_number}</p>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Salin nomor VA"
                onClick={() => {
                  navigator.clipboard.writeText(payment.va_number ?? "")
                  toast.success("Nomor VA disalin.")
                }}
              >
                <Copy />
              </Button>
            </div>
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
            <li>Buka mobile banking atau datangi ATM.</li>
            <li>Pilih Transfer → Virtual Account.</li>
            <li>Masukkan nomor VA di atas dan pastikan nominal {rupiah(payment.amount)}.</li>
          </ol>
        </div>
      )
    case "ewallet":
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {["GoPay", "OVO", "DANA", "ShopeePay"].map((w) => (
              <Button key={w} variant={wallet === w ? "default" : "outline"} onClick={() => setWallet(w)}>
                {w}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Anda akan diarahkan ke aplikasi {wallet} untuk menyetujui pembayaran (disimulasikan).
          </p>
        </div>
      )
    case "credit_card":
      return (
        <p className="text-sm text-muted-foreground">
          Pada gateway asli, data kartu diisi di halaman aman milik payment gateway. Dalam mode simulasi, data kartu <strong>tidak diminta</strong> — cukup tekan tombol bayar.
        </p>
      )
    default:
      return null
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  )
}

/** Sisa waktu (ms) sampai target, disesuaikan dengan selisih jam server. */
function useCountdown(target: string | undefined, offset: number) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  return target ? new Date(target).getTime() - (now + offset) : 0
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}
