/**
 * Monaco setup: the editor is bundled rather than loaded from a CDN, and a
 * small Z80 language definition gives the source view its highlighting and
 * the assembler's own comment and number syntax.
 */
import { loader } from "@monaco-editor/react";
// Only the editor core, not the hundred built-in languages: this one
// ships a Z80 grammar and nothing else, and it saves ~2.5 MB.
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

const MNEMONICS = [
  "ADC", "ADD", "AND", "BIT", "CALL", "CCF", "CP", "CPD", "CPDR", "CPI",
  "CPIR", "CPL", "DAA", "DEC", "DI", "DJNZ", "EI", "EX", "EXX", "HALT", "IM",
  "IN", "INC", "IND", "INDR", "INI", "INIR", "JP", "JR", "LD", "LDD", "LDDR",
  "LDI", "LDIR", "NEG", "NOP", "OR", "OTDR", "OTIR", "OUT", "OUTD", "OUTI",
  "POP", "PUSH", "RES", "RET", "RETI", "RETN", "RL", "RLA", "RLC", "RLCA",
  "RLD", "RR", "RRA", "RRC", "RRCA", "RRD", "RST", "SBC", "SCF", "SET", "SLA",
  "SLI", "SLL", "SRA", "SRL", "SUB", "XOR",
];

const DIRECTIVES = [
  "ORG", "END", "EQU", "DB", "DEFB", "BYTE", "DW", "DEFW", "WORD", "DS",
  "DEFS", "BLOCK", "INCLUDE",
];

const REGISTERS = [
  "A", "B", "C", "D", "E", "H", "L", "F", "I", "R", "AF", "BC", "DE", "HL",
  "SP", "IX", "IY", "IXH", "IXL", "IYH", "IYL",
  "NZ", "Z", "NC", "PO", "PE", "P", "M",
];

export const Z80_LANGUAGE = "z80";

let configured = false;

export function setupMonaco(): void {
  if (configured) return;
  configured = true;

  // Bundle the worker instead of fetching it, so nothing is loaded remotely.
  self.MonacoEnvironment = { getWorker: () => new editorWorker() };
  loader.config({ monaco });

  monaco.languages.register({ id: Z80_LANGUAGE });

  monaco.languages.setMonarchTokensProvider(Z80_LANGUAGE, {
    ignoreCase: true,
    mnemonics: MNEMONICS,
    directives: DIRECTIVES,
    registers: REGISTERS,
    tokenizer: {
      root: [
        [/;.*$/, "comment"],
        [/^[A-Za-z_.?@][\w.?@]*:?/, "type.identifier"],
        [/'(?:[^']|'')*'/, "string"],
        [/"[^"]*"/, "string"],
        // Hex in all three notations, then binary, octal and decimal.
        [/\$[0-9a-f]+\b/i, "number.hex"],
        [/0x[0-9a-f]+\b/i, "number.hex"],
        [/\d[0-9a-f]*h\b/i, "number.hex"],
        [/[01]+b\b/i, "number.binary"],
        [/[0-7]+[oq]\b/i, "number.octal"],
        [/\d+d?\b/, "number"],
        [/\$/, "variable.predefined"],
        [
          /[A-Za-z_][\w]*/,
          {
            cases: {
              "@mnemonics": "keyword",
              "@directives": "keyword.directive",
              "@registers": "variable.predefined",
              "@default": "identifier",
            },
          },
        ],
        [/[(),+\-*/&|^~<>=]/, "operator"],
      ],
    },
  });

  monaco.languages.setLanguageConfiguration(Z80_LANGUAGE, {
    comments: { lineComment: ";" },
    brackets: [["(", ")"]],
    autoClosingPairs: [
      { open: "(", close: ")" },
      { open: "'", close: "'" },
      { open: '"', close: '"' },
    ],
  });

  // Syntax colours loosely inspired by Xcode's default themes, with the
  // editor background matched to the window's own surfaces.
  monaco.editor.defineTheme("z80-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "707f8c", fontStyle: "italic" },
      { token: "keyword", foreground: "9b2393", fontStyle: "bold" },
      { token: "keyword.directive", foreground: "643820" },
      { token: "type.identifier", foreground: "0b6d82" },
      { token: "variable.predefined", foreground: "3900a0" },
      { token: "number", foreground: "1c00cf" },
      { token: "number.hex", foreground: "1c00cf" },
      { token: "number.binary", foreground: "1c00cf" },
      { token: "number.octal", foreground: "1c00cf" },
      { token: "string", foreground: "c41a16" },
      { token: "operator", foreground: "262626" },
      { token: "identifier", foreground: "262626" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#262626",
      "editor.lineHighlightBackground": "#ecf5ff",
      "editor.lineHighlightBorder": "#00000000",
      "editor.selectionBackground": "#b4d8fd",
      "editorLineNumber.foreground": "#a6a6a6",
      "editorLineNumber.activeForeground": "#262626",
      "editorCursor.foreground": "#007aff",
      "editorGutter.background": "#ffffff",
      "editorIndentGuide.background1": "#00000010",
      "scrollbarSlider.background": "#00000018",
      "scrollbarSlider.hoverBackground": "#00000030",
    },
  });

  monaco.editor.defineTheme("z80-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7f8c98", fontStyle: "italic" },
      { token: "keyword", foreground: "fc5fa3", fontStyle: "bold" },
      { token: "keyword.directive", foreground: "fd8f3f" },
      { token: "type.identifier", foreground: "67b7a4" },
      { token: "variable.predefined", foreground: "a167e6" },
      { token: "number", foreground: "d0bf69" },
      { token: "number.hex", foreground: "d0bf69" },
      { token: "number.binary", foreground: "d0bf69" },
      { token: "number.octal", foreground: "d0bf69" },
      { token: "string", foreground: "fc6a5d" },
      { token: "operator", foreground: "dfdfe0" },
      { token: "identifier", foreground: "dfdfe0" },
    ],
    colors: {
      "editor.background": "#1e1e1e",
      "editor.foreground": "#dfdfe0",
      "editor.lineHighlightBackground": "#2a2d33",
      "editor.lineHighlightBorder": "#00000000",
      "editor.selectionBackground": "#3f638b",
      "editorLineNumber.foreground": "#6c6c70",
      "editorLineNumber.activeForeground": "#dfdfe0",
      "editorCursor.foreground": "#0a84ff",
      "editorGutter.background": "#1e1e1e",
      "editorIndentGuide.background1": "#ffffff10",
      "scrollbarSlider.background": "#ffffff18",
      "scrollbarSlider.hoverBackground": "#ffffff30",
    },
  });
}

export { monaco };
