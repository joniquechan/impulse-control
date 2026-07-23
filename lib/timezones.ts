export const ALLOWED_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
] as const;

export type AllowedTimezone = (typeof ALLOWED_TIMEZONES)[number];

export function isAllowedTimezone(value: string): value is AllowedTimezone {
  return (ALLOWED_TIMEZONES as readonly string[]).includes(value);
}
