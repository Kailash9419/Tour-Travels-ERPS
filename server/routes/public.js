const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/v1/public/routes
router.get('/routes', (req, res) => {
  const routes = db.getRoutes();
  return res.json({
    success: true,
    count: routes.length,
    routes
  });
});

// GET /api/v1/public/fleet
router.get('/fleet', (req, res) => {
  const fleet = db.getFleet();
  return res.json({
    success: true,
    count: fleet.length,
    fleet
  });
});

// GET /api/v1/public/reels
router.get('/reels', (req, res) => {
  const reels = db.getReels();
  return res.json({
    success: true,
    count: reels.length,
    reels
  });
});

// POST /api/v1/public/enquiries
router.post('/enquiries', (req, res) => {
  const { name, phone, route, dates, vehicleType, passengers, notes } = req.body;

  if (!name || !phone) {
    return res.status(400).json({
      success: false,
      error: 'Passenger name and phone number are required.'
    });
  }

  const newEnquiry = db.createEnquiry({
    name: name.trim(),
    phone: phone.trim(),
    route: route || 'Custom Outstation Route',
    dates: dates || 'Flexible Schedule',
    vehicleType: vehicleType || 'Comfort Sedan (Dzire)',
    passengers: passengers || 4,
    notes: notes || '',
    source: 'Website Quick Booking Form'
  });

  // Generate WhatsApp Direct Deep Link
  const waMsg = `Hi MVD Travels (Haldwani), my name is ${name}. I submitted a booking request on your website for ${route || 'an outstation trip'}. Please send me the driver & vehicle quote.`;
  const whatsappUrl = `https://wa.me/918160240124?text=${encodeURIComponent(waMsg)}`;

  return res.status(201).json({
    success: true,
    message: 'Booking enquiry submitted successfully.',
    enquiry: newEnquiry,
    whatsappRedirectUrl: whatsappUrl
  });
});

module.exports = router;
