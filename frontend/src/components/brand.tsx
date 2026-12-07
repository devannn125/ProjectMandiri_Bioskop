import { Link } from "react-router"
import { Clapperboard } from "lucide-react"
import { cn } from "@/lib/utils"

export function Brand({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Clapperboard className="size-4" />
      </span>
      <span>BioskopOnline</span>
    </Link>
  )
}
