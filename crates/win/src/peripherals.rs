//! Real names of the mouse and keyboard: the product string the device itself reports over USB
//! or Bluetooth, not Windows' "HID-compliant mouse".

use crate::shell::{from_wide, Watch};
use serde::Serialize;
use std::sync::mpsc::Sender;
use std::time::Duration;
use windows::core::{GUID, PCWSTR};
use windows::Win32::Devices::DeviceAndDriverInstallation::*;
use windows::Win32::Devices::Properties::*;
use windows::Win32::Foundation::DEVPROPKEY;

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
pub struct Peripherals {
    pub mouse: Vec<String>,
    pub keyboard: Vec<String>,
}

/// One devnode on the way from a mouse/keyboard collection up to the root.
#[derive(Clone, Debug, Default)]
struct Node {
    id: String,
    bus_name: String,
    friendly: String,
    desc: String,
    compatible: Vec<String>,
}

/// One mouse or keyboard interface as Windows lists it, leaf first.
struct Interface {
    mouse: bool,
    chain: Vec<Node>,
}

fn is_usb_device(id: &str) -> bool {
    id.starts_with("USB\\VID_") && !id.contains("&MI_")
}

/// The HID service of a classic Bluetooth device; its parent is the radio, not the device.
const CLASSIC_HID: &str = "BTHENUM\\{00001124";

fn is_bluetooth_device(id: &str) -> bool {
    id.starts_with("BTHLE\\DEV_") || id.starts_with("BTHENUM\\DEV_") || id.starts_with(CLASSIC_HID)
}

/// The device address at the end of a classic service's instance id (`…&0&AABBCCDDEEFF_C00000000`).
fn address(id: &str) -> Option<&str> {
    let tail = id.rsplit(['\\', '&']).next()?.split('_').next()?;
    (tail.len() == 12 && tail.bytes().all(|b| b.is_ascii_hexdigit())).then_some(tail)
}

/// (physical device key, product name). `None` for virtual devices (nothing but software buses).
fn identify(chain: &[Node]) -> Option<(String, String)> {
    let ids: Vec<String> = chain.iter().map(|n| n.id.to_uppercase()).collect();
    let physical = |i: &usize| is_usb_device(&ids[*i]) || is_bluetooth_device(&ids[*i]);
    let at = (0..chain.len()).find(physical).or_else(|| {
        // Built-in PS/2 and I2C devices have no USB parent; everything else (ROOT, SW, TERMINPUT) is software.
        ids.first().is_some_and(|i| i.starts_with("ACPI\\") || i.starts_with("HID\\")).then_some(())?;
        ids.iter().position(|i| i.starts_with("ACPI\\"))
    })?;
    let node = &chain[at];
    let own = [&node.bus_name, &node.friendly, &node.desc];
    let order: &[&String] = if is_usb_device(&ids[at]) { &[own[0], own[1], own[2]] } else { &[own[1], own[0], own[2]] };
    let name = order.iter().map(|s| s.split_whitespace().collect::<Vec<_>>().join(" ")).find(|s| !s.is_empty())?;
    Some((ids[at].clone(), name))
}

/// Does any node speak the USB boot protocol for mice? Gaming mice do; the "mouse keys"
/// collection of a keyboard does not.
fn boot_mouse(chain: &[Node]) -> bool {
    chain.iter().flat_map(|n| &n.compatible).any(|c| c.eq_ignore_ascii_case("USB\\Class_03&SubClass_01&Prot_02"))
}

/// A gaming mouse also registers keyboards (macros) and a keyboard may register a mouse, so one
/// physical device is listed once. Returns (is a mouse, is a keyboard).
fn classify(name: &str, has_mouse: bool, has_keyboard: bool, boot_mouse: bool) -> (bool, bool) {
    if !(has_mouse && has_keyboard) {
        return (has_mouse, has_keyboard);
    }
    let n = name.to_lowercase();
    if n.contains("keyboard") || n.contains("kbd") {
        (false, true)
    } else if n.contains("receiver") || n.contains("combo") {
        (true, true)
    } else if n.contains("mouse") || boot_mouse {
        (true, false)
    } else {
        (false, true)
    }
}

fn group(interfaces: &[Interface]) -> Peripherals {
    // key -> (name, mouse, keyboard, boot mouse, built in)
    let mut devices: Vec<(String, String, bool, bool, bool)> = Vec::new();
    for i in interfaces {
        let Some((key, name)) = identify(&i.chain) else { continue };
        let at = devices.iter().position(|d| d.0 == key).unwrap_or_else(|| {
            devices.push((key, name, false, false, false));
            devices.len() - 1
        });
        let d = &mut devices[at];
        d.2 |= i.mouse;
        d.3 |= !i.mouse;
        d.4 |= boot_mouse(&i.chain);
    }
    let mut out = Peripherals::default();
    let mut built_in = Peripherals::default();
    for (key, name, mouse, keyboard, boot) in devices {
        let (m, k) = classify(&name, mouse, keyboard, boot);
        let into = if key.starts_with("ACPI\\") { &mut built_in } else { &mut out };
        for (wanted, list) in [(m, &mut into.mouse), (k, &mut into.keyboard)] {
            if wanted && !list.contains(&name) {
                list.push(name.clone());
            }
        }
    }
    // Desktop boards often claim a PS/2 port with nothing in it: show it only when there is nothing else.
    if out.mouse.is_empty() {
        out.mouse = built_in.mouse;
    }
    if out.keyboard.is_empty() {
        out.keyboard = built_in.keyboard;
    }
    out
}

