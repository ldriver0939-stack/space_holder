import { useState } from "react";
import { Check, Copy, FolderOpen } from "lucide-react";
import { IconButton } from "./Button";
import { revealInFolder } from "../services/backend";

interface PathBarProps {
  path: string;
  label?: string;
  /** Hide the reveal button, e.g. when the path is only a display value. */
  allowReveal?: boolean;
  className?: string;
}

export function PathBar({ path, label, allowReveal = true, className = "" }: PathBarProps) {
  const [copied, setCopied] = useState(false);
  const [revealFailed, setRevealFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface-muted px-3 py-2 ${className}`}
    >
      <FolderOpen className="h-4 w-4 shrink-0 text-accent" aria-hidden />
      <div className="min-w-0 flex-1">
        {label && <div className="label">{label}</div>}
        <div
          className="truncate font-mono text-xs text-content"
          title={path}
        >
          {path}
        </div>
      </div>
      <IconButton label="Copy path" onClick={copy}>
        {copied ? (
          <Check className="h-4 w-4 text-success" aria-hidden />
        ) : (
          <Copy className="h-4 w-4" aria-hidden />
        )}
      </IconButton>
      {allowReveal && (
        <IconButton
          label={revealFailed ? "Could not open the folder" : "Open in file manager"}
          onClick={async () => {
            try {
              await revealInFolder(path);
              setRevealFailed(false);
            } catch {
              setRevealFailed(true);
            }
          }}
        >
          <FolderOpen className="h-4 w-4" aria-hidden />
        </IconButton>
      )}
    </div>
  );
}
