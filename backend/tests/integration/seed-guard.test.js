const path = require("path");
const { spawnSync } = require("child_process");
const User = require("../../src/models/User");

test("npm run seed refuses to wipe a database that already has users", async () => {
  await User.create({ email: "keep-me@example.com", role: "intern", passwordHash: "x" });

  // The child inherits MONGO_URI of the in-memory test server; dotenv never overrides it.
  const run = spawnSync(process.execPath, ["src/seed.js"], {
    cwd: path.join(__dirname, "..", ".."),
    env: process.env,
    encoding: "utf8",
    timeout: 60000
  });

  expect(run.status).toBe(1);
  expect(`${run.stdout}${run.stderr}`).toContain("already has 1 users");
  expect(await User.countDocuments()).toBe(1);
}, 90000);
