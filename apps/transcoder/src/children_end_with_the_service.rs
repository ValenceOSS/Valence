//! Making sure no `ffmpeg` outlives the service that started it.

/// Ties every process the service starts from now on to the service, so that they end when it does,
/// however it ends.
///
/// A stop signal is caught and answered by stopping every transcode and live channel, but Windows
/// sends none when a scheduled task is stopped or a process is ended from Task Manager: the service
/// is simply gone, and before this each `ffmpeg` it had started carried on, a live channel's for
/// good, holding one of the streams its provider allows. A job object that kills what it holds once
/// its last handle closes is the one thing Windows guarantees then, and a process's children join
/// its job as they start. The handle is never closed by hand: it closes when the service ends.
///
/// Elsewhere this does nothing. In Docker the container ends with the service, and launchd and
/// systemd send a signal the service answers.
#[cfg(windows)]
#[allow(
    unsafe_code,
    reason = "GetCurrentProcess has no safe wrapper; the block is the call and nothing else"
)]
pub fn end_children_with_the_service() {
    use windows_sys::Win32::System::Threading::GetCurrentProcess;

    let Some(job) = job_that_ends_what_it_holds() else {
        tracing::warn!(
            target: "service",
            "could not make a job for ffmpeg to end with the service; one may outlive it"
        );
        return;
    };

    // SAFETY: GetCurrentProcess takes nothing and returns a pseudo-handle for this process, which is always valid and never needs closing.
    let this_process = unsafe { GetCurrentProcess() };

    if !holds(job, this_process) {
        tracing::warn!(
            target: "service",
            "could not tie ffmpeg to the service; one may outlive it"
        );
    }
}

/// Elsewhere a stopped service is sent a signal it answers, so there is nothing to tie.
#[cfg(not(windows))]
pub fn end_children_with_the_service() {}

/// A new job that kills every process in it when its last handle closes.
#[cfg(windows)]
#[allow(
    unsafe_code,
    reason = "the job object calls have no safe wrapper; each block is one call and its arguments"
)]
fn job_that_ends_what_it_holds() -> Option<windows_sys::Win32::Foundation::HANDLE> {
    use windows_sys::Win32::System::JobObjects::{
        CreateJobObjectW, JobObjectExtendedLimitInformation, SetInformationJobObject,
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    };

    // SAFETY: both arguments may be null: no security attributes and no name make an unnamed job only this process holds a handle to.
    let job = unsafe { CreateJobObjectW(std::ptr::null(), std::ptr::null()) };

    if job.is_null() {
        return None;
    }

    // SAFETY: the structure is plain integers and counters, for which all zeroes is a valid value meaning no limits.
    let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = unsafe { std::mem::zeroed() };

    limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;

    let size = u32::try_from(std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>()).ok()?;

    // SAFETY: `job` is the handle just made, and the pointer and size describe `limits`, which outlives the call.
    let set = unsafe {
        SetInformationJobObject(
            job,
            JobObjectExtendedLimitInformation,
            std::ptr::from_ref(&limits).cast(),
            size,
        )
    };

    (set != 0).then_some(job)
}

/// Puts a process in a job, saying whether it went in.
#[cfg(windows)]
#[allow(
    unsafe_code,
    reason = "AssignProcessToJobObject has no safe wrapper; the block is the call and nothing else"
)]
fn holds(
    job: windows_sys::Win32::Foundation::HANDLE,
    process: windows_sys::Win32::Foundation::HANDLE,
) -> bool {
    use windows_sys::Win32::System::JobObjects::AssignProcessToJobObject;

    // SAFETY: both are open handles: a job from `job_that_ends_what_it_holds` and a process handle with the rights to be assigned.
    unsafe { AssignProcessToJobObject(job, process) != 0 }
}

#[cfg(all(test, windows))]
mod tests {
    use super::{holds, job_that_ends_what_it_holds};
    use std::os::windows::io::AsRawHandle as _;
    use std::process::Command;
    use std::time::{Duration, Instant};

    /// A process left in the job is ended the moment the job's last handle closes, which is what
    /// happens to the service's job when the service itself is ended.
    #[test]
    #[allow(
        unsafe_code,
        reason = "CloseHandle has no safe wrapper; the block is the call and nothing else"
    )]
    fn ends_what_it_holds_once_nothing_holds_it() {
        let job = job_that_ends_what_it_holds().expect("a job");
        let mut child = Command::new("ping")
            .args(["-n", "30", "127.0.0.1"])
            .stdout(std::process::Stdio::null())
            .spawn()
            .expect("ping runs");

        assert!(holds(job, child.as_raw_handle()));

        // SAFETY: `job` is open, and nothing else in this test uses it after this.
        unsafe {
            windows_sys::Win32::Foundation::CloseHandle(job);
        }

        let deadline = Instant::now() + Duration::from_secs(5);

        while child.try_wait().expect("the child can be asked").is_none() {
            assert!(
                Instant::now() < deadline,
                "the child outlived the job it was in"
            );
            std::thread::sleep(Duration::from_millis(50));
        }
    }
}
