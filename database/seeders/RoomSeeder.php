<?php

namespace Database\Seeders;

use App\Models\Room;
use Illuminate\Database\Seeder;

class RoomSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $rooms = [
            [
                'name' => 'Ruang Meeting A',
                'capacity' => 10,
                'facilities' => 'Projector, Whiteboard, AC, WiFi, Sound System',
                'status' => 'available',
                'description' => 'Ruang meeting yang nyaman untuk diskusi tim kecil hingga menengah. Dilengkapi dengan peralatan presentasi lengkap.',
            ],
            [
                'name' => 'Ruang Meeting B',
                'capacity' => 8,
                'facilities' => 'TV Display, Whiteboard, AC, WiFi',
                'status' => 'available',
                'description' => 'Ruang meeting kompak untuk diskusi tim kecil. Cocok untuk brainstorming dan rapat harian.',
            ],
            [
                'name' => 'Ruang Meeting C',
                'capacity' => 15,
                'facilities' => 'Projector, Whiteboard, AC, WiFi, Video Conference',
                'status' => 'available',
                'description' => 'Ruang meeting besar dengan fasilitas video conference. Ideal untuk meeting dengan tim remote.',
            ],
            [
                'name' => 'Ruang Meeting D',
                'capacity' => 20,
                'facilities' => 'Projector, Whiteboard, AC, WiFi, Sound System, Video Conference',
                'status' => 'available',
                'description' => 'Ruang meeting eksekutif untuk presentasi dan meeting penting. Dilengkapi dengan teknologi terbaru.',
            ],
            [
                'name' => 'Ruang Training',
                'capacity' => 30,
                'facilities' => 'Projector, Whiteboard, AC, WiFi, Sound System, Microphone',
                'status' => 'available',
                'description' => 'Ruang training yang luas untuk workshop dan pelatihan. Kapasitas hingga 30 peserta.',
            ],
            [
                'name' => 'Ruang Rapat Kecil',
                'capacity' => 5,
                'facilities' => 'Whiteboard, AC, WiFi',
                'status' => 'maintenance',
                'description' => 'Ruang rapat kecil untuk diskusi privat. Sedang dalam maintenance.',
            ],
        ];

        foreach ($rooms as $room) {
            Room::create($room);
        }
    }
}
