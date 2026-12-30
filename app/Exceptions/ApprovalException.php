<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Pelanggaran aturan approval. Pesannya ditujukan ke pengguna
 * dan ditampilkan sebagai flash error.
 */
class ApprovalException extends RuntimeException {}