// ---------------------------------------------------------------- Windows

fn property(node: u32, key: &DEVPROPKEY) -> Vec<u16> {
    let mut kind = DEVPROPTYPE::default();
    let mut size = 0u32;
    unsafe {
        let _ = CM_Get_DevNode_PropertyW(node, key, &mut kind, None, &mut size, 0);
        if size == 0 || size > 1 << 16 {
            return Vec::new();
        }
        let mut buf = vec![0u16; (size as usize).div_ceil(2)];
        if CM_Get_DevNode_PropertyW(node, key, &mut kind, Some(buf.as_mut_ptr().cast()), &mut size, 0) != CR_SUCCESS {
            return Vec::new();
        }
        buf
    }
}

fn text(node: u32, key: &DEVPROPKEY) -> String {
    from_wide(&property(node, key))
}

fn chain(mut node: u32) -> Vec<Node> {
    let mut out = Vec::new();
    while out.len() < 12 {
        let mut id = [0u16; 512];
        if unsafe { CM_Get_Device_IDW(node, &mut id, 0) } != CR_SUCCESS {
            break;
        }
        let id = from_wide(&id);
        // The name of a classic Bluetooth device sits on a sibling of its HID service.
        let paired = id.to_uppercase().starts_with(CLASSIC_HID).then(|| address(&id).and_then(paired_name)).flatten();
        out.push(Node {
            id,
            bus_name: text(node, &DEVPKEY_Device_BusReportedDeviceDesc),
            friendly: paired.unwrap_or_else(|| text(node, &DEVPKEY_Device_FriendlyName)),
            desc: text(node, &DEVPKEY_Device_DeviceDesc),
            compatible: property(node, &DEVPKEY_Device_CompatibleIds)
                .split(|&c| c == 0)
                .filter(|s| !s.is_empty())
                .map(String::from_utf16_lossy)
                .collect(),
        });
        let mut parent = 0;
        if unsafe { CM_Get_Parent(&mut parent, node, 0) } != CR_SUCCESS {
            break;
        }
        node = parent;
    }
    out
}

/// Friendly name of the paired device `BTHENUM\Dev_<address>`.
fn paired_name(address: &str) -> Option<String> {
    let flags = DIGCF_PRESENT | DIGCF_ALLCLASSES;
    let set = unsafe { SetupDiGetClassDevsW(None, windows::core::w!("BTHENUM"), None, flags) }.ok()?;
    let wanted = format!("BTHENUM\\DEV_{}\\", address.to_uppercase());
    let mut found = None;
    for i in 0.. {
        let mut info = SP_DEVINFO_DATA { cbSize: size_of::<SP_DEVINFO_DATA>() as u32, ..Default::default() };
        if unsafe { SetupDiEnumDeviceInfo(set, i, &mut info) }.is_err() {
            break;
        }
        let mut id = [0u16; 512];
        if unsafe { CM_Get_Device_IDW(info.DevInst, &mut id, 0) } == CR_SUCCESS && from_wide(&id).to_uppercase().starts_with(&wanted) {
            found = Some(text(info.DevInst, &DEVPKEY_Device_FriendlyName)).filter(|s| !s.is_empty());
            break;
        }
    }
    unsafe {
        let _ = SetupDiDestroyDeviceInfoList(set);
    }
    found
}

fn interfaces(class: &GUID, mouse: bool, into: &mut Vec<Interface>) {
    let Ok(set) = (unsafe { SetupDiGetClassDevsW(Some(class), PCWSTR::null(), None, DIGCF_PRESENT) }) else { return };
    for i in 0.. {
        let mut info = SP_DEVINFO_DATA { cbSize: size_of::<SP_DEVINFO_DATA>() as u32, ..Default::default() };
        if unsafe { SetupDiEnumDeviceInfo(set, i, &mut info) }.is_err() {
            break;
        }
        into.push(Interface { mouse, chain: chain(info.DevInst) });
    }
    unsafe {
        let _ = SetupDiDestroyDeviceInfoList(set);
    }
}

pub fn list() -> Peripherals {
    let mut all = Vec::new();
    interfaces(&GUID_DEVCLASS_MOUSE, true, &mut all);
    interfaces(&GUID_DEVCLASS_KEYBOARD, false, &mut all);
    group(&all)
}

