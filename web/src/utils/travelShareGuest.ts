const GUEST_ID_KEY = "travel_share_guest_id";

export function getLocalTravelGuestId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(GUEST_ID_KEY);
  if (existing) return existing;
  const next =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(GUEST_ID_KEY, next);
  return next;
}
