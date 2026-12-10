import { readdirSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { describe, expect, it, vi } from 'vitest';
import { patchElementCall } from './patchElementCall';

// Just enough of RxJS to run a patched snippet: the bundle's IJ, W, ZJ, QJ, PJ are minified
// combineLatest, map, switchMap, tap and of.
type Sub = { unsubscribe: () => void };
type Obs = {
  subscribe: (next: (v: unknown) => void) => Sub;
  pipe: (...ops: ((source: Obs) => Obs)[]) => Obs;
};
type Op = (source: Obs) => Obs;
const obs = (subscribe: Obs['subscribe']): Obs => ({
  subscribe,
  pipe(...ops) {
    return ops.reduce<Obs>((source, op) => op(source), this);
  },
});
const none: Sub = { unsubscribe: () => undefined };
const of = (value: unknown) =>
  obs((next) => {
    next(value);
    return none;
  });
const map =
  (f: (v: unknown) => unknown): Op =>
  (source) =>
    obs((next) => source.subscribe((v) => next(f(v))));
const tap =
  (f: (v: unknown) => void): Op =>
  (source) =>
    obs((next) =>
      source.subscribe((v) => {
        f(v);
        next(v);
      })
    );
const switchMap =
  (f: (v: unknown) => Obs): Op =>
  (source) =>
    obs((next) => {
      let inner: Sub | undefined;
      const outer = source.subscribe((v) => {
        inner?.unsubscribe();
        inner = f(v).subscribe(next);
      });
      return {
        unsubscribe: () => {
          inner?.unsubscribe();
          outer.unsubscribe();
        },
      };
    });
const behaviorSubject = (initial: unknown) => {
  let value = initial;
  const listeners = new Set<(v: unknown) => void>();
  return {
    ...obs((next) => {
      listeners.add(next);
      next(value);
      return { unsubscribe: () => listeners.delete(next) };
    }),
    next(v: unknown) {
      value = v;
      listeners.forEach((listener) => listener(v));
    },
  };
};

const original = 'j.pipe(ZJ(e=>e.length>0?PJ({spotlight:e,pip$:ce}):';
const voice = 'sink$:e.behavior(n.participant$.pipe(W(e=>t=>e?.setVolume(t))))';
const expand = 'ye.pipe(ZJ(e=>e?Te(!1):Ce(!1)))';
const devices = 'yKe=new eY(`audio-output`,void 0),';
const flat =
  'case`flat`:return xe.pipe(ZJ(e=>{switch(e){case`grid`:return Ce(!0);case`spotlight`:return Te(!0)}}))';
const narrow =
  'case`narrow`:return Oe.pipe(ZJ(e=>e===null?IJ([le,fe],(e,t)=>e.length>uot||t.some(e=>e.type===`screen share`)?we:Se).pipe(lKe()):PJ(e)));';
const grid =
  'le=e.behavior(ne.pipe(ZJ(e=>{let t=e.map(e=>e.bin$.pipe(W(t=>[e,t])));return t.length===0?PJ([]):IJ(t,(...e)=>e.sort(([,e],[,t])=>e-t).map(([e])=>e))}),KJ(r9)))';
const tile =
  'return o.type===`ringing`?(0,B.jsx)(Kit,{ref:a,vm:o,displayName:s,mxcAvatarUrl:c,...i})';
const oneOnOne = 'return PJ(null)})),De=Ee.pipe(';
const speakers =
  'speaking$:e.behavior(o.pipe(ZJ(e=>e?m1(e,Y.IsSpeakingChanged).pipe(W(e=>e.isSpeaking)):PJ(!1))))';
const six = `${original}${voice}${expand}${devices}${flat}${narrow}`;
const nine = `${six}${grid}${tile}${oneOnOne}`;
const joinSound = 're=ne.pipe(qJ(),UJ(([e,t])=>t.length<=8&&t.length>e.length)';
const leaveSound = 'W(([,e])=>e),qJ(),UJ(([e,t])=>t.length<=8&&t.length<e.length)';
const sounds = `${joinSound}${leaveSound}`;
const all = `${nine}${speakers}${sounds}`;

describe('patchElementCall', () => {
  it("patches the layout's share list and each person's volume", () => {
    const patched = patchElementCall(
      `before;${original}mid;${voice}mid;${expand}mid;${devices}mid;${flat}mid;${narrow}mid;${grid}mid;${tile}mid;${oneOnOne}mid;${speakers}mid;${sounds}after`
    );
    expect(patched).toContain('blazeroomShares');
    expect(patched).toContain('blazeroomShares?.pipHidden?.()?void 0:t');
    expect(patched).toContain('blazeroomVoices?.volumeFor(n.userId,t)');
    expect(patched).toContain('blazeroomVoices?.observeParticipant?.(n.userId,n,e)');
    expect(patched).not.toContain(original);
    expect(patched).not.toContain(voice);
    expect(patched).toContain('pipHidden?.()),KJ(),ZJ(e=>e?Te(!0):Ce(!0))');
    expect(patched).toContain('window.blazeroomDeviceSettings={audioInput:vKe,audioOutput:yKe}');
    expect(patched).toContain('pipHidden?.()),KJ(),ZJ(t=>t?Ce(!0):Te(!0))');
    expect(patched).not.toContain(flat);
    expect(patched).toContain('ZJ(t=>t?Te(!0):Oe.pipe(');
    expect(patched).not.toContain(narrow);
    expect(patched).toContain('blazeroomShares?.gridShares?.(e,t)??e');
    expect(patched).toContain('"data-blazeroom-share":o.shareId');
    expect(patched).not.toContain(grid);
    expect(patched).toContain('W(([t,n])=>t||n?e:null)');
    expect(patched).not.toContain(oneOnOne);
    expect(patched).toContain('blazeroomVoices?.observeSpeaker?.(a.userId,a,t)');
    expect(patched).not.toContain(speakers);
    expect(patched.startsWith('before;')).toBe(true);
    expect(patched.endsWith('after')).toBe(true);
  });

  it('throws when the text is missing', () => {
    expect(() => patchElementCall('x')).toThrow(/Element Call/);
    expect(() => patchElementCall(original)).toThrow(/voice volume/);
    expect(() => patchElementCall(`${original}${voice}`)).toThrow(/expanded share/);
    expect(() => patchElementCall(`${original}${voice}${expand}`)).toThrow(/audio devices/);
    expect(() => patchElementCall(`${original}${voice}${expand}${devices}`)).toThrow(/flat share/);
    expect(() => patchElementCall(`${original}${voice}${expand}${devices}${flat}`)).toThrow(
      /narrow share/
    );
    expect(() => patchElementCall(six)).toThrow(/grid share/);
    expect(() => patchElementCall(`${six}${grid}`)).toThrow(/share tile/);
    expect(() => patchElementCall(`${six}${grid}${tile}`)).toThrow(/one-on-one/);
    expect(() => patchElementCall(nine)).toThrow(/speakers/);
    expect(() => patchElementCall(`${nine}${speakers}`)).toThrow(/join sound/);
    expect(() => patchElementCall(`${nine}${speakers}${joinSound}`)).toThrow(/leave sound/);
  });

  it('throws when the text appears twice', () => {
    expect(() => patchElementCall(`${original}${all}`)).toThrow(/Element Call/);
    expect(() => patchElementCall(`${all}${voice}`)).toThrow(/voice volume/);
    expect(() => patchElementCall(`${all}${expand}`)).toThrow(/expanded share/);
    expect(() => patchElementCall(`${all}${devices}`)).toThrow(/audio devices/);
    expect(() => patchElementCall(`${all}${flat}`)).toThrow(/flat share/);
    expect(() => patchElementCall(`${all}${narrow}`)).toThrow(/narrow share/);
    expect(() => patchElementCall(`${all}${grid}`)).toThrow(/grid share/);
    expect(() => patchElementCall(`${all}${tile}`)).toThrow(/share tile/);
    expect(() => patchElementCall(`${all}${oneOnOne}`)).toThrow(/one-on-one/);
    expect(() => patchElementCall(`${all}${speakers}`)).toThrow(/speakers/);
    expect(() => patchElementCall(`${all}${joinSound}`)).toThrow(/join sound/);
    expect(() => patchElementCall(`${all}${leaveSound}`)).toThrow(/leave sound/);
  });

  it('applies to the pinned Element Call bundle', () => {
    const dir = fileURLToPath(
      new URL('../../node_modules/@element-hq/element-call-embedded/dist/assets/', import.meta.url)
    );
    const bundle = readdirSync(dir).find((f) => /^index-.*\.js$/.test(f));
    expect(bundle).toBeDefined();
    const patched = patchElementCall(readFileSync(`${dir}${bundle}`, 'utf8'));
    expect(patched).toContain('observeSpeaker');
  });

  // Runs the patched tile code with RxJS for the bundle's minified operators.
  it("hands each tile's participant to observeSpeaker, and null when it goes", () => {
    const patched = patchElementCall(`${sounds}${nine}{${speakers}}`);
    const code = patched.slice(patched.lastIndexOf('{speaking$'));
    const observeSpeaker = vi.fn();
    const ends: (() => void)[] = [];
    const scope = {
      behavior: (source: Obs) => source,
      onEnd: (run: () => void) => ends.push(run),
    };
    const participant$ = behaviorSubject(null);
    const options = { userId: '@a:x' };
    // The point of this test is to run the patched text as the bundle would.
    // eslint-disable-next-line no-new-func
    const build = new Function(
      'e',
      'o',
      'a',
      'ZJ',
      'm1',
      'Y',
      'W',
      'PJ',
      'QJ',
      'window',
      `return ${code}`
    );
    const vm = build(
      scope,
      participant$,
      options,
      switchMap,
      (p: unknown) => of(p),
      { IsSpeakingChanged: 'isSpeakingChanged' },
      map,
      of,
      tap,
      { blazeroomVoices: { observeSpeaker } }
    ) as { speaking$: Obs };

    const seen: unknown[] = [];
    vm.speaking$.subscribe((v) => seen.push(v));
    const p = { isSpeaking: true };
    participant$.next(p);
    expect(observeSpeaker).toHaveBeenLastCalledWith('@a:x', options, p);
    expect(seen).toEqual([false, true]);

    participant$.next(null);
    expect(observeSpeaker).toHaveBeenLastCalledWith('@a:x', options, null);
    participant$.next(p);
    ends.forEach((run) => run());
    expect(observeSpeaker).toHaveBeenLastCalledWith('@a:x', options, null);
  });

  // Runs the patched filters on the tile lists before and after a change (pairwise gives both).
  it('plays the join and leave sounds for people, not for their sessions', () => {
    const patched = patchElementCall(
      `${nine}${speakers}sounds:[${joinSound}),ne.pipe(${leaveSound})]`
    );
    const code = patched.slice(patched.indexOf('sounds:') + 'sounds:'.length);
    // eslint-disable-next-line no-new-func
    const [join, leave] = new Function(
      'ne',
      'W',
      'qJ',
      'UJ',
      `let re;return ${code}.map((ops) => ops[ops.length - 1])`
    )(
      { pipe: (...ops: unknown[]) => ops },
      (f: unknown) => f,
      () => undefined,
      (f: unknown) => f
    ) as ((lists: [{ userId: string }[], { userId: string }[]]) => boolean)[];
    const a = { userId: '@a:x' };
    const b = { userId: '@b:x' };
    const bAgain = { userId: '@b:x' };

    expect(join([[a], [a, b]])).toBe(true);
    // b reloads: the new session joins while the old one is still there, then the old one goes.
    expect(
      join([
        [a, b],
        [a, b, bAgain],
      ])
    ).toBe(false);
    expect(
      leave([
        [a, b, bAgain],
        [a, bAgain],
      ])
    ).toBe(false);
    expect(leave([[a, b], [a]])).toBe(true);
  });
});
