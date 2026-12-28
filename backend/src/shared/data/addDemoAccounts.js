// Adds the demo accounts to a database that may hold real users. Never deletes or edits anything.
// The demo passwords are in this public repo, so the admin account is left out unless asked for.
const { seedDatabase } = require("./seedDatabase");
const seedData = require("./seedData");
const User = require("../../models/User");

// Returns the demo emails already taken. When there are any, nothing is added.
async function addDemoAccounts({ withAdmin = false } = {}) {
  const users = seedData.users.filter((user) => withAdmin || user.role !== "admin");
  const taken = await User.find({ email: { $in: users.map((user) => user.email) } }).distinct("email");
  if (taken.length > 0) return { added: 0, taken };

  await seedDatabase({ additive: true, data: { ...seedData, users } });
  return { added: users.length, taken };
}

module.exports = { addDemoAccounts };
