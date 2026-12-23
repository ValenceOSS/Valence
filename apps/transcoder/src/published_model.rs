//! Fetching a model somebody else publishes.

use std::time::Duration;

/// How long a host may take to answer at all.
const CONNECTS_WITHIN: Duration = Duration::from_secs(15);

/// How long a download may go without another byte arriving. The whole of one
/// has no limit, since a large model on a slow line takes as long as it takes.
const QUIET_FOR: Duration = Duration::from_secs(60);

/// Asks for a published model, giving up on a host that stops answering rather
/// than holding whatever is waiting for it for ever.
///
/// # Errors
///
/// When the host cannot be reached, stops answering, or refuses.
pub async fn ask_for(address: &str) -> Result<reqwest::Response, reqwest::Error> {
    reqwest::Client::builder()
        .connect_timeout(CONNECTS_WITHIN)
        .read_timeout(QUIET_FOR)
        .build()?
        .get(address)
        .send()
        .await?
        .error_for_status()
}

#[cfg(test)]
mod tests {
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    /// Serves one answer on this machine, and says where.
    async fn answering(answer: &'static str) -> String {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
            .await
            .expect("a port");
        let address = listener.local_addr().expect("an address");

        tokio::spawn(async move {
            let (mut asked, _) = listener.accept().await.expect("somebody asks");
            let _ = asked.read(&mut [0; 1024]).await;
            let _ = asked.write_all(answer.as_bytes()).await;
        });

        format!("http://{address}/model")
    }

    #[tokio::test]
    async fn gives_the_model_it_is_answered_with() {
        let address = answering("HTTP/1.1 200 OK\r\ncontent-length: 5\r\n\r\nmodel").await;
        let bytes = super::ask_for(&address)
            .await
            .expect("an answer")
            .bytes()
            .await
            .expect("a model");

        assert_eq!(bytes.as_ref(), b"model");
    }

    #[tokio::test]
    async fn takes_a_refusal_as_a_failure() {
        let address = answering("HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\n\r\n").await;

        assert!(super::ask_for(&address).await.is_err());
    }
}
