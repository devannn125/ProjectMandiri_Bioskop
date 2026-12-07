import { useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { MessageSquareText, Search } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { StarRating } from "@/components/star-rating"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, errorMessage } from "@/lib/api"
import { formatShortDate } from "@/lib/format"
import type { Paginated, Review } from "@/types"
import { ConfirmDelete, SimplePagination } from "./shared"

export default function AdminReviewsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [rating, setRating] = useState("all")

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-reviews", page, search, rating],
    queryFn: () =>
      api
        .get<Paginated<Review>>("/admin/reviews", { params: { page, search: search || undefined, rating: rating === "all" ? undefined : rating } })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: (r: Review) => api.delete(`/admin/reviews/${r.id}`),
    onSuccess: () => {
      toast.success("Review dihapus.")
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <>
      <AdminPageHeader title="Review" description="Moderasi review dari penonton. Hapus review yang melanggar aturan." />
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
                placeholder="Cari isi review atau nama pengguna..."
                className="pl-8"
              />
            </div>
            <Select
              value={rating}
              onValueChange={(v) => {
                setRating(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua rating</SelectItem>
                {[5, 4, 3, 2, 1].map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {r} bintang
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
            <EmptyState icon={<MessageSquareText />} title="Tidak ada review" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pengguna</TableHead>
                    <TableHead>Film</TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead className="hidden md:table-cell">Tanggal</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.user.name}</TableCell>
                      <TableCell>{r.film?.title}</TableCell>
                      <TableCell className="max-w-md">
                        <StarRating value={r.rating} />
                        <p className="mt-1 line-clamp-2 text-sm whitespace-normal text-muted-foreground">{r.content}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{formatShortDate(r.created_at)}</TableCell>
                      <TableCell>
                        <ConfirmDelete title="Hapus review ini?" description={`Review dari ${r.user.name} akan dihapus permanen.`} onConfirm={() => remove.mutate(r)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <SimplePagination page={data.current_page} lastPage={data.last_page} total={data.total} onChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}
