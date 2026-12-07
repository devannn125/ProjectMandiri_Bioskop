import { useState, type ReactNode } from "react"
import { CalendarIcon, ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Tombol hapus dengan dialog konfirmasi. */
export function ConfirmDelete({
  title,
  description,
  onConfirm,
  trigger,
}: {
  title: string
  description: string
  onConfirm: () => void
  trigger?: ReactNode
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="icon-sm" aria-label="Hapus">
            <Trash2 />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function SimplePagination({ page, lastPage, total, onChange }: { page: number; lastPage: number; total: number; onChange: (page: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 pt-4 text-sm text-muted-foreground">
      <span>{total.toLocaleString("id-ID")} data</span>
      <div className="flex items-center gap-2">
        <span>
          Halaman {page} dari {Math.max(lastPage, 1)}
        </span>
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Sebelumnya">
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon-sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)} aria-label="Berikutnya">
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

export function DatePicker({ value, onChange, className, placeholder = "Pilih tanggal" }: { value?: Date; onChange: (d: Date) => void; className?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("justify-start font-normal", !value && "text-muted-foreground", className)}>
          <CalendarIcon />
          {value ? format(value, "EEE, d MMM yyyy", { locale: localeId }) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value}
          locale={localeId}
          onSelect={(d) => {
            if (d) onChange(d)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export function StatCard({ title, value, description, icon }: { title: string; value: string; description?: string; icon: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center justify-between">
          {title}
          <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
        </CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {description && <CardContent className="text-xs text-muted-foreground">{description}</CardContent>}
    </Card>
  )
}

/** Format singkat rupiah untuk sumbu grafik: 1,2 jt / 850 rb */
export const compactRupiah = (v: number) =>
  v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : v >= 1000 ? `${Math.round(v / 1000)} rb` : String(v)
