declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    AB_SITE_EDITOR_EMAIL?: string;
  }
}
