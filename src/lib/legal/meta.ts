/**
 * The one place for what the legal texts need to know. The server uses NOTICE_VERSION too (server/gen/shared.mjs).
 * Raise NOTICE_VERSION when the KVKK notice changes in meaning: everyone is then shown the notice once more.
 */
export const NOTICE_VERSION = '1.0';
export const LEGAL_UPDATED = '2026-12-17';
/** Who runs Balonca. Empty: the texts say "the person who runs Balonca" and point to CONTACT_URL. */
export const CONTROLLER = { name: '', email: '' };
export const CONTACT_URL = 'https://github.com/hilalsay/Balonca/issues';
