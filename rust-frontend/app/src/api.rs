use std::sync::{Arc, Mutex};

use reqwest::{Client, Method, Response, Url};
use serde::{Serialize, de::DeserializeOwned};
use thiserror::Error;
use tokio::sync::{Mutex as AsyncMutex, MutexGuard};

use crate::model::{AuthResponse, TokenPair};

const CSRF_HEADER: &str = "X-CSRF-Token";
const CSRF_VALUE: &str = "Bloomcraft-csrf";

#[derive(Debug, Error)]
pub enum ApiError {
    #[error("invalid API base URL: {0}")]
    InvalidBaseUrl(#[from] url::ParseError),
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API returned HTTP {status}: {body}")]
    HttpStatus { status: u16, body: String },
    #[error("could not determine the API origin: {0}")]
    ApiOrigin(String),
    #[error("refresh coordination failed: {0}")]
    RefreshCoordinator(String),
    #[error("insecure API URL is not allowed: {0}")]
    InsecureApiUrl(String),
    #[error("the authenticated session has expired")]
    SessionExpired,
    #[error("invalid API endpoint path: {0}")]
    InvalidEndpoint(String),
}

#[derive(Clone)]
pub struct ApiClient {
    client: Client,
    base_url: Url,
    refresh_lock: Arc<AsyncMutex<()>>,
    refreshed_tokens: Arc<Mutex<Option<RefreshedTokens>>>,
}

#[derive(Clone)]
struct RefreshedTokens {
    previous_access_token: String,
    previous_refresh_token: String,
    tokens: TokenPair,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
enum UnauthorizedAction {
    Reject,
    Logout,
    WaitForRefresh,
    StartRefresh,
}

impl ApiClient {
    pub fn new(base_url: Url) -> Result<Self, ApiError> {
        validate_api_url(&base_url)?;
        Ok(Self {
            client: Client::new(),
            base_url,
            refresh_lock: Arc::new(AsyncMutex::new(())),
            refreshed_tokens: Arc::new(Mutex::new(None)),
        })
    }

    pub fn for_current_platform() -> Result<Self, ApiError> {
        let configured_url = option_env!("BLOOMCRAFT_API_URL");

        #[cfg(target_arch = "wasm32")]
        let base_url = match configured_url {
            Some(url) => Url::parse(url)?,
            None => {
                let origin = web_sys::window()
                    .ok_or_else(|| ApiError::ApiOrigin("browser window is unavailable".into()))?
                    .location()
                    .origin()
                    .map_err(|error| ApiError::ApiOrigin(format!("{error:?}")))?;
                Url::parse(&format!("{origin}/"))?
            }
        };

        #[cfg(not(target_arch = "wasm32"))]
        let base_url = Url::parse(configured_url.unwrap_or("http://localhost:8000/"))?;

        Self::new(base_url)
    }

    pub async fn login(&self, email: &str, password: &str) -> Result<AuthResponse, ApiError> {
        self.post(
            "/api/v1/auth/login",
            &Credentials { email, password },
        )
        .await
    }

    pub async fn register(
        &self,
        email: &str,
        full_name: &str,
        password: &str,
    ) -> Result<AuthResponse, ApiError> {
        self.post(
            "/api/v1/auth/register",
            &Registration {
                email,
                full_name,
                password,
            },
        )
        .await
    }

    pub async fn refresh(&self, refresh_token: &str) -> Result<AuthResponse, ApiError> {
        self.post(
            "/api/v1/auth/refresh",
            &RefreshRequest { refresh_token },
        )
        .await
    }

