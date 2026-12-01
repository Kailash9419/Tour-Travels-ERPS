const fs = require('fs');
const path = require('path');
const dns = require('dns');
const config = require('../config');
let Pool = null;
try {
  Pool = require('pg').Pool;
} catch (e) {}

class DatabaseStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.pool = null;
    this.neonReady = false;
    this.data = {
      users: [],
      customers: [],
      enquiries: [],
      bookings: [],
      fleet: [],
      drivers: [],
      routes: [],
      reels: []
    };
    this.init();
    this.initNeonPool();
  }

  initNeonPool() {
    if (!config.DATABASE_URL || !Pool) return;
    try {
      const u = new URL(config.DATABASE_URL);
      // Resolve via configured public DNS (8.8.8.8 / 1.1.1.1) because Node's
      // dns.lookup uses OS DNS, which may refuse Neon hostnames on some routers.
      dns.resolve4(u.hostname, (err, addrs) => {
        const poolConfig = (!err && addrs && addrs.length > 0)
          ? {
              user: decodeURIComponent(u.username),
              password: decodeURIComponent(u.password),
              database: u.pathname.slice(1),
              port: Number(u.port) || 5432,
              host: addrs[0],
              ssl: { rejectUnauthorized: false, servername: u.hostname }
            }
          : {
              connectionString: config.DATABASE_URL,
              ssl: { rejectUnauthorized: false }
            };

        this.pool = new Pool(poolConfig);
        this.pool.on('error', (poolErr) => {
          console.warn('⚠️ Neon Pool idle error:', poolErr.message);
        });
        this.pool.query('SELECT 1')
          .then(() => {
            this.neonReady = true;
            console.log('🔗 Connected to Neon Cloud PostgreSQL for live synchronization!');
          })
          .catch((connErr) => {
            console.warn('⚠️ Neon Cloud PostgreSQL unreachable (running on local JSON store):', connErr.message);
          });
      });
    } catch (err) {
      console.warn('⚠️ Neon Pool setup notice:', err.message);
    }
  }


  init() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
      } catch (err) {
        console.error('Error reading database file, re-initializing seed:', err.message);
        this.runSeed();
      }
    } else {
      this.runSeed();
    }
  }

  persist() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist database:', err.message);
    }
  }

  runSeed() {
    const seed = require('./seed');
    this.data = seed.getInitialData();
    this.persist();
  }

  // --- USERS ---
  findUserByEmail(email) {
    if (!email) return null;
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  findUserById(id) {
    return this.data.users.find(u => u.id === id) || null;
  }

  // --- ENQUIRIES ---
  getEnquiries() {
    return [...this.data.enquiries];
  }

  createEnquiry(enquiry) {
    const newEnq = {
      id: `ENQ-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      status: 'New',
      ...enquiry
    };
    this.data.enquiries.unshift(newEnq);
    this.persist();

    if (this.pool) {
      this.pool.query(
        `INSERT INTO enquiries (id, customer_name, customer_phone, route_name, requested_date, vehicle_type, status, quoted_fare)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING;`,
        [newEnq.id, newEnq.name, newEnq.phone, newEnq.route || 'Outstation Trip', newEnq.dates || 'Flexible', newEnq.vehicleType || 'Sedan', newEnq.status, 0]
      ).catch(e => console.warn('Neon enquiry sync notice:', e.message));
    }

    return newEnq;
  }

  updateEnquiryStatus(id, status) {
    const enq = this.data.enquiries.find(e => e.id === id);
    if (enq) {
      enq.status = status;
      this.persist();

      if (this.pool) {
        this.pool.query(
          `UPDATE enquiries SET status = $1 WHERE id = $2;`,
          [status, id]
        ).catch(e => console.warn('Neon enquiry status notice:', e.message));
      }

      return enq;
    }
    return null;
  }

  // --- BOOKINGS ---
  getBookings() {
    return [...this.data.bookings];
  }

  createBooking(bookingData) {
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const newBooking = {
      refId: `MVD-26-${randomId}`,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      advancePaid: 0,
      balanceDue: bookingData.fareQuoted,
      ...bookingData
    };
    this.data.bookings.unshift(newBooking);

    // Update fleet & driver status
    if (newBooking.vehiclePlate) {
      const v = this.data.fleet.find(f => f.plate === newBooking.vehiclePlate);
      if (v) v.status = 'Scheduled';
    }
    if (newBooking.driverName) {
      const d = this.data.drivers.find(drv => drv.name === newBooking.driverName);
      if (d) d.status = 'Scheduled';
    }

    this.persist();

    if (this.pool) {
      this.pool.query(
        `INSERT INTO bookings (id, customer_name, customer_phone, route_name, pickup_date, pickup_time, pickup_address, drop_address, vehicle_plate, vehicle_model, driver_name, driver_phone, fare_quoted, advance_received, balance_payable, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id) DO NOTHING;`,
        [newBooking.refId, newBooking.customerName, newBooking.customerPhone || newBooking.phone || '', newBooking.routeName || newBooking.route || 'Outstation Trip', newBooking.pickupDate || '2026-10-25', newBooking.pickupTime || '07:00 AM', newBooking.pickupAddress || 'Haldwani', newBooking.dropAddress || 'Destination', newBooking.vehiclePlate, newBooking.vehicleModel, newBooking.driverName, newBooking.driverPhone, newBooking.fareQuoted || 0, newBooking.advancePaid || 0, newBooking.balanceDue || 0, 'Confirmed', newBooking.notes || '']
      ).catch(e => console.warn('Neon booking sync notice:', e.message));
    }

    return newBooking;
  }

  findAllocationConflict(vehiclePlate, driverName, date) {
    return this.data.bookings.find(b => {
      const sameDate = b.pickupDate === date;
      const sameVeh = vehiclePlate && b.vehiclePlate === vehiclePlate && b.status !== 'Completed' && b.status !== 'Cancelled';
      const sameDrv = driverName && b.driverName === driverName && b.status !== 'Completed' && b.status !== 'Cancelled';
      return sameDate && (sameVeh || sameDrv);
    }) || null;
  }

  // --- FLEET ---
  getFleet() {
    return [...this.data.fleet];
  }

  updateVehicleStatus(plate, status) {
    const veh = this.data.fleet.find(v => v.plate === plate);
    if (veh) {
      veh.status = status;
      this.persist();

      if (this.pool) {
        // Enforce valid enum values: 'Available', 'On Trip', 'Maintenance', 'Inactive'
        const validStatus = ['Available', 'On Trip', 'Maintenance', 'Inactive'].includes(status) ? status : 'Available';
        this.pool.query(
          `UPDATE vehicles SET status = $1 WHERE plate_number = $2;`,
          [validStatus, plate]
        ).catch(e => console.warn('Neon vehicle update notice:', e.message));
      }

      return veh;
    }
    return null;
  }

  // --- DRIVERS ---
  getDrivers() {
    return [...this.data.drivers];
  }

  // --- ROUTES ---
  getRoutes() {
    return [...this.data.routes];
  }

  createRoute(route) {
    const newRoute = {
      ...route,
      createdAt: new Date().toISOString()
    };
    this.data.routes.unshift(newRoute);
    this.persist();
    return newRoute;
  }

  deleteRoute(routeId) {
    const initialLen = this.data.routes.length;
    this.data.routes = this.data.routes.filter(r => r.id !== routeId);
    if (this.data.routes.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  resetDefaultRoutes() {
    const seed = require('./seed');
    this.data.routes = [...seed.DEFAULT_ROUTES];
    this.persist();
    return this.data.routes;
  }

  // --- REELS ---
  getReels() {
    return [...this.data.reels];
  }

  createReel(reel) {
    const newReel = {
      id: `reel-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...reel
    };
    this.data.reels.unshift(newReel);
    this.persist();
    return newReel;
  }

  deleteReel(id) {
    const initialLen = this.data.reels.length;
    this.data.reels = this.data.reels.filter(r => r.id !== id);
    if (this.data.reels.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // --- GENERIC TABLE EXPLORER ---
  getTableNames() {
    return Object.keys(this.data).map(name => ({
      name,
      count: Array.isArray(this.data[name]) ? this.data[name].length : 0
    }));
  }

  getTableRows(tableName) {
    if (!this.data[tableName] || !Array.isArray(this.data[tableName])) return [];
    return [...this.data[tableName]];
  }

  deleteTableRow(tableName, id) {
    if (!this.data[tableName] || !Array.isArray(this.data[tableName])) return false;
    const initialLen = this.data[tableName].length;
    this.data[tableName] = this.data[tableName].filter(row => {
      const rowId = row.id || row.refId || row.plate || row.badge;
      return String(rowId) !== String(id);
    });
    if (this.data[tableName].length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  resetDatabase() {
    this.runSeed();
    return this.getTableNames();
  }
}

const db = new DatabaseStore(config.DB_FILE);
module.exports = db;
