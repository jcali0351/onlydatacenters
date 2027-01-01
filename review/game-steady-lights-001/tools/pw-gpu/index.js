// The browser tests ask for a software renderer. This hands them the same browser on the real graphics card instead.
// PLAYWRIGHT: where playwright-core is installed. CHROME: the browser to run.
const real=require(process.env.PLAYWRIGHT||"playwright-core");
module.exports={...real,chromium:{launch:o=>real.chromium.launch({...o,executablePath:process.env.CHROME||o.executablePath,
  args:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--autoplay-policy=no-user-gesture-required","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling"]})}};
