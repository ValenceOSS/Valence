import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Field } from "@base-ui/react/field";
import { CircleCheck, CloudUpload, File as FileGlyph, Upload, X } from "@keyline-icons/react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useWidthMorph } from "@ValenceLabs/core/components/Button/useWidthMorph";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import { inputGroupStyles } from "@ValenceLabs/core/components/InputGroup/inputGroupStyles";
import { accepts } from "@ValenceLabs/core/components/FileInput/accepts";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { filesOf } from "@ValenceLabs/core/components/FileInput/filesOf";
import type { FileInputProps } from "@ValenceLabs/core/components/FileInput/FileInput.types";
import "@ValenceLabs/core/components/Button/button.css";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/FileInput/file-input.css";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { ButtonSpinner } from "@ValenceLabs/core/components/Button/components/ButtonSpinner/ButtonSpinner";
import { choiceTileStyles } from "@ValenceLabs/core/components/ChoiceTile/choiceTileStyles";
import { tileBadgeStyles } from "@ValenceLabs/core/components/ChoiceTile/tileBadgeStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import { inputIconStyles } from "@ValenceLabs/core/components/Input/inputIconStyles";

/** Where a file, several files or a folder are chosen: painted as a Button, as an Input showing the choice, or as an area to drop them on. */
const FileInput = ({
  look = "button",
  accept,
  multiple = false,
  folder = false,
  value,
  defaultValue = [],
  onFilesChange,
  onReject,
  icon,
  placeholder = "No file chosen",
  browseText = "Browse",
  variant = "secondary",
  size: sizeProp,
  shape: shapeProp,
  shadow,
  loading = false,
  progress,
  progressOf,
  onCancel,
  cancelText = "Cancel upload",
  uploadingText = "Uploading",
  disabled = false,
  required,
  name,
  children,
  className,
  "aria-label": ariaLabel,
}: FileInputProps) => {
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? "md";
  const shape = shapeProp ?? group?.shape ?? "rounded";
  const [inner, setInner] = useState<File[]>([...defaultValue]);
  const files = value === undefined ? inner : [...value];
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  const inputId = useId();
  const morph = useWidthMorph<HTMLLabelElement>();
  const many = multiple || folder;
  useEffect(() => {
    const el = input.current;
    if (el === null) return;
    const chosen = value === undefined ? inner : [...value];
    if (chosen.length === 0) {
      el.value = "";
      return;
    }
    const held = [...(el.files ?? [])];
    if (held.length === chosen.length && held.every((f, i) => f === chosen[i])) return;
    const dt = new DataTransfer();
    chosen.forEach((f) => dt.items.add(f));
    el.files = dt.files;
  }, [value, inner]);
  const set = (next: File[]) => {
    setInner(next);
    onFilesChange?.(next);
  };
  const take = (picked: File[]) => {
    const fit = picked.filter((f) => accepts(f, accept));
    const out = picked.filter((f) => !accepts(f, accept));
    if (fit.length > 0)
      set(
        many
          ? [
              ...files,
              ...fit.filter((f) => !files.some((g) => g.name === f.name && g.size === f.size)),
            ]
          : fit.slice(0, 1),
      );
    if (out.length > 0) onReject?.(out);
  };
  const uploading = loading || progress !== undefined;
  const off = disabled || uploading;
  const percent = (p: number) =>
    new Intl.NumberFormat(undefined, { style: "percent" }).format(
      Math.floor(Math.min(1, Math.max(0, p)) * 100) / 100,
    );
  const bar = (p: number | undefined, label: string) => (
    <span
      className="pointer-events-none absolute inset-0 -z-1 overflow-hidden rounded-[inherit]"
      aria-hidden={p === undefined && !loading ? true : undefined}
    >
      <span
        className="v-file-bar absolute inset-0 overflow-hidden"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        {...(p === undefined ? {} : { "aria-valuenow": Math.round(p * 100) })}
        data-indeterminate={p === undefined || undefined}
      >
        <span
          className="absolute inset-0 origin-left [transform:scaleX(0)] bg-[color-mix(in_srgb,currentColor_14%,transparent)] transition-[transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [.v-file-drop_&]:bg-[color-mix(in_srgb,currentColor_8%,transparent)] [.v-file-bar[data-indeterminate]_&]:[transform:scaleX(0.35)] [.v-file-bar[data-indeterminate]_&]:animate-[v-file-slide_1.1s_cubic-bezier(0.77,0,0.175,1)_infinite] motion-reduce:[.v-file-bar[data-indeterminate]_&&]:animate-[v-file-pulse_1.2s_ease-in-out_infinite] motion-reduce:[.v-file-bar[data-indeterminate]_&&]:[transform:none] motion-reduce:[.v-file-bar[data-indeterminate]_&&]:[translate:none]"
          style={
            p === undefined ? undefined : { transform: `scaleX(${Math.min(1, Math.max(0, p))})` }
          }
        />
      </span>
    </span>
  );
  const control = (
    <Field.Control
      render={
        <input
          ref={input}
          id={inputId}
          type="file"
          className="v-file-native pointer-events-none absolute inset-0 size-full cursor-[inherit] text-[0px] opacity-0 [.v-file-btn[data-loading]>&]:invisible"
          accept={accept}
          multiple={many}
          disabled={off}
          required={required}
          name={name}
          aria-label={ariaLabel}
          aria-describedby={files.length > 0 ? listId : undefined}
          {...(folder ? { webkitdirectory: "" } : {})}
        />
      }
      onChange={(e) => {
        take([...(e.currentTarget.files ?? [])]);
      }}
    />
  );
  const drag = {
    onDragEnter: (e: DragEvent) => {
      if (off) return;
      e.preventDefault();
      setOver(true);
    },
    onDragOver: (e: DragEvent) => {
      if (off) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (e: DragEvent) => {
      if (e.currentTarget.contains(e.relatedTarget instanceof Node ? e.relatedTarget : null))
        return;
      setOver(false);
    },
    onDrop: (e: DragEvent) => {
      if (off) return;
      e.preventDefault();
      setOver(false);
      void filesOf(e.dataTransfer).then(take);
    },
  };
  const list =
    files.length === 0 || look !== "drop" ? null : (
      <ul id={listId} className="m-0 grid list-none gap-1 p-0">
        {files.map((f, i) => {
          const p = progressOf?.(f);
          const done = p !== undefined && p >= 1;
          const going = p !== undefined && !done;
          return (
            <li
              key={`${f.name}-${f.size}-${i}`}
              className="v-file-row relative isolate grid grid-cols-[16px_minmax(0,1fr)_auto_auto] items-center gap-2.5 py-1 pe-1 ps-3 rounded-[calc(36px*var(--round))] bg-field text-[13.5px] animate-[rise_0.25s_ease-out_both] data-going:bg-wash [&>svg]:size-4 [&>svg]:text-muted"
              data-done={done || undefined}
              data-going={going || undefined}
            >
              {done ? (
                <CircleCheck
                  className="text-(--color-success-ink)! [.v-file-row[data-done]_&]:animate-[v-file-pop_0.3s_var(--bounce-ease)_both] motion-reduce:[.v-file-row[data-done]_&]:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <FileGlyph aria-hidden="true" />
              )}
              <span className="truncate">{f.webkitRelativePath || f.name}</span>
              <span className="flex-none text-[length:calc(var(--fs)*0.88)] text-muted tabular-nums">
                {going ? percent(p) : formatBytes(f.size)}
              </span>
              <Button
                size="xs"
                variant="ghost"
                icon={X}
                label={going ? `${cancelText}: ${f.name}` : `Remove ${f.name}`}
                onClick={() => set(files.filter((_, j) => j !== i))}
              />
              {going ? bar(p, `${uploadingText} ${f.name}`) : null}
            </li>
          );
        })}
      </ul>
    );
  if (look === "tile") {
    const Icon = icon ?? CloudUpload;
    return (
      <label
        className={cn(
          choiceTileStyles(),
          "v-file-tile cursor-pointer content-center gap-2.5 text-center text-sm font-semibold has-[.v-file-native:focus-visible]:outline-offset-(--focus-offset) has-[.v-file-native:focus-visible]:[outline:var(--focus-ring)] data-over:bg-wash-hover data-over:[box-shadow:inset_0_0_0_1.5px_var(--color-accent)] data-disabled:cursor-not-allowed data-disabled:opacity-40 [&&[data-busy]]:cursor-progress",
          className,
        )}
        data-over={over || undefined}
        data-disabled={disabled || undefined}
        data-busy={uploading || undefined}
        aria-busy={uploading || undefined}
        {...drag}
      >
        {control}
        <span
          className={cn(tileBadgeStyles(), "[.v-file-tile[data-over]_&]:[transform:scale(1.12)]")}
          aria-hidden="true"
        >
          {uploading ? (
            <Spinner label={uploadingText} progress={progress} />
          ) : (
            <Icon className="size-[22px]" aria-hidden="true" />
          )}
        </span>
        <span>{uploading ? uploadingText : children}</span>
      </label>
    );
  }
  if (look === "drop") {
    const Icon = icon ?? CloudUpload;
    return (
      <div className={className}>
        <label
          className="v-file-drop [--sw:2px] [--dash:color-mix(in_oklab,var(--color-text)_28%,transparent)] [--radius:calc(48px*var(--round))] relative isolate grid justify-items-center gap-2.5 px-5 py-7 rounded-(--radius) text-center text-muted [font:400_14px/1.45_var(--font-sans)] cursor-pointer [outline:2px_solid_transparent] transition-[background-color,color,transform,outline-color] duration-[0.2s,0.2s,var(--bounce-dur),0.15s] ease-[ease,ease,var(--bounce-ease),ease] has-[.v-file-native:focus-visible]:[outline:var(--focus-ring)] has-[.v-file-native:focus-visible]:outline-offset-(--focus-offset) pointer-fine:hover:[&:not([data-disabled])]:bg-wash pointer-fine:hover:[&:not([data-disabled])]:[--dash:color-mix(in_oklab,var(--color-text)_45%,transparent)] active:[&:not([data-disabled])]:[transform:scale(0.985)] active:[&:not([data-disabled])]:[transition-duration:0.15s,0.15s,0.1s,0.15s] data-over:bg-[color-mix(in_srgb,var(--color-accent)_8%,transparent)] data-over:[--dash:var(--color-accent)] data-over:[transform:scale(1.015)] data-over:text-text motion-reduce:[&&[data-over]]:[transform:none] data-disabled:opacity-50 data-disabled:cursor-not-allowed has-[.v-file-native[data-invalid]]:[--dash:var(--color-error-mark)] [&&[data-busy]]:cursor-progress [&&[data-busy]]:text-text"
          data-over={over || undefined}
          data-disabled={disabled || undefined}
          data-busy={uploading || undefined}
          aria-busy={uploading || undefined}
          {...drag}
        >
          <svg
            className="pointer-events-none absolute inset-0 size-full overflow-visible [&_rect]:[x:calc(var(--sw)/2)] [&_rect]:[y:calc(var(--sw)/2)] [&_rect]:[width:calc(100%_-_var(--sw))] [&_rect]:[height:calc(100%_-_var(--sw))] [&_rect]:[rx:calc(var(--radius)_-_var(--sw)/2)] [&_rect]:fill-none [&_rect]:stroke-(--dash) [&_rect]:[stroke-width:var(--sw)] [&_rect]:[stroke-dasharray:calc(var(--sw)*3)_calc(var(--sw)*2.5)] [&_rect]:transition-[stroke] [&_rect]:duration-200 [&_rect]:ease-[ease]"
            aria-hidden="true"
          >
            <rect />
          </svg>
          {control}
          {uploading ? (
            <span className="inline-flex [&_.v-spinner]:[--size:26px]" aria-hidden="true">
              <Spinner label={uploadingText} size="lg" progress={progress} />
            </span>
          ) : (
            <Icon
              className="size-7 text-text transition-[transform] duration-(--bounce-dur) ease-(--bounce-ease) [.v-file-drop[data-over]_&]:[transform:translateY(-4px)_scale(1.12)] [.v-file-drop[data-over]_&]:text-accent motion-reduce:[.v-file-drop[data-over]_&&]:[transform:none]"
              aria-hidden="true"
            />
          )}
          <span className="max-w-[42ch] [&_b]:font-semibold [&_b]:text-text">
            {uploading ? (
              <b>
                {progress === undefined
                  ? `${uploadingText}…`
                  : `${uploadingText} ${percent(progress)}`}
              </b>
            ) : (
              children
            )}
          </span>
          {uploading ? bar(progress, uploadingText) : null}
        </label>
        {list}
      </div>
    );
  }
  if (look === "field") {
    const Icon = icon ?? FileGlyph;
    const shown =
      files.length === 0 ? null : files.length === 1 ? files[0]?.name : `${files.length} files`;
    const box = (
      <span
        className={cn(
          inputStyles(),
          "v-file-field relative isolate [&&]:pe-[calc(var(--px)*0.45)] [&&]:gap-1 has-[.v-file-native:focus-visible]:[outline:var(--focus-ring)] data-over:[--edge:var(--color-accent)] data-over:bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-raised))] has-[.v-file-native[data-invalid]]:[--edge:var(--color-error-mark)] [.v-file-split>&&]:flex-1! [.v-file-split>&&]:min-w-0!",
          group === null ? null : className,
        )}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
        data-over={over || undefined}
        data-busy={uploading || undefined}
        aria-busy={uploading || undefined}
        {...drag}
      >
        <label className="relative flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 [.v-file-field[data-busy]_&]:cursor-progress">
          {control}
          <Icon className={inputIconStyles()} aria-hidden="true" />
          <span className={cn("flex-1 truncate", shown === null && "text-muted")} id={listId}>
            {shown ?? placeholder}
          </span>
          {progress !== undefined ? (
            <span className="flex-none text-[length:calc(var(--fs)*0.88)] text-muted tabular-nums">
              {percent(progress)}
            </span>
          ) : shown === null || files.length > 1 || loading ? null : (
            <span className="flex-none text-[length:calc(var(--fs)*0.88)] text-muted tabular-nums">
              {formatBytes(files[0]?.size ?? 0)}
            </span>
          )}
        </label>
        {uploading ? (
          onCancel === undefined ? null : (
            <Button size="xs" variant="ghost" icon={X} label={cancelText} onClick={onCancel} />
          )
        ) : files.length === 0 || disabled ? null : (
          <Button size="xs" variant="ghost" icon={X} label="Clear" onClick={() => set([])} />
        )}
        {uploading ? bar(progress, uploadingText) : null}
      </span>
    );
    if (group !== null) return box;
    return (
      <span
        role="group"
        className={cn(inputGroupStyles(), "v-file-split w-full", className)}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
      >
        {box}
        <label
          htmlFor={inputId}
          className={cn(
            buttonStyles({ variant: "primary", size, shape }),
            "cursor-pointer data-disabled:cursor-not-allowed",
          )}
          data-variant="primary"
          data-size={size}
          data-shape={shape}
          data-disabled={disabled ? "" : undefined}
          data-loading={uploading ? "" : undefined}
          aria-hidden="true"
        >
          <span>{browseText}</span>
          {uploading ? <ButtonSpinner label={uploadingText} /> : null}
        </label>
      </span>
    );
  }
  const Icon = icon ?? Upload;
  return (
    <label
      ref={morph}
      className={cn(
        buttonStyles({
          variant,
          size,
          shape,
          shadow: Boolean(shadow),
          iconOnly: children === undefined,
        }),
        "v-file-btn relative isolate data-progress:cursor-progress has-[.v-file-native:focus-visible]:[outline:var(--focus-ring)] has-[.v-file-native:focus-visible]:outline-offset-(--focus-offset)",
        className,
      )}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-shadow={shadow ? "" : undefined}
      data-icon-only={children === undefined ? "" : undefined}
      data-loading={loading && progress === undefined ? "" : undefined}
      data-progress={progress === undefined ? undefined : ""}
      data-disabled={disabled ? "" : undefined}
      aria-busy={uploading || undefined}
      data-pressed={files.length > 0 ? "" : undefined}
      {...drag}
    >
      {control}
      <Icon className="v-ic" aria-hidden="true" />
      {progress !== undefined ? (
        <span>{uploadingText}</span>
      ) : children === undefined ? null : (
        <span>{children}</span>
      )}
      {progress === undefined ? null : (
        <span className="tabular-nums opacity-70">{percent(progress)}</span>
      )}
      {progress === undefined ? null : bar(progress, uploadingText)}
      {loading && progress === undefined ? <ButtonSpinner label={uploadingText} /> : null}
    </label>
  );
};
FileInput.displayName = "FileInput";

export { FileInput };
