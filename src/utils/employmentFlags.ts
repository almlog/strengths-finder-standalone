// src/utils/employmentFlags.ts
// 稼働率集計用の雇用形態フラグ（派遣/委託等）をブラウザのlocalStorageに保存する
//
// 勤怠データだけでは雇用形態を自動判別できないため、ユーザーがブラウザ上で
// メンバーごとにフラグ(1/2/3)を手動設定する。設定はlocalStorageに永続化し、
// ページをリロードしても保持される（アップロードするファイルを変えても
// メンバーの雇用形態分類は大きく変わらない想定）。

export const EMPLOYMENT_FLAG_STORAGE_KEY = 'attendance_employment_flags';

export type EmploymentFlagValue = 1 | 2 | 3;

const VALID_FLAG_VALUES: EmploymentFlagValue[] = [1, 2, 3];

export const EMPLOYMENT_FLAG_LABELS: Record<EmploymentFlagValue, string> = {
  1: 'フラグ1',
  2: 'フラグ2',
  3: 'フラグ3',
};

export const UNFLAGGED_LABEL = '未設定';

function isValidFlagValue(value: unknown): value is EmploymentFlagValue {
  return VALID_FLAG_VALUES.includes(value as EmploymentFlagValue);
}

/**
 * localStorageからフラグ設定を読み込む。
 * 保存されていない・JSONが壊れている・不正な値が混在している場合も
 * 例外を投げず、安全に復元できる部分だけを返す。
 */
export function loadEmploymentFlags(): Map<string, EmploymentFlagValue> {
  try {
    const raw = localStorage.getItem(EMPLOYMENT_FLAG_STORAGE_KEY);
    if (!raw) return new Map();

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Map();

    const entries = parsed.filter(
      (entry): entry is [string, EmploymentFlagValue] =>
        Array.isArray(entry) && typeof entry[0] === 'string' && isValidFlagValue(entry[1])
    );
    return new Map(entries);
  } catch {
    return new Map();
  }
}

/**
 * フラグ設定をlocalStorageに保存する。
 * プライベートモード等でlocalStorageが使えない環境では例外を握りつぶす。
 */
export function saveEmploymentFlags(flags: Map<string, EmploymentFlagValue>): void {
  try {
    localStorage.setItem(EMPLOYMENT_FLAG_STORAGE_KEY, JSON.stringify(Array.from(flags.entries())));
  } catch {
    // localStorageが使えない環境では保存を諦める（セッション内の状態は維持される）
  }
}

/**
 * 指定したキーのフラグ値を設定/削除した新しいMapを返す（イミュータブル）。
 * valueにundefinedを渡すとそのキーを削除する（未設定に戻す）。
 */
export function setEmploymentFlag(
  flags: Map<string, EmploymentFlagValue>,
  key: string,
  value: EmploymentFlagValue | undefined
): Map<string, EmploymentFlagValue> {
  const next = new Map(flags);
  if (value === undefined) {
    next.delete(key);
  } else {
    next.set(key, value);
  }
  return next;
}

/**
 * アイテムをフラグのラベルごとにグループ化する。
 * フラグが設定されていないアイテムは「未設定」グループにまとめる。
 */
export function groupKeysByFlag<T>(
  items: T[],
  getKey: (item: T) => string,
  flags: Map<string, EmploymentFlagValue>
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  items.forEach(item => {
    const flagValue = flags.get(getKey(item));
    const label = flagValue ? EMPLOYMENT_FLAG_LABELS[flagValue] : UNFLAGGED_LABEL;
    const list = groups.get(label) ?? [];
    list.push(item);
    groups.set(label, list);
  });
  return groups;
}
