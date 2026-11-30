import "server-only";
import mongoose from "mongoose";
import { env } from "@/lib/config/env";

/**
 * Cached Mongoose connection. In development, Next.js hot-reloads modules,
 * so the connection promise is kept on `globalThis` to avoid opening a new
 * pool on every edit.
 */
type MongooseCache = { promise: Promise<typeof mongoose> | null };

const globalForMongoose = globalThis as unknown as { __pepperMongoose?: MongooseCache };
const cache: MongooseCache = (globalForMongoose.__pepperMongoose ??= { promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env.mongodbUri, { bufferCommands: false })
      .catch((error) => {
        cache.promise = null; // allow retry on next request
        throw error;
      });
  }
  return cache.promise;
}
