const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value: string, label = 'Name'): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 20) {
    return `${label} must be at least 20 characters (currently ${trimmed.length}).`;
  }
  if (trimmed.length > 60) {
    return `${label} must not exceed 60 characters (currently ${trimmed.length}).`;
  }
  return null;
}

export function validateAddress(value: string, label = 'Address'): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return `${label} is required.`;
  }
  if (trimmed.length > 400) {
    return `${label} must not exceed 400 characters (currently ${trimmed.length}).`;
  }
  return null;
}

export function validateEmail(value: string, label = 'Email'): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8 || value.length > 16) {
    return 'Password must be between 8 and 16 characters.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[^A-Za-z0-9]/.test(value)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

export function getPasswordChecks(value: string) {
  return {
    length: value.length >= 8 && value.length <= 16,
    uppercase: /[A-Z]/.test(value),
    special: /[^A-Za-z0-9]/.test(value),
  };
}
