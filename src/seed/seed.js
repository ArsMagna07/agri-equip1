import { connectDB, closeDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Fpo } from '../models/Fpo.js';
import { User } from '../models/User.js';
import { Equipment } from '../models/Equipment.js';
import { hashPassword, generateDeviceKey } from '../utils/crypto.js';
import { DISTRICTS } from '../utils/geo.js';

export async function seedDatabase() {
  await connectDB();

  let fpoPune = await Fpo.findOne({ name: 'Baramati Krishi FPO' });
  if (!fpoPune) {
    fpoPune = await Fpo.create({ name: 'Baramati Krishi FPO', district: 'Baramati', contact_phone: '9822001100' });
  }
  let fpoNashik = await Fpo.findOne({ name: 'Sahyadri Farmers Co-op' });
  if (!fpoNashik) {
    fpoNashik = await Fpo.create({ name: 'Sahyadri Farmers Co-op', district: 'Nashik', contact_phone: '9822002200' });
  }

  const upsertUser = async (data) => {
    let u = await User.findOne({ phone: data.phone });
    if (!u) u = await User.create(data);
    return u;
  };

  await upsertUser({
    name: 'Platform Admin',
    phone: env.adminPhone,
    password_hash: hashPassword(env.adminPassword),
    role: 'admin',
    verified: 1,
    district: 'Pune',
  });

  await upsertUser({
    name: 'Ramesh Patil',
    phone: '9811111111',
    password_hash: hashPassword('farmer123'),
    role: 'farmer',
    district: 'Baramati',
    id_type: 'voter',
    id_last4: '4821',
    fpo_id: fpoPune._id,
    verified: 1,
    language: 'mr',
  });

  const owner1 = await upsertUser({
    name: 'Suresh Deshmukh',
    phone: '9822222222',
    password_hash: hashPassword('owner123'),
    role: 'owner',
    district: 'Baramati',
    id_type: 'voter',
    id_last4: '7390',
    fpo_id: fpoPune._id,
    verified: 1,
    fleet_partner: 1,
    monthly_payout: 25000,
    language: 'mr',
  });

  const owner2 = await upsertUser({
    name: 'Mahesh Kulkarni',
    phone: '9833333333',
    password_hash: hashPassword('owner123'),
    role: 'owner',
    district: 'Nashik',
    id_type: 'voter',
    id_last4: '1194',
    fpo_id: fpoNashik._id,
    verified: 1,
    fleet_partner: 1,
    monthly_payout: 22000,
    language: 'mr',
  });

  const machines = [
    { owner_id: owner1._id, title: 'Mahindra Arjun 555 DI (45 HP) + Rotavator', category: 'Tractor', tech_level: 'basic', mode: 'rent', rent_per_day: 2400, deposit: 1500, district: 'Baramati', gps_enabled: 1, description: 'Well-maintained 45 HP tractor with 6-feet rotavator for primary tillage.' },
    { owner_id: owner1._id, title: 'John Deere 5050D + Seed Drill', category: 'Seed Drill', tech_level: 'advanced', mode: 'both', rent_per_day: 2600, buy_price: 680000, deposit: 2000, district: 'Baramati', gps_enabled: 1, description: 'Precision 9-tyne seed drill and fertilizer planter.' },
    { owner_id: owner1._id, title: 'Kartar 4000 Multi-Crop Combine Harvester', category: 'Harvester', tech_level: 'advanced', mode: 'rent', rent_per_day: 6500, deposit: 5000, district: 'Pune', gps_enabled: 1, description: 'Ideal for soybean, wheat, and gram harvesting.' },
    { owner_id: owner1._id, title: 'VST Shakti 24 HP Compact Mini Tractor', category: 'Tractor', tech_level: 'basic', mode: 'rent', rent_per_day: 1600, deposit: 1000, district: 'Satara', gps_enabled: 0, description: 'Compact 4WD tractor for orchards and small plots.' },
    { owner_id: owner2._id, title: 'ASPEE Tractor-Mounted Boom Sprayer', category: 'Sprayer', tech_level: 'advanced', mode: 'rent', rent_per_day: 1200, deposit: 800, district: 'Nashik', gps_enabled: 1, description: '400L tank boom sprayer for grapes, onion, and row crops.' },
    { owner_id: owner2._id, title: 'Honda FJ500 Power Tiller / Weeder', category: 'Power Tiller', tech_level: 'basic', mode: 'both', rent_per_day: 900, buy_price: 58000, deposit: 500, district: 'Nashik', gps_enabled: 0, description: 'Lightweight inter-row weeder for vegetable farmers.' },
    { owner_id: owner2._id, title: 'Shaktiman 6ft Heavy Rotavator', category: 'Rotavator', tech_level: 'basic', mode: 'rent', rent_per_day: 1100, deposit: 700, district: 'Kolhapur', gps_enabled: 0, description: 'Heavy-duty boron steel blades for sugarcane fields.' },
    { owner_id: owner2._id, title: 'Garuda Agri Spraying Drone (10L)', category: 'Drone', tech_level: 'advanced', mode: 'rent', rent_per_day: 3200, deposit: 2500, district: 'Pune', gps_enabled: 1, description: 'DGCA-compliant 10L spraying drone with operator.' },
  ];

  for (const m of machines) {
    const exists = await Equipment.findOne({ title: m.title, owner_id: m.owner_id });
    if (!exists) {
      const [base_lat, base_lng] = DISTRICTS[m.district] || DISTRICTS.Pune;
      await Equipment.create({
        ...m,
        device_key: m.gps_enabled ? generateDeviceKey() : null,
        base_lat,
        base_lng,
      });
    }
  }

  console.log('MongoDB seed complete.');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.js')) {
  seedDatabase()
    .then(() => closeDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
