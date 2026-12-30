<?php

namespace App\Models\Concerns;

use App\Models\ApprovalRequest;
use Illuminate\Database\Eloquent\Relations\MorphOne;

trait HasApproval
{
    public function approvalRequest(): MorphOne
    {
        return $this->morphOne(ApprovalRequest::class, 'approvable');
    }
}
