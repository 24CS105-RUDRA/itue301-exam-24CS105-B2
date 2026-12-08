const events = require('../events/parcelEvents');
events.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  const now = () => new Date().toISOString();
  try { console.log(`[NOTIFY] start ${trackingId} ${now()} -> ${email}, ${destinationCity}`); await new Promise(resolve => setTimeout(resolve, 2000)); console.log(`[NOTIFY] done ${trackingId} ${now()}`); }
  catch (err) { console.error('[NOTIFY] failed:', err.message); }
});
