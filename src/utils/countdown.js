/**
 * Calculates remaining duration from current time to a target unix timestamp deadline.
 * Returns formatted string "DDd HHh MMm SSs" or "Ended" if the deadline has passed.
 * @param {number|bigint} deadlineTimestamp Unix timestamp in seconds.
 * @returns {string} Formatted countdown string.
 */
export function getRemainingTime(deadlineTimestamp) {
  const now = Math.floor(Date.now() / 1000);
  const remaining = Number(deadlineTimestamp) - now;
  
  if (remaining <= 0) {
    return "Ended";
  }

  const days = Math.floor(remaining / (3600 * 24));
  const hours = Math.floor((remaining % (3600 * 24)) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(" ");
}
