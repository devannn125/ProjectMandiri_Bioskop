import { useEffect, useMemo, useState, type FormEvent } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarClock, Info, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, errorMessage, fieldErrors } from "@/lib/api"
import { formatTime, rupiah, toApiDate } from "@/lib/format"
import type { Cinema, Film, Schedule, Studio } from "@/types"
import { ConfirmDelete, DatePicker } from "./shared"

export default function AdminSchedulesPage() {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(new Date())
  const [cinemaId, setCinemaId] = useState("all")
  const [filmId, setFilmId] = useState("all")
  const [editing, setEditing] = useState<Schedule | "new" | null>(null)

  const { data: cinemas } = useQuery({ queryKey: ["admin-cinemas"], queryFn: () => api.get<Cinema[]>("/admin/cinemas").then((r) => r.data) })
  const { data: films } = useQuery({ queryKey: ["admin-films", "", "all"], queryFn: () => api.get<Film[]>("/admin/films").then((r) => r.data) })

  const { data: schedules, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-schedules", toApiDate(date), cinemaId, filmId],
    queryFn: () =>
      api
        .get<Schedule[]>("/admin/schedules", {
          params: { date: toApiDate(date), cinema_id: cinemaId === "all" ? undefined : cinemaId, film_id: filmId === "all" ? undefined : filmId },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: (s: Schedule) => api.delete(`/admin/schedules/${s.id}`),
    onSuccess: () => {
      toast.success("Jadwal dihapus.")
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <>
      <AdminPageHeader
        title="Jadwal Tayang"
        description="Atur jadwal film di setiap studio. Sistem otomatis menolak jadwal yang bentrok."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus /> Tambah jadwal
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row">
            <DatePicker value={date} onChange={setDate} className="md:w-56" />
            <Select value={cinemaId} onValueChange={setCinemaId}>
              <SelectTrigger className="md:w-60">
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
            <Select value={filmId} onValueChange={setFilmId}>
              <SelectTrigger className="md:w-60">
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
          </div>

          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton className="h-64" />
          ) : !schedules?.length ? (
            <EmptyState icon={<CalendarClock />} title="Tidak ada jadwal" description="Belum ada jadwal pada tanggal dan filter ini." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jam</TableHead>
                  <TableHead>Film</TableHead>
                  <TableHead className="hidden md:table-cell">Bioskop · Studio</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="hidden sm:table-cell">Terjual</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((s) => {
                  const capacity = s.studio?.capacity ?? 0
                  const sold = s.booked_seats_count ?? 0
                  const past = new Date(s.start_time) < new Date()
                  return (
                    <TableRow key={s.id} className={past ? "text-muted-foreground" : ""}>
                      <TableCell className="font-medium tabular-nums">
                        {formatTime(s.start_time)}–{formatTime(s.end_time)}
                      </TableCell>
                      <TableCell>{s.film?.title}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {s.studio?.cinema?.name} · {s.studio?.name}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{rupiah(s.price)}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${capacity ? (sold / capacity) * 100 : 0}%` }} />
                          </div>
                          <span className="text-xs tabular-nums">
                            {sold}/{capacity}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => setEditing(s)} aria-label="Edit" disabled={past}>
                            <Pencil />
                          </Button>
                          <ConfirmDelete
                            title="Hapus jadwal ini?"
                            description="Pemesanan yang belum dibayar akan dibatalkan. Jadwal yang sudah memiliki tiket terjual tidak dapat dihapus."
                            onConfirm={() => remove.mutate(s)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ScheduleFormDialog schedule={editing} defaultDate={date} cinemas={cinemas ?? []} films={(films ?? []).filter((f) => f.status !== "ended")} onClose={() => setEditing(null)} />
    </>
  )
}

function ScheduleFormDialog({
  schedule,
  defaultDate,
  cinemas,
  films,
  onClose,
}: {
  schedule: Schedule | "new" | null
  defaultDate: Date
  cinemas: Cinema[]
  films: Film[]
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const isEdit = schedule !== null && schedule !== "new"
  const [form, setForm] = useState({ film_id: "", studio_id: "", date: "", time: "", price: "40000" })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (schedule === null) return
    setErrors({})
    if (schedule === "new") {
      setForm({ film_id: "", studio_id: "", date: toApiDate(defaultDate), time: "19:00", price: "40000" })
    } else {
      const start = new Date(schedule.start_time)
      setForm({
        film_id: String(schedule.film_id),
        studio_id: String(schedule.studio_id),
        date: toApiDate(start),
        time: formatTime(start),
        price: String(schedule.price),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule])

  const selectedFilm = films.find((f) => String(f.id) === form.film_id)
  const endTime = useMemo(() => {
    if (!selectedFilm || !form.date || !form.time) return null
    const start = new Date(`${form.date}T${form.time}`)
    return new Date(start.getTime() + selectedFilm.duration_minutes * 60_000)
  }, [selectedFilm, form.date, form.time])

  const save = useMutation({
    mutationFn: () => {
      const body = { film_id: form.film_id, studio_id: form.studio_id, start_time: `${form.date} ${form.time}`, price: form.price }
      return isEdit ? api.put(`/admin/schedules/${schedule.id}`, body) : api.post("/admin/schedules", body)
    },
    onSuccess: () => {
      toast.success(isEdit ? "Jadwal diperbarui." : "Jadwal ditambahkan.")
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] })
      onClose()
    },
    onError: (e) => {
      const fe = fieldErrors(e)
      setErrors(Object.keys(fe).length ? fe : { form: errorMessage(e) })
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    save.mutate()
  }

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }))

  return (
    <Dialog open={schedule !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit jadwal" : "Tambah jadwal"}</DialogTitle>
          <DialogDescription>Jam selesai dihitung otomatis dari durasi film. Jeda antar jadwal minimal 15 menit.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit}>
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.film_id}>
              <FieldLabel>Film</FieldLabel>
              <Select value={form.film_id} onValueChange={(v) => set("film_id", v)}>
                <SelectTrigger aria-invalid={!!errors.film_id}>
                  <SelectValue placeholder="Pilih film" />
                </SelectTrigger>
                <SelectContent>
                  {films.map((f) => (
                    <SelectItem key={f.id} value={String(f.id)}>
                      {f.title} ({f.duration_minutes} mnt)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.film_id && <FieldError>{errors.film_id}</FieldError>}
            </Field>

            <Field data-invalid={!!errors.studio_id}>
              <FieldLabel>Studio</FieldLabel>
              <Select value={form.studio_id} onValueChange={(v) => set("studio_id", v)}>
                <SelectTrigger aria-invalid={!!errors.studio_id}>
                  <SelectValue placeholder="Pilih bioskop & studio" />
                </SelectTrigger>
                <SelectContent>
                  {cinemas.map((c) => (
                    <SelectGroup key={c.id}>
                      <SelectLabel>{c.name}</SelectLabel>
                      {c.studios?.map((s: Studio) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name} · {s.capacity} kursi
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              {errors.studio_id && <FieldError>{errors.studio_id}</FieldError>}
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.start_time}>
                <FieldLabel htmlFor="date">Tanggal</FieldLabel>
                <Input id="date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
              </Field>
              <Field data-invalid={!!errors.start_time}>
                <FieldLabel htmlFor="time">Jam mulai</FieldLabel>
                <Input id="time" type="time" value={form.time} onChange={(e) => set("time", e.target.value)} />
                {endTime && <FieldDescription>Selesai pukul {formatTime(endTime)}</FieldDescription>}
              </Field>
            </div>
            {errors.start_time && (
              <Alert variant="destructive">
                <Info />
                <AlertDescription>{errors.start_time}</AlertDescription>
              </Alert>
            )}

            <Field data-invalid={!!errors.price}>
              <FieldLabel htmlFor="price">Harga tiket (Rp)</FieldLabel>
              <Input id="price" type="number" min={0} step={1000} value={form.price} onChange={(e) => set("price", e.target.value)} />
              {errors.price && <FieldError>{errors.price}</FieldError>}
            </Field>

            {errors.form && <FieldError>{errors.form}</FieldError>}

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
