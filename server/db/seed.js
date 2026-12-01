const bcrypt = require('bcryptjs');

const DEFAULT_USERS = [
  {
    id: "user-super-admin-01",
    email: "kundan@mvdtravels.com",
    phone: "+918160240124",
    fullName: "Kundan Singh",
    role: "super_admin",
    // Bcrypt hash for password "Kundan@MVD2026!"
    passwordHash: bcrypt.hashSync("Kundan@MVD2026!", 10),
    title: "Founder & Super Admin"
  },
  {
    id: "user-ops-lead-02",
    email: "manish@mvdtravels.com",
    phone: "+919412089456",
    fullName: "Manish Joshi",
    role: "operations_lead",
    // Bcrypt hash for password "Manish@MVD2026!"
    passwordHash: bcrypt.hashSync("Manish@MVD2026!", 10),
    title: "Operations & Dispatch Lead"
  },
  {
    id: "user-dispatcher-03",
    email: "dispatch@mvdtravels.com",
    phone: "+918160240124",
    fullName: "Dispatcher Desk",
    role: "dispatcher",
    // Bcrypt hash for password "Dispatch@MVD2026!"
    passwordHash: bcrypt.hashSync("Dispatch@MVD2026!", 10),
    title: "Customer Support & Lead Desk"
  }
];

const DEFAULT_FLEET = [
  { id: "veh-01", plate: "UK 04 TA 2401", model: "Maruti Dzire", category: "Sedan", status: "Available", seating: 4, luggage: 2, permit: "AITP Commercial", fitnessExpiry: "2027-04-15" },
  { id: "veh-02", plate: "UK 04 TA 8842", model: "Maruti Ertiga Hybrid", category: "SUV", status: "Available", seating: 6, luggage: 4, permit: "AITP Commercial", fitnessExpiry: "2027-06-20" },
  { id: "veh-03", plate: "UK 04 PA 3821", model: "Toyota Innova Crysta", category: "Luxury SUV", status: "Scheduled", seating: 7, luggage: 5, permit: "AITP Commercial", fitnessExpiry: "2027-08-10" },
  { id: "veh-04", plate: "UK 04 TA 9102", model: "Force Urbania / Tempo", category: "Tempo", status: "Available", seating: 14, luggage: 10, permit: "All India Permit", fitnessExpiry: "2027-01-30" },
  { id: "veh-05", plate: "UK 04 TA 5510", model: "Maruti Dzire", category: "Sedan", status: "On Trip", seating: 4, luggage: 2, permit: "AITP Commercial", fitnessExpiry: "2026-12-15" },
  { id: "veh-06", plate: "UK 04 PA 7720", model: "Toyota Innova Crysta", category: "Luxury SUV", status: "Available", seating: 7, luggage: 5, permit: "AITP Commercial", fitnessExpiry: "2027-05-25" }
];

const DEFAULT_DRIVERS = [
  { id: "drv-01", name: "Kundan Singh Ji", phone: "+91 81602 40124", badge: "UK-FOUNDER-PILOT", exp: "15+ Years", status: "Available", rating: "5.0 ★", specialty: "Kainchi & Chaar Dham Veteran" },
  { id: "drv-02", name: "Manish Joshi Ji", phone: "+91 94120 89456", badge: "UK-OPS-PILOT-02", exp: "12+ Years", status: "Scheduled", rating: "4.9 ★", specialty: "Night Driving & Rain Fog Safe" },
  { id: "drv-03", name: "Harish Bisht Ji", phone: "+91 98370 12345", badge: "UK-PILOT-03", exp: "10+ Years", status: "Available", rating: "4.9 ★", specialty: "Kathgodam Express & Delhi Transit" },
  { id: "drv-04", name: "Ramesh Chandra Ji", phone: "+91 97560 67890", badge: "UK-PILOT-04", exp: "14+ Years", status: "On Trip", rating: "4.8 ★", specialty: "Badrinath & Kedarnath Ghat Specialist" }
];

