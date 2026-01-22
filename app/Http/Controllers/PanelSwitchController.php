<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PanelSwitchController extends Controller
{
    /**
     * Switch to admin panel
     */
    public function switchToAdmin(Request $request)
    {
        if (!Auth::check() || Auth::user()->role !== 'admin') {
            return redirect()->back()->with('error', 'Akses ditolak.');
        }

        $request->session()->put('panel_mode', 'admin');
        
        return redirect()->route('admin.dashboard')
            ->with('success', 'Berhasil beralih ke Panel Admin');
    }

    /**
     * Switch to user panel
     */
    public function switchToUser(Request $request)
    {
        if (!Auth::check() || Auth::user()->role !== 'admin') {
            return redirect()->back()->with('error', 'Akses ditolak.');
        }

        $request->session()->put('panel_mode', 'user');
        
        return redirect()->route('user.dashboard')
            ->with('success', 'Berhasil beralih ke Panel User');
    }
}








