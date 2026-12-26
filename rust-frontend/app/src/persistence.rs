use thiserror::Error;

#[derive(Debug, Error)]
pub enum PersistenceError {
    #[error("platform storage is unavailable")]
    Unavailable,
    #[error("platform storage failed: {0}")]
    Platform(String),
}

pub trait KeyValueStorage {
    fn get(&self, key: &str) -> Result<Option<String>, PersistenceError>;
    fn set(&self, key: &str, value: &str) -> Result<(), PersistenceError>;
    fn remove(&self, key: &str) -> Result<(), PersistenceError>;
}

#[cfg(target_arch = "wasm32")]
#[derive(Default)]
pub struct BrowserStorage;

#[cfg(target_arch = "wasm32")]
impl KeyValueStorage for BrowserStorage {
    fn get(&self, key: &str) -> Result<Option<String>, PersistenceError> {
        browser_storage()?
            .get_item(key)
            .map_err(|error| PersistenceError::Platform(format!("{error:?}")))
    }

    fn set(&self, key: &str, value: &str) -> Result<(), PersistenceError> {
        browser_storage()?
            .set_item(key, value)
            .map_err(|error| PersistenceError::Platform(format!("{error:?}")))
    }

    fn remove(&self, key: &str) -> Result<(), PersistenceError> {
        browser_storage()?
            .remove_item(key)
            .map_err(|error| PersistenceError::Platform(format!("{error:?}")))
    }
}

#[cfg(target_arch = "wasm32")]
fn browser_storage() -> Result<web_sys::Storage, PersistenceError> {
    web_sys::window()
        .ok_or(PersistenceError::Unavailable)?
        .local_storage()
        .map_err(|error| PersistenceError::Platform(format!("{error:?}")))?
        .ok_or(PersistenceError::Unavailable)
}

