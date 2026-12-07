import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { subDays } from "date-fns"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Armchair, Download, Receipt, Ticket, Wallet } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { ErrorState, LoadingState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, errorMessage } from "@/lib/api"
import { formatShortDate, rupiah, toApiDate } from "@/lib/format"
import type { Cinema, Film, SalesReport } from "@/types"
import { compactRupiah, DatePicker, StatCard } from "./shared"

const chartConfig = {
  revenue: { label: "Pendapatan", color: "var(--chart-2)" },
} satisfies ChartConfig

export default function AdminReportsPage() {
  const [from, setFrom] = useState(() => subDays(new Date(), 29))
  const [to, setTo] = useState(() => new Date())
  const [filmId, setFilmId] = useState("all")
  const [cinemaId, setCinemaId] = useState("all")
  const [exporting, setExporting] = useState(false)

  const params = {
    from: toApiDate(from),
    to: toApiDate(to),
    film_id: filmId === "all" ? undefined : filmId,
    cinema_id: cinemaId === "all" ? undefined : cinemaId,
  }

  const { data: films } = useQuery({ queryKey: ["admin-films", "", "all"], queryFn: () => api.get<Film[]>("/admin/films").then((r) => r.data) })
  const { data: cinemas } = useQuery({ queryKey: ["cinemas"], queryFn: () => api.get<Cinema[]>("/cinemas").then((r) => r.data) })

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-report", params],
    queryFn: () => api.get<SalesReport>("/admin/reports/sales", { params }).then((r) => r.data),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  })

  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await api.get("/admin/reports/sales/export", { params, responseType: "blob" })
      const url = URL.createObjectURL(res.data as Blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `laporan-penjualan_${params.from}_${params.to}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast.error(errorMessage(e, "Gagal mengunduh laporan."))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Laporan Penjualan"
        description="Penjualan tiket berdasarkan tanggal pembayaran. Data diperbarui otomatis setiap menit."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={exporting}>
            {exporting ? <Spinner /> : <Download />} Export CSV
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2">
          <DatePicker value={from} onChange={(d) => setFrom(d > to ? to : d)} className="flex-1 lg:w-48" />
          <span className="text-sm text-muted-foreground">s/d</span>
          <DatePicker value={to} onChange={(d) => setTo(d < from ? from : d)} className="flex-1 lg:w-48" />
        </div>
        <Select value={filmId} onValueChange={setFilmId}>
          <SelectTrigger className="lg:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua film</SelectItem>
            {films?.map((f) => (
              <SelectItem key={f.id} value={String(f.id)}>
                {f.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={cinemaId} onValueChange={setCinemaId}>
          <SelectTrigger className="lg:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua bioskop</SelectItem>
            {cinemas?.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isFetching && <Spinner className="text-muted-foreground" />}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading || !data ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total pendapatan" value={rupiah(data.summary.revenue)} icon={<Wallet />} />
            <StatCard title="Tiket terjual" value={data.summary.tickets_sold.toLocaleString("id-ID")} icon={<Ticket />} />
            <StatCard title="Transaksi lunas" value={data.summary.bookings_paid.toLocaleString("id-ID")} icon={<Receipt />} />
            <StatCard title="Tingkat okupansi" value={`${data.summary.occupancy.toLocaleString("id-ID")}%`} description="Tiket terjual ÷ kapasitas jadwal yang sudah tayang" icon={<Armchair />} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Pendapatan harian</CardTitle>
              <CardDescription>
                {formatShortDate(from)} – {formatShortDate(to)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
                <BarChart data={data.daily} margin={{ left: 4, right: 4 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={(v) => formatShortDate(v).replace(/ \d{4}$/, "")} />
                  <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={compactRupiah} />
                  <ChartTooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={<ChartTooltipContent labelFormatter={(v) => formatShortDate(String(v))} formatter={(v) => rupiah(Number(v))} />}
                  />
                  <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <BreakdownTable title="Per film" rows={data.by_film.map((r) => ({ key: r.film_id, name: r.title, tickets: r.tickets, revenue: r.revenue }))} total={data.summary.revenue} />
            <BreakdownTable title="Per bioskop" rows={data.by_cinema.map((r) => ({ key: r.cinema_id, name: r.name, tickets: r.tickets, revenue: r.revenue }))} total={data.summary.revenue} />
          </div>
        </div>
      )}
    </>
  )
}

function BreakdownTable({ title, rows, total }: { title: string; rows: { key: number; name: string; tickets: number; revenue: number }[]; total: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada data pada periode ini.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead className="text-right">Tiket</TableHead>
                <TableHead className="text-right">Pendapatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.key}>
                  <TableCell>
                    <p className="font-medium">{r.name}</p>
                    <div className="mt-1 h-1 w-full max-w-40 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary/70" style={{ width: `${total ? (r.revenue / total) * 100 : 0}%` }} />
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.tickets.toLocaleString("id-ID")}</TableCell>
                  <TableCell className="text-right tabular-nums">{rupiah(r.revenue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
