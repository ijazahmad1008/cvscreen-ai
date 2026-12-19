import { getSession } from './session';
import { usersRepository } from '../repositories';

export async function getCurrentUser(portal) {
  const session = await getSession(portal);
  if (!session || !session.sub) return null;

  const user = await usersRepository.getById(session.sub);
  if (!user) return null;

  // Don't leak password hash
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function requireAuth(portal) {
  const user = await getCurrentUser(portal);
  if (!user) {
    const error = new Error('Authentication required');
    error.status = 401;
    throw error;
  }
  return user;
}

export async function requireRole(allowedRoles = []) {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const wantsHr = roles.includes('hr') || roles.includes('admin');
  const wantsApplicant = roles.includes('applicant');
  const portal = wantsHr && !wantsApplicant ? 'hr' : wantsApplicant && !wantsHr ? 'applicant' : undefined;
  const user = await requireAuth(portal);

  if (!roles.includes(user.role)) {
    const error = new Error('Access denied: insufficient permissions');
    error.status = 403;
    throw error;
  }
  return user;
}
