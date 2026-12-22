import React from 'react';
import { Input } from 'folds';
import classNames from 'classnames';
import { AuthField } from '../auth-card';
import { tr } from '../translation/tr';
import { CODE_LENGTH, cleanCode } from './guestName';
import * as css from './guest.css';

type GuestCodeFieldProps = {
  id: string;
  value: string;
  onChange: (code: string) => void;
  hint?: React.ReactNode;
};
export function GuestCodeField({ id, value, onChange, hint }: GuestCodeFieldProps) {
  return (
    <div className={css.Field}>
      <label className={css.FieldLabel} htmlFor={id}>
        {tr('guest.code', '4-letter code')}
      </label>
      <Input
        id={id}
        value={value}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
          onChange(cleanCode(event.target.value))
        }
        placeholder={'•'.repeat(CODE_LENGTH)}
        className={classNames(AuthField, css.Touch, css.Code)}
        variant="Background"
        size="400"
        outlined
        required
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <p id={`${id}-hint`} className={css.Hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
