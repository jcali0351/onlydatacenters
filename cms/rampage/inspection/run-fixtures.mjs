/**
 * GAME-PHYSICS-RAPIER-001
 * Headless Node CLI runner for the 6 deterministic traversal & fallback fixtures.
 * Usage (after `npm install`):
 *   npm test
 */

import { runAllFixtures } from './fixtures.js';

async function main() {
  console.log('Running GAME-PHYSICS-RAPIER-001 deterministic fixtures...');
  const report = await runAllFixtures();
  console.log(`Primary physics backend: ${report.primaryBackend}`);
  console.log('------------------------------------------------------------');
  for (const item of report.results) {
    const status = item.passed ? 'PASS' : 'FAIL';
    console.log(`[${status}] ${item.id} (${item.backend})`);
    console.log(`       ${item.summary}`);
  }
  console.log('------------------------------------------------------------');

  if (!report.allPassed) {
    console.error('One or more fixtures FAILED.');
    process.exitCode = 1;
    return;
  }

  if (report.primaryBackend !== 'rapier-wasm') {
    console.warn(
      'NOTE: Primary fixtures ran on fallback backend because @dimforge/rapier3d-compat was not installed in node_modules.'
    );
    console.warn('Run `npm install` first to validate against live Rapier 3D WASM in Node.');
    process.exitCode = 1;
    return;
  }

  console.log('All 6 deterministic Rapier 3D + Fallback fixtures PASSED.');
}

main().catch((err) => {
  console.error('Unhandled error in fixture runner:', err);
  process.exitCode = 1;
});
