<div align="center">

<img src="public/z80logo.png" alt="Z80 Simulator IDE logo" width="128">

# Z80 Simulator IDE

**Write, assemble, run and debug Z80 assembly programs on your own computer.**

Windows · macOS · Linux

[Download](../../releases) · [Quick start](#quick-start-your-first-program) · [Troubleshooting](#troubleshooting) · [For developers](#for-developers)

</div>

---

## What is it?

Z80 Simulator IDE is a desktop application for learning and experimenting with
the Zilog Z80 processor. You write a program in Z80 assembly, assemble it with
one key, and then run it at full speed or one instruction at a time while you
watch the registers, flags, memory and I/O ports change.

It follows the workflow of Oshonsoft's *Z80 Simulator IDE* and reads and writes
the same source and object file formats, so course material written for it
works here unchanged — but it runs natively on Windows, a Mac or a Linux
machine. It is made for students, teachers and hobbyists.

### Features

- **Source editor** with Z80 syntax highlighting.
- **Assembler** that writes a listing (`.lst`) beside your source, and a
  **disassembler** to read machine code back.
- **Run, step and stop**, at a speed you choose: from step-by-step to as fast
  as your computer will go.
- **Registers and flags** that update live while the program runs.
- **Three memory editors** that highlight which bytes were read or written.
- **Breakpoints**, an **I/O port editor**, an **execution log** and the
  **interrupt** interface.
- **An accurate CPU**: every documented and undocumented instruction, checked
  against the ZEXDOC and ZEXALL test suites with zero errors.

## Download and install

Download the installer for your system from the
[Releases](../../releases) page. The builds are not code-signed yet, so each
system warns the first time you open the app; the steps below get past that
warning.

| System | File to download |
| --- | --- |
| Windows 10/11 | `Z80 IDE_<version>_x64-setup.exe` (or the `.msi`) |
| macOS (Apple Silicon and Intel) | `Z80 IDE_<version>_universal.dmg` |
| Ubuntu / Debian | `Z80 IDE_<version>_amd64.deb` (or the `.AppImage`) |
| Fedora / RHEL | `Z80 IDE-<version>-1.x86_64.rpm` |

On Arch, CachyOS and other distributions, see
[Building from source](#building-from-source).

### Windows

1. Run `Z80 IDE_<version>_x64-setup.exe`. It installs for the current user
   and does not need administrator rights.
2. SmartScreen shows "Windows protected your PC". Choose
   **More info ▸ Run anyway**.
3. Start *Z80 IDE* from the Start menu.

Use the `.msi` instead to install for every user of the machine (school labs,
managed PCs); it needs administrator rights. WebView2 ships with Windows 10
and 11; on a system without it, both installers download it.

### macOS

1. Open the `.dmg` and drag *Z80 IDE* to **Applications**.
2. The first time, right-click the app and choose **Open**, then **Open**
   again. Or run once in a terminal:

   ```sh
   xattr -cr "/Applications/Z80 IDE.app"
   ```

   Without this step, macOS reports that the app "is damaged" or comes from
   an unidentified developer.

### Ubuntu / Debian

```sh
sudo apt install "./Z80 IDE_<version>_amd64.deb"
```

Start *Z80 IDE* from the applications menu, or run `z80ide` in a terminal.

For the portable AppImage, no install is needed:

```sh
chmod +x "Z80 IDE_<version>_amd64.AppImage"
"./Z80 IDE_<version>_amd64.AppImage"
```

The AppImage needs the FUSE 2 runtime: `sudo apt install libfuse2` on
Ubuntu 22.04, `sudo apt install libfuse2t64` on 24.04 and newer.

### Fedora / RHEL

```sh
sudo dnf install "./Z80 IDE-<version>-1.x86_64.rpm"
```

Start *Z80 IDE* from the applications menu, or run `z80ide` in a terminal.

## Quick start: your first program

This program adds up five bytes and stores the total in memory. Type it (or
paste it) into the editor:

```asm
; Sum a table of bytes and leave the total in A.

        ORG   0100h

COUNT   EQU   5

START   LD    HL,TABLE
        LD    B,COUNT
        XOR   A
LOOP    ADD   A,(HL)
        INC   HL
        DJNZ  LOOP
        LD    (TOTAL),A
        HALT

TABLE   DB    1,2,3,4,5
TOTAL   DS    1

        END
```

1. Press **F9** to assemble. The program is loaded into memory at `0100h`
   and the program counter (`PC`) points at its first instruction. Any errors
   are listed under the editor.
2. Press **F2** a few times to step through it one instruction at a time.
   Watch `HL` walk through the table, `B` count down from 5, and `A`
   accumulate the sum.
3. Press **F1** to run the rest. The simulation stops by itself at `HALT`.
4. `A` now holds `0Fh` (15 = 1+2+3+4+5). Open a memory editor from
   **Tools** and look at address `0113h` (the `TOTAL` label): the same value
   was stored there.

To start over, press **F9** again. Try changing the numbers in `TABLE`, or
setting a breakpoint on `LOOP`, and run it again.

## Using the IDE

### Keyboard shortcuts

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

### Simulation speed

The **Simulation ▸ Rate** menu runs the machine step by step, slow, normal,
fast, extremely fast, or as fast as the host will go. Slow rates are handy
for watching registers and memory change; the fastest one is for programs
that do a lot of work.

### Tools

The **Tools** menu opens the three memory editors, the disassembler, the I/O
port editor, the breakpoints manager and the execution log.

### Options

**Options** holds the clock frequency, the starting address, the OBJ load
offset, the power-on fill byte, whether `HALT` stops the simulation, whether
unofficial instructions are allowed, and whether an `IN` instruction prompts
for its value.

### Files and saving

Assembling a source that has been saved writes its listing (`.lst`) beside it.
The options and the simulation rate are remembered between runs, and closing
the window or opening another file with unsaved edits asks first.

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

| Extension | What it is |
| --- | --- |
| `.asm` | Assembler source |
| `.lst` | Listing, written beside the source when you assemble |
| `.hex` | Intel HEX |
| `.obj` | Raw binary, loaded at the configured OBJ load offset |

## Troubleshooting

**Windows says "Windows protected your PC".**
The installer is not code-signed yet. Choose **More info ▸ Run anyway**.

**macOS says the app "is damaged" or is from an unidentified developer.**
Right-click the app, choose **Open**, then **Open** again; or run
`xattr -cr "/Applications/Z80 IDE.app"` once in a terminal.

**F1, F2, F3 or F9 do nothing on a Mac.**
Hold **Fn** while pressing them, or turn on *Use F1, F2, etc. keys as
standard function keys* in System Settings ▸ Keyboard.

**The AppImage does not start.**
Install the FUSE 2 runtime: `sudo apt install libfuse2` (Ubuntu 22.04),
`sudo apt install libfuse2t64` (Ubuntu 24.04 and newer) or
`sudo dnf install fuse-libs` (Fedora). Or launch it with
`--appimage-extract-and-run`.

**The window is blank on Linux (Wayland).**
The application sets `WEBKIT_DISABLE_DMABUF_RENDERER=1` itself, because
WebKitGTK's DMA-BUF renderer leaves the window blank on Wayland (Fedora
Workstation, Hyprland and others). If that variable is already set in your
environment when the app starts, it is left as it is — unset it or set it
to `1`.

**Open and Save dialogs do not appear on Linux.**
File dialogs need an XDG desktop portal: install `xdg-desktop-portal-gtk`,
plus the portal for your compositor.

## Project status

**Done:** the CPU, the assembler and disassembler, the file formats, the
simulated machine, and the debugging interface (registers, flags, three
memory editors with read/write tracking, breakpoints, the disassembly view,
the I/O port editor, the execution trace, the interrupt interface and the
options).

**Coming next:** the peripheral devices and terminals, the BASIC compiler,
the ZX Spectrum ROM interface and the external module protocol.

---

## For developers

The CPU, assembler and simulated machine are Rust; the window is React and
TypeScript over Monaco, wrapped in Tauri 2. The simulation runs on a thread of
its own and pushes state snapshots to the window, so the interface stays
responsive at every speed.

### Layout

| Path | What it is |
| --- | --- |
| `crates/z80-core` | The CPU. No memory or I/O of its own; everything goes through the `Bus` trait. |
| `crates/z80-asm` | Assembler, disassembler, Intel HEX and listing output. |
| `crates/z80-system` | The simulated machine: 64K memory with access tracking, the I/O port space, devices, rate control, breakpoints and the execution trace. |
| `crates/z80-basic` | BASIC compiler. Not written yet. |
| `src-tauri` | The desktop application: the simulation thread and the commands the window calls. |
| `src` | The window itself: React, TypeScript and Monaco. |
| `tests/conformance` | The ZEXDOC and ZEXALL binaries the CPU is tested against. |

### Building from source

Every system needs Rust 1.77 or newer (through [rustup](https://rustup.rs))
and Node 18 or newer, plus the platform tools below. Then, from the
repository root:

```sh
npm install
npm run tauri dev          # development, with hot reload
npm run tauri build        # installers for the current system
```

`npm run tauri build` writes the installers to `target/release/bundle/`.
`npm run build` type-checks and builds only the front end; `cargo build`
builds only the Rust workspace. `cargo test --workspace --exclude z80ide`
runs the simulator tests.

#### Windows

1. Install the [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
   with the **Desktop development with C++** workload.
2. Install Rust and Node, for example with winget in PowerShell:

   ```powershell
   winget install Rustlang.Rustup OpenJS.NodeJS.LTS
   ```

   Open a new terminal afterwards so both are on the `PATH`. Rust uses the
   default `x86_64-pc-windows-msvc` toolchain.
3. Build from PowerShell:

   ```powershell
   npm install
   npm run tauri build
   ```

Output:

- `target\release\bundle\nsis\Z80 IDE_<version>_x64-setup.exe`
- `target\release\bundle\msi\Z80 IDE_<version>_x64_en-US.msi`
- `target\release\z80ide.exe` (runs without installing)

#### macOS

1. Install the Xcode command line tools:

   ```sh
   xcode-select --install
   ```

2. Install Rust and Node (for example `brew install node` and rustup).
3. Build for the current Mac:

   ```sh
   npm install
   npm run tauri build
   ```

   Or build one universal app for Apple Silicon and Intel:

   ```sh
   rustup target add aarch64-apple-darwin x86_64-apple-darwin
   npm run tauri build -- --target universal-apple-darwin
   ```

Output: `target/release/bundle/macos/Z80 IDE.app` and
`target/release/bundle/dmg/Z80 IDE_<version>_<arch>.dmg`. The universal build
writes under `target/universal-apple-darwin/release/bundle/` instead.

#### Ubuntu / Debian

```sh
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev \
    libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
npm install
npm run tauri build
sudo apt install "./target/release/bundle/deb/Z80 IDE_<version>_amd64.deb"
```

Output: `.deb`, `.rpm` and `.AppImage` under `target/release/bundle/`, and
the bare binary `target/release/z80ide`.

#### Fedora / RHEL

```sh
sudo dnf install webkit2gtk4.1-devel gtk3-devel librsvg2-devel openssl-devel \
    libxdo-devel libappindicator-gtk3-devel pkgconf-pkg-config \
    gcc gcc-c++ make curl wget file patchelf rpm-build
npm install
NO_STRIP=1 npm run tauri build
sudo dnf install "./target/release/bundle/rpm/Z80 IDE-<version>-1.x86_64.rpm"
```

`patchelf` and `rpm-build` are only needed to produce the AppImage and RPM
bundles; `npm run tauri dev` needs neither. To run an AppImage on Fedora,
install its FUSE 2 runtime as well (`sudo dnf install fuse-libs`), or launch it
with `--appimage-extract-and-run`.

Fedora 44 and newer emit RELR relocations that the `strip` shipped inside
linuxdeploy cannot read, so the AppImage step fails with
`unknown type [0x13] section '.relr.dyn'`. That is why the build command
above sets `NO_STRIP=1`. The RPM and the bare binary build fine without it.

#### Arch / CachyOS

```sh
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
    appmenu-gtk-module libappindicator-gtk3 librsvg xdotool rust nodejs npm
npm install
npm run tauri build
```

### Accuracy and tests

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

### Releasing

CI builds every platform on each push to `main` and each pull request, after
the Rust tests and the front-end type check pass. To publish installers, push
a version tag:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The *Release* workflow attaches the Windows, macOS, Ubuntu and Fedora
installers to a draft GitHub Release; review it and publish it by hand. A tag
with a hyphen (`v0.2.0-rc1`) is marked as a pre-release.

## License

MIT.
