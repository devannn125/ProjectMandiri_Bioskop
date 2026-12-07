<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Schedule;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * GET /admin/reports/sales?from=&to=&film_id=&cinema_id=
     * Penjualan dihitung dari booking berstatus paid berdasarkan tanggal pembayaran.
     */
    public function sales(Request $request): array
    {
        [$from, $to] = $this->range($request);

        $base = fn () => $this->paidBookings($request, $from, $to);

        $summary = $base()->selectRaw('COALESCE(SUM(b.total_price),0) as revenue, COALESCE(SUM(b.seat_count),0) as tickets, COUNT(*) as bookings')->first();

        $dailyRows = $base()
            ->selectRaw('DATE(b.paid_at) as date, SUM(b.total_price) as revenue, SUM(b.seat_count) as tickets')
            ->groupByRaw('DATE(b.paid_at)')
            ->get()->keyBy('date');

        // Isi tanggal yang kosong dengan 0 agar grafik kontinu
        $daily = [];
        for ($d = $from->copy(); $d->lte($to); $d->addDay()) {
            $row = $dailyRows->get($d->toDateString());
            $daily[] = [
                'date' => $d->toDateString(),
                'revenue' => (float) ($row->revenue ?? 0),
                'tickets' => (int) ($row->tickets ?? 0),
            ];
        }

        $byFilm = $base()
            ->join('films as f', 'f.id', '=', 's.film_id')
            ->selectRaw('f.id as film_id, f.title, SUM(b.total_price) as revenue, SUM(b.seat_count) as tickets')
            ->groupBy('f.id', 'f.title')->orderByDesc('revenue')->get()
            ->map(fn ($r) => ['film_id' => $r->film_id, 'title' => $r->title, 'revenue' => (float) $r->revenue, 'tickets' => (int) $r->tickets]);

        $byCinema = $base()
            ->join('cinemas as c', 'c.id', '=', 'st.cinema_id')
            ->selectRaw('c.id as cinema_id, c.name, SUM(b.total_price) as revenue, SUM(b.seat_count) as tickets')
            ->groupBy('c.id', 'c.name')->orderByDesc('revenue')->get()
            ->map(fn ($r) => ['cinema_id' => $r->cinema_id, 'name' => $r->name, 'revenue' => (float) $r->revenue, 'tickets' => (int) $r->tickets]);

        return [
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'summary' => [
                'revenue' => (float) $summary->revenue,
                'tickets_sold' => (int) $summary->tickets,
                'bookings_paid' => (int) $summary->bookings,
                'occupancy' => $this->occupancy($request, $from, $to),
            ],
            'daily' => $daily,
            'by_film' => $byFilm,
            'by_cinema' => $byCinema,
        ];
    }

    /** GET /admin/reports/sales/export — CSV per booking. */
    public function export(Request $request): StreamedResponse
    {
        [$from, $to] = $this->range($request);

        $rows = $this->paidBookings($request, $from, $to)
            ->join('films as f', 'f.id', '=', 's.film_id')
            ->join('cinemas as c', 'c.id', '=', 'st.cinema_id')
            ->join('users as u', 'u.id', '=', 'b.user_id')
            ->leftJoin('payments as p', fn ($j) => $j->on('p.booking_id', '=', 'b.id')->where('p.status', 'success'))
            ->select('b.booking_code', 'b.paid_at', 'u.name as customer', 'u.email', 'f.title', 'c.name as cinema',
                'st.name as studio', 's.start_time', 'b.seat_labels', 'b.seat_count', 'b.total_price', 'p.payment_type')
            ->orderBy('b.paid_at')
            ->get();

        $filename = "laporan-penjualan_{$from->toDateString()}_{$to->toDateString()}.csv";

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // BOM agar terbaca benar di Excel
            fputcsv($out, ['Kode Booking', 'Waktu Bayar', 'Pelanggan', 'Email', 'Film', 'Bioskop', 'Studio', 'Jadwal', 'Kursi', 'Jumlah Tiket', 'Total (Rp)', 'Metode']);
            foreach ($rows as $r) {
                fputcsv($out, [$r->booking_code, $r->paid_at, $r->customer, $r->email, $r->title, $r->cinema, $r->studio,
                    $r->start_time, $r->seat_labels, $r->seat_count, (int) $r->total_price, $r->payment_type]);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Ringkasan untuk halaman dashboard admin. */
    public function dashboard(): array
    {
        $today = today();
        $paidToday = DB::table('bookings')->where('status', Booking::STATUS_PAID)->whereDate('paid_at', $today);

        $last7 = DB::table('bookings')
            ->where('status', Booking::STATUS_PAID)
            ->where('paid_at', '>=', $today->copy()->subDays(6))
            ->selectRaw('DATE(paid_at) as date, SUM(total_price) as revenue, SUM(seat_count) as tickets')
            ->groupByRaw('DATE(paid_at)')->get()->keyBy('date');

        $chart = collect(range(6, 0))->map(function ($i) use ($today, $last7) {
            $date = $today->copy()->subDays($i)->toDateString();

            return [
                'date' => $date,
                'revenue' => (float) ($last7[$date]->revenue ?? 0),
                'tickets' => (int) ($last7[$date]->tickets ?? 0),
            ];
        });

        return [
            'revenue_today' => (float) (clone $paidToday)->sum('total_price'),
            'tickets_today' => (int) (clone $paidToday)->sum('seat_count'),
            'pending_bookings' => Booking::where('status', Booking::STATUS_PENDING)->where('expires_at', '>', now())->count(),
            'films_now_showing' => DB::table('films')->whereNull('deleted_at')->where('status', 'now_showing')->count(),
            'schedules_today' => Schedule::whereDate('start_time', $today)->count(),
            'chart' => $chart,
            'recent_bookings' => Booking::with(['user:id,name', 'schedule.film:id,title'])
                ->where('status', Booking::STATUS_PAID)->latest('paid_at')->limit(6)->get(),
        ];
    }

    private function range(Request $request): array
    {
        $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $to = $request->to ? Carbon::parse($request->to) : today();
        $from = $request->from ? Carbon::parse($request->from) : $to->copy()->subDays(29);

        return [$from->startOfDay(), $to->startOfDay()];
    }

    private function paidBookings(Request $request, Carbon $from, Carbon $to): Builder
    {
        return DB::table('bookings as b')
            ->join('schedules as s', 's.id', '=', 'b.schedule_id')
            ->join('studios as st', 'st.id', '=', 's.studio_id')
            ->where('b.status', Booking::STATUS_PAID)
            ->whereBetween('b.paid_at', [$from, $to->copy()->endOfDay()])
            ->when($request->film_id, fn ($q, $id) => $q->where('s.film_id', $id))
            ->when($request->cinema_id, fn ($q, $id) => $q->where('st.cinema_id', $id));
    }

    /** Okupansi = tiket terjual / kapasitas, untuk jadwal yang tayang dalam rentang tanggal. */
    private function occupancy(Request $request, Carbon $from, Carbon $to): float
    {
        $schedules = DB::table('schedules as s')
            ->join('studios as st', 'st.id', '=', 's.studio_id')
            ->whereBetween('s.start_time', [$from, $to->copy()->endOfDay()])
            ->where('s.start_time', '<=', now())
            ->when($request->film_id, fn ($q, $id) => $q->where('s.film_id', $id))
            ->when($request->cinema_id, fn ($q, $id) => $q->where('st.cinema_id', $id));

        $capacity = (clone $schedules)->sum('st.capacity');
        if ($capacity == 0) {
            return 0;
        }

        $sold = (clone $schedules)
            ->join('bookings as b', fn ($j) => $j->on('b.schedule_id', '=', 's.id')->where('b.status', Booking::STATUS_PAID))
            ->sum('b.seat_count');

        return round($sold / $capacity * 100, 1);
    }
}
