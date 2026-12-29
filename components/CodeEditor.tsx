"use client";

import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";

const theme = EditorView.theme({
  // 16px: no iOS zoom on focus. Colours follow the tokens in app/globals.css.
  "&": { fontSize: "16px", borderRadius: "14px", border: "1px solid #e6e6e8", background: "#ffffff" },
  "&.cm-focused": { outline: "2px solid #1c1c1e" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, monospace", minHeight: "8rem" },
  ".cm-gutters": { borderRadius: "14px 0 0 14px", background: "#faf9f6", borderRight: "1px solid #f0efeb" },
});

/** Python editor (CodeMirror 6). Uncontrolled: `initial` seeds it, `onChange` reports edits. */
export default function CodeEditor({
  initial,
  onChange,
}: {
  initial: string;
  onChange: (code: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const view = new EditorView({
      doc: initial,
      parent: host.current!,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab]),
        python(),
        theme,
        EditorView.lineWrapping, // no sideways scrolling at 375px
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChangeRef.current(u.state.doc.toString());
        }),
      ],
    });
    return () => view.destroy();
  }, [initial]);

  return <div ref={host} aria-label="Python code editor" />;
}
