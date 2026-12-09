"use client";

import { CaretDownIcon, DownloadSimpleIcon, FileCsvIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { ImportRowError } from "@/types/admin";

const ITEM =
  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-surface focus-visible:bg-surface focus-visible:outline-none " +
  "aria-disabled:cursor-not-allowed aria-disabled:text-faint aria-disabled:hover:bg-transparent";

/** What an import action answers: how many records were added, or why nothing was. */
export interface CsvImportResult {
  created?: number;
  errors?: ImportRowError[];
  error?: string;
}

export interface CsvMenuProps {
  /** The records, plural ("bot accounts"), for the labels. */
  noun: string;
  /** How many records there are: Export is unavailable while there are none. */
  count: number;
  /** The export's address (a route handler answering the file). */
  exportHref: string;
  /** The sample file's address (a route or a data: URL) and the name it is saved under. */
  sampleHref: string;
  sampleName: string;
  /** The server action importing a CSV file (form field "file"). */
  importFile: (fd: FormData) => Promise<CsvImportResult>;
  /** The toast of a successful import. */
  imported: (created: number) => string;
  /** Under the refused lines: the columns, and what is required. */
  columnsHint: ReactNode;
}

/**
 * The bulk actions of an admin list as one "Import / Export" button opening a menu: Export CSV (unavailable while
 * there is nothing to export), Import CSV (all or nothing) and Download sample file. A refused import lists its lines
 * and reasons until it is closed or another file is chosen.
 */
export function CsvMenu({ noun, count, exportHref, sampleHref, sampleName, importFile, imported, columnsHint }: CsvMenuProps) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<ImportRowError[]>([]);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  // The menu closes on Esc, on a click elsewhere, and once an item is used; it opens on its first item
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !menu.current?.parentElement?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const upload = (file: File) => {
    const fd = new FormData();
    fd.set("file", file);
    start(async () => {
      setErrors([]);
      setError(undefined);
      const result = await importFile(fd);
      if (input.current) input.current.value = "";
      if (result.created) toast(imported(result.created));
      setErrors(result.errors ?? []);
      setError(result.error);
    });
  };

  return (
    <>
      <div className="relative">
        <Button aria-haspopup="menu" aria-expanded={open} disabled={pending} onClick={() => setOpen((o) => !o)}>
          <FileCsvIcon size={16} aria-hidden /> {pending ? "Importing…" : "Import / Export"}
          <CaretDownIcon size={12} weight="bold" aria-hidden />
        </Button>
        {open && (
          <div ref={menu} role="menu" aria-label="Import / Export" className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-line bg-white p-1 shadow-lg">
            {count > 0 ? (
              <a role="menuitem" href={exportHref} download className={ITEM} onClick={() => setOpen(false)}>
                <DownloadSimpleIcon size={16} aria-hidden /> Export CSV
              </a>
            ) : (
              <span role="menuitem" aria-disabled="true" title={`There are no ${noun} to export`} className={ITEM}>
                <DownloadSimpleIcon size={16} aria-hidden /> Export CSV
              </span>
            )}
            <button
              type="button"
              role="menuitem"
              className={ITEM}
              onClick={() => {
                setOpen(false);
                input.current?.click();
              }}
            >
              <UploadSimpleIcon size={16} aria-hidden /> Import CSV
            </button>
            <a role="menuitem" href={sampleHref} download={sampleName} className={ITEM} onClick={() => setOpen(false)}>
              <FileCsvIcon size={16} aria-hidden /> Download sample file
            </a>
          </div>
        )}
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          aria-label={`CSV file of ${noun} to import`}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </div>
      {(error || errors.length > 0) && (
        <div role="alert" className="w-full border-l-2 border-danger bg-danger-soft px-3 py-2 text-[13px] text-danger">
          <div className="flex items-start gap-2">
            <p className="flex-1 font-semibold">
              {error ?? `Nothing was imported: ${errors.length} line${errors.length === 1 ? "" : "s"} to fix`}
            </p>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                setErrors([]);
                setError(undefined);
              }}
              className="grid size-6 place-items-center rounded hover:bg-white"
            >
              <XIcon size={14} aria-hidden />
            </button>
          </div>
          {errors.length > 0 && (
            <ul className="mt-1 max-h-48 list-none space-y-0.5 overflow-y-auto">
              {errors.map((e) => (
                <li key={`${e.line}-${e.message}`}>
                  Line {e.line}: {e.message}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-muted">{columnsHint}</p>
        </div>
      )}
    </>
  );
}
