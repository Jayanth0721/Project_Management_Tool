use reqwest::{Client, Method, Url};
use serde::{Serialize, de::DeserializeOwned};
use thiserror::Error;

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
}

#[derive(Clone)]
pub struct ApiClient {
    client: Client,
    base_url: Url,
}

impl ApiClient {
    pub fn new(base_url: Url) -> Self {
        Self {
            client: Client::new(),
            base_url,
        }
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

    pub async fn refresh(&self, refresh_token: &str) -> Result<TokenPair, ApiError> {
        self.post(
            "/api/v1/auth/refresh",
            &RefreshRequest { refresh_token },
        )
        .await
    }

    async fn post<T, R>(&self, path: &str, body: &T) -> Result<R, ApiError>
    where
        T: Serialize + ?Sized,
        R: DeserializeOwned,
    {
        let endpoint = self.base_url.join(path.trim_start_matches('/'))?;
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

