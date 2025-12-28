<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdditionalItem;
use Illuminate\Http\Request;

class AdditionalItemController extends Controller
{
    /**
     * Mark an additional item as prepared
     */
    public function markPrepared($id)
    {
        try {
            $item = AdditionalItem::findOrFail($id);
            
            $item->update([
                'is_prepared' => true,
            ]);

            return back()->with('success', 'Item berhasil ditandai sebagai sudah disiapkan');
        } catch (\Exception $e) {
            return back()->with('error', 'Gagal menandai item: ' . $e->getMessage());
        }
    }

    /**
     * Unmark an additional item as prepared
     */
    public function unmarkPrepared($id)
    {
        try {
            $item = AdditionalItem::findOrFail($id);
            
            $item->update([
                'is_prepared' => false,
            ]);

            return back()->with('success', 'Item berhasil ditandai sebagai belum disiapkan');
        } catch (\Exception $e) {
            return back()->with('error', 'Gagal mengubah status item: ' . $e->getMessage());
        }
    }
}

