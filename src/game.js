// Mesin permainan Kurir Langit: fisika terbang, misi antar paket, skor pendaratan.
// Murni logika (tanpa DOM) supaya bisa diuji di Node.
import { makeRng } from './world.js';

export function createFlight({ airport, pilot, plane, daily, seed = 1, night = false }) {
  const rng = makeRng(seed * 7919 + airport.distance);
  const clouds = [];
  const stormCount = airport.storm + 3;
  for (let i = 0; i < 26; i++) {
    clouds.push({
      z: 500 + rng() * (airport.distance - 900),
      x: (rng() - 0.5) * 560,
      alt: 90 + rng() * 330,
      storm: false,
      orange: rng() < 0.22,
      seed: rng() * 10,
    });
  }
  for (let i = 0; i < stormCount; i++) {
    clouds.push({
      z: 900 + (i + 0.5) * ((airport.distance - 1700) / stormCount) + (rng() - 0.5) * 260,
      x: (rng() - 0.5) * 300,
      alt: 120 + rng() * 240,
      storm: true,
      orange: false,
      seed: rng() * 10,
      hit: false,
    });
  }
  const rings = [];
  for (let i = 0; i < 7; i++) {
    rings.push({
      z: 700 + i * ((airport.distance - 1500) / 7) + rng() * 160,
      x: (rng() - 0.5) * 260,
      alt: 130 + rng() * 230,
      taken: false,
    });
  }
  return {
    airport, pilot, plane, daily, night,
    phase: 'flying', // flying | rolling | landed | crashed
    time: 0,
    travelled: 0,
    distance: airport.distance,
    altitude: 300, // kaki (disederhanakan)
    verticalSpeed: 0,
    speed: plane.cruise, // knot
    throttle: 0.62,
    lateral: 0, // -1..1 relatif garis tengah landasan
    bank: 0,
    pitch: 0,
    heading: airport.heading,
    runwayNumber: String(Math.round(airport.heading / 10) % 36 || 36).padStart(2, '0'),
    fuel: 100,
    hull: plane.hull,
    ringsTaken: 0,
    stormHits: 0,
    score: 0,
    wind: airport.wind,
    windGust: 0,
    weather: 'cerah',
    weatherTimer: 9,
    message: '',
    messageTimer: 0,
    atcStage: 0,
    touchdown: null,
    rollSpeed: 0,
    clouds, rings,
    rngState: seed,
    events: [],
  };
}

function pushEvent(state, type, data = {}) {
  state.events.push({ type, ...data });
}

