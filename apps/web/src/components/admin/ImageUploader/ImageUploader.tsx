'use client';

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import { Alert, Badge, Button, Icon, IconButton, Input } from '@/components/ui';
import styles from './ImageUploader.module.scss';

export type UploaderImage = {
  url: string;
  /** Alt text per locale code. */
  alt: Record<string, string>;
};

export type ImageUploaderProps = {
  images: UploaderImage[];
  onChange: (images: UploaderImage[]) => void;
  /** Sends one file to the server and resolves with its URL. */
  upload: (file: File) => Promise<string>;
  /** Turns a failed upload into a message for the user. */
  errorMessage: (error: unknown) => string;
  /** One alt text field per entry, e.g. [{ code: 'fr', label: 'Français' }]. */
  altLocales: { code: string; label: string }[];
  labels: {
    dropzone: string;
    choose: string;
    uploading: string;
    main: string;
    moveUp: string;
    moveDown: string;
    remove: string;
    alt: (localeLabel: string) => string;
    errorTitle: string;
  };
  maxImages?: number;
  accept?: string;
  /** Validation message for the whole list (e.g. "add at least one image"). */
  error?: ReactNode;
  /** Validation messages per image and locale, keyed `${index}.${locale}`. */
  altErrors?: Record<string, string | undefined>;
};

/**
 * Product images: drop files or pick them, preview, reorder (drag or arrow
 * buttons), remove, and an alt text per language. The first image is the main one.
 */
export function ImageUploader({
  images,
  onChange,
  upload,
  errorMessage,
  altLocales,
  labels,
  maxImages = 12,
  accept = 'image/jpeg,image/png,image/webp',
  error,
  altErrors = {},
}: ImageUploaderProps) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  // Uploads finish one by one; the latest list must not be overwritten by an older one.
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  const addFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    const room = maxImages - latest.current.length;
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      setUploading((count) => count + 1);
      try {
        const url = await upload(file);
        const alt = Object.fromEntries(altLocales.map((locale) => [locale.code, '']));
        const next = [...latest.current, { url, alt }];
        latest.current = next;
        onChange(next);
      } catch (caught) {
        setUploadError(errorMessage(caught));
      } finally {
        setUploading((count) => count - 1);
      }
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    onChange(next);
  };

  const setAlt = (index: number, locale: string, value: string) =>
    onChange(
      images.map((image, position) =>
        position === index ? { ...image, alt: { ...image.alt, [locale]: value } } : image,
      ),
    );

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files.length > 0) void addFiles(event.dataTransfer.files);
  };

  return (
    <div className={styles.imageUploader}>
      {(uploadError || error) && (
        <Alert variant="danger" title={labels.errorTitle}>
          {uploadError ?? error}
        </Alert>
      )}

      {images.length > 0 && (
        <ol className={styles.imageUploaderList}>
          {images.map((image, index) => (
            <li
              key={image.url}
              className={clsx(
                styles.imageUploaderItem,
                dragIndex === index && styles.imageUploaderItemIsDragging,
              )}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => {
                if (dragIndex === null) return;
                event.preventDefault();
                if (dragIndex !== index) {
                  move(dragIndex, index);
                  setDragIndex(index);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
            >
              <div className={styles.imageUploaderPreview}>
                <Image src={image.url} alt="" width={96} height={96} unoptimized />
                {index === 0 && <Badge size="sm">{labels.main}</Badge>}
              </div>
              <div className={styles.imageUploaderAlts}>
                {altLocales.map((locale) => (
                  <Input
                    key={locale.code}
                    id={`${inputId}-alt-${index}-${locale.code}`}
                    size="sm"
                    label={labels.alt(locale.label)}
                    value={image.alt[locale.code] ?? ''}
                    maxLength={200}
                    error={altErrors[`${index}.${locale.code}`]}
                    onChange={(event) => setAlt(index, locale.code, event.target.value)}
                  />
                ))}
              </div>
              <div className={styles.imageUploaderActions}>
                <IconButton
                  icon="chevronUp"
                  label={labels.moveUp}
                  size="sm"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                />
                <IconButton
                  icon="chevronDown"
                  label={labels.moveDown}
                  size="sm"
                  disabled={index === images.length - 1}
                  onClick={() => move(index, index + 1)}
                />
                <IconButton
                  icon="trash"
                  label={labels.remove}
                  size="sm"
                  onClick={() => onChange(images.filter((_, position) => position !== index))}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      {images.length < maxImages && (
        <div
          className={clsx(styles.imageUploaderDrop, dragOver && styles.imageUploaderDropIsActive)}
          onDragOver={(event) => {
            if (dragIndex !== null) return;
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <Icon name="plus" />
          <p className={styles.imageUploaderDropText}>
            {uploading > 0 ? labels.uploading : labels.dropzone}
          </p>
          <Button
            variant="outline"
            size="sm"
            loading={uploading > 0}
            onClick={() => input.current?.click()}
          >
            {labels.choose}
          </Button>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept={accept}
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files) void addFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );
}
