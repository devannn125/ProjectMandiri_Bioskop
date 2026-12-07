import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Film as FilmIcon, Search, X } from "lucide-react"
import { FilmCard, FilmCardSkeleton } from "@/components/film-card"
import { PageContainer } from "@/components/layout/public-layout"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import type { Film, Genre } from "@/types"

const ALL = "all"

export default function FilmsPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get("status") ?? "now_showing"
  const genre = params.get("genre") ?? ALL
  const minRating = params.get("min_rating") ?? ALL
  const ageRating = params.get("age_rating") ?? ALL
  const [search, setSearch] = useState(params.get("search") ?? "")

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === ALL) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  // Debounce input pencarian
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("search") ?? "") !== search) update("search", search)
    }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const { data: genres } = useQuery({ queryKey: ["genres"], queryFn: () => api.get<Genre[]>("/genres").then((r) => r.data) })

  const filters = { status, search: params.get("search") ?? "", genre, min_rating: minRating, age_rating: ageRating }
  const { data: films, isLoading, error, refetch } = useQuery({
    queryKey: ["films", filters],
    queryFn: () =>
      api
        .get<Film[]>("/films", {
          params: Object.fromEntries(Object.entries(filters).filter(([, v]) => v && v !== ALL)),
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })

  const hasFilters = !!filters.search || genre !== ALL || minRating !== ALL || ageRating !== ALL
  const reset = () => {
    setSearch("")
    setParams(status ? { status } : {}, { replace: true })
  }

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Film</h1>
        <p className="text-muted-foreground">Temukan film yang ingin Anda tonton.</p>
      </div>

      <Tabs value={status} onValueChange={(v) => update("status", v)}>
        <TabsList>
          <TabsTrigger value="now_showing">Sedang Tayang</TabsTrigger>
          <TabsTrigger value="coming_soon">Segera Tayang</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari judul film..." className="pl-8" aria-label="Cari judul film" />
        </div>
        <div className="grid grid-cols-3 gap-2 md:flex">
          <Select value={genre} onValueChange={(v) => update("genre", v)}>
            <SelectTrigger className="w-full md:w-40" aria-label="Genre">
              <SelectValue placeholder="Genre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua genre</SelectItem>
              {genres?.map((g) => (
                <SelectItem key={g.id} value={String(g.id)}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={minRating} onValueChange={(v) => update("min_rating", v)}>
            <SelectTrigger className="w-full md:w-36" aria-label="Rating">
              <SelectValue placeholder="Rating" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua rating</SelectItem>
              {[4, 3, 2].map((r) => (
                <SelectItem key={r} value={String(r)}>
                  ★ {r}+ ke atas
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ageRating} onValueChange={(v) => update("age_rating", v)}>
            <SelectTrigger className="w-full md:w-36" aria-label="Rating usia">
              <SelectValue placeholder="Usia" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua usia</SelectItem>
              {["SU", "13+", "17+", "21+"].map((r) => (
                <SelectItem key={r} value={r}>
                  {r === "SU" ? "Semua Umur (SU)" : r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {hasFilters && (
          <Button variant="ghost" onClick={reset}>
            <X /> Reset
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <FilmCardSkeleton key={i} />
          ))}
        </div>
      ) : films && films.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground">{films.length} film ditemukan</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {films.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<FilmIcon />}
          title="Film tidak ditemukan"
          description="Coba ubah kata kunci atau filter pencarian Anda."
          action={hasFilters ? <Button variant="outline" onClick={reset}>Reset filter</Button> : undefined}
        />
      )}
    </PageContainer>
  )
}
