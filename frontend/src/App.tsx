import { lazy, Suspense } from "react"
import { Route, Routes } from "react-router"
import { GuestOnly, RequireAdmin, RequireAuth } from "@/components/layout/guards"
import { PublicLayout } from "@/components/layout/public-layout"
import { LoadingState } from "@/components/page-state"
import { ForgotPasswordPage, ResetPasswordPage } from "@/pages/auth/password-pages"
import LoginPage from "@/pages/auth/login-page"
import RegisterPage from "@/pages/auth/register-page"
import FilmDetailPage from "@/pages/film-detail-page"
import FilmsPage from "@/pages/films-page"
import HomePage from "@/pages/home-page"
import NotFoundPage from "@/pages/not-found-page"
import PaymentPage from "@/pages/payment-page"
import ProfilePage from "@/pages/profile-page"
import SeatSelectionPage from "@/pages/seat-selection-page"
import TicketDetailPage from "@/pages/ticket-detail-page"
import TicketsPage from "@/pages/tickets-page"

// Halaman admin dimuat terpisah (lazy) agar bundle halaman publik tetap kecil
const AdminLayout = lazy(() => import("@/components/layout/admin-layout").then((m) => ({ default: m.AdminLayout })))
const DashboardPage = lazy(() => import("@/pages/admin/dashboard-page"))
const AdminFilmsPage = lazy(() => import("@/pages/admin/films-page"))
const AdminSchedulesPage = lazy(() => import("@/pages/admin/schedules-page"))
const AdminCinemasPage = lazy(() => import("@/pages/admin/cinemas-page"))
const AdminGenresPage = lazy(() => import("@/pages/admin/genres-page"))
const AdminReviewsPage = lazy(() => import("@/pages/admin/reviews-page"))
const AdminBookingsPage = lazy(() => import("@/pages/admin/bookings-page"))
const AdminReportsPage = lazy(() => import("@/pages/admin/reports-page"))
const AdminActivityLogsPage = lazy(() => import("@/pages/admin/activity-logs-page"))

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="films" element={<FilmsPage />} />
        <Route path="films/:slug" element={<FilmDetailPage />} />
        <Route path="booking/:scheduleId" element={<SeatSelectionPage />} />

        <Route element={<RequireAuth />}>
          <Route path="payment/:code" element={<PaymentPage />} />
          <Route path="tickets" element={<TicketsPage />} />
          <Route path="tickets/:code" element={<TicketDetailPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route element={<GuestOnly />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<RequireAdmin />}>
        <Route
          path="admin"
          element={
            <Suspense fallback={<LoadingState />}>
              <AdminLayout />
            </Suspense>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="films" element={<AdminFilmsPage />} />
          <Route path="schedules" element={<AdminSchedulesPage />} />
          <Route path="cinemas" element={<AdminCinemasPage />} />
          <Route path="genres" element={<AdminGenresPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="activity-logs" element={<AdminActivityLogsPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
