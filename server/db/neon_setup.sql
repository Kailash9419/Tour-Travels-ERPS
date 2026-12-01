-- ============================================================================
-- MAA VARAHI DARSHAN TRAVELS (MVD TRAVELS)
-- NEON POSTGRESQL PRODUCTION DDL SCHEMA & SEED DATA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. ENUM TYPES
-- ============================================================================
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('super_admin', 'operations_lead', 'dispatcher', 'driver_pilot');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE vehicle_category_enum AS ENUM ('Sedan', 'SUV', 'Luxury SUV', 'Tempo');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE vehicle_status_enum AS ENUM ('Available', 'On Trip', 'Maintenance', 'Inactive');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE driver_status_enum AS ENUM ('Available', 'On Trip', 'Resting', 'On Leave');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE enquiry_status_enum AS ENUM ('New', 'Contacted', 'Quoted', 'Converted', 'Cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE booking_status_enum AS ENUM ('Pending', 'Confirmed', 'Scheduled', 'On Trip', 'Completed', 'Cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE route_category_enum AS ENUM ('uttarakhand', 'all-india', 'airport-railway');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 2. TABLES DDL
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'dispatcher',
    title VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
    id VARCHAR(50) PRIMARY KEY,
    plate_number VARCHAR(20) UNIQUE NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    category vehicle_category_enum NOT NULL,
    seating_capacity INT NOT NULL,
    luggage_capacity INT NOT NULL,
    permit_type VARCHAR(100) DEFAULT 'AITP Commercial',
    status vehicle_status_enum DEFAULT 'Available',
    fitness_expiry DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drivers (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    badge_number VARCHAR(50) UNIQUE NOT NULL,
    experience_text VARCHAR(50) DEFAULT '10+ Years',
    specialty VARCHAR(150),
    rating VARCHAR(20) DEFAULT '4.9 ★',
    status driver_status_enum DEFAULT 'Available',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS routes (
    id VARCHAR(100) PRIMARY KEY,
    origin VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    category route_category_enum NOT NULL DEFAULT 'uttarakhand',
    distance VARCHAR(50) NOT NULL,
    duration VARCHAR(50) NOT NULL,
    highways VARCHAR(150),
    starting_fare NUMERIC(10, 2) NOT NULL,
    permit_badge VARCHAR(100) DEFAULT '🏔️ Hill Corridor',
    banner_image VARCHAR(500),
    stops JSONB DEFAULT '[]'::jsonb,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
    id VARCHAR(50) PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    route_name VARCHAR(200) NOT NULL,
    dates_text VARCHAR(100) NOT NULL,
    vehicle_type VARCHAR(50),
    status enquiry_status_enum DEFAULT 'New',
    quoted_fare NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
    ref_id VARCHAR(50) PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    trip_type VARCHAR(50) DEFAULT 'Outstation',
    route_name VARCHAR(200) NOT NULL,
    pickup_date DATE NOT NULL,
    pickup_time VARCHAR(20) DEFAULT '07:00 AM',
    pickup_address TEXT,
    drop_address TEXT,
    vehicle_plate VARCHAR(20),
    vehicle_model VARCHAR(100),
    driver_name VARCHAR(100),
    driver_phone VARCHAR(20),
    fare_quoted NUMERIC(10, 2) NOT NULL,
    advance_paid NUMERIC(10, 2) DEFAULT 0.00,
    balance_due NUMERIC(10, 2) NOT NULL,
    status booking_status_enum DEFAULT 'Confirmed',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 3. SEED DATA (REAL MVD TRAVELS VALUES)
-- ============================================================================

-- 3.1 Users (Bcrypt Passwords pre-hashed)
INSERT INTO users (id, email, phone, password_hash, full_name, role, title)
VALUES
('user-super-admin-01', 'kundan@mvdtravels.com', '+918160240124', '$2a$10$0hQo10c8sH9F6rYVpkyvN.7D.s6a6Fp8sQ1M9c.Hwz5aI3JtHq8s.', 'Kundan Singh', 'super_admin', 'Founder & Super Admin'),
('user-ops-lead-02', 'manish@mvdtravels.com', '+919412089456', '$2a$10$w8k2rI0.8Bq6j.Q0x8Y5u.8bY1L9k.Lwz5aI3JtHq8s.e6q1m9k.', 'Manish Joshi', 'operations_lead', 'Operations & Dispatch Lead'),
('user-dispatcher-03', 'dispatch@mvdtravels.com', '+918160240124', '$2a$10$p4Q0s8K2rI0.8Bq6j.Q0x8Y5u.8bY1L9k.Lwz5aI3JtHq8s.e6q1m9k.', 'Dispatcher Desk', 'dispatcher', 'Customer Support & Lead Desk')
ON CONFLICT (id) DO NOTHING;

-- 3.2 Fleet
INSERT INTO vehicles (id, plate_number, model_name, category, seating_capacity, luggage_capacity, permit_type, status, fitness_expiry)
VALUES
('veh-01', 'UK 04 TA 2401', 'Maruti Dzire', 'Sedan', 4, 2, 'AITP Commercial', 'Available', '2027-04-15'),
('veh-02', 'UK 04 TA 8842', 'Maruti Ertiga Hybrid', 'SUV', 6, 4, 'AITP Commercial', 'Available', '2027-06-20'),
('veh-03', 'UK 04 PA 3821', 'Toyota Innova Crysta', 'Luxury SUV', 7, 5, 'AITP Commercial', 'Scheduled', '2027-08-10'),
('veh-04', 'UK 04 TA 9102', 'Force Urbania / Tempo', 'Tempo', 14, 10, 'All India Permit', 'Available', '2027-01-30'),
('veh-05', 'UK 04 TA 5510', 'Maruti Dzire', 'Sedan', 4, 2, 'AITP Commercial', 'On Trip', '2026-12-15'),
('veh-06', 'UK 04 PA 7720', 'Toyota Innova Crysta', 'Luxury SUV', 7, 5, 'AITP Commercial', 'Available', '2027-05-25')
ON CONFLICT (id) DO NOTHING;

-- 3.3 Drivers (Mountain Pilots)
INSERT INTO drivers (id, full_name, phone, badge_number, experience_text, specialty, rating, status)
VALUES
('drv-01', 'Kundan Singh Ji', '+91 81602 40124', 'UK-FOUNDER-PILOT', '15+ Years', 'Kainchi & Chaar Dham Veteran', '5.0 ★', 'Available'),
('drv-02', 'Manish Joshi Ji', '+91 94120 89456', 'UK-OPS-PILOT-02', '12+ Years', 'Night Driving & Rain Fog Safe', '4.9 ★', 'Scheduled'),
('drv-03', 'Harish Bisht Ji', '+91 98370 12345', 'UK-PILOT-03', '10+ Years', 'Kathgodam Express & Delhi Transit', '4.9 ★', 'Available'),
('drv-04', 'Ramesh Chandra Ji', '+91 97560 67890', 'UK-PILOT-04', '14+ Years', 'Badrinath & Kedarnath Ghat Specialist', '4.8 ★', 'On Trip')
ON CONFLICT (id) DO NOTHING;

-- 3.4 Routes & Rates
INSERT INTO routes (id, origin, destination, category, distance, duration, highways, starting_fare, permit_badge, banner_image, stops, description)
VALUES
('delhi-kainchi', 'Delhi-NCR', 'Kainchi Dham Ashram', 'uttarakhand', '315 km', '6.5 - 7 Hours', 'NH-9 Expressway Corridor', 4200, '🛕 Sacred Pilgrimage Corridor', 'images/temple_banner.jpg', 
 '["Noida", "Hapur Bypass", "Gajraula", "Moradabad Bypass", "Rampur", "Haldwani", "Bhowali", "Kainchi Dham"]'::jsonb,
 'Doorstep pickup from anywhere in Delhi, Noida, Gurgaon, or IGI Airport direct to Neem Karoli Baba Ashram gate with certified hill drivers.'),

('kathgodam-nainital', 'Kathgodam Railway Station', 'Nainital Lake / Mall Road', 'uttarakhand', '34 km', '1.2 - 1.5 Hours', 'NH-109 Mountain Ghats', 1200, '🏔️ Hill Corridor Specialist', 'images/lake_banner.jpg',
 '["Kathgodam Station", "Ranibagh", "Jeolikote", "Tallital Lake Point"]'::jsonb,
 'On-time platform greeting for Shatabdi, Ranikhet & Sampark Kranti express trains. Clean mountain AC cabs with room for lake luggage.'),

('delhi-haldwani', 'Delhi / IGI Airport', 'Haldwani / Kathgodam', 'all-india', '275 km', '5 - 5.5 Hours', 'NH-9 Delhi-Meerut Expressway Link', 3800, '🇮🇳 All India Tourist Permit', 'images/route_expressway.jpg',
 '["Delhi Airport", "Akshardham", "Dasna", "Garh Ganga", "Gajraula", "Moradabad Bypass", "Rudrapur", "Haldwani"]'::jsonb,
 'Fast-track 6-lane expressway transit connecting NCR to Kumaon gateway. 100% verified All India Permit compliance with zero state border friction.'),

('delhi-dehradun', 'Delhi-NCR', 'Dehradun / Mussoorie', 'all-india', '250 km', '4.5 - 5 Hours', 'Delhi-Dehradun Economic Corridor', 4200, '🇮🇳 All India Tourist Permit', 'images/route_pine_hills.jpg',
 '["Delhi", "Saharanpur Bypass", "Dat Kali Tunnel", "Dehradun Clock Tower"]'::jsonb,
 'Wide express highway connectivity with zero mountain hairpins up to Dehradun. Verified outstation commercial cabs.'),

('delhi-agra-jaipur', 'Delhi / Haldwani', 'Agra & Jaipur (Golden Triangle)', 'all-india', '480 km', '7 - 8 Hours', 'Yamuna & Taj Expressways', 6500, '🇮🇳 All India Tourist Permit', 'images/route_expressway.jpg',
 '["Taj Expressway", "Agra", "Fatehpur Sikri", "Bharatpur", "Jaipur"]'::jsonb,
 'Seamless interstate multi-day royal tour with All India commercial license plate. Toll & border taxes handled transparently.'),

('pantnagar-nainital', 'Pantnagar Airport (PGH)', 'Nainital / Bhimtal', 'airport-railway', '68 km', '2 - 2.5 Hours', 'NH-109 Kumaon Hill Link', 2200, '✈️ Flight Arrival Greeting', 'images/lake_banner.jpg',
 '["Pantnagar Airport Gate", "Lalkuan", "Haldwani Suburb", "Jeolikote", "Nainital"]'::jsonb,
 'Guaranteed flight delay waiting with driver paging board at arrivals. Instant hill transition without negotiating at airport taxi stands.')
ON CONFLICT (id) DO NOTHING;

-- 3.5 Bookings Master
INSERT INTO bookings (ref_id, customer_name, customer_phone, trip_type, route_name, pickup_date, pickup_time, pickup_address, drop_address, vehicle_plate, vehicle_model, driver_name, driver_phone, fare_quoted, advance_paid, balance_due, status, notes)
VALUES
('MVD-26-8842', 'Balwant Singh Verma', '+91 98101 44321', 'Outstation', 'Delhi IGI Airport ➔ Haldwani', '2026-10-22', '06:30 AM', 'Terminal 3 Arrival Pillar 14', 'Heera Nagar, Haldwani', 'UK 04 PA 3821', 'Toyota Innova Crysta', 'Manish Joshi Ji', '+91 94120 89456', 5500, 1500, 4000, 'Confirmed', 'Flight arrival AI-812. Family travel with elder passenger.'),
('MVD-26-7914', 'Pooja Sharma & Family', '+91 98712 34567', 'Pilgrimage Yatra', 'Kathgodam ➔ Kainchi Dham Darshan', '2026-10-23', '07:15 AM', 'Kathgodam Railway Station Platform 1', 'Kainchi Ashram Gate', 'UK 04 TA 8842', 'Maruti Ertiga Hybrid', 'Kundan Singh Ji', '+91 81602 40124', 2800, 1000, 1800, 'Scheduled', 'Ranikhet Express train arrival. Darshan Aarti priority.')
ON CONFLICT (ref_id) DO NOTHING;

-- 3.6 Inbound Leads / Enquiries
INSERT INTO enquiries (id, customer_name, customer_phone, route_name, dates_text, vehicle_type, status, quoted_fare)
VALUES
('ENQ-901', 'Dr. Arvind Joshi', '+91 98234 56789', 'Delhi to Nainital (Round Trip)', '24 Oct to 27 Oct', 'Innova Crysta', 'New', 14500),
('ENQ-902', 'Sunil Agarwal (Kanpur)', '+91 94501 23456', 'Kathgodam to Kainchi Dham', '25 Oct', 'Sedan (Dzire)', 'Quoted', 2200)
ON CONFLICT (id) DO NOTHING;
