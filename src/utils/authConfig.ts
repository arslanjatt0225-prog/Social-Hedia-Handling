export const PRIMARY_ADMIN_EMAIL = 'arslanjatt@gmail.com';

export const BOOTSTRAP_ADMIN_EMAILS = [
  'arslanjatt@gmail.com',
  'arslanjatt0225@gmail.com',
] as const;

export const WORKSPACE_ID = 'almiftah';

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (BOOTSTRAP_ADMIN_EMAILS as readonly string[]).includes(normalized);
}
