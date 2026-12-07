import { Link } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Armchair, CreditCard, Search, Star, Ticket } from "lucide-react"
import { FilmCard, FilmCardSkeleton } from "@/components/film-card"
import { FilmPoster } from "@/components/film-poster"
import { ErrorState } from "@/components/page-state"
import { AgeRatingBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { formatDuration } from "@/lib/format"
import type { Film } from "@/types"

export default function HomePage() {
  const { data: films, isLoading, error, refetch } = useQuery({
    queryKey: ["films"],
    queryFn: () => api.get<Film[]>("/films").then((r) => r.data),
  })

  const nowShowing = films?.filter((f) => f.status === "now_showing") ?? []
  const comingSoon = films?.filter((f) => f.status === "coming_soon") ?? []
  const featured = [...nowShowing].sort((a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0))[0]

  return (
    <>
      <section className="border-b bg-muted/30">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-[1fr_auto] md:py-16">
          <div className="space-y-6">
            <Badge variant="outline" className="gap-1.5">
              <Ticket className="size-3" /> Pesan tiket tanpa antre
            </Badge>
            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
                Nonton film favorit, pilih kursimu sendiri.
              </h1>
              <p className="max-w-lg text-muted-foreground text-pretty">
                Lihat jadwal di bioskop terdekat, pilih kursi secara real-time, dan bayar dalam hitungan detik.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to="/films">
                  Lihat semua film <ArrowRight />
                </Link>
              </Button>
              {featured && (
                <Button size="lg" variant="outline" asChild>
                  <Link to={`/films/${featured.slug}`}>Film terpopuler</Link>
                </Button>
              )}
            </div>
            <div className="grid max-w-lg grid-cols-3 gap-4 pt-4 text-sm">
              {[
                { icon: Search, label: "Cari film & jadwal" },
                { icon: Armchair, label: "Pilih kursi" },
                { icon: CreditCard, label: "Bayar & dapat e-ticket" },
              ].map((step, i) => (
                <div key={step.label} className="space-y-2">
                  <div className="flex size-9 items-center justify-center rounded-lg border bg-background">
                    <step.icon className="size-4" />
                  </div>
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">{i + 1}.</span> {step.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {featured && (
            <Link to={`/films/${featured.slug}`} className="group hidden w-64 md:block">
              <div className="relative">
                <FilmPoster film={featured} className="shadow-xl ring-1 ring-foreground/10 transition-transform duration-300 group-hover:-rotate-1 group-hover:scale-[1.02]" />
                <div className="absolute inset-x-3 bottom-3 rounded-lg border bg-background/90 p-3 backdrop-blur">
                  <p className="truncate text-sm font-medium">{featured.title}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    {featured.rating_avg?.toFixed(1) ?? "–"} · {formatDuration(featured.duration_minutes)}
                    <span className="ml-auto">
                      <AgeRatingBadge rating={featured.age_rating} />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      <div className="container mx-auto max-w-6xl space-y-14 px-4 py-12">
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : (
          <>
            <FilmSection title="Sedang Tayang" description="Film yang bisa Anda tonton hari ini" films={nowShowing} loading={isLoading} link="/films?status=now_showing" />
            {(isLoading || comingSoon.length > 0) && (
              <FilmSection title="Segera Tayang" description="Catat tanggalnya, jangan sampai ketinggalan" films={comingSoon} loading={isLoading} link="/films?status=coming_soon" />
            )}
          </>
        )}
      </div>
    </>
  )
}

function FilmSection({ title, description, films, loading, link }: { title: string; description: string; films: Film[]; loading: boolean; link: string }) {
  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to={link}>
            Lihat semua <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {loading ? Array.from({ length: 5 }, (_, i) => <FilmCardSkeleton key={i} />) : films.slice(0, 10).map((film) => <FilmCard key={film.id} film={film} />)}
      </div>
    </section>
  )
}
