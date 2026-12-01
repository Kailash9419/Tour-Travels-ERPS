const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { verifyAuth, requireRole } = require('../middleware/auth');

// Protect all admin routes
router.use(verifyAuth);

// GET /api/v1/admin/overview - Live KPI Statistics
router.get('/overview', (req, res) => {
  const bookings = db.getBookings();
  const fleet = db.getFleet();
  const enquiries = db.getEnquiries();

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.fareQuoted || 0), 0);
  const activeTripsCount = bookings.filter(b => b.status === 'On Trip' || b.status === 'Scheduled').length;
  const availableCabsCount = fleet.filter(v => v.status === 'Available').length;
  const newLeadsCount = enquiries.filter(e => e.status === 'New').length;

  return res.json({
    success: true,
    kpi: {
      totalRevenue,
      activeTripsCount,
      availableCabsCount,
      totalFleetCount: fleet.length,
      newLeadsCount,
      totalBookingsCount: bookings.length
    }
  });
});

// --- ENQUIRIES / LEADS ---
router.get('/enquiries', (req, res) => {
  const enquiries = db.getEnquiries();
  return res.json({ success: true, count: enquiries.length, enquiries });
});

router.patch('/enquiries/:id/status', (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ success: false, error: 'Status is required.' });

  const updated = db.updateEnquiryStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ success: false, error: 'Enquiry not found.' });

  return res.json({ success: true, enquiry: updated });
});

// --- BOOKINGS & DISPATCH ---
router.get('/bookings', (req, res) => {
  const bookings = db.getBookings();
  return res.json({ success: true, count: bookings.length, bookings });
});

// POST /api/v1/admin/bookings/allocate - Conflict-Free Trip Dispatch Allocation
router.post('/bookings/allocate', (req, res) => {
  const { customerName, phone, route, pickupDate, pickupTime, vehiclePlate, driverName, fareQuoted, advancePaid } = req.body;

  if (!customerName || !phone || !route || !pickupDate) {
    return res.status(400).json({
      success: false,
      error: 'Customer name, phone, route, and pickup date are required.'
    });
  }

  // Conflict Check: Check if selected vehicle or driver is already assigned on the same date
  const conflict = db.findAllocationConflict(vehiclePlate, driverName, pickupDate);
  if (conflict) {
    return res.status(409).json({
      success: false,
      conflictDetected: true,
      error: `Conflict Detected: Vehicle ${vehiclePlate} or Driver ${driverName} is already assigned on ${pickupDate} for Trip ${conflict.refId}. Please choose an available vehicle or driver.`
    });
  }

  const newBooking = db.createBooking({
    customerName: customerName.trim(),
    phone: phone.trim(),
    tripType: 'Outstation',
    route: route.trim(),
    pickupDate,
    pickupTime: pickupTime || '07:00 AM',
    pickupAddress: req.body.pickupAddress || 'Customer Doorstep',
    dropAddress: req.body.dropAddress || 'Destination Point',
    vehiclePlate: vehiclePlate || 'UK 04 TA 2401',
    vehicleModel: req.body.vehicleModel || 'Standard Commercial Cab',
    driverName: driverName || 'Kundan Singh Ji',
    driverPhone: req.body.driverPhone || '+91 81602 40124',
    fareQuoted: parseFloat(fareQuoted) || 3800,
    advancePaid: parseFloat(advancePaid) || 1000,
    balanceDue: (parseFloat(fareQuoted) || 3800) - (parseFloat(advancePaid) || 1000),
    status: 'Confirmed',
    notes: req.body.notes || 'Allocated via Operations Command Center'
  });

  return res.status(201).json({
    success: true,
    message: `Trip ${newBooking.refId} successfully scheduled!`,
    booking: newBooking
  });
});

// --- FLEET & COMPLIANCE ---
router.get('/fleet', (req, res) => {
  const fleet = db.getFleet();
  return res.json({ success: true, count: fleet.length, fleet });
});

router.patch('/fleet/:plate/status', (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ success: false, error: 'Status is required.' });

  const updated = db.updateVehicleStatus(req.params.plate, status);
  if (!updated) return res.status(404).json({ success: false, error: 'Vehicle not found.' });

  return res.json({ success: true, vehicle: updated });
});

