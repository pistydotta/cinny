import { describe, expect, it } from 'vitest';
import { cleanCode, guestNameProblem, guestSlug, shortGuestId } from './guestName';

describe('guestSlug', () => {
  it('turns what people type into a username', () => {
    expect(guestSlug('Zé da Silva')).toBe('ze-da-silva');
    expect(guestSlug('  @Ana ')).toBe('ana');
    expect(guestSlug('João 🔥')).toBe('joao');
    expect(guestSlug('a'.repeat(40))).toHaveLength(24);
  });
});

describe('guestNameProblem', () => {
  it('asks for two characters, the first one a letter', () => {
    expect(guestNameProblem('')).toBe('short');
    expect(guestNameProblem('a')).toBe('short');
    expect(guestNameProblem('7up')).toBe('start');
    expect(guestNameProblem('ana')).toBeUndefined();
  });
});

describe('cleanCode', () => {
  it('keeps four letters, whatever the case or the spaces', () => {
    expect(cleanCode('kmpt')).toBe('KMPT');
    expect(cleanCode(' k-m p t x')).toBe('KMPT');
  });
});

describe('shortGuestId', () => {
  it('drops the server', () => {
    expect(shortGuestId('@ana:example.org')).toBe('@ana');
  });
});
