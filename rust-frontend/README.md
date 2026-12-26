# Bloomcraft Rust frontend

This workspace starts the incremental Dioxus migration. The existing React app
and FastAPI API remain unchanged and continue to be the production path while
the Rust app is built alongside them.

The local Cargo cache contains Dioxus 0.7.10, so the workspace targets that
version. The app crate currently provides shared route, API, session, and
platform-persistence foundations. The web app uses the browser's current
origin for API calls; native builds can set `BLOOMCRAFT_API_URL` at compile
time. The web, desktop, and mobile targets use separate Cargo features and
runner entry points while sharing the same application.

Authentication requests use the existing `/api/v1/auth/*` endpoints and the
same `X-CSRF-Token` header as the React client. The Rust client keeps tokens in
memory only and warns that a reload requires signing in again; it does not
persist refresh tokens to browser storage. The existing React fallback retains
its current storage behavior. Native authentication also remains in-memory
until the native packaging slice supplies secure credential storage.

## Native development runners

The desktop and mobile runner binaries are scaffolds, not production
installers. The desktop target can be started on a supported host with the
desktop feature and a backend origin supplied at build time:

```powershell
$env:BLOOMCRAFT_API_URL = "http://localhost:8000/"
cargo run --manifest-path rust-frontend/Cargo.toml -p bloomcraft-dioxus --no-default-features --features desktop --bin bloomcraft-desktop
```

For Android, use a reachable backend URL; the Android emulator can generally
reach a host machine's localhost service at `http://10.0.2.2:8000/`. Physical
devices need a reachable host address or HTTPS endpoint. iOS simulator builds
can use the host's local service; physical iOS devices need a reachable
address or HTTPS endpoint. `BLOOMCRAFT_API_URL` is embedded at compile time for
native builds and must use HTTPS except for loopback development addresses.

Native packaging requires the Dioxus CLI (`dx`). Android additionally requires
the Android SDK and NDK with an Android Rust target installed. iOS builds
require macOS and Xcode. Device signing, store distribution, and secure
refresh-token storage are not configured by these runner scaffolds.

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

