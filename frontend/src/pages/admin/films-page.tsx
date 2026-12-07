import { useEffect, useState, type FormEvent } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Clapperboard, ImageUp, Pencil, Plus, Search, Star } from "lucide-react"
import { toast } from "sonner"
import { FilmPoster } from "@/components/film-poster"
import { AdminPageHeader } from "@/components/layout/admin-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { FilmStatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage, fieldErrors } from "@/lib/api"
import { formatDuration, formatShortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Film, Genre } from "@/types"
import { ConfirmDelete } from "./shared"

export default function AdminFilmsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [editing, setEditing] = useState<Film | "new" | null>(null)

  const { data: films, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-films", search, status],
    queryFn: () =>
      api.get<Film[]>("/admin/films", { params: { search: search || undefined, status: status === "all" ? undefined : status } }).then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: (film: Film) => api.delete(`/admin/films/${film.id}`),
    onSuccess: () => {
      toast.success("Film dihapus.")
      queryClient.invalidateQueries({ queryKey: ["admin-films"] })
      queryClient.invalidateQueries({ queryKey: ["films"] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <>
      <AdminPageHeader
        title="Film"
        description="Kelola daftar film, poster, dan status penayangan."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus /> Tambah film
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari judul..." className="pl-8" />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="now_showing">Sedang Tayang</SelectItem>
                <SelectItem value="coming_soon">Segera Tayang</SelectItem>
                <SelectItem value="ended">Selesai Tayang</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton className="h-64" />
          ) : !films?.length ? (
            <EmptyState icon={<Clapperboard />} title="Belum ada film" description="Tambahkan film pertama Anda." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Film</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Durasi</TableHead>
                  <TableHead className="hidden lg:table-cell">Rilis</TableHead>
                  <TableHead className="hidden md:table-cell">Rating</TableHead>
                  <TableHead className="hidden lg:table-cell text-right">Jadwal</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {films.map((film) => (
                  <TableRow key={film.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <FilmPoster film={film} className="w-10 shrink-0 rounded-md" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{film.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {film.age_rating} · {film.genres.map((g) => g.name).join(", ")}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <FilmStatusBadge status={film.status} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{formatDuration(film.duration_minutes)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{formatShortDate(film.release_date)}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="flex items-center gap-1">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {film.rating_avg?.toFixed(1) ?? "–"} <span className="text-muted-foreground">({film.reviews_count})</span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-right tabular-nums">{film.schedules_count}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => setEditing(film)} aria-label="Edit">
                          <Pencil />
                        </Button>
                        <ConfirmDelete
                          title={`Hapus "${film.title}"?`}
                          description="Film akan disembunyikan dari website. Riwayat transaksi tetap tersimpan untuk laporan."
                          onConfirm={() => remove.mutate(film)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <FilmFormDialog film={editing} onClose={() => setEditing(null)} />
    </>
  )
}

type FormState = {
  title: string
  synopsis: string
  duration_minutes: string
  age_rating: string
  release_date: string
  trailer_url: string
  status: string
  genre_ids: number[]
}

const emptyForm: FormState = {
  title: "",
  synopsis: "",
  duration_minutes: "",
  age_rating: "SU",
  release_date: "",
  trailer_url: "",
  status: "coming_soon",
  genre_ids: [],
}

function FilmFormDialog({ film, onClose }: { film: Film | "new" | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const isEdit = film !== null && film !== "new"
  const [form, setForm] = useState<FormState>(emptyForm)
  const [poster, setPoster] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: genres } = useQuery({ queryKey: ["genres"], queryFn: () => api.get<Genre[]>("/genres").then((r) => r.data), enabled: film !== null })

  useEffect(() => {
    if (film === null) return
    setErrors({})
    setPoster(null)
    if (film === "new") {
      setForm(emptyForm)
      setPreview(null)
    } else {
      setForm({
        title: film.title,
        synopsis: film.synopsis,
        duration_minutes: String(film.duration_minutes),
        age_rating: film.age_rating,
        release_date: film.release_date,
        trailer_url: film.trailer_url ?? "",
        status: film.status,
        genre_ids: film.genres.map((g) => g.id),
      })
      setPreview(film.poster_url)
    }
  }, [film])

  const save = useMutation({
    mutationFn: () => {
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (k === "genre_ids") (v as number[]).forEach((id) => body.append("genre_ids[]", String(id)))
        else body.append(k, String(v))
      })
      if (poster) body.append("poster", poster)
      if (isEdit) body.append("_method", "PUT")
      return api.post(isEdit ? `/admin/films/${film.id}` : "/admin/films", body)
    },
    onSuccess: () => {
      toast.success(isEdit ? "Film diperbarui." : "Film ditambahkan.")
      queryClient.invalidateQueries({ queryKey: ["admin-films"] })
      queryClient.invalidateQueries({ queryKey: ["films"] })
      onClose()
    },
    onError: (e) => {
      const fe = fieldErrors(e)
      setErrors(Object.keys(fe).length ? fe : { form: errorMessage(e) })
    },
  })

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))
  const toggleGenre = (id: number) =>
    set("genre_ids", form.genre_ids.includes(id) ? form.genre_ids.filter((g) => g !== id) : [...form.genre_ids, id])

  const onPoster = (file: File | undefined) => {
    if (!file) return
    setPoster(file)
    setPreview(URL.createObjectURL(file))
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    save.mutate()
  }

  const err = (key: string) => errors[key] && <FieldError>{errors[key]}</FieldError>

  return (
    <Dialog open={film !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit film" : "Tambah film"}</DialogTitle>
          <DialogDescription>Lengkapi informasi film. Kolom bertanda * wajib diisi.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-[180px_1fr]">
          <Field data-invalid={!!errors.poster}>
            <FieldLabel>Poster</FieldLabel>
            <label className="group relative block cursor-pointer">
              {preview ? (
                <img src={preview} alt="Pratinjau poster" className="aspect-[2/3] w-full rounded-lg object-cover ring-1 ring-foreground/10" />
              ) : (
                <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-center text-xs text-muted-foreground">
                  <ImageUp className="size-6" />
                  Klik untuk unggah
                </div>
              )}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
              {preview && (
                <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                  Ganti poster
                </span>
              )}
            </label>
            <FieldDescription>JPG/PNG/WEBP, maks. 2 MB.</FieldDescription>
            {err("poster")}
          </Field>

          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="title">Judul *</FieldLabel>
              <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />
              {err("title")}
            </Field>

            <Field data-invalid={!!errors.synopsis}>
              <FieldLabel htmlFor="synopsis">Sinopsis *</FieldLabel>
              <Textarea id="synopsis" rows={4} value={form.synopsis} onChange={(e) => set("synopsis", e.target.value)} aria-invalid={!!errors.synopsis} />
              {err("synopsis")}
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field data-invalid={!!errors.duration_minutes}>
                <FieldLabel htmlFor="duration">Durasi (menit) *</FieldLabel>
                <Input id="duration" type="number" min={1} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} aria-invalid={!!errors.duration_minutes} />
                {err("duration_minutes")}
              </Field>
              <Field data-invalid={!!errors.age_rating}>
                <FieldLabel>Rating usia *</FieldLabel>
                <Select value={form.age_rating} onValueChange={(v) => set("age_rating", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["SU", "13+", "17+", "21+"].map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {err("age_rating")}
              </Field>
              <Field data-invalid={!!errors.release_date}>
                <FieldLabel htmlFor="release">Tanggal rilis *</FieldLabel>
                <Input id="release" type="date" value={form.release_date} onChange={(e) => set("release_date", e.target.value)} aria-invalid={!!errors.release_date} />
                {err("release_date")}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.status}>
                <FieldLabel>Status *</FieldLabel>
                <Select value={form.status} onValueChange={(v) => set("status", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coming_soon">Segera Tayang</SelectItem>
                    <SelectItem value="now_showing">Sedang Tayang</SelectItem>
                    <SelectItem value="ended">Selesai Tayang</SelectItem>
                  </SelectContent>
                </Select>
                {err("status")}
              </Field>
              <Field data-invalid={!!errors.trailer_url}>
                <FieldLabel htmlFor="trailer">URL trailer</FieldLabel>
                <Input id="trailer" type="url" placeholder="https://..." value={form.trailer_url} onChange={(e) => set("trailer_url", e.target.value)} aria-invalid={!!errors.trailer_url} />
                {err("trailer_url")}
              </Field>
            </div>

            <Field data-invalid={!!errors.genre_ids}>
              <FieldLabel>Genre *</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {genres?.map((g) => {
                  const active = form.genre_ids.includes(g.id)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGenre(g.id)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                      )}
                    >
                      {g.name}
                    </button>
                  )
                })}
              </div>
              {err("genre_ids")}
            </Field>

            {errors.form && <FieldError>{errors.form}</FieldError>}
          </FieldGroup>

          <DialogFooter className="md:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Spinner />} Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
