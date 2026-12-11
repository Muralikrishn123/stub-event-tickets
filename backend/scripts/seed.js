/**
 * Creates the admin account (from ADMIN_* in .env) and some sample events.
 * Safe to run more than once: existing records are left alone.
 *
 *   npm run seed
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const { User } = require('../src/models/User');
const { Event } = require('../src/models/Event');

const DAY = 24 * 60 * 60 * 1000;

function at(daysFromNow, hour, minute = 0) {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

// Free-to-use photos from Pexels (pexels.com/license). Two samples are left without a
// photo on purpose, to show the artwork the frontend draws when an event has none.
const photo = (id) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`;

// Earlier sample codes that used real artists and teams; removed so the demo shows only fictional events.
const RETIRED_SAMPLE_CODES = ['SUNBURN-HYD', 'ARIJIT-LIVE', 'REACT-IN-26', 'IPL-SRH-CSK', 'ISL-HFC', 'MUGHAL-E-AZAM'];

const sampleEvents = [
  { code: 'NEON-NIGHTS', name: 'Neon Nights Festival', venue: 'Gachibowli Stadium, Hyderabad', category: 'concert', startsAt: at(9, 19), price: 2499, seatsAvailable: 800, imageUrl: photo(1190298) },
  { code: 'MONSOON-LIVE', name: 'Monsoon Melodies: Live & Unplugged', venue: 'DY Patil Stadium, Mumbai', category: 'concert', startsAt: at(21, 18, 30), price: 3999, seatsAvailable: 6, imageUrl: photo(2990835) },
  { code: 'FE-FWD-26', name: 'Frontend Forward 2026', venue: 'Taj Convention Centre, Goa', category: 'conference', startsAt: at(14, 9, 30), price: 7999, seatsAvailable: 350, imageUrl: photo(1708936) },
  { code: 'AI-SUMMIT', name: 'Deccan AI Summit', venue: 'HICC, Hyderabad', category: 'conference', startsAt: at(5, 10), price: 1499, seatsAvailable: 120 },
  { code: 'T20-HAWKS', name: 'Hyderabad Hawks vs Chennai Chargers', venue: 'Rajiv Gandhi Intl. Stadium, Hyderabad', category: 'sports', startsAt: at(3, 19, 30), price: 1200, seatsAvailable: 0, imageUrl: photo(3657154) },
  { code: 'DECCAN-UTD', name: 'Deccan United vs Bengaluru Strikers', venue: 'GMC Balayogi Stadium, Hyderabad', category: 'sports', startsAt: at(11, 19), price: 399, seatsAvailable: 1500, imageUrl: photo(1884574) },
  { code: 'HAMLET-RB', name: 'Hamlet (in Hindi)', venue: 'Ravindra Bharathi, Hyderabad', category: 'theatre', startsAt: at(7, 18), price: 600, seatsAvailable: 90, imageUrl: photo(391535) },
  { code: 'ANARKALI', name: 'Anarkali: A Musical', venue: 'NCPA, Mumbai', category: 'theatre', startsAt: at(28, 19, 30), price: 2200, seatsAvailable: 240 },
];

async function main() {
  await mongoose.connect(config.mongoUri);

  const email = (process.env.ADMIN_EMAIL || 'admin@stub.dev').toLowerCase();
  if (!(await User.exists({ email }))) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10);
    await User.create({ name: process.env.ADMIN_NAME || 'Box Office Admin', email, passwordHash, role: 'admin' });
    console.log(`Created admin ${email}`);
  } else {
    await User.updateOne({ email }, { role: 'admin' });
    console.log(`Admin ${email} already exists`);
  }

  await Event.deleteMany({ code: { $in: RETIRED_SAMPLE_CODES } });

  for (const e of sampleEvents) {
    const existing = await Event.findOne({ code: e.code });
    if (existing) {
      // Add the sample photo to events seeded before images existed; never overwrite an admin's choice.
      if (e.imageUrl && !existing.imageUrl) await Event.updateOne({ _id: existing._id }, { imageUrl: e.imageUrl });
    } else {
      // Give sold-out and nearly sold-out samples a realistic "sold" total.
      const totalSeats = e.seatsAvailable < 10 ? 500 : e.seatsAvailable + Math.floor(e.seatsAvailable * 0.4);
      await Event.create({ ...e, totalSeats });
    }
  }
  console.log(`Seeded ${sampleEvents.length} sample events`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
