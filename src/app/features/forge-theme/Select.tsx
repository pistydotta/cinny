import React, { useId } from 'react';
import { Icon, Icons } from 'folds';
import * as css from './pageKit.css';

export type SelectOption<T> = { value: T; name: string; disabled?: boolean };

type SelectProps<T> = {
  label: string;
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  // Show the label beside the dropdown; otherwise it only names it for screen readers.
  showLabel?: boolean;
};

// A choice from a list, as a dropdown: never a row of chips (docs/design-direction.md). The
// browser's own select, so phones get their native picker.
export function Select<T>({
  label,
  options,
  value,
  onChange,
  disabled,
  showLabel,
}: SelectProps<T>) {
  const id = useId();
  const index = options.findIndex((option) => option.value === value);

  const select = (
    <span className={css.SelectWrap}>
      <select
        id={id}
        className={css.Select}
        aria-label={showLabel ? undefined : label}
        value={String(index)}
        disabled={disabled}
        onChange={(event) => onChange(options[Number(event.currentTarget.value)].value)}
      >
        {options.map((option, i) => (
          <option key={String(option.value)} value={String(i)} disabled={option.disabled}>
            {option.name}
          </option>
        ))}
      </select>
      <Icon className={css.SelectChevron} size="50" src={Icons.ChevronBottom} />
    </span>
  );

  if (!showLabel) return select;
  return (
    <div className={css.Field}>
      <label className={css.FieldLabel} htmlFor={id}>
        {label}
      </label>
      {select}
    </div>
  );
}