// input: { climb, dive, left, right, throttleUp, throttleDown, boost }
export function stepFlight(state, input, dt) {
  if (state.phase === 'landed' || state.phase === 'crashed') return state;
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;

  // Cuaca berubah: cerah -> berawan -> hujan ringan -> cerah lagi.
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    const order = ['cerah', 'berawan', 'hujan', 'berawan'];
    const idx = order.indexOf(state.weather);
    state.weather = order[(idx + 1) % order.length];
    state.weatherTimer = 11 + Math.random() * 7;
    pushEvent(state, 'weather', { weather: state.weather });
  }
  const windResist = state.pilot.bonus === 'wind' ? 0.75 : 1;
  state.windGust = Math.sin(state.time * 0.7) * state.airport.wind * 0.55 * windResist
    + (state.weather === 'hujan' ? Math.sin(state.time * 2.3) * 7 * windResist : 0);
  state.wind = state.airport.wind + state.windGust;

  if (state.phase === 'rolling') {
    state.rollSpeed = Math.max(0, state.rollSpeed - dt * 26);
    state.speed = state.rollSpeed;
    state.travelled += state.rollSpeed * dt * 0.55;
    state.lateral += (input.right ? 0.25 : 0) * dt - (input.left ? 0.25 : 0) * dt;
    state.lateral = clamp(state.lateral, -0.92, 0.92);
    if (state.rollSpeed <= 2) {
      state.phase = 'landed';
      finishScoring(state);
      pushEvent(state, 'landed', { score: state.score });
    }
    return state;
  }

  // Throttle disiplin: Shift/W? — throttle naik/turun terpisah dari climb.
  if (input.throttleUp) state.throttle = clamp(state.throttle + dt * 0.55, 0.15, 1);
  if (input.throttleDown) state.throttle = clamp(state.throttle - dt * 0.55, 0.15, 1);
  if (input.boost) state.throttle = clamp(state.throttle + dt * 0.9, 0.15, 1);
  const targetSpeed = state.plane.cruise * (0.55 + state.throttle * 0.75)
    - Math.max(0, state.pitch) * 26 + Math.max(0, -state.pitch) * 18;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.8);

  // Bahan bakar: pilot hemat + throttle tinggi boros.
  const fuelRate = state.plane.fuelUse * (0.35 + state.throttle * 0.9)
    * (state.pilot.bonus === 'fuel' ? 0.8 : 1);
  state.fuel = Math.max(0, state.fuel - fuelRate * dt * 0.62);
  if (state.fuel <= 0) {
    state.throttle = 0.15;
    if (!state.fuelWarned) {
      state.fuelWarned = true;
      setMessage(state, 'Bahan bakar habis! Meluncur ke landasan!');
      pushEvent(state, 'warning', { kind: 'fuel' });
    }
  } else if (state.fuel < 22 && !state.fuelLowWarned) {
    state.fuelLowWarned = true;
    setMessage(state, 'Bahan bakar rendah — langsung final!');
    pushEvent(state, 'warning', { kind: 'fuel-low' });
  }

  // Pitch: tahan = naik, lepas = turun perlahan, dive = turun cepat.
  const climbPower = state.plane.climb * (state.speed / state.plane.cruise);
  let targetPitch = -0.16; // lepas: hidung turun lembut
  if (input.climb) targetPitch = 0.62 * climbPower;
  if (input.dive) targetPitch = -0.78;
  // Stall: kecepatan rendah + hidung naik = kehilangan daya angkat.
  const stallSpeed = state.plane.cruise * 0.52;
  const stalling = state.speed < stallSpeed && state.pitch > 0.18;
  if (stalling) {
    targetPitch = -0.55;
    if (!state.stallWarned || state.time - state.stallWarned > 3) {
      state.stallWarned = state.time;
      setMessage(state, 'STALL! Turunkan hidung, tambah throttle!');
      pushEvent(state, 'warning', { kind: 'stall' });
    }
  }
  state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 2.6);
  state.verticalSpeed = state.pitch * state.speed * 0.92 - (stalling ? 34 : 0)
    + state.windGust * 0.85; // hembusan angin terasa naik-turun
  state.altitude += state.verticalSpeed * dt;

  // Belok: bank + geser lateral + dorongan angin.
  let targetBank = 0;
  if (input.left) targetBank = -0.72;
  if (input.right) targetBank = 0.72;
  state.bank += (targetBank - state.bank) * Math.min(1, dt * 3.2);
  const agility = state.plane.agility;
  state.lateral += state.bank * dt * 0.62 * agility;
  state.lateral += state.windGust * dt * 0.0075; // dorongan angin samping lebih terasa
  state.lateral = clamp(state.lateral, -1.25, 1.25);
  state.heading = state.airport.heading + state.bank * 26 + state.lateral * -6;

  // Maju menuju bandara.
  const groundSpeed = state.speed * 1.55; // meter/detik disederhanakan
  state.travelled += groundSpeed * dt;
  state.distance = Math.max(0, state.airport.distance - state.travelled);

  // ATC bertahap.
  const atcAt = [0.86, 0.55, 0.28, 0.1];
  if (state.atcStage < atcAt.length && state.distance / state.airport.distance < atcAt[state.atcStage]) {
    pushEvent(state, 'atc', { stage: state.atcStage });
    state.atcStage++;
  }

  // Ring bonus: lewati dekat pusat ring.
  for (const ring of state.rings) {
    if (ring.taken) continue;
    if (Math.abs(ring.z - state.travelled) < groundSpeed * dt * 0.9 + 14) {
      const dx = ring.x / 150 - state.lateral;
      const dy = (ring.alt - state.altitude) / 150;
      if (Math.hypot(dx, dy) < 0.62) {
        ring.taken = true;
        state.ringsTaken++;
        const pts = Math.round(150 * (state.pilot.bonus === 'ring' ? 1.2 : 1));
        state.score += pts;
        setMessage(state, `Ring bonus! +${pts}`);
        pushEvent(state, 'ring', { x: ring.x, alt: ring.alt, points: pts });
      }
    }
  }

  // Awan petir: tabrakan merusak badan + guncangan.
  for (const cloud of state.clouds) {
    if (!cloud.storm || cloud.hit) continue;
    if (Math.abs(cloud.z - state.travelled) < groundSpeed * dt * 0.9 + 22) {
      const dx = cloud.x / 150 - state.lateral;
      const dy = (cloud.alt - state.altitude) / 150;
      if (Math.hypot(dx, dy) < 0.72) {
        cloud.hit = true;
        state.stormHits++;
        const damage = state.plane.kind === 'float' ? 13 : 19;
        state.hull = Math.max(0, state.hull - damage);
        state.speed = Math.max(stallSpeed * 0.9, state.speed - 16);
        state.altitude = Math.max(40, state.altitude - 26);
        setMessage(state, `Kena awan petir! Badan pesawat -${damage}`);
        pushEvent(state, 'storm', { damage });
        if (state.hull <= 0) return crash(state, 'Badan pesawat rusak berat kena petir.');
      }
    }
  }

  // Menyentuh tanah.
  if (state.altitude <= 0) {
    state.altitude = 0;
    return touchdown(state);
  }
  // Kelewat bandara terlalu tinggi/jauh.
  if (state.distance <= 0 && state.travelled > state.airport.distance + 900) {
    return crash(state, 'Kelewat landasan — paket gagal diantar.');
  }
  // Peringatan ketinggian rendah jauh dari landasan.
  if (state.altitude < 70 && state.distance > 900 && (!state.lowWarned || state.time - state.lowWarned > 4)) {
    state.lowWarned = state.time;
    setMessage(state, 'Terlalu rendah! Naik, masih jauh dari landasan.');
    pushEvent(state, 'warning', { kind: 'low' });
  }
  return state;
}

