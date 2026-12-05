export const SHARE_LIFETIME_DAYS = 90;
export const MAX_HTML_BYTES = 2_000_000;
export const isReportAvailable = (expiresAt: string, revokedAt: string | null, now = Date.now()) =>
  revokedAt === null && new Date(expiresAt).getTime() > now;
export const ownsReport = (owner: string, viewer: string) => owner === viewer;
export const matchesPlan = (verificationId: string, planVerificationId: string) => verificationId === planVerificationId;