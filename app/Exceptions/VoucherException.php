<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Pelanggaran aturan bisnis voucher. Pesannya ditujukan ke pengguna
 * dan ditampilkan sebagai flash error.
 */
class VoucherException extends RuntimeException {}
