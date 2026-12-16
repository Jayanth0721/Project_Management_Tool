import { useAuthStore } from "@/stores/authStore";

const DEMO_EMAIL = "admin@Bloomcraft.dev";

/** Returns true when the current session is the shared demo account. */
export function useIsDemo(): boolean {
  const email = useAuthStore((s) => s.email);
  return email === DEMO_EMAIL;
}
