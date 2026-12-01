import { beforeEach, describe, expect, it } from 'vitest';
import { accountSaveKey, migrateLegacySave, readAccountSave, writeAccountSave } from './AccountStorage';

describe('AccountStorage', () => {
  beforeEach(() => localStorage.clear());

  it('persiste save separado por conta', () => {
    writeAccountSave('conta-1', { cash: 25000, day: 12 });
    expect(readAccountSave('conta-1')).toEqual({ cash: 25000, day: 12 });
  });

  it('não usa o save de outra conta', () => {
    writeAccountSave('conta-1', { cash: 25000 });
    writeAccountSave('conta-2', { cash: 4000 });
    expect(readAccountSave('conta-1')).toEqual({ cash: 25000 });
    expect(readAccountSave('conta-2')).toEqual({ cash: 4000 });
  });

  it('migra save legado somente uma vez', () => {
    localStorage.setItem('hubris-save', JSON.stringify({ cash: 12000, day: 3 }));
    expect(migrateLegacySave('conta-1')).toEqual({ cash: 12000, day: 3 });
    expect(localStorage.getItem(accountSaveKey('conta-1'))).toContain('12000');
  });
});
