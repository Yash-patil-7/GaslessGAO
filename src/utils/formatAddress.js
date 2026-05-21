/**
 * Truncates an Ethereum address to a readable format (e.g. 0x1234...abcd).
 * @param {string} address The full Ethereum address.
 * @returns {string} The truncated address.
 */
export function formatAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
