// src/services/__tests__/StrengthsService.analysis.test.ts
//
// バグ修正: analyzeStrengths/getMembersByDepartmentが内部でlocalStorage
// （'strengths_members'キー）を直接読み直していたため、呼び出し側（Context）が
// 保持する最新のmembers state（'strengths-members'キーで保存）と食い違い、
// メンバー追加・部署コード変更が部署分析のグラフに反映されないバグがあった。
// 両メソッドをmembers配列を引数で受け取る純粋関数に変更し、呼び出し側が
// 渡したデータだけで完結することを保証する。

import StrengthsService from '../StrengthsService';
import { MemberStrengths } from '../../models/StrengthsTypes';

const createMember = (overrides: Partial<MemberStrengths> = {}): MemberStrengths => ({
  id: 'M001',
  name: 'テスト太郎',
  department: '13D51110',
  strengths: [],
  ...overrides,
});

describe('StrengthsService.getMembersByDepartment', () => {
  it('引数で渡されたmembers配列から部署コードでフィルタする（localStorageを読まない）', () => {
    // localStorageには別のデータを置いておき、引数のmembersだけが使われることを検証する
    localStorage.setItem('strengths_members', JSON.stringify([createMember({ id: 'STALE', department: '13D51110' })]));

    const members = [
      createMember({ id: 'A', department: '13D51110' }),
      createMember({ id: 'B', department: '13D51120' }),
    ];

    const result = StrengthsService.getMembersByDepartment(members, '13D51110');

    expect(result.map(m => m.id)).toEqual(['A']);
  });

  it('department="all"の場合は全メンバーを返す', () => {
    const members = [
      createMember({ id: 'A', department: '13D51110' }),
      createMember({ id: 'B', department: '13D51120' }),
    ];

    const result = StrengthsService.getMembersByDepartment(members, 'all');

    expect(result).toHaveLength(2);
  });

  it('メンバー追加後の最新配列を渡せば、新しいメンバーも即座に反映される', () => {
    const before = [createMember({ id: 'A', department: '13D51110' })];
    const after = [...before, createMember({ id: 'NEW', department: '13D51110' })];

    expect(StrengthsService.getMembersByDepartment(before, '13D51110')).toHaveLength(1);
    expect(StrengthsService.getMembersByDepartment(after, '13D51110')).toHaveLength(2);
  });
});

describe('StrengthsService.analyzeStrengths', () => {
  it('引数で渡されたmembers配列から指定IDの強みを集計する（localStorageを読まない）', () => {
    localStorage.setItem('strengths_members', JSON.stringify([createMember({ id: 'STALE' })]));

    const members = [
      createMember({ id: 'A', strengths: [{ id: 1, score: 5 }] }),
      createMember({ id: 'B', strengths: [{ id: 1, score: 5 }, { id: 2, score: 4 }] }),
    ];

    const result = StrengthsService.analyzeStrengths(members, ['A', 'B']);

    expect(result.strengthsFrequency[1]).toBe(2);
    expect(result.strengthsFrequency[2]).toBe(1);
  });

  it('部署コード変更後の最新配列を渡せば、新しい部署構成で即座に集計し直せる', () => {
    const members = [
      createMember({ id: 'A', department: '13D51110', strengths: [{ id: 3, score: 5 }] }),
    ];

    const deptAResult = StrengthsService.getMembersByDepartment(members, '13D51110');
    expect(StrengthsService.analyzeStrengths(members, deptAResult.map(m => m.id)).strengthsFrequency[3]).toBe(1);

    // 部署コードを変更したメンバー配列
    const updatedMembers = [
      { ...members[0], department: '13D51120' },
    ];
    const deptAResultAfterMove = StrengthsService.getMembersByDepartment(updatedMembers, '13D51110');
    expect(deptAResultAfterMove).toHaveLength(0);
  });
});
