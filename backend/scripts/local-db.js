// Local MongoDB for development, no system install. Data persists in backend/.localdb.
// Port 27018 on purpose: a system MongoDB on 27017 would silently take the connections, and `npm run seed` wipes data.
// Usage: node scripts/local-db.js   (leave it running)
const fs = require("fs");
const path = require("path");
const { MongoMemoryServer } = require("mongodb-memory-server");

const dbPath = path.join(__dirname, "..", ".localdb");
fs.mkdirSync(dbPath, { recursive: true });

MongoMemoryServer.create({ instance: { port: 27018, dbPath, storageEngine: "wiredTiger" } }).then((server) => {
  console.log("MongoDB ready at", server.getUri());
});
