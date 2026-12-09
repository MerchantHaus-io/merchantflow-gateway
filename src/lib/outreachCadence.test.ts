import { describe, expect, it } from 'vitest';
import { readCsv, guessMapping, previewCsv, duplicateSummary, nextTouch, ctInputToUtc } from './outreachCadence';
import { emailIssue, canSend, publicHttps, outreachWindow, citationUrl, withoutCitations, manualOutcomeIssue } from '../../supabase/functions/_shared/outreach-policy';
describe('twelve-touch execution rules', () => {
  it('preserves quoted commas, multiline fields, escaped quotes and BOM in uploaded CSV', () => {
    const csv = readCsv('\uFEFFEmail,Company\r\na@example.com,"Acme, Inc"\r\nb@example.com,"Two\nLines ""LLC"""');
    expect(csv.rows).toEqual([['a@example.com', 'Acme, Inc'], ['b@example.com', 'Two\nLines "LLC"']]);
  });
  it('reports invalid and duplicate contacts instead of enrolling them twice', () => {
    const csv = readCsv('Email,First Name\na@example.com,Ann\nA@example.com,Ann\nbad,Bob');
    const result = previewCsv(csv.headers, csv.rows, guessMapping(csv.headers), []);
    expect(result.accepted.length).toBe(1); expect(result.issues.length).toBe(2);
  });
  it('chooses the next pending touch in order', () => {
    expect(nextTouch([{ touch_number: 3, status: 'pending' }, { touch_number: 1, status: 'completed' }, { touch_number: 2, status: 'pending' }])?.touch_number).toBe(2);
  });
  it('emails remain below 90 words', () => { expect(emailIssue('Hello', Array(89).fill('word').join(' ') + '?')).toBeNull(); expect(emailIssue('Hello', Array(90).fill('word').join(' ') + '?')).toContain('90'); });
  it('requires exactly one question', () => { expect(emailIssue('Hello', 'Is this useful?')).toBeNull(); expect(emailIssue('Hello', 'Hi there')).toContain('one question'); expect(emailIssue('Hello', 'Hi? Really?')).toContain('one question'); });
  it('rejects prices and internal cost claims', () => { expect(emailIssue('Hello', 'Want our $25 plan?')).toContain('prices'); expect(emailIssue('Hello', 'Want partner cost details?')).toContain('prices'); });
  it('sends only as the assigned person', () => { expect(canSend({ status: 'active', assigned_user_id: 'ann' }, { status: 'cadence_active' }, 'bob', false)).toBe(false); expect(canSend({ status: 'active', assigned_user_id: 'ann' }, { status: 'cadence_active' }, 'ann', false)).toBe(true); });
  it('never sends after a reply or while paused', () => { expect(canSend({ status: 'active', assigned_user_id: 'ann' }, { status: 'replied' }, 'ann', false)).toBe(false); expect(canSend({ status: 'paused', assigned_user_id: 'ann' }, { status: 'cadence_active' }, 'ann', false)).toBe(false); });
  it('does not send later touches before earlier steps', () => { expect(canSend({ status: 'active', assigned_user_id: 'ann' }, { status: 'cadence_active' }, 'ann', true)).toBe(false); });
  it('research excludes local, non-HTTPS and credential URLs', () => { expect(publicHttps('http://example.com')).toBeNull(); expect(publicHttps('https://127.0.0.1')).toBeNull(); expect(publicHttps('https://secret@example.com')).toBeNull(); expect(publicHttps('https://example.com')).toBe('https://example.com/'); });
  it('outreach starts at 16:00 Cape Town, closes at 20:00 and excludes weekends', () => { expect(outreachWindow(new Date('2026-11-23T13:59:00Z'))).toBe(false); expect(outreachWindow(new Date('2026-11-23T14:00:00Z'))).toBe(true); expect(outreachWindow(new Date('2026-11-23T18:00:00Z'))).toBe(false); expect(outreachWindow(new Date('2026-11-28T14:00:00Z'))).toBe(false); });
  it('snooze input is Central Time regardless of the teammate’s device timezone', () => { expect(ctInputToUtc('2026-11-23T10:00')).toBe('2026-11-23T16:00:00.000Z'); expect(ctInputToUtc('2026-07-01T10:00')).toBe('2026-07-01T15:00:00.000Z'); });
  it('matches actual citations without markdown wrappers or tracking parameters, but keeps meaningful query differences', () => { expect(citationUrl('`https://stripe.com/radar`')).toBe(citationUrl('https://stripe.com/radar?utm_source=chatgpt')); expect(citationUrl('https://example.com/page?id=1')).not.toBe(citationUrl('https://example.com/page?id=2')); expect(withoutCitations('A grounded fact. ([Stripe](https://stripe.com/radar))')).toBe('A grounded fact.'); });
  it('call touch 6 does not leave voicemail, while touches 3 and 9 may', () => { expect(manualOutcomeIssue(6, 'voicemail', '')).toContain('no voicemail'); expect(manualOutcomeIssue(3, 'voicemail', '')).toBeNull(); expect(manualOutcomeIssue(9, 'voicemail', '')).toBeNull(); });
  it('positive and maybe outcomes preserve the contact’s exact reply', () => { expect(manualOutcomeIssue(3, 'positive', '')).toContain('exact words'); expect(manualOutcomeIssue(3, 'maybe', 'Call me next week')).toBeNull(); });
});
describe('touch 1 is a logged connection request', () => {
  it('only accepts "connection request sent" on touch 1, and only on touch 1', async () => {
    const { manualOutcomeIssue, CONNECTION_REQUESTED } = await import('../../supabase/functions/_shared/outreach-policy');
    expect(manualOutcomeIssue(1, CONNECTION_REQUESTED, '')).toBeNull();
    expect(manualOutcomeIssue(1, 'connected', '')).toMatch(/connection request/);
    expect(manualOutcomeIssue(4, CONNECTION_REQUESTED, '')).toMatch(/Only touch 1/);
    expect(manualOutcomeIssue(4, 'connected', '')).toBeNull();
  });

  it('the AI prompt pins touch 1 to the fixed no-note instruction', async () => {
    const { buildResearchInstructions, TOUCH_1_TEXT, TOUCH_1_SUBJECT } = await import('../../supabase/functions/_shared/outreach-prompt');
    const text = buildResearchInstructions({ host: 'acme.example', senderName: 'Jordan Rep' });
    expect(text).toContain(TOUCH_1_TEXT);
    expect(text).toContain(TOUCH_1_SUBJECT);
    expect(text).toMatch(/ 1 LinkedIn connection request: send the request only, with no note/);
  });

  it('shows a readable label in the activity timeline', async () => {
    const { outcomeLabel } = await import('./outreachActivity');
    expect(outcomeLabel('connection_requested')).toBe('Connection request sent');
  });
});
describe('CSV duplicates say where the duplicate is', () => {
  const csv = readCsv('Company,First_Name,Last_Name,Email\nOsprey,Tom,R,tom@ospreypacks.com\nBurkett,Jameel,B,jameel.burkett@burkett.com\nNew,Ann,A,ann@new.example\nNew,Ann,A,ANN@new.example\nLive,Liv,L,liv@live.example');
  const existing = [
    { email: 'tom@ospreypacks.com', status: 'disqualified', enrolled: false },
    { email: 'jameel.burkett@burkett.com', status: 'pending', enrolled: false },
    { email: 'liv@live.example', status: 'cadence_active', enrolled: true },
  ];
  const result = previewCsv(csv.headers, csv.rows, guessMapping(csv.headers), existing);
  it('names a disqualified contact with no cadence as hidden from the list, not a bare duplicate', () => {
    expect(result.issues.find(i => i.startsWith('Row 2:'))).toMatch(/already in this sequence as disqualified .*not shown in the list .*Re-enrol flagged leads/);
  });
  it('lets a stored contact with no cadence and an enrolable status through, so the server can reuse and enrol it', () => {
    expect(result.accepted.map(c => c.email)).toEqual(['jameel.burkett@burkett.com', 'ann@new.example']);
  });
  it('distinguishes a repeat within the file from an existing enrolment', () => {
    expect(result.issues.find(i => i.startsWith('Row 5:'))).toMatch(/repeated in this file \(first on row 4\)/);
    expect(result.issues.find(i => i.startsWith('Row 6:'))).toMatch(/already enrolled in this sequence/);
    expect(result.duplicates).toEqual({ in_file: 1, enrolled: 1, hidden: 0, flagged: 1 });
    expect(duplicateSummary(result.duplicates)).toMatch(/1 already enrolled.*1 flagged as disqualified.*1 repeated within this file/);
  });
  it('an enrolled copy of an address wins over an orphaned one', () => {
    const r = previewCsv(csv.headers, csv.rows.slice(0, 1), guessMapping(csv.headers), [existing[0], { email: 'TOM@ospreypacks.com', enrolled: true }]);
    expect(r.issues[0]).toMatch(/already enrolled/);
  });
  it('bare email strings are still treated as enrolled', () => {
    expect(previewCsv(csv.headers, csv.rows.slice(4), guessMapping(csv.headers), ['liv@live.example']).duplicates.enrolled).toBe(1);
    expect(duplicateSummary({ in_file: 0, enrolled: 0, hidden: 0, flagged: 0 })).toBe('');
  });
  it('re-enrols flagged (disqualified) leads only when asked, and reports them', () => {
    const r = previewCsv(csv.headers, csv.rows, guessMapping(csv.headers), existing, { reenrolFlagged: true });
    expect(r.accepted.map(c => c.email)).toEqual(['tom@ospreypacks.com', 'jameel.burkett@burkett.com', 'ann@new.example']);
    expect(r.reenrol).toEqual(['tom@ospreypacks.com']);
    expect(duplicateSummary(r.duplicates, r.reenrol.length)).not.toMatch(/flagged/);
  });
  it('never offers to re-enrol replied, opted-out, bounced or converted contacts', () => {
    for (const status of ['replied', 'opted_out', 'bounced', 'converted']) {
      const r = previewCsv(csv.headers, csv.rows.slice(0, 1), guessMapping(csv.headers), [{ email: 'tom@ospreypacks.com', status, enrolled: false }], { reenrolFlagged: true });
      expect(r.accepted).toEqual([]); expect(r.duplicates).toMatchObject({ hidden: 1, flagged: 0 });
      expect(r.issues[0]).toMatch(/cannot be enrolled again/);
    }
  });
});
