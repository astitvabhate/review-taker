import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cache = global.mongooseCache ?? { conn: null, promise: null };

global.mongooseCache = cache;

export class DatabaseConnectionError extends Error {
  constructor(message = "Database is unavailable right now.") {
    super(message);
    this.name = "DatabaseConnectionError";
  }
}

export function isDatabaseConnectionError(error: unknown) {
  return error instanceof DatabaseConnectionError;
}

export async function connectToDatabase() {
  const mongodbUri = process.env.MONGODB_URI;

  if (!mongodbUri) {
    throw new DatabaseConnectionError(
      "Missing MONGODB_URI. Add your MongoDB connection string in the environment."
    );
  }

  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(mongodbUri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000
    });
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    cache.conn = null;

    if (error instanceof Error) {
      throw new DatabaseConnectionError(
        `Could not connect to MongoDB. ${error.message}`
      );
    }

    throw new DatabaseConnectionError();
  }
}
