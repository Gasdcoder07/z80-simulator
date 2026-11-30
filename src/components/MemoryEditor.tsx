import { useEffect, useRef, useState } from "react";

import { hex2, hex4, parseHex, printable } from "../format";
import { useSim } from "../store/sim";

const COLUMNS = 16;
/** Access flag bits, mirrored from z80-system's memory module. */
const READ = 0b01;
const WRITE = 0b10;

interface Props {
  index: number;
}

/**
 * One of the three memory editors. Cells are editable in place and are
 * tinted by whether the program has read or written them.
 */
export function MemoryEditor({ index }: Props) {
  const snapshot = useSim((state) => state.snapshot);
  const pane = useSim((state) => state.memoryPanes[index]);
  const setMemoryPane = useSim((state) => state.setMemoryPane);
  const send = useSim((state) => state.send);
  const [addressDraft, setAddressDraft] = useState(hex4(pane.address));
  const [editing, setEditing] = useState<number | null>(null);
  const [cellDraft, setCellDraft] = useState("");
  // Mirrors `editing` so a blur fired after Enter/Tab already moved on
  // does not commit the old cell a second time.
  const editingRef = useRef<number | null>(null);
  // Set when Enter/Tab scrolled the pane: the new cell's value is filled in
  // once the next snapshot brings that page.
  const pendingFill = useRef(false);

  const window = snapshot?.memoryWindows[index];
  const rows = Math.ceil((window?.bytes.length ?? 0) / COLUMNS);

  // Keep the address box in step when the pane moves on its own.
  useEffect(() => {
    setAddressDraft(hex4(pane.address));
  }, [pane.address]);

  const startEditing = (address: number | null, draft = "") => {
    pendingFill.current = false;
    editingRef.current = address;
    setEditing(address);
    setCellDraft(draft);
  };

  useEffect(() => {
    if (!pendingFill.current || editing === null) return;
    const byte = byteAt(editing);
    if (byte === null) return;
    pendingFill.current = false;
    setCellDraft(hex2(byte));
  });

  const goTo = (text: string) => {
    const parsed = parseHex(text);
    if (parsed !== null) setMemoryPane(index, { address: parsed & 0xffff });
  };

  const byteAt = (address: number): number | null => {
    if (!window) return null;
    const offset = (address - window.address) & 0xffff;
    return offset < window.bytes.length ? window.bytes[offset] : null;
  };

  /** Write the draft to `address` if it holds a new, valid byte. */
  const writeDraft = (address: number) => {
    const parsed = parseHex(cellDraft);
    if (parsed !== null && (parsed & 0xff) !== byteAt(address)) {
      send({ type: "writeMemory", address, bytes: [parsed & 0xff] });
    }
  };

  const commitCell = (address: number) => {
    if (editingRef.current !== address) return;
    writeDraft(address);
    startEditing(null);
  };

  /**
   * Commit the cell and move the editor to the neighbouring one: along the
   * row first, then down to the next row. Stepping past the end of the
   * window scrolls the pane by one page so typing can carry on.
   */
  const commitAndMove = (address: number, step: 1 | -1) => {
    writeDraft(address);
    const next = (address + step) & 0xffff;
    const byte = byteAt(next);
    startEditing(next, byte === null ? "" : hex2(byte));
    if (byte === null && window) {
      const length = window.bytes.length;
      setMemoryPane(index, { address: (window.address + step * length) & 0xffff });
      pendingFill.current = true;
    }
  };

  return (
    <div className="memory-editor">
      <div className="memory-toolbar">
        <label>
          Address
          <input
            className="hex-field"
            style={{ width: "6ch" }}
            value={addressDraft}
            spellCheck={false}
            onChange={(event) => setAddressDraft(event.target.value)}
            onBlur={() => goTo(addressDraft)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </label>
        <button onClick={() => setMemoryPane(index, { address: (pane.address - 0x100) & 0xffff })}>
          &minus;100h
        </button>
        <button onClick={() => setMemoryPane(index, { address: (pane.address + 0x100) & 0xffff })}>
          +100h
        </button>
        <button
          title="Follow the stack pointer"
          onClick={() => {
            if (!snapshot) return;
            const address = snapshot.registers.sp & 0xfff0;
            setAddressDraft(hex4(address));
            setMemoryPane(index, { address });
          }}
        >
          Focus SP
        </button>
        <button
          title="Follow the program counter"
          onClick={() => {
            if (!snapshot) return;
            const address = snapshot.registers.pc & 0xfff0;
            setAddressDraft(hex4(address));
            setMemoryPane(index, { address });
          }}
        >
          Focus PC
        </button>
      </div>

      {!window ? (
        <div className="panel-empty">Waiting for the simulator…</div>
      ) : (
        <div className="hex-grid">
          <div className="hex-head">
            <span className="hex-address" />
            {Array.from({ length: COLUMNS }, (_, column) => (
              <span key={column} className="hex-col">
                {hex2(column)}
              </span>
            ))}
            <span className="hex-text" />
          </div>

          {Array.from({ length: rows }, (_, row) => {
            const base = (window.address + row * COLUMNS) & 0xffff;
            const slice = window.bytes.slice(row * COLUMNS, (row + 1) * COLUMNS);
            const flags = window.access.slice(row * COLUMNS, (row + 1) * COLUMNS);

            return (
              <div className="hex-row" key={base}>
                <span className="hex-address">{hex4(base)}</span>
                {slice.map((byte, column) => {
                  const address = (base + column) & 0xffff;
                  const flag = flags[column] ?? 0;
                  const classes = [
                    "hex-cell",
                    flag & WRITE ? "written" : flag & READ ? "read" : "",
                    snapshot && address === snapshot.registers.pc ? "at-pc" : "",
                    snapshot && address === snapshot.registers.sp ? "at-sp" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return editing === address ? (
                    <input
                      key={address}
                      autoFocus
                      className="hex-cell editing"
                      value={cellDraft}
                      spellCheck={false}
                      aria-label={`Byte at ${hex4(address)}h`}
                      onFocus={(event) => event.currentTarget.select()}
                      onChange={(event) => setCellDraft(event.target.value)}
                      onBlur={() => commitCell(address)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === "Tab") {
                          event.preventDefault();
                          commitAndMove(address, event.shiftKey ? -1 : 1);
                        }
                        if (event.key === "Escape") startEditing(null);
                      }}
                    />
                  ) : (
                    <span
                      key={address}
                      className={classes}
                      title={`${hex4(address)}h`}
                      onClick={() => startEditing(address, hex2(byte))}
                    >
                      {hex2(byte)}
                    </span>
                  );
                })}
                <span className="hex-text">{slice.map(printable).join("")}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