unsafe extern "system" fn changed(
    _: HCMNOTIFICATION,
    context: *const core::ffi::c_void,
    _: CM_NOTIFY_ACTION,
    _: *const CM_NOTIFY_EVENT_DATA,
    _: u32,
) -> u32 {
    let _ = unsafe { &*context.cast::<Sender<()>>() }.send(());
    0
}

/// Calls `cb` with the current devices and again whenever they change.
pub fn watch(mut cb: impl FnMut(&Peripherals) + Send + 'static) -> Watch {
    Watch::spawn(move |signal, wake| {
        let context = Box::new(wake);
        let filter = CM_NOTIFY_FILTER {
            cbSize: size_of::<CM_NOTIFY_FILTER>() as u32,
            Flags: CM_NOTIFY_FILTER_FLAG_ALL_INTERFACE_CLASSES,
            FilterType: CM_NOTIFY_FILTER_TYPE_DEVICEINTERFACE,
            ..Default::default()
        };
        let mut handle = HCMNOTIFICATION::default();
        let registered = unsafe {
            CM_Register_Notification(&filter, Some((&raw const *context).cast()), Some(changed), &mut handle)
        } == CR_SUCCESS;
        let mut last = None;
        loop {
            let now = list();
            if last.as_ref() != Some(&now) {
                cb(&now);
                last = Some(now);
            }
            if !signal.wait(Duration::from_secs(if registered { 600 } else { 10 })) {
                break;
            }
            // One plug raises a burst of interface events; let the drivers settle.
            std::thread::sleep(Duration::from_millis(700));
        }
        if registered {
            // Waits for running callbacks, so `context` outlives them.
            unsafe { CM_Unregister_Notification(handle) };
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn node(id: &str, bus: &str, desc: &str) -> Node {
        Node { id: id.into(), bus_name: bus.into(), desc: desc.into(), ..Node::default() }
    }

    fn usb(mouse: bool, pid: &str, product: &str, mi: &str, protocol: &str) -> Interface {
        let mut itf = node(&format!("USB\\VID_1111&PID_{pid}&MI_{mi}\\x"), "", "USB Input Device");
        itf.compatible = vec![format!("USB\\Class_03&SubClass_01&Prot_{protocol}")];
        Interface {
            mouse,
            chain: vec![
                node(&format!("HID\\VID_1111&PID_{pid}&MI_{mi}\\a"), "", "HID-compliant device"),
                itf,
                node(&format!("USB\\VID_1111&PID_{pid}\\serial"), product, "USB Composite Device"),
                node("USB\\ROOT_HUB30\\y", "", "Root Hub"),
            ],
        }
    }

    #[test]
    fn composite_devices_are_listed_once() {
        let got = group(&[
            usb(true, "0001", "ATK X1 SE Nearlink", "02", "02"),
            usb(false, "0001", "ATK X1 SE Nearlink", "00", "01"),
            usb(false, "0001", "ATK X1 SE Nearlink", "01", "00"),
            usb(false, "0002", "USB Keyboard", "00", "01"),
            usb(true, "0002", "USB Keyboard", "01", "00"),
        ]);
        assert_eq!(got.mouse, ["ATK X1 SE Nearlink"]);
        assert_eq!(got.keyboard, ["USB Keyboard"]);
    }

    #[test]
    fn a_keyboard_with_mouse_keys_and_a_combo_receiver() {
        assert_eq!(classify("Keychron K2", true, true, false), (false, true));
        assert_eq!(classify("USB Receiver", true, true, true), (true, true));
    }

    #[test]
    fn classic_bluetooth_address() {
        assert_eq!(address(r"BTHENUM\{00001124-x}_VID&1_PID&2\7&ab&0&AABBCCDDEEFF_C00000000"), Some("AABBCCDDEEFF"));
        assert_eq!(address(r"USB\VID_1&PID_2\serial"), None);
    }

    #[test]
    fn virtual_devices_are_dropped_and_bluetooth_keeps_its_name() {
        let virt = Interface { mouse: true, chain: vec![node("ROOT\\RDP_MOU\\0000", "", "Remote Desktop Mouse Device")] };
        let soft = Interface {
            mouse: false,
            chain: vec![node("HID\\VIRTUAL\\1", "", "Virtual keyboard"), node("ROOT\\SYSTEM\\0002", "", "Some driver")],
        };
        let mut dev = node("BTHLE\\DEV_AABBCC\\1", "", "Bluetooth LE Device");
        dev.friendly = "MX Master 3".into();
        let bt = Interface { mouse: true, chain: vec![node("HID\\{00001812}\\2", "", "HID-compliant mouse"), dev] };
        let ps2 = Interface { mouse: false, chain: vec![node("ACPI\\PNP0303\\4", "", "Standard PS/2 Keyboard")] };
        let got = group(&[virt, soft, bt, ps2]);
        assert_eq!(got.mouse, ["MX Master 3"]);
        assert_eq!(got.keyboard, ["Standard PS/2 Keyboard"]);
    }
}
