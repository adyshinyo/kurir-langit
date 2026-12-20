// Kurir Langit — data: bandara rute, pilot, pesawat, misi harian.
// Semua nama, rute, dan angka di sini karya asli untuk game ini.

export const AIRPORTS = [
  {
    id: 'kertajati', code: 'KJT', name: 'Kertajati', city: 'dekat Cirebon',
    landmark: 'Sawah mega mendung', terrain: 'sawah',
    sky: ['#7ec8f7', '#dff4ff'], ground: ['#69b84e', '#3f8f3a'],
    heading: 92, distance: 5200, wind: 6, storm: 3, time: 'pagi',
    atc: 'Kertajati Tower, angin timur ringan, landasan dua delapan bebas.',
  },
  {
    id: 'soetta', code: 'CGK', name: 'Soekarno-Hatta', city: 'Jakarta',
    landmark: 'Menara ATC dan kota', terrain: 'kota',
    sky: ['#6fb7ef', '#ffe3b3'], ground: ['#7fae56', '#55793d'],
    heading: 274, distance: 6800, wind: 10, storm: 4, time: 'senja',
    atc: 'Soekarno-Hatta Approach, jaga kecepatan, lalu lintas padat di final.',
  },
  {
    id: 'juanda', code: 'SUB', name: 'Juanda', city: 'Surabaya',
    landmark: 'Jembatan Suramadu', terrain: 'jembatan',
    sky: ['#5fb2e8', '#d8f3ff'], ground: ['#4f9e57', '#2f7d4f'],
    heading: 118, distance: 6100, wind: 12, storm: 4, time: 'siang',
    atc: 'Juanda Tower, angin laut menguat, waspada geser angin di ambang landasan.',
  },
  {
    id: 'ngurahrai', code: 'DPS', name: 'Ngurah Rai', city: 'Bali',
    landmark: 'Pura gerbang dan laut', terrain: 'laut',
    sky: ['#4fb0e6', '#ffe9c9'], ground: ['#58a860', '#2e7f6e'],
    heading: 83, distance: 7400, wind: 14, storm: 5, time: 'senja',
    atc: 'Ngurah Rai Tower, final di atas laut, gerbang pura di kiri landasan.',
  },
  {
    id: 'kualanamu', code: 'KNO', name: 'Kualanamu', city: 'Medan',
    landmark: 'Danau Toba dan bukit', terrain: 'danau',
    sky: ['#79bde9', '#e6f4ff'], ground: ['#5da457', '#386e46'],
    heading: 301, distance: 6600, wind: 9, storm: 5, time: 'pagi',
    atc: 'Kualanamu Approach, awan petir di atas danau, pilih celah yang aman.',
  },
];

export const PILOTS = [
  {
    id: 'arka', name: 'Kapten Arka', callsign: 'Mega Mendung', age: 34,
    voicePitch: 0.85, voiceRate: 0.95, skin: '#c98a5b', hair: '#241a14',
    hairStyle: 'short', skill: 'Pendaratan halus +15%', bonus: 'landing',
    line: 'Paket aman, kita mendarat tepat.',
  },
  {
    id: 'nadia', name: 'Nadia', callsign: 'Awan Biru', age: 27,
    voicePitch: 1.25, voiceRate: 1.02, skin: '#e0aa7e', hair: '#17120f',
    hairStyle: 'hijab', skill: 'Ring bonus +20%', bonus: 'ring',
    line: 'Ikuti ring biru, jangan lepas.',
  },
  {
    id: 'umar', name: 'Pak Umar', callsign: 'Langit Teduh', age: 52,
    voicePitch: 0.65, voiceRate: 0.88, skin: '#a96f45', hair: '#d8d8d8',
    hairStyle: 'grey', skill: 'Bahan bakar irit 20%', bonus: 'fuel',
    line: 'Pelan saja, yang penting sampai.',
  },
  {
    id: 'rina', name: 'Rina', callsign: 'Angin Timur', age: 23,
    voicePitch: 1.45, voiceRate: 1.08, skin: '#eec39a', hair: '#3a2417',
    hairStyle: 'ponytail', skill: 'Tahan angin +25%', bonus: 'wind',
    line: 'Angin timur? Gas, kita belok!',
  },
];

export const PLANES = [
  {
    id: 'baling', name: 'Baling Kurir', kind: 'prop',
    desc: 'Gesit, irit, andalan antar paket antarkota.',
    cruise: 118, climb: 1.15, fuelUse: 0.8, agility: 1.2, hull: 100,
  },
  {
    id: 'jet', name: 'Jet Kargo', kind: 'jet',
    desc: 'Cepat dan stabil, tapi boros dan pendaratan menuntut disiplin.',
    cruise: 168, climb: 0.95, fuelUse: 1.35, agility: 0.9, hull: 110,
  },
  {
    id: 'amfibi', name: 'Amfibi Bali', kind: 'float',
    desc: 'Pelampung kokoh, tahan guncangan dan angin laut.',
    cruise: 104, climb: 1.0, fuelUse: 0.95, agility: 1.0, hull: 135,
  },
];

export const PAINTS = [
  { id: 'biru', name: 'Biru Langit', body: '#f4f8ff', main: '#1266c9', accent: '#ff7a1a' },
  { id: 'oranye', name: 'Oranye Senja', body: '#fff6ec', main: '#f06414', accent: '#0d4f9e' },
  { id: 'hijau', name: 'Hijau Sawah', body: '#f2fff0', main: '#1d8a4c', accent: '#ffb020' },
  { id: 'ungu', name: 'Ungu Malam', body: '#f6f0ff', main: '#5b3bbd', accent: '#ffb020' },
  { id: 'merah', name: 'Merah Berani', body: '#fff2f2', main: '#c92a2a', accent: '#1266c9' },
];

export const UNIFORMS = [
  { id: 'biru-oranye', name: 'Biru–Oranye', main: '#0d4f9e', accent: '#ff7a1a' },
  { id: 'teal', name: 'Teal Laut', main: '#0b7285', accent: '#ffd43b' },
  { id: 'marun', name: 'Marun', main: '#862e2e', accent: '#ffa94d' },
  { id: 'hijau', name: 'Hijau Rimba', main: '#1d6b45', accent: '#ffe066' },
];

// Misi harian deterministik dari tanggal: rute + target yang sama untuk semua
// pemain pada hari yang sama, tanpa jaringan.
export function dailyMission(date = new Date()) {
  const seed = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  const airport = AIRPORTS[seed % AIRPORTS.length];
  const kinds = [
    { id: 'rings', label: 'Lewati 4 ring bonus', target: 4 },
    { id: 'smooth', label: 'Mendarat mulus (skor sentuh 80+)', target: 80 },
    { id: 'fuel', label: 'Sisa bahan bakar 35% saat mendarat', target: 35 },
    { id: 'fast', label: 'Antar paket di bawah 75 detik', target: 75 },
    { id: 'clean', label: 'Tanpa kena awan petir', target: 0 },
  ];
  const kind = kinds[Math.floor(seed / 7) % kinds.length];
  return { seed, airport, kind, reward: 500 };
}

export function headingLabel(deg) {
  const points = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  return points[Math.round(((deg % 360) / 45)) % 8];
}
