## 2025-02-27 - [Open Redirect Fix]
**Vulnerability:** Open redirect in `src/app/auth/callback/route.ts` via unsanitized `next` parameter payload (`next=@evil.com`).
**Learning:** `origin` + `@evil.com` results in `origin@evil.com`, passing as a valid URL while redirecting.
**Prevention:** Always validate relative paths with `path.startsWith('/') && !path.startsWith('//')` before using them.
