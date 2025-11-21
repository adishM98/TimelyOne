// Simple password hashing for now
// In production, use bcrypt or argon2
export function hashPassword(password: string): string {
  // Placeholder - implement proper password hashing
  return password
}

export function verifyPassword(password: string, hash: string): boolean {
  // Placeholder - implement proper password verification
  return password === hash
}
