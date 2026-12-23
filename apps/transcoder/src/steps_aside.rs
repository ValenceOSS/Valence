//! Letting a background render give way to whatever somebody is watching.

use tokio::process::Command;

/// How far a background render gets out of the way.
///
/// Ten of a possible twenty. Far enough that a transcode somebody is waiting on
/// always wins a contended processor, and not so far that the render is starved
/// by every passing housekeeping task.
#[cfg(unix)]
const POLITENESS: i32 = 10;

/// The same request on Windows, which has priority classes rather than a scale.
///
/// Below Normal is the one step down, and the class Jellyfin runs its thumbnail passes in there.
#[cfg(windows)]
const BELOW_NORMAL_PRIORITY_CLASS: u32 = 0x0000_4000;

/// Asks a render to give way to anything a viewer is waiting on.
///
/// A scan draws clips and thumbnails for hours, and it does that while people
/// are watching. Nothing made it yield: a render and a transcode arrived at the
/// processor as equals, so a library being worked through competed with the
/// film it was being worked through for.
///
/// Niceness, rather than fewer threads or fewer jobs, because it costs nothing
/// when the machine is idle. A render still uses everything going spare and
/// stops the moment something else wants it, which is the behaviour a
/// background job should have had from the start. Jellyfin runs its thumbnail
/// passes Below Normal for the same reason.
///
/// This is the processor only. It says nothing about a disk or a graphics chip,
/// and on this library the disk is usually the thing being queued for — one
/// render at a time is what answers that, and this answers the other.
///
/// Returns the same command, so it can be built up in one expression.
#[cfg_attr(
    unix,
    allow(
        unsafe_code,
        reason = "setpriority has no safe wrapper; the block is the call and nothing else"
    )
)]
pub fn steps_aside(command: &mut Command) -> &mut Command {
    #[cfg(unix)]
    {
        // SAFETY: setpriority is async-signal-safe and touches only the calling process, which between fork and exec is the child alone.
        unsafe {
            command.pre_exec(|| {
                libc::setpriority(libc::PRIO_PROCESS, 0, POLITENESS);

                Ok(())
            });
        }
    }

    #[cfg(windows)]
    {
        command.creation_flags(BELOW_NORMAL_PRIORITY_CLASS);
    }

    command
}

/// Has the calling thread give way to whatever somebody is watching, for
/// arithmetic this service does itself rather than hands to ffmpeg.
///
/// On Linux a thread has a niceness of its own. Elsewhere it is the whole
/// service's, which must not give way, so nothing is asked.
#[cfg_attr(
    target_os = "linux",
    allow(
        unsafe_code,
        reason = "setpriority has no safe wrapper; the block is the call and nothing else"
    )
)]
pub fn give_way() {
    #[cfg(target_os = "linux")]
    {
        // SAFETY: setpriority touches only the calling thread's own niceness and takes no pointers.
        unsafe {
            libc::setpriority(libc::PRIO_PROCESS, 0, POLITENESS);
        }
    }
}

/// Does some arithmetic on a thread of its own that gives way to playback.
///
/// A thread is made for it rather than borrowed, since one lent back to
/// everybody else would stay out of the way for good.
///
/// Returns what it came to, or nothing where the thread could not be started or
/// did not finish.
pub async fn work_aside<Answer: Send + 'static>(
    work: impl FnOnce() -> Answer + Send + 'static,
) -> Option<Answer> {
    let (answer, answered) = tokio::sync::oneshot::channel();

    std::thread::Builder::new()
        .name("aside".to_owned())
        .spawn(move || {
            give_way();

            let _ = answer.send(work());
        })
        .ok()?;

    answered.await.ok()
}

#[cfg(all(test, unix))]
mod tests {
    use super::{steps_aside, POLITENESS};
    use tokio::process::Command;

    /// A render that arrives at the processor as an equal competes with the film somebody is
    /// watching, which is the one thing a background job must never do.
    ///
    /// The kernel is asked directly rather than through `ps`, which is not on every image this is
    /// built in: a Debian slim image carries no `procps`, so the question came back empty there
    /// while passing everywhere a developer ran it.
    #[tokio::test]
    #[allow(
        unsafe_code,
        reason = "getpriority has no safe wrapper; the block is the call and nothing else"
    )]
    async fn runs_a_child_below_whatever_somebody_is_waiting_on() {
        let mut child = steps_aside(&mut Command::new("sleep"))
            .arg("30")
            .spawn()
            .expect("sleep should run");

        let pid = child
            .id()
            .expect("a child that has just started has an identifier");

        // SAFETY: getpriority reads one process's scheduling priority and writes nothing.
        let nice = unsafe { libc::getpriority(libc::PRIO_PROCESS, pid) };

        child
            .kill()
            .await
            .expect("the child should stop when asked");

        assert_eq!(nice, POLITENESS);
    }

    #[tokio::test]
    async fn answers_with_what_the_work_came_to() {
        assert_eq!(super::work_aside(|| 6 * 7).await, Some(42));
    }
}
