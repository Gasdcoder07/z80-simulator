import {
  Download,
  FilePlus2,
  FolderOpen,
  Gauge,
  Hammer,
  Play,
  RotateCcw,
  Save,
  Square,
  StepForward,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { loadProgram, openSource, saveHex, saveSource } from "../fileActions";
import { hex4 } from "../format";
import { useSim } from "../store/sim";
import type { Rate, StopReason } from "../types";

const RATES: [Rate, string, string][] = [
  ["stepByStep", "Step by step", "One instruction per Step command"],
  ["slow", "Slow", "About 1500 ms per instruction"],
  ["normal", "Normal", "About 250 ms per instruction"],
  ["fast", "Fast", "About 50 ms per instruction"],
  ["extremelyFast", "Extremely fast", "As fast as this machine allows"],
  ["ultimate", "Ultimate", "Full speed with a reduced display refresh"],
];

const ICON = { size: 16, strokeWidth: 1.75 } as const;

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** A toolbar button that shows only its symbol; the label is the tooltip. */
function IconButton({ icon: Icon, label, onClick, disabled }: IconButtonProps) {
  return (
    <button
      className="icon-button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
    >
      <Icon {...ICON} />
    </button>
  );
}

export function Toolbar() {
  const snapshot = useSim((state) => state.snapshot);
  const dirty = useSim((state) => state.dirty);
  const { send, assemble, setRate } = useSim((state) => state);

  const running = snapshot?.running ?? false;
  const rate = snapshot?.rate ?? "normal";
  const manual = rate === "stepByStep";

  return (
    <header className="toolbar">
      <img className="toolbar-logo" src="/z80logo.png" alt="Z80 Simulator IDE" draggable={false} />

      <div className="toolbar-group segmented">
        <IconButton icon={FolderOpen} label="Open…" onClick={() => void openSource()} />
        <IconButton
          icon={Save}
          label="Save"
          onClick={() => void saveSource(false)}
          disabled={!dirty}
        />
        <IconButton icon={FilePlus2} label="Save as…" onClick={() => void saveSource(true)} />
      </div>

      <div className="toolbar-group segmented">
        <IconButton
          icon={Upload}
          label="Load an Intel HEX or raw binary image…"
          onClick={() => void loadProgram()}
        />
        <IconButton
          icon={Download}
          label="Assemble and write an Intel HEX file…"
          onClick={() => void saveHex()}
        />
      </div>

      <div className="toolbar-group">
        <button onClick={() => assemble(true)} title="Assemble & load (F9)">
          <Hammer {...ICON} />
          Assemble
        </button>
      </div>

      <div className="toolbar-group">
        <button
          className={`primary run-button${running ? " running" : ""}`}
          onClick={() => send({ type: running ? "stop" : "start" })}
          title={running ? "Stop (F6)" : "Run (F5)"}
        >
          {running ? <Square {...ICON} fill="currentColor" /> : <Play {...ICON} fill="currentColor" />}
          {running ? "Stop" : manual ? "Start" : "Run"}
        </button>
      </div>

      <div className="toolbar-group segmented">
        <IconButton
          icon={StepForward}
          label="Step (F2)"
          onClick={() => send({ type: "step" })}
          disabled={running}
        />
        <IconButton icon={RotateCcw} label="Reset" onClick={() => send({ type: "reset" })} />
      </div>

      <label className="toolbar-rate" title={RATES.find(([value]) => value === rate)?.[2]}>
        <Gauge {...ICON} />
        <select
          value={rate}
          onChange={(event) => setRate(event.target.value as Rate)}
          aria-label="Simulation rate"
        >
          {RATES.map(([value, label, title]) => (
            <option key={value} value={value} title={title}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <div className="toolbar-status">
        {snapshot?.stopReason && <StopBadge reason={snapshot.stopReason} />}
        <span className={`status-pill${running ? " running" : ""}`}>
          <span className="status-dot" />
          {running ? "Running" : "Stopped"}
        </span>
      </div>
    </header>
  );
}

function StopBadge({ reason }: { reason: StopReason }) {
  const text =
    reason.kind === "breakpoint"
      ? `Breakpoint at ${hex4(reason.value)}h`
      : reason.kind === "halt"
        ? "Halted"
        : "Waiting for an input value";
  return <span className="stop-badge">{text}</span>;
}
