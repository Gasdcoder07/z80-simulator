# Z80 Simulator IDE for Windows, macOS and Linux

A Z80 assembler, disassembler, debugger and hardware simulator in one native
desktop application: the workflow of Oshonsoft's *Z80 Simulator IDE*, with
its source and object file formats, on Windows, a Mac or a Linux machine.

The CPU, assembler and simulated machine are Rust; the window is React and
TypeScript over Monaco, wrapped in Tauri 2. The simulation runs on a thread of
its own and pushes state snapshots to the window, so the interface stays
responsive at every speed.

## Layout

| Path | What it is |
| --- | --- |
| `crates/z80-core` | The CPU. No memory or I/O of its own; everything goes through the `Bus` trait. |
| `crates/z80-asm` | Assembler, disassembler, Intel HEX and listing output. |
| `crates/z80-system` | The simulated machine: 64K memory with access tracking, the I/O port space, devices, rate control, breakpoints and the execution trace. |
| `crates/z80-basic` | BASIC compiler. Not written yet. |
| `src-tauri` | The desktop application: the simulation thread and the commands the window calls. |
| `src` | The window itself: React, TypeScript and Monaco. |
| `tests/conformance` | The ZEXDOC and ZEXALL binaries the CPU is tested against. |

## Requirements

- Windows 10/11, macOS with the Xcode command line tools, or Linux (see below)
- Rust 1.77 or newer
- Node 18 or newer

### Windows

