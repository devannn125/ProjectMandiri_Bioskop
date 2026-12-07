import { format, parseISO } from "date-fns"
import { id } from "date-fns/locale"

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

export const rupiah = (value: number) => rupiahFormatter.format(value)

const toDate = (value: string | Date) => (typeof value === "string" ? parseISO(value) : value)

/** Senin, 7 Des 2026 */
export const formatDate = (value: string | Date) => format(toDate(value), "EEEE, d MMM yyyy", { locale: id })

/** 7 Des 2026 */
export const formatShortDate = (value: string | Date) => format(toDate(value), "d MMM yyyy", { locale: id })

/** 19:30 */
export const formatTime = (value: string | Date) => format(toDate(value), "HH:mm")

/** 7 Des 2026, 19:30 */
export const formatDateTime = (value: string | Date) => format(toDate(value), "d MMM yyyy, HH:mm", { locale: id })

/** yyyy-MM-dd (untuk query API) */
export const toApiDate = (value: Date) => format(value, "yyyy-MM-dd")

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h} jam ${m > 0 ? `${m} mnt` : ""}`.trim() : `${m} mnt`
}

export const seatLabel = (seat: { row_label: string; seat_number: number }) => `${seat.row_label}${seat.seat_number}`

export const FILM_STATUS_LABEL = {
  now_showing: "Sedang Tayang",
  coming_soon: "Segera Tayang",
  ended: "Selesai Tayang",
} as const

export const BOOKING_STATUS_LABEL = {
  pending: "Menunggu Pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
} as const

export const PAYMENT_TYPE_LABEL = {
  qris: "QRIS",
  virtual_account: "Virtual Account",
  ewallet: "E-Wallet",
  credit_card: "Kartu Kredit",
} as const
