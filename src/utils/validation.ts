export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length < 3 || trimmed.length > 24) {
    return 'Username must be between 3 and 24 characters.';
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return 'Use letters, numbers, underscores, or hyphens only.';
  }
  return null;
}

export function validateTournamentInput(input: {
  title: string;
  gameTitle: string;
  maxParticipants: number;
  registrationDeadline: string;
}): string | null {
  if (input.title.trim().length < 4) {
    return 'Tournament title must be at least 4 characters.';
  }
  if (!input.gameTitle.trim()) {
    return 'Select or enter a game title.';
  }
  if (!Number.isInteger(input.maxParticipants) || input.maxParticipants < 4 || input.maxParticipants > 128) {
    return 'Max participants must be between 4 and 128.';
  }
  if (!input.registrationDeadline.trim()) {
    return 'Registration deadline is required.';
  }
  return null;
}

export function validateCommunityPost(title: string, content: string): string | null {
  if (title.trim().length < 4) {
    return 'Post title must be at least 4 characters.';
  }
  if (content.trim().length < 10) {
    return 'Post content must be at least 10 characters.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