function touchdown(state) {
  const onRunway = state.distance < 1500 && Math.abs(state.lateral) < 0.55;
  const sink = -state.verticalSpeed;
  if (!onRunway) {
    return crash(state, state.distance >= 1500
      ? 'Mendarat di luar bandara — paket tidak sampai hub.'
      : 'Keluar landasan! Paket rusak di rumput.');
  }
  if (sink > 62) return crash(state, 'Sentuhan terlalu keras — roda patah.');
  if (state.speed > state.plane.cruise * 1.42) return crash(state, 'Terlalu cepat saat menyentuh — pesawat memantul keluar.');
  // Skor sentuhan 0..100: kelembutan, garis tengah, kecepatan ideal.
  const idealSpeed = state.plane.cruise * 0.78;
  const sinkScore = clamp(100 - Math.max(0, sink - 8) * 1.9, 0, 100);
  const centerScore = clamp(100 - Math.abs(state.lateral) * 130, 0, 100);
  const speedScore = clamp(100 - Math.abs(state.speed - idealSpeed) * 1.15, 0, 100);
  let touchScore = Math.round(sinkScore * 0.5 + centerScore * 0.28 + speedScore * 0.22);
  if (state.pilot.bonus === 'landing') touchScore = Math.min(100, Math.round(touchScore * 1.15));
  state.touchdown = {
    sink: Math.round(sink),
    speed: Math.round(state.speed),
    center: Math.round(Math.abs(state.lateral) * 100),
    score: touchScore,
    label: touchScore >= 85 ? 'MENDARAT MULUS!' : touchScore >= 65 ? 'Mendarat bagus' : touchScore >= 45 ? 'Mendarat kasar' : 'Mendarat berdebum',
  };
  state.phase = 'rolling';
  state.rollSpeed = state.speed;
  state.pitch = 0;
  state.bank = 0;
  setMessage(state, state.touchdown.label);
  pushEvent(state, 'touchdown', { ...state.touchdown });
  return state;
}

function finishScoring(state) {
  const t = state.touchdown || { score: 0 };
  const timeBonus = Math.max(0, Math.round(600 - state.time * 5));
  const fuelBonus = Math.round(state.fuel * 4);
  const hullBonus = Math.round(state.hull * 3);
  const touchBonus = t.score * 12;
  state.breakdown = {
    paket: 1000,
    sentuhan: touchBonus,
    ring: state.ringsTaken * 150,
    waktu: timeBonus,
    bahanBakar: fuelBonus,
    badan: hullBonus,
  };
  state.score += 1000 + touchBonus + timeBonus + fuelBonus + hullBonus;
  // Misi harian
  state.dailyDone = checkDaily(state);
  if (state.dailyDone) state.score += state.daily.reward;
  state.stars = t.score >= 85 && state.stormHits === 0 ? 3 : t.score >= 60 ? 2 : 1;
}

export function checkDaily(state) {
  if (!state.daily || state.daily.airport.id !== state.airport.id) return false;
  const k = state.daily.kind;
  if (k.id === 'rings') return state.ringsTaken >= k.target;
  if (k.id === 'smooth') return (state.touchdown?.score || 0) >= k.target;
  if (k.id === 'fuel') return state.fuel >= k.target;
  if (k.id === 'fast') return state.time <= k.target;
  if (k.id === 'clean') return state.stormHits === 0;
  return false;
}

function crash(state, reason) {
  state.phase = 'crashed';
  state.crashReason = reason;
  state.score = Math.max(0, state.score - 200);
  pushEvent(state, 'crash', { reason });
  return state;
}

function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 2.6;
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Leaderboard lokal (localStorage di browser, array biasa di Node).
export function loadLeaderboard(storage) {
  try {
    const raw = storage?.getItem('kurir-langit-board');
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.slice(0, 8) : [];
  } catch { return []; }
}

export function saveLeaderboard(storage, entry) {
  const list = loadLeaderboard(storage);
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 8);
  try { storage?.setItem('kurir-langit-board', JSON.stringify(top)); } catch { /* abaikan */ }
  return top;
}
