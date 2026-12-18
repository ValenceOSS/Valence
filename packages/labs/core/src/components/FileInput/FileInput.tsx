import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Field } from '@base-ui/react/field';
import { CircleCheck, CloudUpload, File as FileGlyph, Upload, X } from '@keyline-icons/react';
import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { useWidthMorph } from '@ValenceLabs/core/components/Button/useWidthMorph';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/useInputGroup';
import '@ValenceLabs/core/components/InputGroup/input-group.css';
import { accepts } from './accepts';
import { filesOf } from './filesOf';
import { sizeOf } from './sizeOf';
import type { FileInputProps } from './FileInput.types';
import '@ValenceLabs/core/components/Button/button.css';
import '@ValenceLabs/core/components/Input/input.css';
import './file-input.css';
import { buttonStyles } from '@ValenceLabs/core/components/Button/buttonStyles';
import { ButtonSpinner } from '@ValenceLabs/core/components/Button/components/ButtonSpinner/ButtonSpinner';
import { cn } from '@ValenceLabs/core/functions/cn';

/** Where a file, several files or a folder are chosen: painted as a Button, as an Input showing the choice, or as an area to drop them on. */
const FileInput = ({
  look = 'button',
  accept,
  multiple = false,
  folder = false,
  value,
  defaultValue = [],
  onFilesChange,
  onReject,
  icon,
  placeholder = 'No file chosen',
  browseText = 'Browse',
  variant = 'secondary',
  size: sizeProp,
  shape: shapeProp,
  shadow,
  loading = false,
  progress,
  progressOf,
  onCancel,
  cancelText = 'Cancel upload',
  uploadingText = 'Uploading',
  disabled = false,
  required,
  name,
  children,
  className,
  'aria-label': ariaLabel,
}: FileInputProps) => {
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? 'md';
  const shape = shapeProp ?? group?.shape ?? 'rounded';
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
      el.value = '';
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
    new Intl.NumberFormat(undefined, { style: 'percent' }).format(
      Math.floor(Math.min(1, Math.max(0, p)) * 100) / 100,
    );
  const bar = (p: number | undefined, label: string) => (
    <span className="v-file-clip" aria-hidden={p === undefined && !loading ? true : undefined}>
      <span
        className="v-file-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        {...(p === undefined ? {} : { 'aria-valuenow': Math.round(p * 100) })}
        data-indeterminate={p === undefined || undefined}
      >
        <span
          className="v-file-bar-fill"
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
          className="v-file-native"
          accept={accept}
          multiple={many}
          disabled={off}
          required={required}
          name={name}
          aria-label={ariaLabel}
          aria-describedby={files.length > 0 ? listId : undefined}
          {...(folder ? { webkitdirectory: '' } : {})}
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
      e.dataTransfer.dropEffect = 'copy';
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
    files.length === 0 || look !== 'drop' ? null : (
      <ul id={listId} className="v-file-list">
        {files.map((f, i) => {
          const p = progressOf?.(f);
          const done = p !== undefined && p >= 1;
          const going = p !== undefined && !done;
          return (
            <li
              key={`${f.name}-${f.size}-${i}`}
              className="v-file-row"
              data-done={done || undefined}
              data-going={going || undefined}
            >
              {done ? (
                <CircleCheck className="v-file-done" aria-hidden="true" />
              ) : (
                <FileGlyph aria-hidden="true" />
              )}
              <span className="v-file-name">{f.webkitRelativePath || f.name}</span>
              <span className="v-file-size">{going ? percent(p) : sizeOf(f.size)}</span>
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
  if (look === 'drop') {
    const Icon = icon ?? CloudUpload;
    return (
      <div className={['v-file-drop-wrap', className].filter(Boolean).join(' ')}>
        <label
          className="v-file-drop"
          data-over={over || undefined}
          data-disabled={disabled || undefined}
          data-busy={uploading || undefined}
          aria-busy={uploading || undefined}
          {...drag}
        >
          <svg className="v-file-dash" aria-hidden="true">
            <rect />
          </svg>
          {control}
          {uploading ? (
            <span className="v-file-spin" aria-hidden="true">
              <Spinner label={uploadingText} size="lg" progress={progress} />
            </span>
          ) : (
            <Icon className="v-file-drop-ic" aria-hidden="true" />
          )}
          <span className="v-file-drop-text">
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
  if (look === 'field') {
    const Icon = icon ?? FileGlyph;
    const shown =
      files.length === 0 ? null : files.length === 1 ? files[0]?.name : `${files.length} files`;
    const box = (
      <span
        className={['v-input', 'v-file-field', group === null ? null : className]
          .filter(Boolean)
          .join(' ')}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
        data-over={over || undefined}
        data-busy={uploading || undefined}
        aria-busy={uploading || undefined}
        {...drag}
      >
        <label className="v-file-hit">
          {control}
          <Icon className="v-input-icon" aria-hidden="true" />
          <span className={shown === null ? 'v-file-placeholder' : 'v-file-chosen'} id={listId}>
            {shown ?? placeholder}
          </span>
          {progress !== undefined ? (
            <span className="v-file-size">{percent(progress)}</span>
          ) : shown === null || files.length > 1 || loading ? null : (
            <span className="v-file-size">{sizeOf(files[0]?.size ?? 0)}</span>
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
        className={['v-input-group', 'v-file-split', className].filter(Boolean).join(' ')}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
      >
        {box}
        <label
          htmlFor={inputId}
          className={cn(buttonStyles({ variant: 'primary', size, shape }), 'v-file-browse')}
          data-variant="primary"
          data-size={size}
          data-shape={shape}
          data-disabled={disabled ? '' : undefined}
          data-loading={uploading ? '' : undefined}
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
        'v-file-btn',
        className,
      )}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-shadow={shadow ? '' : undefined}
      data-icon-only={children === undefined ? '' : undefined}
      data-loading={loading && progress === undefined ? '' : undefined}
      data-progress={progress === undefined ? undefined : ''}
      data-disabled={disabled ? '' : undefined}
      aria-busy={uploading || undefined}
      data-pressed={files.length > 0 ? '' : undefined}
      {...drag}
    >
      {control}
      <Icon className="v-ic" aria-hidden="true" />
      {progress !== undefined ? (
        <span>{uploadingText}</span>
      ) : children === undefined ? null : (
        <span>{children}</span>
      )}
      {progress === undefined ? null : <span className="v-file-pct">{percent(progress)}</span>}
      {progress === undefined ? null : bar(progress, uploadingText)}
      {loading && progress === undefined ? <ButtonSpinner label={uploadingText} /> : null}
    </label>
  );
};
FileInput.displayName = 'FileInput';

export { FileInput };
