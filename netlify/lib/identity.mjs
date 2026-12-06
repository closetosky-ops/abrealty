import * as identity from '@netlify/identity';
import { hasEditorAccess } from '../../site/account.js';
import { escapeHtml as h, htmlResponse, seeOther } from '../../site/html.js';
import { layout } from '../../site/render.js';

export const loginPath = '/studio/sign-in/';
const logoutPath = '/studio/sign-out/';
export const signInCopy = {
  instruction: 'Sign in with your website editor account.',
  label: 'Sign in to Site editor',
  denied: 'Use the email address associated with your website editor account.',
};

export function editorUser(user) {
  return user ? { userId: user.id, email: user.email } : null;
}

function loginPage(message = '', status = 200, owner = false) {
  const form = owner
    ? `<form method="post" action="${logoutPath}" class="studio-form">
        <div class="studio-actions">
          <a class="button button-primary" href="/studio/">Open Site editor</a>
          <button class="button button-outline" type="submit">Sign out</button>
        </div>
      </form>`
    : `<form method="post" action="${loginPath}" class="studio-form" data-owner-sign-in>
        <input type="hidden" name="method" value="login">
        <input type="hidden" name="token" value="">
        <div class="studio-field"><label for="owner-email">Email</label><input id="owner-email" name="email" type="email" required maxlength="254" autocomplete="username"></div>
        <div class="studio-field"><label for="owner-password">Password</label><input id="owner-password" name="password" type="password" required maxlength="256" autocomplete="current-password"></div>
        <div class="studio-actions"><button class="button button-primary" type="submit">Sign in</button></div>
      </form>`;
  const page = layout({
    title: 'Site editor sign-in | Anastasia Bohn',
    studio: true,
    isEditor: owner,
    content: `<section class="wrap studio" aria-labelledby="owner-login-title">
      <div class="studio-heading"><h1 id="owner-login-title">${owner ? 'Editor account' : 'Sign in to Site editor'}</h1></div>
      ${message ? `<p class="studio-notice studio-error" role="alert">${h(message)}</p>` : ''}
      ${form}
    </section>`,
  });
  const response = htmlResponse(page, status);
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export async function handleEditorAccount(request, env, auth = identity) {
  const path = new URL(request.url).pathname.replace(/\/?$/, '/');
  if (path !== loginPath && path !== logoutPath) return null;
  if (request.method === 'GET' && path === loginPath) {
    return loginPage('', 200, hasEditorAccess(env, editorUser(await auth.getUser())));
  }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: path === loginPath ? 'GET, POST' : 'POST' } });
  try {
    auth.verifyRequestOrigin(request);
  } catch {
    return loginPage('Open the sign-in page directly and try again.', 403);
  }
  if (path === logoutPath) {
    await auth.logout();
    return seeOther(loginPath);
  }
  const ownerEmail = env.AB_SITE_EDITOR_EMAIL?.trim().toLowerCase();
  if (!ownerEmail || !auth.getIdentityConfig()?.url) {
    return loginPage('The editor account is being set up.', 503);
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return loginPage('Open the sign-in form and try again.', 415);
  }
  if (Number(request.headers.get('content-length')) > 8192) return loginPage('The sign-in form is too large.', 413);
  const body = await request.text();
  if (body.length > 8192) return loginPage('The sign-in form is too large.', 413);
  const fields = new URLSearchParams(body);
  const method = fields.get('method');
  const password = fields.get('password');
  const token = fields.get('token') || '';
  if (!password || password.length > 256) return loginPage('Enter your editor password.', 422);
  try {
    let user;
    if (method === 'login' && fields.get('email')?.trim().toLowerCase() === ownerEmail) {
      user = await auth.login(ownerEmail, password);
    } else if ((method === 'recovery' || method === 'invite') && token && token.length <= 4096 && password.length >= 8) {
      user = method === 'invite' ? await auth.acceptInvite(token, password) : await auth.recoverPassword(token, password);
    }
    if (hasEditorAccess(env, editorUser(user))) return seeOther('/studio/');
    if (user) await auth.logout();
  } catch {
    // Identity errors may contain account information. Keep the response generic.
  }
  return loginPage('Unable to sign in. Check your editor email and password or reopen your invitation.', 401);
}
