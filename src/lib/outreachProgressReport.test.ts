import { describe, it, expect } from 'vitest';
import { csvCell } from './outreachProgressReport';

describe('progress report CSV cells', () => {
  it('quotes commas so company names stay in one column', () => {
    expect(csvCell('Skate Warehouse, LLC')).toBe('"Skate Warehouse, LLC"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
  });
});
