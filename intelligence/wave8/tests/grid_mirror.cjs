const fs=require('node:fs');
const simulate=require('../static/js/workers/grid-rk4-worker.js');
const cases=JSON.parse(fs.readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(cases.map(input=>simulate(input))));
