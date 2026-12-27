import dotenv from "dotenv";
dotenv.config();
import dns from "dns";
import mongoose from "mongoose";

const DEFAULT_DB_NAME = "giftingwellness";

const connectOnce = async (uri) => {
  // Use our own database name when the connection string does not name one.
  const hasName = /^mongodb(\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 6000,
    maxPoolSize: 5,
    ...(hasName ? {} : { dbName: DEFAULT_DB_NAME }),
  });
  console.log(`🍃 MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return true;
};

/**
 * Connect to MongoDB. Returns false (and logs why) when MONGODB_URI is missing or unreachable.
 */
export const connectDB = async () => {
  const uri = (process.env.MONGODB_URI || "").trim();
  if (!uri) {
    console.warn("⚠️ MONGODB_URI not set. Data is stored in the JSON files in src/data.");
    return false;
  }
  if (isMongoConnected()) return true;

  try {
    return await connectOnce(uri);
  } catch (err) {
    // Some routers and ISPs refuse the SRV lookup that mongodb+srv:// needs.
    if (err.message?.includes("querySrv")) {
      try {
        console.warn("⚠️ DNS could not resolve the MongoDB address. Retrying with public DNS...");
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        return await connectOnce(uri);
      } catch (retryErr) {
        console.error("❌ MongoDB connection error after retry:", retryErr.message);
        return false;
      }
    }
    console.error("❌ MongoDB connection error:", err.message);
    return false;
  }
};

export const isMongoConnected = () => mongoose.connection.readyState === 1;

/** The connected database, or null. */
export const getDb = () => (isMongoConnected() ? mongoose.connection.db : null);

export default connectDB;
