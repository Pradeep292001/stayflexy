const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// --- Helper to load .env file manually ---
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const parts = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (parts) {
        const key = parts[1];
        let value = parts[2] || '';
        if (value.length > 0 && value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
          value = value.substring(1, value.length - 1);
        }
        process.env[key] = value;
      }
    });
  }
}

loadEnv();

const prisma = new PrismaClient();

async function run() {
  console.log('--- STARTING E2E API VERIFICATION ---');

  try {
    // 1. Register User
    const regEmail = `dev-user-${Date.now()}@smartflexi.com`;
    console.log(`1. Registering user: ${regEmail}`);
    const regRes = await fetch('http://127.0.0.1:3001/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: regEmail,
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe'
      })
    });
    
    if (!regRes.ok) {
      throw new Error(`Registration failed: ${regRes.status} ${await regRes.text()}`);
    }
    const regData = await regRes.json();
    const userId = regData.data.userId;
    console.log(`[SUCCESS] Registered User. ID: ${userId}`);

    // 2. Login User
    console.log('2. Testing login...');
    const loginRes = await fetch('http://127.0.0.1:3001/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: regEmail,
        password: 'Password123!'
      })
    });
    if (!loginRes.ok) {
      throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
    }
    const loginData = await loginRes.json();
    console.log('[SUCCESS] Logged in successfully.');

    // 3. Create Organization
    console.log('3. Creating organization...');
    const orgRes = await fetch('http://127.0.0.1:3002/api/v1/organizations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'x-organization-id': 'unassigned',
        'x-user-role': 'SUPER_ADMIN'
      },
      body: JSON.stringify({
        name: `Dev Org ${Date.now()}`,
        email: regEmail,
        country: 'US'
      })
    });
    if (!orgRes.ok) {
      throw new Error(`Org creation failed: ${orgRes.status} ${await orgRes.text()}`);
    }
    const orgData = await orgRes.json();
    const orgId = orgData.data.id;
    console.log(`[SUCCESS] Created Organization. ID: ${orgId}`);

    // 4. Create Hotel
    console.log('4. Creating hotel...');
    const hotelRes = await fetch('http://127.0.0.1:3003/api/v1/hotels', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'x-organization-id': orgId,
        'x-user-role': 'ORG_ADMIN'
      },
      body: JSON.stringify({
        name: `Grand Smartflexi Hotel ${Date.now()}`,
        city: 'Miami',
        country: 'US'
      })
    });
    if (!hotelRes.ok) {
      throw new Error(`Hotel creation failed: ${hotelRes.status} ${await hotelRes.text()}`);
    }
    const hotelData = await hotelRes.json();
    const hotelId = hotelData.data.id;
    console.log(`[SUCCESS] Created Hotel. ID: ${hotelId}`);

    // 5. Create Room Type
    console.log('5. Creating room type...');
    const rtRes = await fetch('http://127.0.0.1:3003/api/v1/room-types', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'x-organization-id': orgId,
        'x-user-role': 'ORG_ADMIN'
      },
      body: JSON.stringify({
        hotelId: hotelId,
        name: 'Deluxe King Suite',
        basePrice: 199.99,
        maxOccupancy: 2
      })
    });
    if (!rtRes.ok) {
      throw new Error(`Room type creation failed: ${rtRes.status} ${await rtRes.text()}`);
    }
    const rtData = await rtRes.json();
    const roomTypeId = rtData.data.id;
    console.log(`[SUCCESS] Created Room Type. ID: ${roomTypeId}`);

    // 6. Create Room
    console.log('6. Creating room...');
    const roomRes = await fetch('http://127.0.0.1:3003/api/v1/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'x-organization-id': orgId,
        'x-user-role': 'ORG_ADMIN'
      },
      body: JSON.stringify({
        hotelId: hotelId,
        roomTypeId: roomTypeId,
        roomNumber: '301',
        floor: 3
      })
    });
    if (!roomRes.ok) {
      throw new Error(`Room creation failed: ${roomRes.status} ${await roomRes.text()}`);
    }
    const roomData = await roomRes.json();
    const roomId = roomData.data.id;
    console.log(`[SUCCESS] Created Room. ID: ${roomId}`);

    // --- Seed Inventory for Booking Dates ---
    console.log('--- Seeding Inventory in database for booking dates ---');
    const dates = [
      new Date('2026-07-01T00:00:00.000Z'),
      new Date('2026-07-02T00:00:00.000Z'),
      new Date('2026-07-03T00:00:00.000Z'),
      new Date('2026-07-04T00:00:00.000Z')
    ];

    for (const d of dates) {
      await prisma.inventory.create({
        data: {
          hotelId: hotelId,
          organizationId: orgId,
          roomTypeId: roomTypeId,
          inventoryDate: d,
          totalInventory: 10,
          reservedInventory: 0,
          blockedInventory: 0
        }
      });
    }
    console.log('[SUCCESS] Seeded 4 inventory nights.');

    // 7. Create Booking
    console.log('7. Creating booking...');
    const bookingRes = await fetch('http://127.0.0.1:3005/api/v1/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'x-organization-id': orgId,
        'x-user-role': 'ORG_ADMIN'
      },
      body: JSON.stringify({
        hotelId: hotelId,
        checkInDate: '2026-07-01',
        checkOutDate: '2026-07-05',
        rooms: [
          {
            roomId: roomId,
            roomTypeId: roomTypeId,
            adultCount: 2,
            childCount: 0
          }
        ],
        guests: [
          {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'janesmith@test.com',
            phone: '+1987654321',
            nationality: 'US'
          }
        ]
      })
    });
    if (!bookingRes.ok) {
      throw new Error(`Booking creation failed: ${bookingRes.status} ${await bookingRes.text()}`);
    }
    const bookingData = await bookingRes.json();
    const bookingId = bookingData.data.id;
    console.log(`[SUCCESS] Created Booking. ID: ${bookingId}`);

    // 8. Fetch Booking Details
    console.log('8. Fetching booking details to verify...');
    const getBkRes = await fetch(`http://127.0.0.1:3005/api/v1/bookings/${bookingId}`, {
      method: 'GET',
      headers: {
        'x-user-id': userId,
        'x-organization-id': orgId,
        'x-user-role': 'ORG_ADMIN'
      }
    });
    if (!getBkRes.ok) {
      throw new Error(`Get booking failed: ${getBkRes.status} ${await getBkRes.text()}`);
    }
    const getBmData = await getBkRes.json();
    console.log(`[SUCCESS] Fetched booking. Status: ${getBmData.data.status}`);
    console.log(JSON.stringify(getBmData.data, null, 2));

    console.log('--- E2E API VERIFICATION SUCCESSFUL ---');
  } catch (error) {
    console.error('[ERROR] E2E Verification failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

run();
