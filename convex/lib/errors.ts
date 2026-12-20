import { ConvexError } from "convex/values";

export function fail(message: string): never {
  throw new ConvexError(message);
}

export function assertFound<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) {
    fail(message);
  }
  return value;
}
