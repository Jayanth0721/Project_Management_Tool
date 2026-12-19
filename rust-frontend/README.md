# Bloomcraft Rust frontend

This workspace starts the incremental Dioxus migration. The existing React app
and FastAPI API remain unchanged and continue to be the production path while
the Rust app is built alongside them.

The local Cargo cache contains Dioxus 0.7.10, so the workspace targets that
version. The app crate currently provides shared route, API, session, and
platform-persistence foundations. Web, desktop, and mobile renderers will be
enabled as their respective app and packaging slices are implemented.

Authentication requests use the existing `/api/v1/auth/*` endpoints and the
same `X-CSRF-Token` header as the React client. `ApiClient` receives an explicit
base URL so each platform can configure its backend address; native secure
storage is intentionally left to the native packaging slice rather than
persisting tokens in plaintext.