    pub async fn get_authenticated<T>(
        &self,
        path: &str,
        tokens: &TokenPair,
    ) -> Result<(T, TokenPair), ApiError>
    where
        T: DeserializeOwned,
    {
        let response = self.get_with_access_token(path, &tokens.access_token).await?;
        if response.status().as_u16() != 401 {
            return Ok((decode_response(response).await?, tokens.clone()));
        }

        let (action, guard) = match self.refresh_lock.try_lock() {
            Ok(guard) => (
                unauthorized_action(
                    path.starts_with("/api/v1/auth/"),
                    false,
                    !tokens.refresh_token.is_empty(),
                    false,
                ),
                Some(guard),
            ),
            Err(_) => (
                unauthorized_action(
                    path.starts_with("/api/v1/auth/"),
                    false,
                    !tokens.refresh_token.is_empty(),
                    true,
                ),
                None,
            ),
        };

        let updated_tokens = match action {
            UnauthorizedAction::Reject => {
                return Err(response_error(response).await);
            }
            UnauthorizedAction::Logout => {
                return Err(ApiError::SessionExpired);
            }
            UnauthorizedAction::WaitForRefresh => {
                let guard = self.refresh_lock.lock().await;
                self.refresh_or_reuse_tokens(tokens, guard).await?
            }
            UnauthorizedAction::StartRefresh => {
                let guard = guard.ok_or_else(|| {
                    ApiError::RefreshCoordinator("refresh lock was not acquired".into())
                })?;
                self.refresh_or_reuse_tokens(tokens, guard).await?
            }
        };

        let retry = self
            .get_with_access_token(path, &updated_tokens.access_token)
            .await?;
        if !retry.status().is_success() {
            return Err(response_error(retry).await);
        }

        Ok((retry.json().await?, updated_tokens))
    }

    async fn get_with_access_token(
        &self,
        path: &str,
        access_token: &str,
    ) -> Result<Response, ApiError> {
        let endpoint = self.endpoint(path)?;
        Ok(self
            .client
            .get(endpoint)
            .bearer_auth(access_token)
            .send()
            .await?)
    }

    async fn refresh_or_reuse_tokens(
        &self,
        tokens: &TokenPair,
        _guard: MutexGuard<'_, ()>,
    ) -> Result<TokenPair, ApiError> {
        let cached = self
            .refreshed_tokens
            .lock()
            .map_err(|error| ApiError::RefreshCoordinator(error.to_string()))?
            .clone();

        if let Some(cached) = cached {
            if cached.previous_access_token == tokens.access_token
                && cached.previous_refresh_token == tokens.refresh_token
            {
                return Ok(cached.tokens);
            }
        }

        let refreshed = self.refresh(&tokens.refresh_token).await?;
        let (new_tokens, _) = refreshed.into_parts();
        *self
            .refreshed_tokens
            .lock()
            .map_err(|error| ApiError::RefreshCoordinator(error.to_string()))? =
            Some(RefreshedTokens {
                previous_access_token: tokens.access_token.clone(),
                previous_refresh_token: tokens.refresh_token.clone(),
                tokens: new_tokens.clone(),
            });
        Ok(new_tokens)
    }

    async fn post<T, R>(&self, path: &str, body: &T) -> Result<R, ApiError>
    where
        T: Serialize + ?Sized,
        R: DeserializeOwned,
    {
        let endpoint = self.endpoint(path)?;
        let response = self
            .client
            .request(Method::POST, endpoint)
            .header(CSRF_HEADER, CSRF_VALUE)
            .json(body)
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status().as_u16();
            let body = response.text().await.unwrap_or_default();
            return Err(ApiError::HttpStatus { status, body });
        }

        Ok(response.json().await?)
    }

