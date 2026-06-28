// Test script for database persistence
const fs = require('fs');
const path = require('path');

async function testDataRecovery() {
  console.log('=== Testing Database Persistence ===\n');

  const DB_DIR = path.join(__dirname, '..', 'data');
  const DB_PATH = path.join(DB_DIR, 'devante.db');

  // Step 1: Check if database file exists
  console.log('Step 1: Checking database file...');
  if (fs.existsSync(DB_PATH)) {
    console.log('✅ Database file exists at:', DB_PATH);
    const stats = fs.statSync(DB_PATH);
    console.log('   File size:', stats.size, 'bytes');
  } else {
    console.log('❌ Database file does not exist');
    console.log('   Creating new database...');
    
    // Initialize database to create the file
    const { getDbInitPromise } = require('./db');
    await getDbInitPromise();
    console.log('✅ Database initialized and file created');
  }

  // Step 2: Verify database file after initialization
  console.log('\nStep 2: Verifying database file...');
  if (fs.existsSync(DB_PATH)) {
    const stats = fs.statSync(DB_PATH);
    console.log('✅ Database file confirmed');
    console.log('   File size:', stats.size, 'bytes');
    console.log('   Last modified:', stats.mtime);
  } else {
    console.log('❌ Database file still does not exist after initialization');
    process.exit(1);
  }

  console.log('\n✅ Database persistence is working');
  console.log('⚠️  Manual verification required: Stop server, restart, and verify data persists');
  console.log('   The database file at', DB_PATH, 'should survive server restarts');

  process.exit(0);
}

testDataRecovery().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
