"use client";

import { useId, useRef } from "react";

export function ReportContentEditor({
  name,
  initialHtml,
}: {
  name: string;
  initialHtml: string;
}) {
  const editorId = useId();
  const hiddenInput = useRef<HTMLInputElement>(null);

  return (
    <>
      <label id={`${editorId}-label`} htmlFor={editorId}>Revisa y corrige el informe importado</label>
      <div
        id={editorId}
        className="report-rich-editor"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-labelledby={`${editorId}-label`}
        aria-multiline="true"
        dangerouslySetInnerHTML={{ __html: initialHtml }}
        onInput={(event) => {
          if (hiddenInput.current) hiddenInput.current.value = event.currentTarget.innerHTML;
        }}
      />
      <input ref={hiddenInput} type="hidden" name={name} defaultValue={initialHtml} />
    </>
  );
}
