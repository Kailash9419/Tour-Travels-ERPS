-- ============================================================================
-- MAA VARAHI DARSHAN TRAVELS (MVD TRAVELS) - PRODUCTION POSTGRESQL 16 SCHEMA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Role Enums
CREATE TYPE user_role_enum AS ENUM ('super_admin', 'operations_lead', 'dispatcher', 'driver_pilot');
CREATE TYPE vehicle_category_enum AS ENUM ('Sedan', 'SUV', 'Luxury SUV', 'Tempo');
CREATE TYPE vehicle_status_enum AS ENUM ('Available', 'On Trip', 'Maintenance', 'Inactive');
CREATE TYPE driver_status_enum AS ENUM ('Available', 'On Trip', 'Resting', 'On Leave');
CREATE TYPE enquiry_status_enum AS ENUM ('New', 'Contacted', 'Quoted', 'Converted', 'Cancelled');
CREATE TYPE booking_status_enum AS ENUM ('Pending', 'Confirmed', 'Scheduled', 'On Trip', 'Completed', 'Cancelled');
CREATE TYPE route_category_enum AS ENUM ('uttarakhand', 'all-india', 'airport-railway');

-- 1. USERS & ADMIN RBAC
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'dispatcher',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    city VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ROUTES & RATES MATRIX
CREATE TABLE IF NOT EXISTS routes (
    id VARCHAR(100) PRIMARY KEY,
    origin VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    category route_category_enum NOT NULL DEFAULT 'uttarakhand',
    distance_km NUMERIC(6, 1) NOT NULL,
    duration_text VARCHAR(50) NOT NULL,
    highway_corridor VARCHAR(150),
    base_fare NUMERIC(10, 2) NOT NULL,
    permit_badge VARCHAR(100) DEFAULT '🏔️ Hill Corridor',
    banner_image_url VARCHAR(500),
    key_stops JSONB DEFAULT '[]'::jsonb,
    itinerary_description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. FLEET VEHICLES
CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plate_number VARCHAR(20) UNIQUE NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    category vehicle_category_enum NOT NULL,
    seating_capacity INT NOT NULL,
    luggage_capacity INT NOT NULL,
    status vehicle_status_enum DEFAULT 'Available',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DRIVERS (MOUNTAIN PILOTS)
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    badge_number VARCHAR(50) UNIQUE NOT NULL,
    experience_years INT NOT NULL DEFAULT 5,
    status driver_status_enum DEFAULT 'Available',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. INBOUND LEADS & ENQUIRIES
CREATE TABLE IF NOT EXISTS enquiries (
    id VARCHAR(50) PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    route_name VARCHAR(200) NOT NULL,
    requested_date DATE NOT NULL,
    vehicle_type VARCHAR(50),
    status enquiry_status_enum DEFAULT 'New',
    quoted_fare NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. BOOKINGS & TRIP DISPATCH
CREATE TABLE IF NOT EXISTS bookings (
    id VARCHAR(50) PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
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
    advance_received NUMERIC(10, 2) DEFAULT 0.00,
    balance_payable NUMERIC(10, 2) NOT NULL,
    status booking_status_enum DEFAULT 'Confirmed',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
