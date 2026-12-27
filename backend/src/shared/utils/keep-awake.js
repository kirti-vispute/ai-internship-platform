// Render's free plan stops a service after 15 minutes without inbound requests, and the next
// visitor then waits for it to boot. A call to our own public URL counts as inbound.
// shortcut: one always-on service uses nearly all 750 free hours a month; drop this if a second
// free service shares the workspace, or once on a paid plan.
const INTERVAL_MS = 10 * 60 * 1000;

// Render sets RENDER_EXTERNAL_URL itself, so this does nothing anywhere else.
function startKeepAwake(url = process.env.RENDER_EXTERNAL_URL, fetcher = fetch) {
  if (!url) return null;
  return setInterval(() => fetcher(`${url}/health`).catch(() => {}), INTERVAL_MS).unref();
}

module.exports = { startKeepAwake, INTERVAL_MS };
