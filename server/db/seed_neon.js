const { Client } = require('pg');
const bcrypt = require('bcryptjs');
const config = require('../config');

if (!config.DATABASE_URL) {
  console.error('❌ ERROR: DATABASE_URL not found in server/.env');
  process.exit(1);
}

const client = new Client({ connectionString: config.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function seedNeon() {
  console.log('\n📡 Connecting to Neon Cloud PostgreSQL...');
  await client.connect();
  console.log('✅ Connected to Neon database successfully!');

  // 1. Seed Users (Admin Accounts)
  console.log('🌱 Seeding Users (Admin Accounts)...');
  const passKundan = bcrypt.hashSync('Kundan@MVD2026!', 10);
  const passManish = bcrypt.hashSync('Manish@MVD2026!', 10);
  const passDispatch = bcrypt.hashSync('Dispatch@MVD2026!', 10);

  const users = [
    { name: 'Kundan Singh', email: 'kundan@mvdtravels.com', phone: '+918160240124', role: 'super_admin', hash: passKundan },
    { name: 'Manish Joshi', email: 'manish@mvdtravels.com', phone: '+919412089456', role: 'operations_lead', hash: passManish },
    { name: 'Dispatcher Desk', email: 'dispatch@mvdtravels.com', phone: '+919837011111', role: 'dispatcher', hash: passDispatch }
  ];

  for (const u of users) {
    await client.query(`
      INSERT INTO users (full_name, email, phone, role, password_hash)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO UPDATE SET password_hash = $5, role = $4, full_name = $1;
    `, [u.name, u.email, u.phone, u.role, u.hash]);
  }
  console.log('  ✓ 3 Admin users seeded into Neon users table');

  // 2. Seed Vehicles (Fleet)
  console.log('🌱 Seeding Fleet Vehicles...');
  const vehicles = [
    { plate: 'UK 04 TA 2401', model: 'Maruti Dzire', cat: 'Sedan', seats: 4, bags: 2, status: 'Available' },
    { plate: 'UK 04 TA 8842', model: 'Maruti Ertiga Hybrid', cat: 'SUV', seats: 6, bags: 4, status: 'Available' },
    { plate: 'UK 04 PA 3821', model: 'Toyota Innova Crysta', cat: 'Luxury SUV', seats: 7, bags: 5, status: 'Available' },
    { plate: 'UK 04 TA 9102', model: 'Force Urbania / Tempo', cat: 'Tempo', seats: 14, bags: 10, status: 'Available' },
    { plate: 'UK 04 TA 5510', model: 'Maruti Dzire', cat: 'Sedan', seats: 4, bags: 2, status: 'On Trip' },
    { plate: 'UK 04 PA 7720', model: 'Toyota Innova Crysta', cat: 'Luxury SUV', seats: 7, bags: 5, status: 'Available' }
  ];

  for (const v of vehicles) {
    await client.query(`
      INSERT INTO vehicles (plate_number, model_name, category, seating_capacity, luggage_capacity, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (plate_number) DO UPDATE SET status = $6, model_name = $2;
    `, [v.plate, v.model, v.cat, v.seats, v.bags, v.status]);
  }
  console.log('  ✓ 6 Cabs seeded into Neon vehicles table');

  // 3. Seed Drivers (Mountain Pilots)
  console.log('🌱 Seeding Mountain Pilots...');
  const drivers = [
    { name: 'Kundan Singh Ji', phone: '+91 81602 40124', badge: 'UK-FOUNDER-PILOT', exp: 15, status: 'Available' },
    { name: 'Manish Joshi Ji', phone: '+91 94120 89456', badge: 'UK-OPS-PILOT-02', exp: 12, status: 'Available' },
    { name: 'Harish Bisht Ji', phone: '+91 98370 12345', badge: 'UK-PILOT-03', exp: 10, status: 'Available' },
    { name: 'Ramesh Chandra Ji', phone: '+91 97560 67890', badge: 'UK-PILOT-04', exp: 14, status: 'On Trip' }
  ];

  for (const d of drivers) {
    await client.query(`
      INSERT INTO drivers (full_name, phone, badge_number, experience_years, status)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (badge_number) DO UPDATE SET status = $5, phone = $2;
    `, [d.name, d.phone, d.badge, d.exp, d.status]);
  }
  console.log('  ✓ 4 Mountain pilots seeded into Neon drivers table');

  // 4. Seed Routes
  console.log('🌱 Seeding Popular Corridors & Routes...');
  const routes = [
    {
      id: 'delhi-kainchi', origin: 'Delhi-NCR', dest: 'Kainchi Dham Ashram', cat: 'uttarakhand',
      dist: 315.0, dur: '6.5 - 7 Hours', hw: 'NH-9 Expressway Corridor', fare: 4200,
      badge: '🛕 Sacred Pilgrimage Corridor', img: 'images/temple_banner.jpg',
      stops: JSON.stringify(["Noida", "Hapur Bypass", "Gajraula", "Moradabad Bypass", "Rampur", "Haldwani", "Bhowali", "Kainchi Dham"]),
      desc: 'Doorstep pickup from anywhere in Delhi, Noida, Gurgaon, or IGI Airport direct to Neem Karoli Baba Ashram gate with certified hill drivers.'
    },
    {
      id: 'kathgodam-nainital', origin: 'Kathgodam Railway Station', dest: 'Nainital Lake / Mall Road', cat: 'uttarakhand',
      dist: 34.0, dur: '1.2 - 1.5 Hours', hw: 'NH-109 Mountain Ghats', fare: 1200,
      badge: '🏔️ Hill Corridor Specialist', img: 'images/lake_banner.jpg',
      stops: JSON.stringify(["Kathgodam Station", "Ranibagh", "Jeolikote", "Tallital Lake Point"]),
      desc: 'On-time platform greeting for Shatabdi, Ranikhet & Sampark Kranti express trains. Clean mountain AC cabs with room for lake luggage.'
    },
    {
      id: 'delhi-haldwani', origin: 'Delhi / IGI Airport', dest: 'Haldwani / Kathgodam', cat: 'all-india',
      dist: 275.0, dur: '5 - 5.5 Hours', hw: 'NH-9 Delhi-Meerut Expressway Link', fare: 3800,
      badge: '🇮🇳 All India Tourist Permit', img: 'images/route_expressway.jpg',
      stops: JSON.stringify(["Delhi Airport", "Akshardham", "Dasna", "Garh Ganga", "Gajraula", "Moradabad Bypass", "Rudrapur", "Haldwani"]),
      desc: 'Fast-track 6-lane expressway transit connecting NCR to Kumaon gateway. 100% verified All India Permit compliance with zero state border friction.'
    },
    {
      id: 'delhi-dehradun', origin: 'Delhi-NCR', dest: 'Dehradun / Mussoorie', cat: 'all-india',
      dist: 250.0, dur: '4.5 - 5 Hours', hw: 'Delhi-Dehradun Economic Corridor', fare: 4200,
      badge: '🇮🇳 All India Tourist Permit', img: 'images/route_pine_hills.jpg',
      stops: JSON.stringify(["Delhi", "Saharanpur Bypass", "Dat Kali Tunnel", "Dehradun Clock Tower"]),
      desc: 'Wide express highway connectivity with zero mountain hairpins up to Dehradun. Verified outstation commercial cabs.'
    },
    {
      id: 'delhi-agra-jaipur', origin: 'Delhi / Haldwani', dest: 'Agra & Jaipur (Golden Triangle)', cat: 'all-india',
      dist: 480.0, dur: '7 - 8 Hours', hw: 'Yamuna & Taj Expressways', fare: 6500,
      badge: '🇮🇳 All India Tourist Permit', img: 'images/route_expressway.jpg',
      stops: JSON.stringify(["Taj Expressway", "Agra", "Fatehpur Sikri", "Bharatpur", "Jaipur"]),
      desc: 'Seamless interstate multi-day royal tour with All India commercial license plate. Toll & border taxes handled transparently.'
    },
    {
      id: 'pantnagar-nainital', origin: 'Pantnagar Airport (PGH)', dest: 'Nainital / Bhimtal', cat: 'airport-railway',
      dist: 68.0, dur: '2 - 2.5 Hours', hw: 'NH-109 Kumaon Hill Link', fare: 2200,
      badge: '✈️ Flight Arrival Greeting', img: 'images/lake_banner.jpg',
      stops: JSON.stringify(["Pantnagar Airport Gate", "Lalkuan", "Haldwani Suburb", "Jeolikote", "Nainital"]),
      desc: 'Guaranteed flight delay waiting with driver paging board at arrivals. Instant hill transition without negotiating at airport taxi stands.'
    }
  ];

  for (const r of routes) {
    await client.query(`
      INSERT INTO routes (id, origin, destination, category, distance_km, duration_text, highway_corridor, base_fare, permit_badge, banner_image_url, key_stops, itinerary_description)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (id) DO UPDATE SET base_fare = $8, duration_text = $6;
    `, [r.id, r.origin, r.dest, r.cat, r.dist, r.dur, r.hw, r.fare, r.badge, r.img, r.stops, r.desc]);
  }
  console.log('  ✓ 6 Corridors seeded into Neon routes table');

  // 5. Seed Bookings
  console.log('🌱 Seeding Bookings Master...');
  const bookings = [
    {
      id: 'MVD-26-8842', name: 'Balwant Singh Verma', phone: '+91 98101 44321', route: 'Delhi IGI Airport ➔ Haldwani',
      date: '2026-10-22', time: '06:30 AM', pickup: 'Terminal 3 Arrival Pillar 14', drop: 'Heera Nagar, Haldwani',
      plate: 'UK 04 PA 3821', model: 'Toyota Innova Crysta', driver: 'Manish Joshi Ji', dPhone: '+91 94120 89456',
      fare: 5500, advance: 1500, balance: 4000, status: 'Confirmed', notes: 'Flight arrival AI-812. Family travel with elder passenger.'
    },
    {
      id: 'MVD-26-7914', name: 'Pooja Sharma & Family', phone: '+91 98712 34567', route: 'Kathgodam ➔ Kainchi Dham Darshan',
      date: '2026-10-23', time: '07:15 AM', pickup: 'Kathgodam Railway Station Platform 1', drop: 'Kainchi Ashram Gate',
      plate: 'UK 04 TA 8842', model: 'Maruti Ertiga Hybrid', driver: 'Kundan Singh Ji', dPhone: '+91 81602 40124',
      fare: 2800, advance: 1000, balance: 1800, status: 'Scheduled', notes: 'Ranikhet Express train arrival. Darshan Aarti priority.'
    }
  ];

  for (const b of bookings) {
    await client.query(`
      INSERT INTO bookings (id, customer_name, customer_phone, route_name, pickup_date, pickup_time, pickup_address, drop_address, vehicle_plate, vehicle_model, driver_name, driver_phone, fare_quoted, advance_received, balance_payable, status, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      ON CONFLICT (id) DO NOTHING;
    `, [b.id, b.name, b.phone, b.route, b.date, b.time, b.pickup, b.drop, b.plate, b.model, b.driver, b.dPhone, b.fare, b.advance, b.balance, b.status, b.notes]);
  }
  console.log('  ✓ 2 Master bookings seeded into Neon bookings table');

  // 6. Seed Inbound Leads (Enquiries)
  console.log('🌱 Seeding Inbound Leads...');
  const enquiries = [
    { id: 'ENQ-901', name: 'Dr. Arvind Joshi', phone: '+91 98234 56789', route: 'Delhi to Nainital (Round Trip)', date: '2026-10-24', veh: 'Innova Crysta', status: 'New', fare: 14500 },
    { id: 'ENQ-902', name: 'Sunil Agarwal (Kanpur)', phone: '+91 94501 23456', route: 'Kathgodam to Kainchi Dham', date: '2026-10-25', veh: 'Sedan (Dzire)', status: 'Quoted', fare: 2200 }
  ];

  for (const e of enquiries) {
    await client.query(`
      INSERT INTO enquiries (id, customer_name, customer_phone, route_name, requested_date, vehicle_type, status, quoted_fare)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (id) DO NOTHING;
    `, [e.id, e.name, e.phone, e.route, e.date, e.veh, e.status, e.fare]);
  }
  console.log('  ✓ 2 Customer leads seeded into Neon enquiries table');

  console.log('\n======================================================');
  console.log('🎉 100% SUCCESS! All Neon tables are now fully populated!');
  console.log('======================================================\n');

  // Verify counts
  const tables = ['users', 'vehicles', 'drivers', 'routes', 'bookings', 'enquiries'];
  for (const t of tables) {
    const res = await client.query(`SELECT COUNT(*) FROM ${t};`);
    console.log(`📊 Table "${t}" in Neon: ${res.rows[0].count} rows active`);
  }

  await client.end();
}

seedNeon().catch(err => {
  console.error('\n❌ Seed failed:', err.message);
  process.exit(1);
});
