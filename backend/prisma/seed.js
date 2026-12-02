require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../src/lib/prisma');

async function ensureSeedData() {
  const existingCabs = await prisma.cab.count();
  if (existingCabs >= 10) {
    return;
  }

  console.log('Ensuring initial CAB Booking System data...');

  const adminHash = await bcrypt.hash('admin123', 10);
  const riderHash = await bcrypt.hash('rider123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@uberclone.com' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@uberclone.com',
      phone: '9000000001',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'rider@uberclone.com' },
    update: {},
    create: {
      name: 'Jiban Kumar Panda',
      email: 'rider@uberclone.com',
      phone: '9000000002',
      passwordHash: riderHash,
      role: 'USER',
    },
  });

  const cabSpecs = [
    {
      vehicleNumber: 'KA-01-MT-1001',
      cabType: 'MOTO',
      model: 'Honda Activa 6G',
      seatingCapacity: 1,
      baseFare: 20,
      perKmRate: 7,
      driver: { name: 'Rakesh Sharma', phone: '9811100001', licenseNumber: 'DL-MOTO-1001' },
    },
    {
      vehicleNumber: 'KA-01-AU-2002',
      cabType: 'AUTO',
      model: 'Bajaj RE Compact',
      seatingCapacity: 3,
      baseFare: 30,
      perKmRate: 11,
      driver: { name: 'Suresh Verma', phone: '9811100002', licenseNumber: 'DL-AUTO-2002' },
    },
    {
      vehicleNumber: 'KA-01-GO-3003',
      cabType: 'GO',
      model: 'Maruti Suzuki Swift',
      seatingCapacity: 4,
      baseFare: 50,
      perKmRate: 14,
      driver: { name: 'Amit Patel', phone: '9811100003', licenseNumber: 'DL-GO-3003' },
    },
    {
      vehicleNumber: 'KA-01-PR-4004',
      cabType: 'PREMIER',
      model: 'Honda City Sedan',
      seatingCapacity: 4,
      baseFare: 80,
      perKmRate: 19,
      driver: { name: 'Vikram Singh', phone: '9811100004', licenseNumber: 'DL-PREM-4004' },
    },
    {
      vehicleNumber: 'KA-01-XL-5005',
      cabType: 'XL',
      model: 'Toyota Innova Crysta',
      seatingCapacity: 6,
      baseFare: 110,
      perKmRate: 24,
      driver: { name: 'Manoj Nair', phone: '9811100005', licenseNumber: 'DL-XL-5005' },
    },
    {
      vehicleNumber: 'WB-02-MT-6006',
      cabType: 'MOTO',
      model: 'TVS Apache RTR',
      seatingCapacity: 1,
      baseFare: 20,
      perKmRate: 7,
      driver: { name: 'Subham Roy', phone: '9811100006', licenseNumber: 'WB-MOTO-6006' },
    },
    {
      vehicleNumber: 'WB-02-AU-7007',
      cabType: 'AUTO',
      model: 'Piaggio Ape City',
      seatingCapacity: 3,
      baseFare: 30,
      perKmRate: 11,
      driver: { name: 'Bikash Das', phone: '9811100007', licenseNumber: 'WB-AUTO-7007' },
    },
    {
      vehicleNumber: 'WB-02-GO-8008',
      cabType: 'GO',
      model: 'Hyundai i20',
      seatingCapacity: 4,
      baseFare: 50,
      perKmRate: 14,
      driver: { name: 'Arjun Sen', phone: '9811100008', licenseNumber: 'WB-GO-8008' },
    },
    {
      vehicleNumber: 'WB-02-PR-9009',
      cabType: 'PREMIER',
      model: 'Hyundai Sonata',
      seatingCapacity: 4,
      baseFare: 80,
      perKmRate: 19,
      driver: { name: 'Souvik Chatterjee', phone: '9811100009', licenseNumber: 'WB-PREM-9009' },
    },
    {
      vehicleNumber: 'WB-02-XL-1010',
      cabType: 'XL',
      model: 'Mahindra XUV700',
      seatingCapacity: 6,
      baseFare: 110,
      perKmRate: 24,
      driver: { name: 'Debashis Bose', phone: '9811100010', licenseNumber: 'WB-XL-1010' },
    },
  ];

  for (const spec of cabSpecs) {
    const cab = await prisma.cab.upsert({
      where: { vehicleNumber: spec.vehicleNumber },
      update: {},
      create: {
        vehicleNumber: spec.vehicleNumber,
        cabType: spec.cabType,
        model: spec.model,
        seatingCapacity: spec.seatingCapacity,
        baseFare: spec.baseFare,
        perKmRate: spec.perKmRate,
        availabilityStatus: 'AVAILABLE',
      },
    });

    await prisma.driver.upsert({
      where: { licenseNumber: spec.driver.licenseNumber },
      update: {},
      create: {
        name: spec.driver.name,
        phone: spec.driver.phone,
        licenseNumber: spec.driver.licenseNumber,
        availabilityStatus: 'AVAILABLE',
        cabId: cab.id,
      },
    });
  }

  console.log('Seed data ready.');
}

if (require.main === module) {
  ensureSeedData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { ensureSeedData };
