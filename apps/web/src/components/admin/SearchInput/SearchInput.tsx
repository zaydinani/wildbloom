'use client';

import { useState, type FormEvent } from 'react';
import clsx from 'clsx';
import { IconButton, Input } from '@/components/ui';
import styles from './SearchInput.module.scss';

export type SearchInputProps = {
  id: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
  /** Called on Enter, and with '' when cleared. */
  onSearch: (value: string) => void;
  /** Accessible name of the clear button. */
  clearLabel: string;
  className?: string;
};

/** A search field that searches on Enter (not on every key, which would reload a list each time). */
export function SearchInput({
  id,
  label,
  placeholder,
  defaultValue = '',
  onSearch,
  clearLabel,
  className,
}: SearchInputProps) {
  const [value, setValue] = useState(defaultValue);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form role="search" className={clsx(styles.searchInput, className)} onSubmit={submit}>
      <Input
        id={id}
        type="search"
        label={label}
        iconStart="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      {value && (
        <IconButton
          icon="close"
          label={clearLabel}
          size="sm"
          className={styles.searchInputClear}
          onClick={() => {
            setValue('');
            onSearch('');
          }}
        />
      )}
    </form>
  );
}
