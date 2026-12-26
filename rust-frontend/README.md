# Bloomcraft Rust frontend

This workspace starts the incremental Dioxus migration. The existing React app
and FastAPI API remain unchanged and continue to be the production path while
the Rust app is built alongside them.

The local Cargo cache contains Dioxus 0.7.10, so the workspace targets that
version. The app crate currently provides shared route, API, session, and
platform-persistence foundations. The web app uses the browser's current
origin for API calls; native builds can set `BLOOMCRAFT_API_URL` at compile
time. Web, desktop, and mobile renderers will be enabled as their respective
app and packaging slices are implemented.

Authentication requests use the existing `/api/v1/auth/*` endpoints and the
same `X-CSRF-Token` header as the React client. The Rust client keeps tokens in
memory only and warns that a reload requires signing in again; it does not
persist refresh tokens to browser storage. The existing React fallback retains
its current storage behavior. Native authentication also remains in-memory
until the native packaging slice supplies secure credential storage.

## Verification

The Rust workspace tests cover password rules, auth response mapping, API error
messages, API-origin transport policy, and single/concurrent refresh retries.
CI checks the native test target and the `wasm32-unknown-unknown` target.

For browser acceptance, run the web app with the Dioxus CLI and confirm `/`,
`/login`, and `/register` render; links navigate between routes; password
visibility and registration checks respond to input; and login/register show
API success and failure states. API calls use the browser's current origin.
These browser interactions require a browser runner and are not exercised by
the current Cargo checks.

