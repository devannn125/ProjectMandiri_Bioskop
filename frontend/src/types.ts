export type Role = "user" | "admin"

export interface User {
  id: number
  name: string
  email: string
  phone: string | null
  role: Role
  created_at: string
}

export interface Genre {
  id: number
  name: string
  films_count?: number
}

export type AgeRating = "SU" | "13+" | "17+" | "21+"
export type FilmStatus = "coming_soon" | "now_showing" | "ended"

export interface Film {
  id: number
  title: string
  slug: string
  synopsis: string
  duration_minutes: number
  age_rating: AgeRating
  release_date: string
  poster_url: string | null
  trailer_url: string | null
  status: FilmStatus
  genres: Genre[]
  rating_avg: number | null
  reviews_count: number
  schedules_count?: number
}

export interface Cinema {
  id: number
  name: string
  city: string
  address: string
  studios_count?: number
  studios?: Studio[]
}

export interface Studio {
  id: number
  cinema_id: number
  name: string
  capacity: number
  rows?: number
  seats_per_row?: number
  cinema?: Cinema
  schedules_count?: number
}

export interface Schedule {
  id: number
  film_id: number
  studio_id: number
  start_time: string
  end_time: string
  price: number
  film?: Film
  studio?: Studio
  booked_seats_count?: number
}

export type SeatStatus = "available" | "locked" | "booked"

export interface Seat {
  id: number
  row_label: string
  seat_number: number
  status?: SeatStatus
}

export type BookingStatus = "pending" | "paid" | "expired" | "cancelled"
export type PaymentStatus = "pending" | "success" | "failed" | "expired"
export type PaymentType = "qris" | "virtual_account" | "ewallet" | "credit_card"

export interface Payment {
  id: number
  driver: string
  gateway_order_id: string
  payment_type: PaymentType | null
  va_number: string | null
  amount: number
  status: PaymentStatus
  paid_at: string | null
}

export interface Booking {
  id: number
  booking_code: string
  status: BookingStatus
  seat_count: number
  total_price: number
  expires_at: string
  paid_at: string | null
  created_at: string
  schedule: Schedule
  seats: Seat[]
  payment: Payment | null
  user?: Pick<User, "id" | "name" | "email">
}

export interface Review {
  id: number
  rating: number
  content: string
  created_at: string
  user: Pick<User, "id" | "name">
  film?: Pick<Film, "id" | "title" | "slug">
}

export interface ActivityLog {
  id: number
  action: string
  subject_type: string
  subject_id: number | null
  description: string
  created_at: string
  user: Pick<User, "id" | "name"> | null
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface SalesReport {
  summary: {
    revenue: number
    tickets_sold: number
    bookings_paid: number
    occupancy: number
  }
  daily: { date: string; revenue: number; tickets: number }[]
  by_film: { film_id: number; title: string; revenue: number; tickets: number }[]
  by_cinema: { cinema_id: number; name: string; revenue: number; tickets: number }[]
}
