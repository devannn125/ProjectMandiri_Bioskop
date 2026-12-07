import { useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Pencil, Plus, Tags, X } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, errorMessage } from "@/lib/api"
import type { Genre } from "@/types"
import { ConfirmDelete } from "./shared"

export default function AdminGenresPage() {
  const queryClient = useQueryClient()
  const [name, setName] = useState("")
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState("")

  const { data: genres, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-genres"],
    queryFn: () => api.get<Genre[]>("/admin/genres").then((r) => r.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-genres"] })
    queryClient.invalidateQueries({ queryKey: ["genres"] })
  }

  const create = useMutation({
    mutationFn: () => api.post("/admin/genres", { name }),
    onSuccess: () => {
      toast.success("Genre ditambahkan.")
      setName("")
      invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const update = useMutation({
    mutationFn: () => api.put(`/admin/genres/${editId}`, { name: editName }),
    onSuccess: () => {
      toast.success("Genre diperbarui.")
      setEditId(null)
      invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: (g: Genre) => api.delete(`/admin/genres/${g.id}`),
    onSuccess: () => {
      toast.success("Genre dihapus.")
      invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const onCreate = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim()) create.mutate()
  }

  return (
    <div className="max-w-2xl">
      <AdminPageHeader title="Genre" description="Kategori yang dipakai untuk mengelompokkan dan memfilter film." />
      <Card>
        <CardContent className="space-y-4">
          <form onSubmit={onCreate} className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama genre baru" aria-label="Nama genre baru" />
            <Button type="submit" disabled={create.isPending || !name.trim()}>
              <Plus /> Tambah
            </Button>
          </form>

          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton className="h-64" />
          ) : !genres?.length ? (
            <EmptyState icon={<Tags />} title="Belum ada genre" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead className="text-right">Jumlah film</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {genres.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell>
                      {editId === g.id ? (
                        <Input
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") update.mutate()
                            if (e.key === "Escape") setEditId(null)
                          }}
                          className="h-7"
                        />
                      ) : (
                        <span className="font-medium">{g.name}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{g.films_count}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {editId === g.id ? (
                          <>
                            <Button variant="ghost" size="icon-sm" onClick={() => update.mutate()} aria-label="Simpan">
                              <Check />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setEditId(null)} aria-label="Batal">
                              <X />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Edit"
                              onClick={() => {
                                setEditId(g.id)
                                setEditName(g.name)
                              }}
                            >
                              <Pencil />
                            </Button>
                            <ConfirmDelete title={`Hapus genre ${g.name}?`} description="Genre akan dilepas dari semua film yang memakainya." onConfirm={() => remove.mutate(g)} />
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
