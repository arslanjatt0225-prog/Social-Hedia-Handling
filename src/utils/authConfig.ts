export const ADMIN_EMAIL = 'arslanjatt0225@gmail.com';

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL);
}