const DEFAULT_ROUTES = [
  {
    id: "delhi-kainchi",
    from: "Delhi-NCR",
    to: "Kainchi Dham Ashram",
    category: "uttarakhand",
    distance: "315 km",
    duration: "6.5 - 7 Hours",
    highways: "NH-9 Expressway Corridor",
    startingFare: 4200,
    popular: true,
    image: "images/temple_banner.jpg",
    permitBadge: "🛕 Sacred Pilgrimage Corridor",
    stops: ["Noida", "Hapur Bypass", "Gajraula", "Moradabad Bypass", "Rampur", "Haldwani", "Bhowali", "Kainchi Dham"],
    description: "Doorstep pickup from anywhere in Delhi, Noida, Gurgaon, or IGI Airport direct to Neem Karoli Baba Ashram gate with certified hill drivers."
  },
  {
    id: "kathgodam-nainital",
    from: "Kathgodam Railway Station",
    to: "Nainital Lake / Mall Road",
    category: "uttarakhand",
    distance: "34 km",
    duration: "1.2 - 1.5 Hours",
    highways: "NH-109 Mountain Ghats",
    startingFare: 1200,
    popular: true,
    image: "images/lake_banner.jpg",
    permitBadge: "🏔️ Hill Corridor Specialist",
    stops: ["Kathgodam Station", "Ranibagh", "Jeolikote", "Tallital Lake Point"],
    description: "On-time platform greeting for Shatabdi, Ranikhet & Sampark Kranti express trains. Clean mountain AC cabs with room for lake luggage."
  },
  {
    id: "delhi-haldwani",
    from: "Delhi / IGI Airport",
    to: "Haldwani / Kathgodam",
    category: "all-india",
    distance: "275 km",
    duration: "5 - 5.5 Hours",
    highways: "NH-9 Delhi-Meerut Expressway Link",
    startingFare: 3800,
    popular: true,
    image: "images/route_expressway.jpg",
    permitBadge: "🇮🇳 All India Tourist Permit",
    stops: ["Delhi Airport", "Akshardham", "Dasna", "Garh Ganga", "Gajraula", "Moradabad Bypass", "Rudrapur", "Haldwani"],
    description: "Fast-track 6-lane expressway transit connecting NCR to Kumaon gateway. 100% verified All India Permit compliance with zero state border friction."
  },
  {
    id: "delhi-dehradun",
    from: "Delhi-NCR",
    to: "Dehradun / Mussoorie",
    category: "all-india",
    distance: "250 km",
    duration: "4.5 - 5 Hours",
    highways: "Delhi-Dehradun Economic Corridor",
    startingFare: 4200,
    popular: true,
    image: "images/route_pine_hills.jpg",
    permitBadge: "🇮🇳 All India Tourist Permit",
    stops: ["Delhi", "Saharanpur Bypass", "Dat Kali Tunnel", "Dehradun Clock Tower"],
    description: "Wide express highway connectivity with zero mountain hairpins up to Dehradun. Verified outstation commercial cabs."
  },
  {
    id: "delhi-agra-jaipur",
    from: "Delhi / Haldwani",
    to: "Agra & Jaipur (Golden Triangle)",
    category: "all-india",
    distance: "480 km",
    duration: "7 - 8 Hours",
    highways: "Yamuna & Taj Expressways",
    startingFare: 6500,
    popular: true,
    image: "images/route_expressway.jpg",
    permitBadge: "🇮🇳 All India Tourist Permit",
    stops: ["Taj Expressway", "Agra", "Fatehpur Sikri", "Bharatpur", "Jaipur"],
    description: "Seamless interstate multi-day royal tour with All India commercial license plate. Toll & border taxes handled transparently."
  },
  {
    id: "pantnagar-nainital",
    from: "Pantnagar Airport (PGH)",
    to: "Nainital / Bhimtal",
    category: "airport-railway",
    distance: "68 km",
    duration: "2 - 2.5 Hours",
    highways: "NH-109 Kumaon Hill Link",
    startingFare: 2200,
    popular: true,
    image: "images/lake_banner.jpg",
    permitBadge: "✈️ Flight Arrival Greeting",
    stops: ["Pantnagar Airport Gate", "Lalkuan", "Haldwani Suburb", "Jeolikote", "Nainital"],
    description: "Guaranteed flight delay waiting with driver paging board at arrivals. Instant hill transition without negotiating at airport taxi stands."
  }
];

