// Express response-caching middleware.
//
// Mount cacheResponse after auth and permission checks, so those still run on
// every request. cacheDashboard is the ready-made one for per-user dashboards.
//
// Only successful (2xx) GET responses are cached. If the cache is unavailable the
// middleware is a transparent pass-through.

const { getCache, setCache } = require("./cache.helper");

function defaultKeyBuilder(req) {
  return `http:${req.originalUrl}`;
}

function cacheResponse(options = {}) {
  const { ttl, keyBuilder = defaultKeyBuilder } = options;

  return async function cacheResponseMiddleware(req, res, next) {
    if (req.method !== "GET") return next();

    let key;
    try {
      key = keyBuilder(req);
    } catch {
      return next();
    }
    if (!key) return next();

    const cached = await getCache(key);
    if (cached !== null && cached !== undefined) {
      res.set("X-Cache", "HIT");
      return res.json(cached);
    }

    res.set("X-Cache", "MISS");

    // Intercept res.json to persist the payload on the way out.
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Fire-and-forget; a cache write must never delay or break the response.
        setCache(key, body, ttl).catch(() => {});
      }
      return originalJson(body);
    };

    return next();
  };
}

// Part of every dashboard key and changed by every write, so a cached answer is
// never older than the last change made through this API. Writes made elsewhere
// (sockets, scripts) and by other API instances show within the TTL.
const boot = Date.now().toString(36);
let writes = 0;

function invalidateOnWrite(req, res, next) {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    writes += 1;
    // Again when it finishes: a read that ran during the write may have cached old data.
    res.once("close", () => {
      writes += 1;
    });
  }
  next();
}

const cacheDashboard = cacheResponse({
  ttl: 60,
  keyBuilder: (req) => `http:${boot}.${writes}:${req.user._id}:${req.originalUrl}`
});

module.exports = { cacheResponse, cacheDashboard, invalidateOnWrite };
