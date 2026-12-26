// The cache with CACHE_ENABLED=true and no Redis client: in-process memory.
process.env.CACHE_ENABLED = "true";

const { getCache, setCache, deleteByPattern } = require("../../src/shared/infrastructure/cache/cache.helper");
const { cacheDashboard, invalidateOnWrite } = require("../../src/shared/infrastructure/cache/cache.middleware");

async function read(userId) {
  const req = { method: "GET", originalUrl: "/api/company/analytics", user: { _id: userId } };
  let body = null;
  const res = { statusCode: 200, set: () => {}, json: (value) => (body = value) };
  await cacheDashboard(req, res, () => res.json({ for: userId, at: Math.random() }));
  return body;
}

test("stores, expires by pattern and returns a copy", async () => {
  await setCache("student:1:calendar:a", { n: 1 }, 60);
  await setCache("student:2:calendar:a", { n: 2 }, 60);
  (await getCache("student:1:calendar:a")).n = 99;
  expect(await getCache("student:1:calendar:a")).toEqual({ n: 1 });
  expect(await deleteByPattern("student:1:calendar:*")).toBe(1);
  expect(await getCache("student:1:calendar:a")).toBeNull();
  expect(await getCache("student:2:calendar:a")).toEqual({ n: 2 });
});

test("a dashboard answer is reused per user until something is written", async () => {
  const first = await read("u1");
  expect(await read("u1")).toEqual(first);
  expect((await read("u2")).for).toBe("u2");
  invalidateOnWrite({ method: "POST" }, { once: () => {} }, () => {});
  expect(await read("u1")).not.toEqual(first);
});
