"use client";

// Step 4 — attachments. Owns the file-selection flow and its errors; the
// parent only receives the validated attachment list.

import { useId, useRef, useState } from "react";
import {
  ATTACHMENT_ACCEPT,
  fileToAttachmentInput,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_TOTAL_ATTACHMENT_SIZE_BYTES,
  type AttachmentInput,
} from "@/lib/attachments";
import { formatBytes, tpl } from "./format";

type AttachDict = {
  attachButton: string;
  attachHintNoPurpose: string;
  attachHintImage: string;
  attachHint: string;
  attachCount: string;
  attachRemove: string;
  attachTooMany: string;
  attachTooLarge: string;
  attachTotalTooLarge: string;
  attachReadError: string;
};

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

export default function AttachmentsPanel({
  dict,
  hasPurpose,
  attachmentsEnabled,
  attachments,
  disabled,
  onChange,
  onError,
}: {
  dict: AttachDict;
  hasPurpose: boolean;
  attachmentsEnabled: boolean;
  attachments: AttachmentInput[];
  disabled: boolean;
  onChange: (files: AttachmentInput[]) => void;
  onError: (message: string | null) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hintId = useId();
  const [reading, setReading] = useState(false);

  const totalBytes = attachments.reduce((acc, f) => acc + f.size, 0);

  const hint = !hasPurpose
    ? dict.attachHintNoPurpose
    : !attachmentsEnabled
    ? dict.attachHintImage
    : tpl(dict.attachHint, { max: MAX_ATTACHMENTS, size: formatBytes(MAX_ATTACHMENT_SIZE_BYTES) });

  async function handleFiles(files: FileList | null) {
    if (!files?.length || !attachmentsEnabled) return;
    onError(null);
    setReading(true);
    try {
      const incoming = Array.from(files);
      if (attachments.length + incoming.length > MAX_ATTACHMENTS) {
        throw new Error(tpl(dict.attachTooMany, { max: MAX_ATTACHMENTS }));
      }
      const tooLarge = incoming.find((f) => f.size > MAX_ATTACHMENT_SIZE_BYTES);
      if (tooLarge) {
        throw new Error(tpl(dict.attachTooLarge, { name: tooLarge.name, size: formatBytes(MAX_ATTACHMENT_SIZE_BYTES) }));
      }
      const nextTotal = totalBytes + incoming.reduce((acc, f) => acc + f.size, 0);
      if (nextTotal > MAX_TOTAL_ATTACHMENT_SIZE_BYTES) {
        throw new Error(tpl(dict.attachTotalTooLarge, { size: formatBytes(MAX_TOTAL_ATTACHMENT_SIZE_BYTES) }));
      }
      const next = await Promise.all(incoming.map((f) => fileToAttachmentInput(f)));
      const merged = new Map(attachments.map((f) => [f.name, f]));
      for (const item of next) merged.set(item.name, item);
      onChange(Array.from(merged.values()).slice(0, MAX_ATTACHMENTS));
    } catch (e) {
      onError(e instanceof Error ? e.message : dict.attachReadError);
    } finally {
      setReading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const off = !attachmentsEnabled || disabled || reading;

  // v2.0.0: one instrument row (round glass button + title + hint), matching
  // the voice row above it; the attached files follow as removable chips.
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
          disabled={off}
        />
        <button
          type="button"
          className="btn-icon h-10 w-10 shrink-0 disabled:cursor-not-allowed"
          disabled={off}
          onClick={() => fileInputRef.current?.click()}
          aria-label={dict.attachButton}
          aria-describedby={hintId}
          title={hint}
        >
          <UploadIcon className="h-4 w-4" />
        </button>
        <div className="min-w-0 pt-0.5">
          <div className={["text-[13px] font-medium", off ? "text-ink-muted" : "text-ink"].join(" ")}>{dict.attachButton}</div>
          <p id={hintId} className="mt-0.5 text-xs leading-relaxed text-ink-faint">
            {hint}
          </p>
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-2 pl-[3.25rem]">
          <div className="text-xs text-ink-muted tabular-nums">
            {tpl(dict.attachCount, { n: attachments.length, max: MAX_ATTACHMENTS, size: formatBytes(totalBytes) })}
          </div>
          <ul className="flex flex-wrap gap-2">
            {attachments.map((file) => (
              <li key={file.name} className="pill h-auto max-w-full gap-2 py-1.5 pr-1.5">
                <span className="truncate max-w-55">{file.name}</span>
                <span className="text-ink-faint tabular-nums">{formatBytes(file.size)}</span>
                <button
                  type="button"
                  onClick={() => {
                    onChange(attachments.filter((f) => f.name !== file.name));
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="grid h-6 w-6 place-items-center rounded-full text-ink-faint transition-colors hover:bg-danger-soft hover:text-danger"
                  aria-label={tpl(dict.attachRemove, { name: file.name })}
                  disabled={disabled}
                >
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
