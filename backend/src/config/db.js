const mongoose = require("mongoose");

async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error("MONGODB_URI não definida");
  await mongoose.connect(uri);
  console.log("MongoDB conectado");
}

module.exports = { connectDB };
