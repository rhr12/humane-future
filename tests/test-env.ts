/** Settings for a throwaway database. It lives on the development server under its own name. */
const base = process.env.TEST_DATABASE_SERVER ?? "postgresql://humane:devpassword@127.0.0.1:55432";
const at = (user: string, password: string, name: string) => { const u = new URL(base); u.username = user; u.password = password; u.pathname = `/${name}`; return u.toString(); };
const owner = new URL(base);
export const testEnv = (name: string) => ({
  APP_ENV: "test",
  SITE_MODE: "admin",
  SITE_URL: "http://127.0.0.1:3495",
  SHOW_DEMO_DATA: "true",
  DATABASE_URL: at(owner.username, owner.password, name),
  PUBLIC_DATABASE_URL: at("hf_public", process.env.TEST_ROLE_PASSWORD ?? "devpublic", name),
  INTAKE_DATABASE_URL: at("hf_intake", process.env.TEST_ROLE_PASSWORD ?? "devintake", name),
  APP_SECRET: "test-only-secret-value-0123456789abcdef",
  DATA_DIR: `./test-results/${name}/data`,
  BACKUP_DIR: `./test-results/${name}/backups`,
  COOKIE_SECURE: "false",
});
export const TEST_USER = { username: "e2e-admin", password: "correct-horse-battery-staple" };
