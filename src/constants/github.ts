// GitHub logins: up to 39 letters, digits or single hyphens, not at either end.
export const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
