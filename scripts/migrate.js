import db from '../src/db/database.js';

async function runMigrations() {
  console.log('Running database migrations...');
  await db.init();
  console.log('Migrations completed successfully!');
  await db.close();
  process.exit(0);
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});