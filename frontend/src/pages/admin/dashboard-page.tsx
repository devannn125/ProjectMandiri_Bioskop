import { Link } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ArrowRight, CalendarClock, Clapperboard, Clock, Ticket, Wallet } from "lucide-react"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { ErrorState, LoadingState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { api } from "@/lib/api"
import { formatDateTime, formatShortDate, rupiah } from "@/lib/format"
import type { Booking } from "@/types"
import { compactRupiah, StatCard } from "./shared"

interface Dashboard {
  revenue_today: number
  tickets_today: number
  pending_bookings: number
  films_now_showing: number
  schedules_today: number
  chart: { date: string; revenue: number; tickets: number }[]
  recent_bookings: (Booking & { user: { id: number; name: string } })[]
}

const chartConfig = {
  revenue: { label: "Pendapatan", color: "var(--chart-2)" },
} satisfies ChartConfig

export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => api.get<Dashboard>("/admin/dashboard").then((r) => r.data),
    refetchInterval: 60_000,
  })

  if (isLoading) return <LoadingState />
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />

  const weekRevenue = data.chart.reduce((sum, d) => sum + d.revenue, 0)

  return (
    <>
      <AdminPageHeader title="Dashboard" description="Ringkasan penjualan dan aktivitas hari ini." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Pendapatan hari ini" value={rupiah(data.revenue_today)} icon={<Wallet />} />
        <StatCard title="Tiket terjual hari ini" value={data.tickets_today.toLocaleString("id-ID")} icon={<Ticket />} />
        <StatCard title="Jadwal tayang hari ini" value={String(data.schedules_today)} description={`${data.films_now_showing} film sedang tayang`} icon={<CalendarClock />} />
        <StatCard title="Menunggu pembayaran" value={String(data.pending_bookings)} description="Booking aktif yang belum dibayar" icon={<Clock />} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader>
            <CardTitle>Pendapatan 7 hari terakhir</CardTitle>
            <CardDescription>Total {rupiah(weekRevenue)}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
              <AreaChart data={data.chart} margin={{ left: 4, right: 12 }}>
                <defs>
                  <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v) => formatShortDate(v).replace(/ \d{4}$/, "")} />
                <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={compactRupiah} />
                <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => formatShortDate(String(v))} formatter={(v) => rupiah(Number(v))} />} />
                <Area dataKey="revenue" type="monotone" stroke="var(--color-revenue)" strokeWidth={2} fill="url(#fillRevenue)" />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaksi terbaru</CardTitle>
            <CardDescription>Pembayaran yang baru masuk</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.recent_bookings.map((b) => (
              <div key={b.id} className="flex items-center gap-3 text-sm">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Clapperboard className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{b.user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {b.schedule.film?.title} · {b.seat_count} tiket · {b.paid_at && formatDateTime(b.paid_at)}
                  </p>
                </div>
                <span className="font-medium tabular-nums">{rupiah(b.total_price)}</span>
              </div>
            ))}
            <Button variant="outline" className="w-full" asChild>
              <Link to="/admin/bookings">
                Lihat semua transaksi <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
