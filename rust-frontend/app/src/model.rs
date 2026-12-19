use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct User {
    pub id: String,
    pub email: String,
    pub full_name: String,
}

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct TokenPair {
    pub access_token: String,
    pub refresh_token: String,
}

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct AuthResponse {
    pub access_token: String,
    pub refresh_token: String,
    pub user_id: String,
    pub email: String,
    pub full_name: String,
}

impl AuthResponse {
    pub fn into_parts(self) -> (TokenPair, User) {
        (
            TokenPair {
                access_token: self.access_token,
                refresh_token: self.refresh_token,
            },
            User {
                id: self.user_id,
                email: self.email,
                full_name: self.full_name,
            },
        )
    }
}

#[derive(Clone, Debug, Default, Deserialize, PartialEq, Serialize)]
pub struct AuthState {
    pub tokens: Option<TokenPair>,
    pub user: Option<User>,
}

#[derive(Clone, Debug, Default, Deserialize, PartialEq, Serialize)]
pub struct WorkspaceSelection {
    pub id: Option<String>,
    pub name: Option<String>,
}

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Light,
    Dark,
}

impl Default for Theme {
    fn default() -> Self {
        Self::Light
    }
}

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct SessionPreferences {
    pub auto_logout: bool,
    pub auto_logout_minutes: u32,
    pub login_time_unix_ms: Option<u64>,
}

impl Default for SessionPreferences {
    fn default() -> Self {
        Self {
            auto_logout: false,
            auto_logout_minutes: 30,
            login_time_unix_ms: None,
        }
    }
}