    fn endpoint(&self, path: &str) -> Result<Url, ApiError> {
        if !path.starts_with("/api/v1/") {
            return Err(ApiError::InvalidEndpoint(path.to_owned()));
        }

        let endpoint = self.base_url.join(path.trim_start_matches('/'))?;
        if endpoint.origin() != self.base_url.origin() {
            return Err(ApiError::InvalidEndpoint(path.to_owned()));
        }
        Ok(endpoint)
    }
}

fn unauthorized_action(
    is_auth_endpoint: bool,
    already_retried: bool,
    has_refresh_token: bool,
    refresh_in_progress: bool,
) -> UnauthorizedAction {
    if is_auth_endpoint || already_retried {
        UnauthorizedAction::Reject
    } else if !has_refresh_token {
        UnauthorizedAction::Logout
    } else if refresh_in_progress {
        UnauthorizedAction::WaitForRefresh
    } else {
        UnauthorizedAction::StartRefresh
    }
}

fn validate_api_url(url: &Url) -> Result<(), ApiError> {
    let remote_https = url.scheme() == "https" && url.host().is_some();
    let local_http = url.scheme() == "http" && is_loopback_host(url);
    if remote_https || local_http {
        Ok(())
    } else {
        Err(ApiError::InsecureApiUrl(url.to_string()))
    }
}

fn is_loopback_host(url: &Url) -> bool {
    match url.host() {
        Some(url::Host::Domain(domain)) => domain.eq_ignore_ascii_case("localhost"),
        Some(url::Host::Ipv4(address)) => address.is_loopback(),
        Some(url::Host::Ipv6(address)) => address.is_loopback(),
        None => false,
    }
}

async fn decode_response<T: DeserializeOwned>(response: Response) -> Result<T, ApiError> {
    if !response.status().is_success() {
        return Err(response_error(response).await);
    }
    Ok(response.json().await?)
}

async fn response_error(response: Response) -> ApiError {
    let status = response.status().as_u16();
    let body = response.text().await.unwrap_or_default();
    ApiError::HttpStatus { status, body }
}

impl ApiError {
    pub fn user_message(&self) -> String {
        match self {
            Self::HttpStatus { status, body } => {
                let detail = serde_json::from_str::<serde_json::Value>(body)
                    .ok()
                    .and_then(|value| match value.get("detail")? {
                        serde_json::Value::String(message) => Some(message.clone()),
                        serde_json::Value::Array(items) => Some(
                            items
                                .iter()
                                .filter_map(|item| item.get("msg").and_then(|msg| msg.as_str()))
                                .collect::<Vec<_>>()
                                .join(" "),
                        ),
                        _ => None,
                    })
                    .filter(|message| !message.is_empty());
                detail.unwrap_or_else(|| format!("The request failed (HTTP {status})."))
            }
            Self::Request(_) => {
                "Could not reach the server. Check your connection and try again.".into()
            }
            Self::InvalidBaseUrl(_)
            | Self::ApiOrigin(_)
            | Self::InsecureApiUrl(_)
            | Self::InvalidEndpoint(_) => {
                "The API address is not configured correctly.".into()
            }
            Self::RefreshCoordinator(_) => {
                "Could not safely refresh your session. Please sign in again.".into()
            }
            Self::SessionExpired => "Your session expired. Please sign in again.".into(),
        }
    }
}

#[derive(Serialize)]
struct Credentials<'a> {
    email: &'a str,
    password: &'a str,
}

#[derive(Serialize)]
struct Registration<'a> {
    email: &'a str,
    full_name: &'a str,
    password: &'a str,
}

#[derive(Serialize)]
struct RefreshRequest<'a> {
    refresh_token: &'a str,
}

#[cfg(test)]
mod tests {
    use super::{
        ApiClient, ApiError, CSRF_VALUE, UnauthorizedAction, unauthorized_action,
        validate_api_url,
    };
    use crate::model::TokenPair;
    use serde::Deserialize;
    use serde_json::json;
    use url::Url;
    use wiremock::{
        Mock, MockServer, ResponseTemplate,
        matchers::{header, method, path},
    };

    #[derive(Debug, Deserialize, PartialEq)]
    struct ProtectedResponse {
        ok: bool,
    }

    #[test]
    fn shows_backend_detail_for_auth_errors() {
        let error = ApiError::HttpStatus {
            status: 401,
            body: r#"{"detail":"Invalid email or password"}"#.into(),
        };

        assert_eq!(error.user_message(), "Invalid email or password");
    }

    #[test]
    fn formats_validation_errors_without_exposing_raw_json() {
        let error = ApiError::HttpStatus {
            status: 422,
            body: r#"{"detail":[{"msg":"Field required"},{"msg":"Invalid email"}]}"#.into(),
        };

        assert_eq!(error.user_message(), "Field required Invalid email");
    }

    #[test]
    fn uses_status_fallback_when_response_has_no_detail() {
        let error = ApiError::HttpStatus {
            status: 503,
            body: "temporarily unavailable".into(),
        };

        assert_eq!(error.user_message(), "The request failed (HTTP 503).");
    }

