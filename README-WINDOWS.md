# Z80 Simulator IDE on Windows 11

This branch (`windows-port`) adds a Windows 11 build of the same application.
The CPU, assembler, disassembler and simulated machine are unchanged; only the
file-path handling was made Windows-aware, and a Windows build workflow was
added.

## Install without building

1. Open the repository's **Actions** tab and choose **Build (Windows)**.
2. Open the latest run on `windows-port`.
3. Download the `z80ide-windows-x64` artifact.
4. Run either installer:
   - `Z80 IDE_0.1.0_x64-setup.exe` (NSIS, recommended)
   - `Z80 IDE_0.1.0_x64_en-US.msi` (MSI, for managed deployments)

Windows 11 already includes the WebView2 runtime the app needs.

The installers are not code-signed, so Windows SmartScreen may show
"Windows protected your PC". Choose **More info -> Run anyway**. This is
expected for an unsigned build; the warning disappears once a code-signing
certificate is configured.

## Build locally on Windows 11

Requirements:

- Windows 11 x64
- [Rust](https://rustup.rs/) with the `x86_64-pc-windows-msvc` toolchain
- Visual Studio Build Tools with **Desktop development with C++**
- Node.js 18 or newer (20 recommended)
- WebView2 (included in Windows 11)

Then, from the repository root:

```powershell
npm install
npm run tauri build -- --bundles msi,nsis
```

The installers are written to:

```
target\release\bundle\msi\*.msi
target\release\bundle\nsis\*.exe
```

For development with hot reload:

```powershell
npm run tauri dev
```

The bare executable is at `target\release\z80ide.exe`; it can be launched
without installing, but the MSI/NSIS installers create the Start menu entry and
the uninstaller.

## What changed for Windows

- `src/fileActions.ts` recognises `C:\...` and `\\server\...` paths, so
  **Save** reuses the current file instead of always opening the dialog.
- `src/components/cpu/CpuPanel.tsx` shows only the file name when the path uses
  backslashes.
- `src/App.tsx` accepts both the original F5/F6 shortcuts and the menu's
  F1/F3 labels.
- `.github/workflows/build-windows.yml` builds the installers on GitHub's
  `windows-latest` runner.

The macOS and Linux workflows are untouched.

## Checking a build

On Windows 11, verify:

1. The app opens and the window remembers its size after restarting.
2. **Open** loads an `.asm` file and **Save** writes back to the same file.
3. **Assemble & load** (F9) reports errors and loads a valid program.
4. **Load image** opens a `.hex` or `.obj` file.
5. Run, Stop, Step and Reset work (F5/F1, F6/F3, F2).
6. The menu bar, dialogs and the three memory editors work.
7. The app uninstalls cleanly from **Settings -> Apps**.
