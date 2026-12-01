// src/__tests__/utils/employmentFlags.test.ts
// 稼働率の派遣/委託等の分類用フラグ（localStorage永続化）のテスト

import {
  EMPLOYMENT_FLAG_STORAGE_KEY,
  EMPLOYMENT_FLAG_LABELS,
  loadEmploymentFlags,
  saveEmploymentFlags,
  setEmploymentFlag,
  groupKeysByFlag,
} from '../../utils/employmentFlags';

beforeEach(() => {
  localStorage.clear();
});

describe('loadEmploymentFlags / saveEmploymentFlags', () => {
  it('保存前は空のMapを返す', () => {
    expect(loadEmploymentFlags()).toEqual(new Map());
  });

  it('保存した内容をラウンドトリップで復元できる', () => {
    const flags = new Map<string, 1 | 2 | 3>([
      ['E001', 1],
      ['shiraki', 2],
    ]);
    saveEmploymentFlags(flags);

    const loaded = loadEmploymentFlags();
    expect(loaded.get('E001')).toBe(1);
    expect(loaded.get('shiraki')).toBe(2);
    expect(loaded.size).toBe(2);
  });

  it('localStorageの内容が壊れている場合は空のMapを返す（例外を投げない）', () => {
    localStorage.setItem(EMPLOYMENT_FLAG_STORAGE_KEY, '{invalid json');
    expect(loadEmploymentFlags()).toEqual(new Map());
  });

  it('不正な値（1/2/3以外）が混在していても無視して読み込む', () => {
    localStorage.setItem(
      EMPLOYMENT_FLAG_STORAGE_KEY,
      JSON.stringify([['E001', 1], ['E002', 99], ['E003', 'x']])
    );
    const loaded = loadEmploymentFlags();
    expect(loaded.get('E001')).toBe(1);
    expect(loaded.has('E002')).toBe(false);
    expect(loaded.has('E003')).toBe(false);
  });
});

describe('setEmploymentFlag', () => {
  it('新しいキーに値を設定する（元のMapは変更しないイミュータブル）', () => {
    const original = new Map<string, 1 | 2 | 3>();
    const next = setEmploymentFlag(original, 'E001', 1);

    expect(original.has('E001')).toBe(false);
    expect(next.get('E001')).toBe(1);
  });

  it('既存の値を上書きできる', () => {
    const original = new Map<string, 1 | 2 | 3>([['E001', 1]]);
    const next = setEmploymentFlag(original, 'E001', 3);

    expect(next.get('E001')).toBe(3);
  });

  it('undefinedを渡すとキーを削除する（未設定に戻す）', () => {
    const original = new Map<string, 1 | 2 | 3>([['E001', 1]]);
    const next = setEmploymentFlag(original, 'E001', undefined);

    expect(next.has('E001')).toBe(false);
  });
});

describe('groupKeysByFlag', () => {
  it('フラグ値ごとにグループ化する', () => {
    const items = [
      { id: 'E001', name: 'A' },
      { id: 'E002', name: 'B' },
      { id: 'E003', name: 'C' },
    ];
    const flags = new Map<string, 1 | 2 | 3>([
      ['E001', 1],
      ['E002', 1],
      ['E003', 2],
    ]);

    const groups = groupKeysByFlag(items, item => item.id, flags);

    expect(groups.get(EMPLOYMENT_FLAG_LABELS[1])).toHaveLength(2);
    expect(groups.get(EMPLOYMENT_FLAG_LABELS[2])).toHaveLength(1);
  });

  it('フラグが設定されていないアイテムは「未設定」グループに入る', () => {
    const items = [{ id: 'E001', name: 'A' }];
    const groups = groupKeysByFlag(items, item => item.id, new Map());

    expect(groups.get('未設定')).toHaveLength(1);
  });
});
