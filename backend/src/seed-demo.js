// npm run seed:demo [-- --with-admin]
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./shared/database/db");
const { addDemoAccounts } = require("./shared/data/addDemoAccounts");

async function run() {
  await connectDB();
  console.log(`Database: ${mongoose.connection.host}/${mongoose.connection.name}`);

  const withAdmin = process.argv.includes("--with-admin");
  const { added, taken } = await addDemoAccounts({ withAdmin });
  if (taken.length > 0) {
    console.error(`Nothing added. These demo accounts already exist: ${taken.join(", ")}`);
    process.exit(1);
  }
  console.log(`Added ${added} demo accounts${withAdmin ? "" : " (no admin)"}.`);
  process.exit(0);
}

run().catch((error) => {
  console.error("Adding demo accounts failed:", error.message);
  process.exit(1);
});
