import { describe, expect, it } from 'vitest';
import { diffLists, parseRawList } from './listDiff';
import { isDuplicateSnapshot } from './snapshotDb';
import { emptyInsights } from './parsers';
import type { AnalysisResult, AnalysisSnapshot } from './types';

describe('listDiff', () => {
    it('strips @, deduplicates, and computes added/removed/mutual', () => {
        const parsed = parseRawList('@Alice\nbob, alice\n\n@Carol');
        expect(parsed).toEqual(['Alice', 'bob', 'Carol']);

        const res = diffLists('@alice\n@bob\n@carol', 'bob\ncarol\ndave');
        expect(res.onlyInA).toEqual(['alice']);
        expect(res.onlyInB).toEqual(['dave']);
        expect(res.inBoth).toEqual(['bob', 'carol']);
    });

    it('supports case-sensitive mode', () => {
        const res = diffLists('Alice', 'alice', { caseSensitive: true });
        expect(res.onlyInA).toEqual(['Alice']);
        expect(res.onlyInB).toEqual(['alice']);
        expect(res.inBoth).toEqual([]);
    });
});

describe('isDuplicateSnapshot', () => {
    const baseResult: AnalysisResult = {
        followers: [{ username: 'a', href: '', timestamp: 1 }],
        following: [{ username: 'b', href: '', timestamp: 1 }],
        nonFollowbacks: [],
        notFollowingBack: [],
        insights: emptyInsights(),
    };
    const snap: AnalysisSnapshot = {
        platform: 'instagram',
        capturedAt: 1000,
        followerNames: ['a'],
        followingNames: ['b'],
        followers: baseResult.followers,
        following: baseResult.following,
    };

    it('detects identical follower/following sets', () => {
        expect(isDuplicateSnapshot(snap, baseResult)).toBe(true);
        expect(
            isDuplicateSnapshot(snap, {
                ...baseResult,
                followers: [{ username: 'c', href: '', timestamp: 2 }],
            }),
        ).toBe(false);
    });
});