// --- DRIVERS ---
router.get('/drivers', (req, res) => {
  const drivers = db.getDrivers();
  return res.json({ success: true, count: drivers.length, drivers });
});

// --- ROUTES & RATES MANAGER ---
router.get('/routes', (req, res) => {
  const routes = db.getRoutes();
  return res.json({ success: true, count: routes.length, routes });
});

router.post('/routes', requireRole(['super_admin', 'operations_lead']), (req, res) => {
  const { from, to, category, distance, duration, highways, startingFare, permitBadge, image, stops, description } = req.body;

  if (!from || !to || !startingFare) {
    return res.status(400).json({
      success: false,
      error: 'From, To, and Starting Fare are mandatory fields.'
    });
  }

  const routeId = `${from.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${to.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;

  const newRoute = db.createRoute({
    id: routeId,
    from: from.trim(),
    to: to.trim(),
    category: category || 'all-india',
    distance: distance || '250 km',
    duration: duration || '5 - 5.5 Hours',
    highways: highways || 'National Highway',
    startingFare: parseInt(startingFare, 10),
    popular: true,
    image: image || 'images/route_expressway.jpg',
    permitBadge: permitBadge || '🇮🇳 All India Tourist Permit',
    stops: Array.isArray(stops) ? stops : [from, to],
    description: description || `${from} to ${to} seamless outstation cab corridor with experienced mountain pilots.`
  });

  return res.status(201).json({
    success: true,
    message: `Route "${from} ➔ ${to}" published live to website!`,
    route: newRoute
  });
});

router.delete('/routes/:id', requireRole(['super_admin', 'operations_lead']), (req, res) => {
  const deleted = db.deleteRoute(req.params.id);
  if (!deleted) return res.status(404).json({ success: false, error: 'Route not found.' });

  return res.json({ success: true, message: 'Route removed from website.' });
});

router.post('/routes/reset', requireRole(['super_admin']), (req, res) => {
  const routes = db.resetDefaultRoutes();
  return res.json({ success: true, message: 'Default routes restored.', routes });
});

// --- REELS & VIDEO TESTIMONIALS ---
router.get('/reels', (req, res) => {
  const reels = db.getReels();
  return res.json({ success: true, count: reels.length, reels });
});

router.post('/reels', (req, res) => {
  const { customerName, route, driver, caption, reelUrl } = req.body;

  if (!customerName || !route || !caption) {
    return res.status(400).json({
      success: false,
      error: 'Customer name, route, and caption are required.'
    });
  }

  const newReel = db.createReel({
    customerName: customerName.trim(),
    origin: 'Verified Passenger',
    route: route.trim(),
    driver: driver || 'Kundan Singh Ji',
    vehicle: 'Hill Cab',
    reelUrl: reelUrl || 'https://www.instagram.com/reel/',
    instagramId: `custom_${Date.now()}`,
    caption: caption.trim(),
    duration: '0:45',
    views: '1.2K',
    likes: '140',
    gradientBg: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #F97316 100%)',
    tag: 'Customer Story',
    verified: true
  });

  return res.status(201).json({
    success: true,
    message: 'Customer video review published live!',
    reel: newReel
  });
});

router.delete('/reels/:id', (req, res) => {
  const deleted = db.deleteReel(req.params.id);
  if (!deleted) return res.status(404).json({ success: false, error: 'Reel not found.' });

  return res.json({ success: true, message: 'Reel removed from website.' });
});

// --- LIVE DATABASE TABLE EXPLORER ---
router.get('/db/tables', (req, res) => {
  const tables = db.getTableNames();
  return res.json({ success: true, tables });
});

router.get('/db/table/:tableName', (req, res) => {
  const rows = db.getTableRows(req.params.tableName);
  return res.json({ success: true, tableName: req.params.tableName, count: rows.length, rows });
});

router.delete('/db/table/:tableName/:id', (req, res) => {
  const deleted = db.deleteTableRow(req.params.tableName, req.params.id);
  if (!deleted) return res.status(404).json({ success: false, error: 'Row not found or could not be deleted.' });

  return res.json({ success: true, message: `Record ${req.params.id} deleted from table ${req.params.tableName}.` });
});

router.post('/db/reset', requireRole(['super_admin']), (req, res) => {
  const tables = db.resetDatabase();
  return res.json({ success: true, message: 'All tables reset to fresh seed state.', tables });
});

module.exports = router;
