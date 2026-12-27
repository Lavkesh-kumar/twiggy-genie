require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, query } = require('./client');

async function runSchema() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
  await pool.query(sql);
  console.log('✅ Schema applied');
}

async function seedRestaurants(restaurants) {
  console.log(`Seeding ${restaurants.length} restaurants…`);
  const batchSize = 100;
  for (let offset = 0; offset < restaurants.length; offset += batchSize) {
    const batch = restaurants.slice(offset, offset + batchSize);
    const values = batch.flatMap(r => [r.id,r.name,r.city,r.cuisine,r.description,r.lat,r.lng,r.rating,r.open_hours,r.is_open,r.price_band]);
    const placeholders = batch.map((_, batchIndex) => {
      const firstParam = batchIndex * 11;
      return `(${Array.from({ length: 11 }, (_value, index) => `$${firstParam + index + 1}`).join(',')})`;
    }).join(',');
    await pool.query(
      `INSERT INTO restaurants (id,name,city,cuisine,description,lat,lng,rating,open_hours,is_open,price_band)
       VALUES ${placeholders}
       ON CONFLICT (id) DO UPDATE SET
         name=EXCLUDED.name,city=EXCLUDED.city,cuisine=EXCLUDED.cuisine,description=EXCLUDED.description,
         lat=EXCLUDED.lat,lng=EXCLUDED.lng,rating=EXCLUDED.rating,open_hours=EXCLUDED.open_hours,
         is_open=EXCLUDED.is_open,price_band=EXCLUDED.price_band`,
      values
    );
  }
  console.log(`✅ ${restaurants.length} restaurants seeded`);
}

async function seedDishes(dishes) {
  console.log(`Seeding ${dishes.length} dishes…`);
  const batchSize = 100;
  for (let offset = 0; offset < dishes.length; offset += batchSize) {
    const batch = dishes.slice(offset, offset + batchSize);
    const values = batch.flatMap(d => [d.id,d.restaurant_id,d.name,d.veg_type,d.jain_friendly,d.spice_level,d.allergens,d.price,d.prep_minutes,d.rating]);
    const placeholders = batch.map((_, batchIndex) => {
      const firstParam = batchIndex * 10;
      return `(${Array.from({ length: 10 }, (_value, index) => `$${firstParam + index + 1}`).join(',')},true)`;
    }).join(',');
    await pool.query(
      `INSERT INTO dishes (id,restaurant_id,name,veg_type,jain_friendly,spice_level,allergens,price,prep_minutes,rating,available)
       VALUES ${placeholders}
       ON CONFLICT (id) DO UPDATE SET
         restaurant_id=EXCLUDED.restaurant_id,name=EXCLUDED.name,veg_type=EXCLUDED.veg_type,
         jain_friendly=EXCLUDED.jain_friendly,spice_level=EXCLUDED.spice_level,
         allergens=EXCLUDED.allergens,price=EXCLUDED.price,prep_minutes=EXCLUDED.prep_minutes,
         rating=EXCLUDED.rating`,
      values
    );
  }
  console.log(`✅ ${dishes.length} dishes seeded`);
}

async function seedTestUser() {
  const passwordHash = await bcrypt.hash('TwiggyTest123!', 10);
  await pool.query(
    `INSERT INTO users (email,password_hash,name,address,city,diet,allergens,budget)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (email) DO UPDATE SET
       password_hash=$2,name=$3,address=$4,city=$5,diet=$6,allergens=$7,budget=$8`,
    ['test@twiggy.local', passwordHash, 'Test User', 'Bengaluru city centre', 'Bengaluru', 'veg', ['peanut'], 1000]
  );
  console.log('✅ Development test user seeded');
}

async function main() {
  try {
    const dataDir = path.join(__dirname, '../../../../data');
    const restaurants = JSON.parse(fs.readFileSync(path.join(dataDir, 'restaurants.json'), 'utf-8'));
    const dishes      = JSON.parse(fs.readFileSync(path.join(dataDir, 'dishes.json'), 'utf-8'));
    await runSchema();
    await seedRestaurants(restaurants);
    await seedDishes(dishes);
    await seedTestUser();
    console.log('🎉 Seed complete');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