    #[test]
    fn refresh_decision_rejects_auth_failures_and_prevents_retry_loops() {
        assert_eq!(
            unauthorized_action(true, false, true, false),
            UnauthorizedAction::Reject
        );
        assert_eq!(
            unauthorized_action(false, true, true, false),
            UnauthorizedAction::Reject
        );
        assert_eq!(
            unauthorized_action(false, false, false, false),
            UnauthorizedAction::Logout
        );
    }

    #[test]
    fn concurrent_unauthorized_requests_wait_for_the_shared_refresh() {
        assert_eq!(
            unauthorized_action(false, false, true, true),
            UnauthorizedAction::WaitForRefresh
        );
        assert_eq!(
            unauthorized_action(false, false, true, false),
            UnauthorizedAction::StartRefresh
        );
    }

    #[tokio::test]
    async fn authenticated_get_refreshes_tokens_and_retries_once() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/api/v1/projects"))
            .and(header("authorization", "Bearer stale-access"))
            .respond_with(ResponseTemplate::new(401))
            .expect(1)
            .mount(&server)
            .await;
        Mock::given(method("POST"))
            .and(path("/api/v1/auth/refresh"))
            .and(header("x-csrf-token", CSRF_VALUE))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({
                "access_token": "fresh-access",
                "refresh_token": "fresh-refresh",
                "user_id": "user-1",
                "email": "person@example.com",
                "full_name": "Example Person"
            })))
            .expect(1)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/api/v1/projects"))
            .and(header("authorization", "Bearer fresh-access"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({"ok": true})))
            .expect(1)
            .mount(&server)
            .await;

        let client = ApiClient::new(Url::parse(&server.uri()).expect("mock server URL is valid"))
            .expect("loopback mock server URLs are allowed");
        let tokens = TokenPair {
            access_token: "stale-access".into(),
            refresh_token: "stale-refresh".into(),
        };
        let (response, refreshed_tokens): (ProtectedResponse, TokenPair) = client
            .get_authenticated("/api/v1/projects", &tokens)
            .await
            .expect("request should refresh and retry");

        assert_eq!(response, ProtectedResponse { ok: true });
        assert_eq!(refreshed_tokens.access_token, "fresh-access");
        assert_eq!(refreshed_tokens.refresh_token, "fresh-refresh");
    }

    #[tokio::test]
    async fn concurrent_unauthorized_requests_share_one_refresh() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/api/v1/projects"))
            .and(header("authorization", "Bearer stale-access"))
            .respond_with(ResponseTemplate::new(401))
            .expect(2)
            .mount(&server)
            .await;
        Mock::given(method("POST"))
            .and(path("/api/v1/auth/refresh"))
            .and(header("x-csrf-token", CSRF_VALUE))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({
                "access_token": "fresh-access",
                "refresh_token": "fresh-refresh",
                "user_id": "user-1",
                "email": "person@example.com",
                "full_name": "Example Person"
            })))
            .expect(1)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/api/v1/projects"))
            .and(header("authorization", "Bearer fresh-access"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({"ok": true})))
            .expect(2)
            .mount(&server)
            .await;

        let client = ApiClient::new(Url::parse(&server.uri()).expect("mock server URL is valid"))
            .expect("loopback mock server URLs are allowed");
        let tokens = TokenPair {
            access_token: "stale-access".into(),
            refresh_token: "stale-refresh".into(),
        };
        let first = client.clone();
        let second = client;
        let (first_result, second_result) = tokio::join!(
            first.get_authenticated::<ProtectedResponse>("/api/v1/projects", &tokens),
            second.get_authenticated::<ProtectedResponse>("/api/v1/projects", &tokens)
        );

        assert!(first_result.expect("first request should retry").0.ok);
        assert!(second_result.expect("second request should reuse refresh").0.ok);
    }

    #[test]
    fn rejects_insecure_non_loopback_api_origins() {
        let url = Url::parse("http://api.example.com/").expect("test URL is valid");

        assert!(matches!(
            validate_api_url(&url),
            Err(ApiError::InsecureApiUrl(_))
        ));
    }

    #[test]
    fn permits_https_and_loopback_api_origins() {
        for value in ["https://api.example.com/", "http://localhost:8000/"] {
            let url = Url::parse(value).expect("test URL is valid");
            assert!(validate_api_url(&url).is_ok());
        }
    }
}

