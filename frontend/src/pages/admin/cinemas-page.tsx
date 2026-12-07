import { useEffect, useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Building2, MapPin, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, errorMessage, fieldErrors } from "@/lib/api"
import type { Cinema, Studio } from "@/types"
import { ConfirmDelete } from "./shared"

type StudioTarget = { cinema: Cinema; studio?: Studio }

export default function AdminCinemasPage() {
  const queryClient = useQueryClient()
  const [cinemaTarget, setCinemaTarget] = useState<Cinema | "new" | null>(null)
  const [studioTarget, setStudioTarget] = useState<StudioTarget | null>(null)

  const { data: cinemas, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-cinemas"],
    queryFn: () => api.get<Cinema[]>("/admin/cinemas").then((r) => r.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-cinemas"] })
    queryClient.invalidateQueries({ queryKey: ["cinemas"] })
  }

  const removeCinema = useMutation({
    mutationFn: (c: Cinema) => api.delete(`/admin/cinemas/${c.id}`),
    onSuccess: () => {
      toast.success("Bioskop dihapus.")
      invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const removeStudio = useMutation({
    mutationFn: (s: Studio) => api.delete(`/admin/studios/${s.id}`),
    onSuccess: () => {
      toast.success("Studio dihapus.")
      invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <>
      <AdminPageHeader
        title="Bioskop & Studio"
        description="Kelola cabang bioskop, studio, dan denah kursinya."
        actions={
          <Button onClick={() => setCinemaTarget("new")}>
            <Plus /> Tambah bioskop
          </Button>
        }
      />

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : !cinemas?.length ? (
        <EmptyState icon={<Building2 />} title="Belum ada bioskop" description="Tambahkan cabang bioskop pertama Anda." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cinemas.map((cinema) => (
            <Card key={cinema.id}>
              <CardHeader>
                <CardTitle>{cinema.name}</CardTitle>
                <CardDescription className="flex items-start gap-1">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" /> {cinema.address}, {cinema.city}
                </CardDescription>
                <CardAction className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => setCinemaTarget(cinema)} aria-label="Edit bioskop">
                    <Pencil />
                  </Button>
                  <ConfirmDelete
                    title={`Hapus ${cinema.name}?`}
                    description="Semua studio di bioskop ini juga akan dihapus. Bioskop yang sudah memiliki jadwal tidak dapat dihapus."
                    onConfirm={() => removeCinema.mutate(cinema)}
                  />
                </CardAction>
              </CardHeader>
              <CardContent className="space-y-3">
                {cinema.studios?.length ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Studio</TableHead>
                        <TableHead>Denah</TableHead>
                        <TableHead className="text-right">Kapasitas</TableHead>
                        <TableHead className="text-right">Jadwal</TableHead>
                        <TableHead className="w-20" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cinema.studios.map((studio) => (
                        <TableRow key={studio.id}>
                          <TableCell className="font-medium">{studio.name}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {studio.rows} baris × {studio.seats_per_row}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{studio.capacity}</TableCell>
                          <TableCell className="text-right tabular-nums">{studio.schedules_count}</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon-sm" onClick={() => setStudioTarget({ cinema, studio })} aria-label="Edit studio">
                                <Pencil />
                              </Button>
                              <ConfirmDelete
                                title={`Hapus ${studio.name}?`}
                                description="Studio yang sudah memiliki jadwal tidak dapat dihapus."
                                onConfirm={() => removeStudio.mutate(studio)}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">Belum ada studio.</p>
                )}
                <Button variant="outline" size="sm" onClick={() => setStudioTarget({ cinema })}>
                  <Plus /> Tambah studio
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CinemaDialog target={cinemaTarget} onClose={() => setCinemaTarget(null)} onSaved={invalidate} />
      <StudioDialog target={studioTarget} onClose={() => setStudioTarget(null)} onSaved={invalidate} />
    </>
  )
}

function CinemaDialog({ target, onClose, onSaved }: { target: Cinema | "new" | null; onClose: () => void; onSaved: () => void }) {
  const isEdit = target !== null && target !== "new"
  const [form, setForm] = useState({ name: "", city: "", address: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (target === null) return
    setErrors({})
    setForm(target === "new" ? { name: "", city: "", address: "" } : { name: target.name, city: target.city, address: target.address })
  }, [target])

  const save = useMutation({
    mutationFn: () => (isEdit ? api.put(`/admin/cinemas/${target.id}`, form) : api.post("/admin/cinemas", form)),
    onSuccess: () => {
      toast.success(isEdit ? "Bioskop diperbarui." : "Bioskop ditambahkan.")
      onSaved()
      onClose()
    },
    onError: (e) => setErrors(fieldErrors(e)),
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  const fields = [
    ["name", "Nama bioskop"],
    ["city", "Kota"],
    ["address", "Alamat"],
  ] as const

  return (
    <Dialog open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit bioskop" : "Tambah bioskop"}</DialogTitle>
          <DialogDescription>Informasi cabang bioskop yang tampil di halaman jadwal.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup className="gap-5">
            {fields.map(([key, label]) => (
              <Field key={key} data-invalid={!!errors[key]}>
                <FieldLabel htmlFor={key}>{label}</FieldLabel>
                <Input id={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} aria-invalid={!!errors[key]} />
                {errors[key] && <FieldError>{errors[key]}</FieldError>}
              </Field>
            ))}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Spinner />} Simpan
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StudioDialog({ target, onClose, onSaved }: { target: StudioTarget | null; onClose: () => void; onSaved: () => void }) {
  const isEdit = !!target?.studio
  const [form, setForm] = useState({ name: "", rows: "8", seats_per_row: "10" })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!target) return
    setErrors({})
    const s = target.studio
    setForm(
      s
        ? { name: s.name, rows: String(s.rows), seats_per_row: String(s.seats_per_row) }
        : { name: `Studio ${(target.cinema.studios?.length ?? 0) + 1}`, rows: "8", seats_per_row: "10" },
    )
  }, [target])

  const save = useMutation({
    mutationFn: () => {
      const body = { ...form, cinema_id: target!.cinema.id }
      return isEdit ? api.put(`/admin/studios/${target!.studio!.id}`, body) : api.post("/admin/studios", body)
    },
    onSuccess: () => {
      toast.success(isEdit ? "Studio diperbarui." : "Studio ditambahkan.")
      onSaved()
      onClose()
    },
    onError: (e) => {
      const fe = fieldErrors(e)
      setErrors(Object.keys(fe).length ? fe : { form: errorMessage(e) })
    },
  })

  const rows = Math.min(Number(form.rows) || 0, 26)
  const perRow = Math.min(Number(form.seats_per_row) || 0, 30)
  const layoutError = errors.rows || errors.seats_per_row || errors.form

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <Dialog open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit studio" : "Tambah studio"}</DialogTitle>
          <DialogDescription>{target?.cinema.name}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="studio-name">Nama studio</FieldLabel>
              <Input id="studio-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.rows}>
                <FieldLabel htmlFor="rows">Jumlah baris</FieldLabel>
                <Input id="rows" type="number" min={1} max={26} value={form.rows} onChange={(e) => setForm({ ...form, rows: e.target.value })} />
                <FieldDescription>Baris A–Z (maks. 26)</FieldDescription>
              </Field>
              <Field data-invalid={!!errors.seats_per_row}>
                <FieldLabel htmlFor="per-row">Kursi per baris</FieldLabel>
                <Input id="per-row" type="number" min={1} max={30} value={form.seats_per_row} onChange={(e) => setForm({ ...form, seats_per_row: e.target.value })} />
                <FieldDescription>Maks. 30</FieldDescription>
              </Field>
            </div>
            {layoutError && <FieldError>{layoutError}</FieldError>}

            {rows > 0 && perRow > 0 && (
              <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
                <div className="mx-auto h-1 w-2/3 rounded-full bg-foreground/30" />
                <div className="mx-auto flex w-max flex-col gap-1 pt-2">
                  {Array.from({ length: rows }, (_, r) => (
                    <div key={r} className="flex gap-1">
                      {Array.from({ length: perRow }, (_, c) => (
                        <span key={c} className="size-2.5 rounded-[3px] bg-foreground/20" />
                      ))}
                    </div>
                  ))}
                </div>
                <p className="text-center text-xs text-muted-foreground">Kapasitas {rows * perRow} kursi</p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Spinner />} Simpan
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
