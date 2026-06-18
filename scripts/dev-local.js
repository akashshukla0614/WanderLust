const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const Listing = require("../models/listing");
const User = require("../models/user");
const initData = require("../init/data");

async function start() {
  const mongod = await MongoMemoryServer.create({
    instance: { dbName: "wanderlust" },
  });

  process.env.ATLASDB_URL = mongod.getUri();
  process.env.SECRET = process.env.SECRET || "dev-local-secret";

  await seedDatabase(process.env.ATLASDB_URL);

  require("../app.js");

  const stop = async () => {
    await mongod.stop();
    process.exit(0);
  };

  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

async function seedDatabase(dbUrl) {
  await mongoose.connect(dbUrl);

  const listingCount = await Listing.countDocuments();
  if (listingCount === 0) {
    const owner = await User.register(
      new User({ username: "demo", email: "demo@example.com" }),
      "password"
    );

    const listings = initData.data.map((listing) => ({
      ...listing,
      owner: owner._id,
    }));

    await Listing.insertMany(listings);
    console.log("sample listings loaded");
  }

  await mongoose.disconnect();
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
