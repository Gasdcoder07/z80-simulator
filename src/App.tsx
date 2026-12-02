import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Moon, Sun } from "lucide-react";

import { CpuPanel } from "./components/cpu/CpuPanel";
import { Disassembly } from "./components/Disassembly";
import { InputPrompt } from "./components/InputPrompt";
import { Listing } from "./components/Listing";
import { MemoryEditor } from "./components/MemoryEditor";
import { MemoryRangeDialog } from "./components/MemoryRangeDialog";
import { OptionsPanel } from "./components/OptionsPanel";
import { Ports } from "./components/Ports";
import { Problems } from "./components/Problems";
import { SourceEditor } from "./components/SourceEditor";
import { Splitter } from "./components/Splitter";
import { Symbols } from "./components/Symbols";
import { Toolbar } from "./components/Toolbar";
import { Trace } from "./components/Trace";
import { confirmDiscard, saveMemoryRange } from "./fileActions";
import { handleFunctionKey, listenToMenu, syncMenu } from "./menuBridge";
import type { MenuTargets } from "./menuBridge";
import { useSim } from "./store/sim";
import { useTheme } from "./store/theme";

type BottomTab = "problems" | "listing" | "symbols" | "trace" | "ports" | "options";

/** How wide the CPU pane may be dragged, in pixels. */
const DEBUG_MIN = 528;
const DEBUG_MAX = 900;
const DEBUG_DEFAULT = 560;
const DEBUG_KEY = "z80.debugWidth";

const storedDebugWidth = (): number => {
  const stored = Number.parseInt(localStorage.getItem(DEBUG_KEY) ?? "", 10);
  if (Number.isNaN(stored)) return DEBUG_DEFAULT;
  return Math.min(DEBUG_MAX, Math.max(DEBUG_MIN, stored));
};

const BOTTOM_TABS: [BottomTab, string][] = [
  ["problems", "Problems"],
  ["listing", "Listing"],
  ["symbols", "Symbols"],
  ["trace", "Trace"],
  ["ports", "I/O ports"],
  ["options", "Options"],
];

export default function App() {
  const connect = useSim((state) => state.connect);
  const status = useSim((state) => state.status);
  const snapshot = useSim((state) => state.snapshot);
  const theme = useTheme((state) => state.theme);
  const toggleTheme = useTheme((state) => state.toggleTheme);

  const [bottomTab, setBottomTab] = useState<BottomTab>("problems");
  const [memoryTab, setMemoryTab] = useState(0);
  const [revealLine, setRevealLine] = useState<number | null>(null);
  const [debugWidth, setDebugWidth] = useState(storedDebugWidth);
  const [savingMemory, setSavingMemory] = useState(false);

  useEffect(() => {
    // StrictMode runs this twice; the unlisten may arrive after the cleanup,
    // so a late one is called at once instead of leaking a second listener.
    let dispose: (() => void) | undefined;
    let cancelled = false;
    connect().then((unlisten) => {
      if (cancelled) unlisten();
      else dispose = unlisten;
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [connect]);

  // What menu items and function keys reach into the window to do. The
  // setters are stable, so this is built once.
  const menuTargets = useMemo<MenuTargets>(
    () => ({
      showMemoryTab: setMemoryTab,
      showBottomTab: (tab) => setBottomTab(tab as BottomTab),
      askMemoryRange: () => setSavingMemory(true),
      focusSource: () => setRevealLine(1),
    }),
    [],
  );

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    listenToMenu(menuTargets).then((unlisten) => {
      if (cancelled) unlisten();
      else dispose = unlisten;
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [menuTargets]);

  // Closing the window with unsaved edits asks first.
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    getCurrentWindow()
      .onCloseRequested(async (event) => {
        if (!(await confirmDiscard("Quit"))) event.preventDefault();
      })
      .then((unlisten) => {
        if (cancelled) unlisten();
        else dispose = unlisten;
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  // The menu's check marks mirror options the Options panel can also change.
  const options = snapshot?.options;
  const rate = snapshot?.rate;
  useEffect(() => {
    if (options && rate) void syncMenu(options, rate);
  }, [options, rate]);

  // The original's function keys, F1 start, F2 step, F3 stop and F9
  // assemble, routed through the same dispatch as the menu.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => void handleFunctionKey(event, menuTargets);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuTargets]);

  return (
    <div className="app">
      <Toolbar />
      <InputPrompt />
      {savingMemory && (
        <MemoryRangeDialog
          onCancel={() => setSavingMemory(false)}
          onConfirm={(from, to) => {
            setSavingMemory(false);
            void saveMemoryRange(from, to);
          }}
        />
      )}

      <main
        className="workspace"
        style={{ "--debug-width": `${debugWidth}px` } as CSSProperties}
      >
        <section className="pane editor-pane">
          <div className="pane-title">Source</div>
          <div className="editor-host">
            <SourceEditor revealLine={revealLine} />
          </div>
        </section>

        <Splitter
          width={debugWidth}
          min={DEBUG_MIN}
          max={DEBUG_MAX}
          onChange={setDebugWidth}
          onCommit={(width) => {
            setDebugWidth(width);
            localStorage.setItem(DEBUG_KEY, String(width));
          }}
        />

        <section className="pane debug-pane">
          <div className="pane-title">CPU</div>
          <CpuPanel />
          <div className="pane-title">Disassembly</div>
          <Disassembly />
        </section>

        <section className="pane memory-pane">
          <div className="tab-bar">
            <div className="segmented-control" role="tablist">
              {[0, 1, 2].map((index) => (
                <button
                  key={index}
                  role="tab"
                  aria-selected={memoryTab === index}
                  className={`tab ${memoryTab === index ? "active" : ""}`}
                  onClick={() => setMemoryTab(index)}
                >
                  Memory {index + 1}
                </button>
              ))}
            </div>
          </div>
          <MemoryEditor index={memoryTab} />
        </section>
      </main>

      <section className="pane bottom-pane">
        <div className="tab-bar">
          <div className="segmented-control" role="tablist">
            {BOTTOM_TABS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={bottomTab === id}
                className={`tab ${bottomTab === id ? "active" : ""}`}
                onClick={() => setBottomTab(id)}
              >
                {label}
                {id === "problems" && snapshot && (useSim.getState().assembly?.errors.length ?? 0) > 0 && (
                  <span className="badge">{useSim.getState().assembly?.errors.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="bottom-body">
          {bottomTab === "problems" && <Problems onSelect={setRevealLine} />}
          {bottomTab === "listing" && <Listing />}
          {bottomTab === "symbols" && <Symbols />}
          {bottomTab === "trace" && <Trace />}
          {bottomTab === "ports" && <Ports />}
          {bottomTab === "options" && <OptionsPanel />}
        </div>
      </section>

      <footer className="status-bar">
        <span>{status}</span>
        <span className="status-right">
          <span className="shortcuts">
            <span><kbd>F9</kbd> Assemble</span>
            <span><kbd>F1</kbd> Run</span>
            <span><kbd>F3</kbd> Stop</span>
            <span><kbd>F2</kbd> Step</span>
          </span>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          >
            {theme === "dark" ? <Sun size={13} strokeWidth={1.75} /> : <Moon size={13} strokeWidth={1.75} />}
            <span>{theme === "dark" ? "Modo claro" : "Modo oscuro"}</span>
          </button>
        </span>
      </footer>
    </div>
  );
}
