/** Central access to configuration. Values are read lazily so builds need no secrets. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  get isProduction() {
    return process.env.APP_ENV === "production";
  },
  /** "public" never serves /admin and never holds owner database credentials. */
  get adminEnabled() {
    return process.env.SITE_MODE === "admin";
  },
  get siteUrl() {
    return (process.env.SITE_URL ?? "http://127.0.0.1:3480").replace(/\/$/, "");
  },
  /** Demonstration records can never be shown in production. */
  get showDemo() {
    return process.env.SHOW_DEMO_DATA === "true" && !this.isProduction;
  },
  get allowIndexing() {
    return process.env.ALLOW_INDEXING === "true" && this.isProduction;
  },
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get publicDatabaseUrl() {
    return required("PUBLIC_DATABASE_URL");
  },
  get intakeDatabaseUrl() {
    return required("INTAKE_DATABASE_URL");
  },
  get appSecret() {
    const secret = required("APP_SECRET");
    if (secret.length < 32) throw new Error("APP_SECRET must be at least 32 characters.");
    return secret;
  },
  /**
   * Encrypts what visitors submit. The public site holds only this key, so it can never
   * open staff two-step keys, which use APP_SECRET.
   */
  get formSecret() {
    const secret = process.env.FORM_SECRET || this.appSecret;
    if (secret.length < 32) throw new Error("FORM_SECRET must be at least 32 characters.");
    return secret;
  },
  get dataDir() {
    return process.env.DATA_DIR ?? "./data";
  },
  get backupDir() {
    return process.env.BACKUP_DIR ?? "./backups";
  },
  /** Which proxy may tell us the visitor's address: "cloudflare", "true" for another reverse proxy, or none. */
  get trustProxy(): "cloudflare" | "forwarded" | null {
    const v = process.env.TRUST_PROXY;
    return v === "cloudflare" ? "cloudflare" : v === "true" ? "forwarded" : null;
  },
  /** Cloudflare Web Analytics. Used only by the public site in production. */
  get cloudflareAnalyticsToken() {
    const v = process.env.CF_WEB_ANALYTICS_TOKEN ?? "";
    return this.isProduction && !this.adminEnabled && /^[a-f0-9]{32}$/.test(v) ? v : null;
  },
  /** A project mailbox shown on the static site's contact page. Never a personal address. */
  get publicContactEmail() {
    const v = process.env.PUBLIC_CONTACT_EMAIL ?? "";
    return /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[a-z]{2,}$/i.test(v) ? v : null;
  },
  get secureCookies() {
    return process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : this.isProduction;
  },
  get requireSecondReviewer() {
    return process.env.REQUIRE_SECOND_REVIEWER === "true";
  },
  get smtpUrl() {
    return process.env.SMTP_URL || null;
  },
  get mailFrom() {
    return process.env.MAIL_FROM || null;
  },
};
