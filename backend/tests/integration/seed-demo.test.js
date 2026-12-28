const path = require("path");
const { spawnSync } = require("child_process");
const User = require("../../src/models/User");
const seedData = require("../../src/shared/data/seedData");

// The child inherits MONGO_URI of the in-memory test server; dotenv never overrides it.
const addDemo = () =>
  spawnSync(process.execPath, ["src/seed-demo.js"], {
    cwd: path.join(__dirname, "..", ".."),
    env: process.env,
    encoding: "utf8",
    timeout: 90000
  });

test("adds demo accounts beside real users, without admin, and only once", async () => {
  await User.create({ email: "keep-me@example.com", role: "intern", passwordHash: "x" });
  const demo = seedData.users.filter((user) => user.role !== "admin").length;

  expect(addDemo().status).toBe(0);
  expect(await User.countDocuments()).toBe(demo + 1);
  expect(await User.countDocuments({ role: "admin" })).toBe(0);
  expect(await User.exists({ email: "keep-me@example.com" })).toBeTruthy();

  expect(addDemo().status).toBe(1);
  expect(await User.countDocuments()).toBe(demo + 1);
}, 200000);
