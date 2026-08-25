/**
 * Maps Supabase auth error messages to user-friendly messages.
 */
export function getAuthErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);

  if (message.includes('Invalid login credentials')) {
    return 'Invalid email or password. Please try again.';
  }
  if (message.includes('Email not confirmed')) {
    return 'Please verify your email before signing in.';
  }
  if (message.includes('User already registered')) {
    return 'An account with this email already exists.';
  }
  if (message.includes('Password should be at least')) {
    return 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.';
  }
  if (message.includes('Unable to send email')) {
    return 'Could not send reset email. Please try again later.';
  }
  if (message.includes('rate limit') || message.includes('Rate limit')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (message.includes('network') || message.includes('Network') || message.includes('fetch')) {
    return 'Network error. Check your connection and try again.';
  }
  if (message.includes('session_not_found') || message.includes('Session expired')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (message.includes('Token has expired') || message.includes('token')) {
    return 'This link has expired. Please request a new one.';
  }
  if (message.includes('Email rate limit')) {
    return 'Too many emails sent. Please wait before requesting another.';
  }

  return message;
}
