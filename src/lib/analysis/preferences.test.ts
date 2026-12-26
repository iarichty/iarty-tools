import { describe, expect, it } from 'vitest';
import { normalizeHandle } from './preferences';

describe('preferences helpers', () => {
    it('normalizes handles by trimming, stripping @, and lowercasing', () => {
        expect(normalizeHandle('  @Fiqtor_Dev ')).toBe('fiqtor_dev');
        expect(normalizeHandle('@@UserName')).toBe('username');
        expect(normalizeHandle('plain')).toBe('plain');
    });
});
