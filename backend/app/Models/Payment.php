<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_SUCCESS = 'success';

    public const STATUS_FAILED = 'failed';

    public const STATUS_EXPIRED = 'expired';

    public const TYPES = ['qris', 'virtual_account', 'ewallet', 'credit_card'];

    protected $fillable = [
        'booking_id', 'driver', 'gateway_order_id', 'transaction_id', 'payment_type',
        'va_number', 'amount', 'status', 'paid_at', 'raw_response',
    ];

    protected $hidden = ['raw_response', 'booking_id', 'created_at', 'updated_at'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'paid_at' => 'datetime',
            'raw_response' => 'array',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
