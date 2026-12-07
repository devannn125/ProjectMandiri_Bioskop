import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Receipt, Search } from "lucide-react"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { BookingStatusBadge } from "@/components/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { BOOKING_STATUS_LABEL, formatDateTime, PAYMENT_TYPE_LABEL, rupiah } from "@/lib/format"
import type { Booking, Paginated } from "@/types"
import { SimplePagination } from "./shared"

export default function AdminBookingsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [selected, setSelected] = useState<Booking | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-bookings", page, search, status],
    queryFn: () =>
      api
        .get<Paginated<Booking>>("/admin/bookings", { params: { page, search: search || undefined, status: status === "all" ? undefined : status } })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <AdminPageHeader title="Transaksi" description="Semua pemesanan tiket beserta status pembayarannya." />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Cari kode booking, nama, atau email..."
                className="pl-8"
              />
            </div>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                {Object.entries(BOOKING_STATUS_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton className="h-64" />
          ) : !data?.data.length ? (
            <EmptyState icon={<Receipt />} title="Tidak ada transaksi" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode</TableHead>
                    <TableHead>Pelanggan</TableHead>
                    <TableHead className="hidden lg:table-cell">Film</TableHead>
                    <TableHead className="hidden md:table-cell">Dibuat</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((b) => (
                    <TableRow key={b.id} className="cursor-pointer" onClick={() => setSelected(b)}>
                      <TableCell className="font-mono text-xs">{b.booking_code}</TableCell>
                      <TableCell>
                        <p className="font-medium">{b.user?.name}</p>
                        <p className="text-xs text-muted-foreground">{b.user?.email}</p>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{b.schedule.film?.title}</TableCell>
                      <TableCell className="hidden md:table-cell">{formatDateTime(b.created_at)}</TableCell>
                      <TableCell>
                        <BookingStatusBadge status={b.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{rupiah(b.total_price)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <SimplePagination page={data.current_page} lastPage={data.last_page} total={data.total} onChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="font-mono">{selected.booking_code}</DialogTitle>
                <DialogDescription>Detail pemesanan</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Status</span>
                  <BookingStatusBadge status={selected.status} />
                </div>
                <Detail label="Pelanggan" value={`${selected.user?.name} (${selected.user?.email})`} />
                <Detail label="Film" value={selected.schedule.film?.title ?? "-"} />
                <Detail label="Bioskop" value={`${selected.schedule.studio?.cinema?.name} · ${selected.schedule.studio?.name}`} />
                <Detail label="Jadwal" value={formatDateTime(selected.schedule.start_time)} />
                <Detail label="Kursi" value={selected.seats.map((s) => `${s.row_label}${s.seat_number}`).join(", ") || "-"} />
                <Separator />
                <Detail label="Dibuat" value={formatDateTime(selected.created_at)} />
                <Detail label="Dibayar" value={selected.paid_at ? formatDateTime(selected.paid_at) : "-"} />
                <Detail label="Metode" value={selected.payment?.payment_type ? PAYMENT_TYPE_LABEL[selected.payment.payment_type] : "-"} />
                <Detail label="Order ID" value={selected.payment?.gateway_order_id ?? "-"} mono />
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{rupiah(selected.total_price)}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={mono ? "text-right font-mono text-xs" : "text-right"}>{value}</span>
    </div>
  )
}
