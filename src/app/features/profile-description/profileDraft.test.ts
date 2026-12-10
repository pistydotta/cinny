import { describe, expect, it } from 'vitest';
import { canSaveProfile, profileChanges } from './profileDraft';

describe('profileChanges', () => {
  const saved = { name: 'Ana', description: 'hello' };

  it('is empty when nothing changed', () => {
    expect(profileChanges(saved, { name: 'Ana', description: 'hello' })).toEqual({});
  });

  it('ignores spaces around the description', () => {
    expect(profileChanges(saved, { name: 'Ana', description: '  hello ' })).toEqual({});
  });

  it('writes only the fields that changed', () => {
    expect(profileChanges(saved, { name: 'Bia', description: 'hello' })).toEqual({ name: 'Bia' });
    expect(profileChanges(saved, { name: 'Ana', description: 'tchau ' })).toEqual({
      description: 'tchau',
    });
  });

  it('clears the description', () => {
    expect(profileChanges(saved, { name: 'Ana', description: '' })).toEqual({ description: '' });
  });

  it('leaves a description that has not loaded alone', () => {
    expect(
      profileChanges({ name: 'Ana', description: undefined }, { name: 'Ana', description: 'x' })
    ).toEqual({});
  });
});

describe('canSaveProfile', () => {
  it('needs a display name', () => {
    expect(canSaveProfile({ name: '  ', description: '' })).toBe(false);
    expect(canSaveProfile({ name: 'Ana', description: '' })).toBe(true);
  });
});
