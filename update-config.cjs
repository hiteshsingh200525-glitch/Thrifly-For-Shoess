const fs = require('fs');
const cp = require('child_process');

try {
  console.log('Fetching config...');
  const out = cp.execSync('firebase apps:sdkconfig web --json', { encoding: 'utf-8' });
  const data = JSON.parse(out);
  const cfg = data.result.sdkConfig;

  let fbFile = fs.readFileSync('src/firebase.js', 'utf8');
  fbFile = fbFile.replace(/const firebaseConfig = [^;]+;/, 'const firebaseConfig = ' + JSON.stringify(cfg, null, 2) + ';');
  fs.writeFileSync('src/firebase.js', fbFile);
  console.log('firebase.js updated with actual config!');
} catch (e) {
  console.error('Error:', e.message);
}
