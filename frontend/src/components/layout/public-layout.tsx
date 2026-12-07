import { useEffect } from "react"
import { Outlet, useLocation } from "react-router"
import { Brand } from "@/components/brand"
import { SiteHeader } from "@/components/layout/site-header"

export function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t">
        <div className="container mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Brand className="text-foreground" />
          <p>© {new Date().getFullYear()} BioskopOnline · Proyek mandiri. Pembayaran menggunakan mode simulasi.</p>
        </div>
      </footer>
    </div>
  )
}

/** Wadah konten halaman dengan lebar konsisten. */
export function PageContainer({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`container mx-auto max-w-6xl px-4 py-8 ${className}`}>{children}</div>
}
