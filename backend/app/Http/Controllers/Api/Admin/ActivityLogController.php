<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    public function index(Request $request): LengthAwarePaginator
    {
        return ActivityLog::with('user:id,name')
            ->when($request->action, fn ($q, $a) => $q->where('action', $a))
            ->when($request->subject_type, fn ($q, $t) => $q->where('subject_type', $t))
            ->latest('created_at')->latest('id')
            ->paginate(20);
    }
}
