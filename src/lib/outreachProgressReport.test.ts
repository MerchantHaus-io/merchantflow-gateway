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

import { buildProgressWorkbook } from './outreachProgressReport';
import ExcelJS from 'exceljs';
describe('progress report workbook', () => {
  it('puts a filter on every column header', async () => {
    const blob = await buildProgressWorkbook([{ name: 'Contacts', headers: ['A', 'B', 'C'], rows: [['x', 1, 'y']] }]);
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await blob.arrayBuffer());
    expect(wb.getWorksheet('Contacts')!.autoFilter).toBe('A1:C2');
  });
});
