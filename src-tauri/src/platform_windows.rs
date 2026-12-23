use tauri::AppHandle;

#[cfg(target_os = "windows")]
mod imp {
    use super::*;
    use crate::state::AppState;
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::sync::{Mutex, OnceLock};
    use tauri::Manager;

    static APP: OnceLock<AppHandle> = OnceLock::new();

    fn lock_vault_now() {
        if let Some(app) = APP.get() {
            if let Some(state) = app.try_state::<Mutex<AppState>>() {
                if let Ok(mut st) = state.lock() {
                    st.lock();
                }
            }
        }
    }

    type HWND = isize;
    type HINSTANCE = isize;
    type WPARAM = usize;
    type LPARAM = isize;
    type LRESULT = isize;
    type BOOL = i32;
    type UINT = u32;
    type DWORD = u32;
    type HPOWERNOTIFY = isize;

    const GWLP_WNDPROC: i32 = -4;
    const WM_WTSSESSION_CHANGE: UINT = 0x02B1;
    const WM_POWERBROADCAST: UINT = 0x0218;
    const WTS_SESSION_LOCK: WPARAM = 0x7;
    const WTS_SESSION_LOGOFF: WPARAM = 0x6;
    const PBT_APMSUSPEND: WPARAM = 0x0004;
    const PBT_APMRESUME_SUSPEND: WPARAM = 0x0007;
    const PBT_APMRESUME_AUTOMATIC: WPARAM = 0x0012;
    const NOTIFY_FOR_THIS_SESSION: DWORD = 0;
    const DEVICE_NOTIFY_WINDOW_HANDLE: DWORD = 0;

    #[repr(C)]
    struct MSG {
        hwnd: HWND,
        message: UINT,
        w_param: WPARAM,
        l_param: LPARAM,
        time: DWORD,
        pt_x: i32,
        pt_y: i32,
    }

    #[link(name = "user32")]
    extern "system" {
        fn CreateWindowExW(ex: DWORD, class: *const u16, name: *const u16, style: DWORD, x: i32, y: i32, w: i32, h: i32, parent: HWND, menu: isize, inst: HINSTANCE, param: *const std::ffi::c_void) -> HWND;
        fn DefWindowProcW(hwnd: HWND, msg: UINT, w: WPARAM, l: LPARAM) -> LRESULT;
        fn SetWindowLongPtrW(hwnd: HWND, idx: i32, new: isize) -> isize;
        fn GetMessageW(msg: *mut MSG, hwnd: HWND, min: UINT, max: UINT) -> BOOL;
        fn TranslateMessage(msg: *const MSG) -> BOOL;
        fn DispatchMessageW(msg: *const MSG) -> LRESULT;
        fn DestroyWindow(hwnd: HWND) -> BOOL;
        fn RegisterSuspendResumeNotification(hrecipient: isize, flags: DWORD) -> HPOWERNOTIFY;
        fn UnregisterSuspendResumeNotification(handle: HPOWERNOTIFY) -> BOOL;
    }
    #[link(name = "wtsapi32")]
    extern "system" {
        fn WTSRegisterSessionNotification(hwnd: HWND, flags: DWORD) -> BOOL;
        fn WTSUnRegisterSessionNotification(hwnd: HWND) -> BOOL;
    }

    fn wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
    }

    unsafe extern "system" fn wndproc(hwnd: HWND, msg: UINT, w: WPARAM, l: LPARAM) -> LRESULT {
        match msg {
            WM_WTSSESSION_CHANGE => {
                if w == WTS_SESSION_LOCK || w == WTS_SESSION_LOGOFF {
                    lock_vault_now();
                }
            }
            WM_POWERBROADCAST => {
                if w == PBT_APMSUSPEND || w == PBT_APMRESUME_SUSPEND || w == PBT_APMRESUME_AUTOMATIC {
                    lock_vault_now();
                }
            }
            _ => {}
        }
        DefWindowProcW(hwnd, msg, w, l)
    }

    unsafe fn run() {
        let class = wide("STATIC");
        let name = wide("secretbox-lock-listener");
        // Use a normal top-level hidden window (not HWND_MESSAGE) so session/power notifications are delivered.
        let hwnd = CreateWindowExW(0, class.as_ptr(), name.as_ptr(), 0, 0, 0, 0, 0, 0, 0, 0, std::ptr::null());
        if hwnd == 0 { return; }
        SetWindowLongPtrW(hwnd, GWLP_WNDPROC, wndproc as *const () as isize);
        let _ = WTSRegisterSessionNotification(hwnd, NOTIFY_FOR_THIS_SESSION);
        let power_notify = RegisterSuspendResumeNotification(hwnd, DEVICE_NOTIFY_WINDOW_HANDLE);

        let mut msg: MSG = std::mem::zeroed();
        while GetMessageW(&mut msg, 0, 0, 0) > 0 {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }

        if power_notify != 0 {
            let _ = UnregisterSuspendResumeNotification(power_notify);
        }
        let _ = WTSUnRegisterSessionNotification(hwnd);
        let _ = DestroyWindow(hwnd);
    }

    pub fn start(app: AppHandle) {
        let _ = APP.set(app);
        std::thread::spawn(|| unsafe { run() });
    }
}

#[cfg(target_os = "windows")]
pub fn start_session_lock_listener(app: AppHandle) {
    imp::start(app);
}

#[cfg(not(target_os = "windows"))]
pub fn start_session_lock_listener(_app: AppHandle) {}
