import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGODB_URI from environment variables.
 * Throws if the URI is missing or connection fails.
 */
export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined. Add it to server/.env before starting the server."
    );
  }

  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}
