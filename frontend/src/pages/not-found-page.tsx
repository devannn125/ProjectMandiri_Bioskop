import { Link } from "react-router"
import { Clapperboard } from "lucide-react"
import { PageContainer } from "@/components/layout/public-layout"
import { EmptyState } from "@/components/page-state"
import { Button } from "@/components/ui/button"

export default function NotFoundPage() {
  return (
    <PageContainer className="py-20">
      <EmptyState
        icon={<Clapperboard />}
        title="Halaman tidak ditemukan"
        description="Halaman yang Anda cari tidak ada atau sudah dipindahkan."
        action={
          <Button asChild>
            <Link to="/">Kembali ke beranda</Link>
          </Button>
        }
      />
    </PageContainer>
  )
}
