import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { History } from "lucide-react"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { formatDateTime } from "@/lib/format"
import type { ActivityLog, Paginated } from "@/types"
import { SimplePagination } from "./shared"

const ACTIONS: Record<string, { label: string; className: string }> = {
  create: { label: "Tambah", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  update: { label: "Ubah", className: "bg-sky-500/10 text-sky-700 dark:text-sky-400" },
  delete: { label: "Hapus", className: "bg-destructive/10 text-destructive" },
}

const SUBJECTS: Record<string, string> = { Film: "Film", Schedule: "Jadwal", Cinema: "Bioskop", Studio: "Studio", Genre: "Genre", Review: "Review" }

export default function AdminActivityLogsPage() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState("all")
  const [subject, setSubject] = useState("all")

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-logs", page, action, subject],
    queryFn: () =>
      api
        .get<Paginated<ActivityLog>>("/admin/activity-logs", {
          params: { page, action: action === "all" ? undefined : action, subject_type: subject === "all" ? undefined : subject },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <AdminPageHeader title="Log Aktivitas" description="Riwayat perubahan data yang dilakukan oleh admin." />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Select
              value={action}
              onValueChange={(v) => {
                setAction(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua aksi</SelectItem>
                {Object.entries(ACTIONS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={subject}
              onValueChange={(v) => {
                setSubject(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua data</SelectItem>
                {Object.entries(SUBJECTS).map(([k, v]) => (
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
            <EmptyState icon={<History />} title="Belum ada aktivitas" description="Perubahan data oleh admin akan tercatat di sini." />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Admin</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Keterangan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(log.created_at)}</TableCell>
                      <TableCell>{log.user?.name ?? "-"}</TableCell>
                      <TableCell>
                        <Badge className={ACTIONS[log.action]?.className}>{ACTIONS[log.action]?.label ?? log.action}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-normal">{log.description}</TableCell>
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