Install the [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
with the "Desktop development with C++" workload, Rust (through `rustup`, the
default `x86_64-pc-windows-msvc` toolchain) and Node. WebView2 is already part
of Windows 10 and 11; the installers download it on systems that lack it.
`npm run tauri build` produces an `.msi` and a setup `.exe`.

### Linux

Tauri needs WebKitGTK and a few system libraries.

Arch / CachyOS:

```
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
    appmenu-gtk-module libappindicator-gtk3 librsvg xdotool rust nodejs npm
```

Debian / Ubuntu:

```
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev \
    libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

Fedora / RHEL:

```
sudo dnf install webkit2gtk4.1-devel gtk3-devel librsvg2-devel openssl-devel \
    libxdo-devel libappindicator-gtk3-devel pkgconf-pkg-config \
    gcc gcc-c++ make curl wget file patchelf rpm-build
```

`patchelf` and `rpm-build` are only needed to produce the AppImage and RPM
bundles; `npm run tauri dev` needs neither. To run an AppImage on Fedora,
install its FUSE 2 runtime as well (`sudo dnf install fuse-libs`), or launch it
with `--appimage-extract-and-run`.

Fedora 44 and newer emit RELR relocations that the `strip` shipped inside
linuxdeploy cannot read, so the AppImage step fails with
`unknown type [0x13] section '.relr.dyn'`. Disable stripping for the bundle:

```
NO_STRIP=1 npm run tauri build
```

The RPM and the bare binary are unaffected and need no workaround.

On Wayland (Fedora Workstation, Hyprland and others) the application sets
`WEBKIT_DISABLE_DMABUF_RENDERER=1` itself, because WebKitGTK's DMA-BUF
renderer leaves the window blank there. If the variable is already set
when the app starts, it is left as it is. File dialogs need an XDG desktop
portal (`xdg-desktop-portal-gtk`, plus the one for your compositor).

## Building and running

```sh
npm install
npm run tauri dev          # development, with hot reload
npm run tauri build        # bundles for your platform (.app/.dmg, .deb/.rpm/.AppImage)
                           # in target/release/bundle
```

To run what was built, either launch the binary directly or install the native
package:

```sh
./target/release/z80ide
sudo dnf install "./target/release/bundle/rpm/Z80 IDE-0.1.0-1.x86_64.rpm"
```

`npm run build` type-checks the front end and builds it without Tauri;
`cargo build` builds the Rust workspace on its own.

## Using it

| Key | Action |
| --- | --- |
| **F9** | Assemble the source and load it into memory |
| **F1** | Start the simulation |
| **F2** | Step one instruction |
| **F3** | Stop |
| **Ctrl-O** (**Cmd-O** on macOS) | Load a program (`.hex`, `.obj`, …) |
| **Ctrl-Shift-O** (**Cmd-Shift-O**) | Open a source file |
| **Ctrl-S** (**Cmd-S**) | Save the source |

On a Mac keyboard the function keys may need **Fn**, unless *Use F1, F2, etc.
keys as standard function keys* is on in System Settings ▸ Keyboard.

Assembling a source that has been saved writes its listing (`.lst`) beside it.
The options and the simulation rate are remembered between runs, and closing
the window or opening another file with unsaved edits asks first.

The **Simulation ▸ Rate** menu runs the machine step by step, slow, normal,
fast, extremely fast, or as fast as the host will go. **Tools** opens the three
memory editors, the disassembler, the I/O port editor, the breakpoints manager
and the execution log. **Options** holds the clock frequency, the starting
address, the OBJ load offset, the power-on fill byte, whether `HALT` stops the
simulation, whether unofficial instructions are allowed, and whether an `IN`
instruction prompts for its value.

## Accuracy

The CPU implements every documented and undocumented opcode, the undocumented
flags 3 and 5, and the internal WZ (MEMPTR) pointer that `BIT n,(HL)` leaks
into them. Cycle counts are per instruction and drive the simulated clock.

```sh
cargo test                                          # the fast suites
cargo test -p z80-core --release -- --ignored       # ZEXDOC and ZEXALL
```

ZEXDOC and ZEXALL both pass with no errors. They take about two and a half
minutes together and need `--release`; in a debug build they are far too slow.

The assembler is checked three ways: a table of encodings taken from the Zilog
manual, an exhaustive round trip over all seven opcode pages (every opcode is
disassembled, re-assembled and disassembled again), and programs that are
assembled and then actually executed on the CPU.

## Assembler syntax

The syntax follows Z80 Simulator IDE, so course material written for it
assembles here unchanged.

- **Comments** start with `;`.
- **Labels** sit at the left margin, with or without a trailing colon.
- **Constants**: `'A'`, `0FFh`, `$FF`, `0xFF`, `11001100b`, `255`, with an
  optional `#` prefix.
- **Directives**: `ORG`, `EQU` (or `=`), `INCLUDE` (or `#INCLUDE`), `DB`
  (`DEFB`, `BYTE`), `DW` (`DEFW`, `WORD`), `DS` (`DEFS`, `BLOCK`), `END`. A
  leading dot is allowed on any of them.
- **Expressions**: the arithmetic, bitwise and shift operators, parentheses,
  `>` and `<` for the high and low byte, `highw` and `loww` for the high and
  low word, and `$` or `PC` for the current address.
- **Macros** are not supported, matching the original.

## File formats

Intel HEX (`.hex`), raw binary (`.obj`, loaded at the configured offset),
assembler source (`.asm`) and the listing the assembler writes beside it.

## Downloads

Each GitHub Release carries installers for four platforms:

| Platform | File | Notes |
| --- | --- | --- |
| Windows 10/11 | `Z80 IDE_<version>_x64-setup.exe` | Installs for the current user, no administrator rights needed. |
| Windows 10/11 | `Z80 IDE_<version>_x64_en-US.msi` | Installs for every user; suits managed machines and labs. |
| macOS | `Z80 IDE_<version>_universal.dmg` | Apple Silicon and Intel. |
| Ubuntu / Debian | `z80-ide_<version>_amd64.deb` | Or the portable `.AppImage`. |
| Fedora / RHEL | `Z80 IDE-<version>-1.x86_64.rpm` | Built on Fedora. |

## Installing the unsigned builds

The installers from the GitHub Releases page are not code-signed yet, so each
system warns the first time:

- **macOS**: drag *Z80 IDE* to Applications, then right-click it and choose
  **Open** (once), or run `xattr -cr "/Applications/Z80 IDE.app"`. Without
  this, macOS reports that the app "is damaged" or comes from an unidentified
  developer. The build is universal: it runs on Apple Silicon and Intel Macs.
- **Windows**: SmartScreen shows "Windows protected your PC". Choose **More
  info ▸ Run anyway**.
- **Linux**: install the `.deb` or `.rpm` with your package manager, or mark
  the `.AppImage` executable (`chmod +x`) and run it.

## Releasing

CI builds every platform on each push to `main` and each pull request, after
the Rust tests and the front-end type check pass. To publish installers, push
a version tag:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The *Release* workflow attaches the Windows, macOS, Ubuntu and Fedora installers to a
draft GitHub Release; review it and publish it by hand. A tag with a hyphen
(`v0.2.0-rc1`) is marked as a pre-release.

## State of the work

Done: the CPU, the assembler and disassembler, the file formats, the simulated
machine, and the debugging interface (registers, flags, three memory editors
with read/write tracking, breakpoints, the disassembly view, the I/O port
editor, the execution trace, the interrupt interface and the options).

Still to come: the peripheral devices and terminals, the BASIC compiler, the
ZX Spectrum ROM interface and the external module protocol.

## License

MIT.
