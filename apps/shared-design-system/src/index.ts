import { type ClassValue, clsx } from "clsx"
import { dummyThemeStore } from "./store"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export { dummyThemeStore }
export * from "./components/Button"
export * from "./components/Card"
