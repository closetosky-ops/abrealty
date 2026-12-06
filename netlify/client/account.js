(() => {
  const accountPath = '/studio/sign-in/';
  const heading = document.querySelector('.studio-heading');
  if (heading) {
    const account = document.createElement('a');
    account.href = accountPath;
    account.className = 'text-link';
    account.textContent = 'Account';
    heading.append(account);
  }

  const parameters = new URLSearchParams(location.hash.slice(1));
  const invite = parameters.get('invite_token');
  const recovery = parameters.get('recovery_token');
  const token = invite || recovery;
  if (!token || token.length > 4096) return;
  if (location.pathname === '/') {
    const next = new URLSearchParams([[invite ? 'invite_token' : 'recovery_token', token]]);
    location.replace(`${accountPath}#${next}`);
    return;
  }
  const form = document.querySelector('form[data-owner-sign-in]');
  if (!form) return;
  const emailField = form.querySelector('input[name="email"]');
  emailField.disabled = true;
  emailField.closest('.studio-field').hidden = true;
  form.elements.namedItem('method').value = invite ? 'invite' : 'recovery';
  form.elements.namedItem('token').value = token;
  const password = form.querySelector('input[name="password"]');
  password.autocomplete = 'new-password';
  password.minLength = 8;
  form.querySelector('button').textContent = 'Set editor password';
  document.querySelector('#owner-login-title').textContent = 'Set your editor password';
  history.replaceState(null, '', accountPath);
})();
