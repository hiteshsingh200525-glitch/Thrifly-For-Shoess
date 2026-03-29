/**
 * Run this script to apply CORS config to your Firebase Storage bucket.
 * 
 * Prerequisites:
 * 1. Install Firebase CLI: npm install -g firebase-tools
 * 2. Login: firebase login
 * 3. Run: node apply-cors.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BUCKET = 'thriftly-shoes.firebasestorage.app';
const CORS_FILE = path.join(__dirname, 'cors.json');

if (!fs.existsSync(CORS_FILE)) {
  console.error('cors.json not found! Create it first.');
  process.exit(1);
}

console.log('Applying CORS configuration to Firebase Storage...');
console.log('Bucket:', BUCKET);

try {
  execSync(`firebase storage:cors apply cors.json --bucket ${BUCKET}`, {
    stdio: 'inherit',
    cwd: __dirname
  });
  console.log('✅ CORS applied successfully!');
} catch (err) {
  console.error('❌ Failed to apply CORS. Make sure you are logged in with: firebase login');
  console.error(err.message);
}
