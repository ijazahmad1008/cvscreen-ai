import bcrypt from 'bcryptjs';

export async function hashPassword(plainTextPassword) {
  if (!plainTextPassword) throw new Error('Password is required');
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainTextPassword, salt);
}

export async function verifyPassword(plainTextPassword, hashedPassword) {
  if (!plainTextPassword || !hashedPassword) return false;
  return bcrypt.compare(plainTextPassword, hashedPassword);
}
