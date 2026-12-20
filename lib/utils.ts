import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function configuredConvexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  return url && url.startsWith("http") ? url : undefined;
}

export function configuredClerkKey(): string | undefined {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return key && key.startsWith("pk_") ? key : undefined;
}
