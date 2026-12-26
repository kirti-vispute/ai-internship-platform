require("dotenv").config();

const connectDB = require("./shared/database/db");
const { seedDatabase } = require("./shared/data/seedDatabase");
const User = require("./models/User");

async function runSeed() {
  await connectDB();
  // The reset below deletes users, profiles, internships and applications. Never do that by accident.
  const existing = await User.countDocuments();
  if (existing > 0 && !process.argv.includes("--force")) {
    // eslint-disable-next-line no-console
    console.error(
      `Not seeding: this database already has ${existing} users and seeding would delete them. ` +
        "Check MONGO_URI. To wipe and reseed anyway: npm run seed -- --force"
    );
    process.exit(1);
  }
  await seedDatabase({ reset: true });
  // eslint-disable-next-line no-console
  console.log("Seed completed successfully.");
  process.exit(0);
}

runSeed().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Seed failed", error);
  process.exit(1);
});
