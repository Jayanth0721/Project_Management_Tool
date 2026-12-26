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

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct AuthState {
    pub tokens: Option<TokenPair>,
    pub user: Option<User>,
    pub is_loading: bool,
    pub warning: Option<String>,
}

impl Default for AuthState {
    fn default() -> Self {
        Self {
            tokens: None,
            user: None,
            is_loading: false,
            warning: None,
        }
    }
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

#[cfg(test)]
mod tests {
    use super::{AuthResponse, SessionPreferences};

    #[test]
    fn authentication_response_maps_to_shared_user_and_tokens() {
        let response: AuthResponse = serde_json::from_str(
            r#"{
                "access_token":"access",
                "refresh_token":"refresh",
                "user_id":"user-1",
                "email":"person@example.com",
                "full_name":"Example Person"
            }"#,
        )
        .expect("auth response should match the existing API contract");

        let (tokens, user) = response.into_parts();

        assert_eq!(tokens.access_token, "access");
        assert_eq!(tokens.refresh_token, "refresh");
        assert_eq!(user.id, "user-1");
        assert_eq!(user.email, "person@example.com");
        assert_eq!(user.full_name, "Example Person");
    }

    #[test]
    fn session_preferences_keep_existing_default_timeout() {
        let preferences = SessionPreferences::default();

        assert!(!preferences.auto_logout);
        assert_eq!(preferences.auto_logout_minutes, 30);
        assert_eq!(preferences.login_time_unix_ms, None);
    }
}

