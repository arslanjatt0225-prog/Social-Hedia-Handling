export const PRIMARY_ADMIN_EMAIL = 'arslanjatt0225@gmail.com';

export const BOOTSTRAP_ADMIN_EMAILS = ['arslanjatt0225@gmail.com'];

export const WORKSPACE_ID = 'almiftah';

export function isBootstrapAdminEmail(email) {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return BOOTSTRAP_ADMIN_EMAILS.includes(normalized);
}
