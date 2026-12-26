# Authentication Security Review

Review scope: Dioxus/Rust client authentication and the React fallback, as
implemented in this repository. This is a focused review, not a full security
audit.

## Findings

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | High | Persisting browser refresh tokens in script-readable storage exposes reusable credentials to successful same-origin script injection (including XSS). | Mitigated in the Dioxus client; remains in the React fallback. |
| 2 | High | Sending bearer credentials to an API over unencrypted remote HTTP allows network observers or attackers to intercept credentials and authenticated traffic. | Mitigated in the Dioxus client. |

## Dioxus/Rust mitigations

- Authentication tokens are held in application memory rather than browser
  persistent storage. Closing or reloading the app requires signing in again.
  See `rust-frontend/app/src/app.rs` and `rust-frontend/app/src/model.rs`.
- `ApiClient::new` accepts HTTPS API URLs and HTTP URLs only for loopback
  development hosts. Other insecure API origins are rejected. See
  `rust-frontend/app/src/api.rs`.

These controls reduce exposure but do not prevent XSS, secure a compromised
device, or protect credentials sent to a compromised HTTPS endpoint.

## Remaining React fallback risk

The React fallback still stores the refresh token in `localStorage` under
`Bloomcraft_refresh` (`frontend/src/stores/authStore.ts`) and restores it in
`frontend/src/App.tsx`. Any script executing in that origin can read it. This
finding is not fixed by this report; the React client needs an HttpOnly-cookie
refresh flow to remove the token from JavaScript-accessible storage.

## Scope and limitations

This report documents the findings and observed mitigations; it does not claim
that the whole application has been audited or that the remaining React issue
is resolved. The React fallback risk above is based on the current working tree
for this report's branch.
