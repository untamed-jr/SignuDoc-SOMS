// Phone number helpers with no server code in them, so the signer form
// (which runs in the browser) can use them.

/** A phone number as E.164 (+15551234567), or null if it is not one. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (trimmed.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  // Without a country code, a US or Canadian number.
  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }

  return null;
}

/** The last 4 digits, for logs and the audit trail. */
export function maskPhone(phone: string): string {
  return `•••${phone.slice(-4)}`;
}
