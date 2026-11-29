const messages = [
  { test: /invalid login credentials/i, text: 'Incorrect email or password.' },
  { test: /email not confirmed/i, text: 'Please confirm your email before signing in.' },
  { test: /user already registered/i, text: 'An account with this email already exists. Try signing in.' },
  { test: /already (been )?registered/i, text: 'An account with this email already exists. Try signing in.' },
  { test: /password should be at least/i, text: 'Password must be at least 6 characters.' },
  { test: /unable to validate email/i, text: 'Please enter a valid email address.' },
  { test: /invalid email/i, text: 'Please enter a valid email address.' },
  { test: /same as the old password/i, text: 'Choose a password that is different from your current one.' },
  { test: /new password should be different/i, text: 'Choose a password that is different from your current one.' },
  { test: /rate limit|too many requests/i, text: 'Too many attempts. Wait a moment and try again.' },
  { test: /signup is disabled/i, text: 'New accounts are currently disabled.' },
  { test: /network|failed to fetch/i, text: 'Network error. Check your connection and try again.' },
]

export function friendlyAuthError(error) {
  const raw = error?.message || String(error || '')
  const match = messages.find(({ test }) => test.test(raw))
  return match?.text || raw || 'Something went wrong. Please try again.'
}
