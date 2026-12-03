export function hasEditorAccess(env, user) {
  const allowedEmail = env.AB_SITE_EDITOR_EMAIL?.trim().toLowerCase();
  const email = user?.email?.trim().toLowerCase();
  return Boolean(allowedEmail && user?.userId && email === allowedEmail);
}
