/**
 * Generates a short, human-readable code like "IPL2026" or "AUC-X7K2"
 */
export function generatePublicCode(prefix = ''): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return prefix ? `${prefix.toUpperCase().slice(0, 4)}-${code}` : code;
}
