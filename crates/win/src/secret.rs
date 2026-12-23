//! DPAPI, current user: what is written on this account can only be read on this account.

use windows::Win32::Foundation::{LocalFree, HLOCAL};
use windows::Win32::Security::Cryptography::{
    CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
};

fn run(input: &[u8], seal: bool) -> Result<Vec<u8>, String> {
    let input = CRYPT_INTEGER_BLOB {
        cbData: u32::try_from(input.len()).map_err(|_| "Dữ liệu quá lớn để mã hoá.")?,
        pbData: input.as_ptr().cast_mut(),
    };
    let mut out = CRYPT_INTEGER_BLOB::default();
    let r = unsafe {
        if seal {
            CryptProtectData(&input, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut out)
        } else {
            CryptUnprotectData(&input, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut out)
        }
    };
    r.map_err(|_| {
        if seal {
            "Windows không mã hoá được khoá. Hãy đăng nhập lại Windows rồi thử lại.".to_string()
        } else {
            "Không giải mã được khoá đã lưu (có thể được lưu bởi tài khoản hoặc máy khác). Hãy nhập lại khoá.".to_string()
        }
    })?;
    let bytes = if out.pbData.is_null() {
        Vec::new()
    } else {
        unsafe { std::slice::from_raw_parts(out.pbData, out.cbData as usize) }.to_vec()
    };
    unsafe { LocalFree(Some(HLOCAL(out.pbData.cast()))) };
    Ok(bytes)
}

pub fn protect(bytes: &[u8]) -> Result<Vec<u8>, String> {
    run(bytes, true)
}

pub fn unprotect(bytes: &[u8]) -> Result<Vec<u8>, String> {
    run(bytes, false)
}
