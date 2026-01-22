<?php

/**
 * Script untuk mengecek dan memperbaiki role admin
 * 
 * Usage: php check-admin-role.php
 */

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;

echo "=== CEK ROLE ADMIN ===\n\n";

// Cek semua user dengan email yang mengandung 'admin'
$adminUsers = User::where('email', 'like', '%admin%')
    ->orWhere('role', 'admin')
    ->get();

if ($adminUsers->isEmpty()) {
    echo "Tidak ada user admin ditemukan!\n";
    exit(1);
}

echo "User yang ditemukan:\n";
echo str_repeat("-", 80) . "\n";
printf("%-5s %-30s %-30s %-10s\n", "ID", "Nama", "Email", "Role");
echo str_repeat("-", 80) . "\n";

foreach ($adminUsers as $user) {
    printf("%-5s %-30s %-30s %-10s\n", 
        $user->id, 
        $user->name, 
        $user->email, 
        $user->role
    );
}

echo "\n";

// Tanyakan apakah ingin fix role
echo "Apakah ada user yang role-nya bukan 'admin' tapi seharusnya admin? (y/n): ";
$handle = fopen("php://stdin", "r");
$line = fgets($handle);
$answer = trim(strtolower($line));

if ($answer === 'y' || $answer === 'yes') {
    echo "\nMasukkan ID user yang ingin diubah menjadi admin: ";
    $handle = fopen("php://stdin", "r");
    $line = fgets($handle);
    $userId = trim($line);
    
    $user = User::find($userId);
    if ($user) {
        $oldRole = $user->role;
        $user->role = 'admin';
        $user->save();
        echo "\n✓ User '{$user->name}' ({$user->email}) role berhasil diubah dari '{$oldRole}' menjadi 'admin'\n";
    } else {
        echo "\n✗ User dengan ID {$userId} tidak ditemukan!\n";
    }
} else {
    echo "\nTidak ada perubahan yang dilakukan.\n";
}

echo "\n=== SELESAI ===\n";