const DEFAULT_BOOKINGS = [
  {
    refId: "MVD-26-8842",
    customerName: "Balwant Singh Verma",
    phone: "+91 98101 44321",
    tripType: "Outstation",
    route: "Delhi IGI Airport ➔ Haldwani",
    pickupDate: "2026-10-22",
    pickupTime: "06:30 AM",
    pickupAddress: "Terminal 3 Arrival Pillar 14",
    dropAddress: "Heera Nagar, Haldwani",
    passengers: 3,
    vehiclePlate: "UK 04 PA 3821",
    vehicleModel: "Toyota Innova Crysta",
    driverName: "Manish Joshi Ji",
    driverPhone: "+91 94120 89456",
    fareQuoted: 5500,
    advancePaid: 1500,
    balanceDue: 4000,
    status: "Confirmed",
    notes: "Flight arrival AI-812. Family travel with elder passenger."
  },
  {
    refId: "MVD-26-7914",
    customerName: "Pooja Sharma & Family",
    phone: "+91 98712 34567",
    tripType: "Pilgrimage Yatra",
    route: "Kathgodam ➔ Kainchi Dham Darshan",
    pickupDate: "2026-10-23",
    pickupTime: "07:15 AM",
    pickupAddress: "Kathgodam Railway Station Platform 1",
    dropAddress: "Kainchi Ashram Gate",
    passengers: 4,
    vehiclePlate: "UK 04 TA 8842",
    vehicleModel: "Maruti Ertiga Hybrid",
    driverName: "Kundan Singh Ji",
    driverPhone: "+91 81602 40124",
    fareQuoted: 2800,
    advancePaid: 1000,
    balanceDue: 1800,
    status: "Scheduled",
    notes: "Ranikhet Express train arrival. Darshan Aarti priority."
  }
];

const DEFAULT_ENQUIRIES = [
  {
    id: "ENQ-901",
    name: "Dr. Arvind Joshi",
    phone: "+91 98234 56789",
    route: "Delhi to Nainital (Round Trip)",
    dates: "24 Oct to 27 Oct",
    vehicleType: "Innova Crysta",
    status: "New",
    quotedFare: 14500
  },
  {
    id: "ENQ-902",
    name: "Sunil Agarwal (Kanpur)",
    phone: "+91 94501 23456",
    route: "Kathgodam to Kainchi Dham",
    dates: "25 Oct",
    vehicleType: "Sedan (Dzire)",
    status: "Quoted",
    quotedFare: 2200
  }
];

const DEFAULT_REELS = [
  {
    id: "reel-1",
    customerName: "Sharma Family (Noida)",
    origin: "Noida Sector 62",
    route: "Delhi to Kainchi Dham",
    driver: "Kundan Singh Ji",
    vehicle: "Innova Crysta",
    reelUrl: "https://www.instagram.com/reel/C8qXyz9/",
    instagramId: "C8qXyz9",
    caption: "Babaji ke darshan ke liye Kundan ji ne safe driving ki. Pahadi modon par koi motion sickness nahi hui!",
    duration: "0:45",
    views: "24.8K",
    likes: "2.1K",
    gradientBg: "linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #4C1D95 100%)",
    tag: "Family Pilgrimage",
    verified: true
  },
  {
    id: "reel-2",
    customerName: "Amitabh & Friends (Gurugram)",
    origin: "Cyber City Gurugram",
    route: "Kathgodam to Nainital & Mukteshwar",
    driver: "Manish Joshi Ji",
    vehicle: "Maruti Ertiga",
    reelUrl: "https://www.instagram.com/reel/C7mKl12/",
    instagramId: "C7mKl12",
    caption: "Shatabdi express time par pick kiya. Clean AC cab aur Manish bhaiya ko har pahadi shortcut pata tha.",
    duration: "0:52",
    views: "18.3K",
    likes: "1.6K",
    gradientBg: "linear-gradient(135deg, #064E3B 0%, #047857 50%, #0F766E 100%)",
    tag: "Weekend Getaway",
    verified: true
  }
];

function getInitialData() {
  return {
    users: [...DEFAULT_USERS],
    fleet: [...DEFAULT_FLEET],
    drivers: [...DEFAULT_DRIVERS],
    routes: [...DEFAULT_ROUTES],
    bookings: [...DEFAULT_BOOKINGS],
    enquiries: [...DEFAULT_ENQUIRIES],
    reels: [...DEFAULT_REELS]
  };
}

module.exports = {
  getInitialData,
  DEFAULT_USERS,
  DEFAULT_FLEET,
  DEFAULT_DRIVERS,
  DEFAULT_ROUTES,
  DEFAULT_BOOKINGS,
  DEFAULT_ENQUIRIES,
  DEFAULT_REELS
};
