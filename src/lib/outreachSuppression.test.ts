import { describe, it, expect } from 'vitest';
import { OUTREACH_OPTOUT_MAILBOXES, isAddressSuppressed, isStrictEmail, isUnsubscribeRequest, isUniqueViolation, normalizeOutreachEmail, optOutSender, optOutTenants, parseAddressList, parseMailboxAddress, recordOptOut, type RpcClient, type SuppressionInsertClient } from '../../supabase/functions/_shared/outreach-suppression';

describe('normalizeOutreachEmail', () => {
  it('trims and lower-cases', () => {
    expect(normalizeOutreachEmail('  Jane.Doe@Example.COM ')).toBe('jane.doe@example.com');
  });
  it('returns null for empty, non-string or @-less / leading-@ values', () => {
    for (const v of ['', '   ', 'nobody', '@example.com', null, undefined, 42, {}]) expect(normalizeOutreachEmail(v)).toBeNull();
  });
});

describe('isUnsubscribeRequest', () => {
  it.each([
    ['unsubscribe', null],
    ['Re: unsubscribe', null],
    ['RE: Re: Fwd: Unsubscribe!', null],
    ['Re: unsubscribe me', null],
    ['remove me', null],
    ['STOP', null],
  ])('subject %j is an opt-out', (subject, snippet) => {
    expect(isUnsubscribeRequest(subject, snippet)).toBe(true);
  });

  it.each([
    'unsubscribe',
    'Unsubscribe.',
    'unsubscribe me',
    'Please unsubscribe me.',
    'please remove me',
    'Remove me',
    'remove me from your list',
    'Stop',
    'stop emailing me!',
    'Take me off your list, thanks',
    'Please remove me. Thank you',
    'unsubscribe me thanks',
    'Unsubscribe\n\nOn Mon, Nov 24, 2026 at 4:00 PM Sam <sam@merchanthaus.io> wrote:\n> Hi Jane, quick question about your processing',
    'remove me On Mon, Nov 24, 2026 at 4:00 PM Sam <sam@merchanthaus.io> wrote: Hi Jane, to stop these emails reply unsubscribe',
    'stop\n> To stop these emails, reply "unsubscribe"',
    'No thanks, remove me',
    'Not interested, please remove me',
    'No, thank you. Please remove me.',
    'Unsubscribe Sent from my iPhone',
    'Unsubscribe Get Outlook for iOS',
    'Unsubscribe ________________________________ From: Sam <s@x.com> Sent: Monday, November 24, 2026 4:00 PM To: Jane Subject: Quick question',
    'Unsubscribe -----Original Message----- From: Sam <s@x.com> Sent: Monday',
    'Unsubscribe From: Sam <s@x.com> Sent: Monday, November 24, 2026',
    'Stop sending me these',
    'remove me from list',
    'Thanks, but please remove me',
    'Thanks! Remove me',
    'Thank you, but unsubscribe me',
    'Unsubscribe\n\n________________________________\nFrom: Sam <s@x.com>\nSent: Monday',
    'Unsubscribe --Original Message-- From: Sam',
  ])('body %j is an opt-out', body => {
    expect(isUnsubscribeRequest('Re: Quick question about your card fees', body)).toBe(true);
  });

  it.each([
    "don't unsubscribe me yet",
    'Don&#39;t unsubscribe me yet',
    'do not remove me',
    'please do not unsubscribe me',
    'never unsubscribe me',
    'How do I unsubscribe from my current processor?',
    'stop by tomorrow',
    "I'll stop by Friday",
    'Thanks for reaching out. We are reviewing processors this quarter and I would like to know how you compare, and whether I can unsubscribe later if it is not a fit.',
    'Sounds good, send me the pricing',
    '',
    '   ',
    '> unsubscribe',
    'Unsubscribe?',
    'stop?',
    'remove me?',
    'Stop by Tuesday?',
    'Not interested',
    'No thanks',
    'Not interested, thanks',
    "No, don't remove me",
    'Not interested right now, but do not remove me',
    'Sent from my iPhone',
    'Unsubscribe ---- just kidding',
    'Stop --- not you, Sam, I meant the other vendor',
    'Remove me ---- Actually wait, send pricing',
    'Unsubscribe -- Jane',
    'Unsubscribe ________ later maybe',
    "Thanks, but don't remove me",
  ])('body %j is not an opt-out', body => {
    expect(isUnsubscribeRequest('Re: Quick question about your card fees', body)).toBe(false);
  });

  it('is false for subjects that merely contain the word', () => {
    expect(isUnsubscribeRequest('Re: How do I unsubscribe from my processor?', 'Interested, call me')).toBe(false);
    expect(isUnsubscribeRequest("Re: don't stop", null)).toBe(false);
    expect(isUnsubscribeRequest('Re: Stop by Friday?', null)).toBe(false);
  });

  it('an opt-out subject counts only when the body is empty, courtesy-only or itself an opt-out', () => {
    // Our List-Unsubscribe mailto pre-fills the subject "unsubscribe".
    expect(isUnsubscribeRequest('unsubscribe', "Actually I'm interested, call me")).toBe(false);
    expect(isUnsubscribeRequest('unsubscribe', 'Actually I&#39;m interested, call me')).toBe(false);
    expect(isUnsubscribeRequest('Re: stop', 'Can you send pricing first?')).toBe(false);
    expect(isUnsubscribeRequest('unsubscribe', 'Unsubscribe?')).toBe(false);
    expect(isUnsubscribeRequest('unsubscribe', '')).toBe(true);
    expect(isUnsubscribeRequest('unsubscribe', 'Thanks')).toBe(true);
    expect(isUnsubscribeRequest('unsubscribe', 'Sent from my iPhone')).toBe(true);
    expect(isUnsubscribeRequest('unsubscribe', 'please remove me')).toBe(true);
  });

  it('a question subject is never an opt-out', () => {
    expect(isUnsubscribeRequest('Unsubscribe?', null)).toBe(false);
    expect(isUnsubscribeRequest('Re: stop?', '')).toBe(false);
    expect(isUnsubscribeRequest('remove me?', null)).toBe(false);
  });

  it('is false with nothing to read', () => {
    expect(isUnsubscribeRequest(null, null)).toBe(false);
    expect(isUnsubscribeRequest(undefined, undefined)).toBe(false);
  });
});

describe('isUniqueViolation', () => {
  it('matches only Postgres code 23505', () => {
    expect(isUniqueViolation({ code: '23505', message: 'duplicate key' })).toBe(true);
    expect(isUniqueViolation({ code: '23514' })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
    expect(isUniqueViolation('23505')).toBe(false);
  });
});

describe('isAddressSuppressed', () => {
  const fake = (result: { data: unknown; error: unknown }) => {
    const calls: { fn: string; args: Record<string, unknown> }[] = [];
    const client: RpcClient = { rpc: (fn, args) => { calls.push({ fn, args }); return Promise.resolve(result); } };
    return { client, calls };
  };
  const tenant = '00000000-0000-0000-0000-000000000001';

  it('returns true when the RPC says the address is suppressed, passing a normalised address', async () => {
    const { client, calls } = fake({ data: true, error: null });
    await expect(isAddressSuppressed(client, tenant, ' Jane@Example.com ')).resolves.toBe(true);
    expect(calls).toEqual([{ fn: 'outreach_email_suppressed', args: { p_tenant: tenant, p_email: 'jane@example.com' } }]);
  });

  it('returns false when the RPC returns false (or anything other than true)', async () => {
    await expect(isAddressSuppressed(fake({ data: false, error: null }).client, tenant, 'a@b.co')).resolves.toBe(false);
    await expect(isAddressSuppressed(fake({ data: null, error: null }).client, tenant, 'a@b.co')).resolves.toBe(false);
  });

  it('throws on an RPC error (fail closed)', async () => {
    await expect(isAddressSuppressed(fake({ data: null, error: { message: 'permission denied' } }).client, tenant, 'a@b.co')).rejects.toThrow(/permission denied/);
  });

  it('throws without calling the RPC when the tenant or address is missing', async () => {
    const { client, calls } = fake({ data: false, error: null });
    await expect(isAddressSuppressed(client, null, 'a@b.co')).rejects.toThrow(/organisation/);
    await expect(isAddressSuppressed(client, '', 'a@b.co')).rejects.toThrow(/organisation/);
    await expect(isAddressSuppressed(client, tenant, 'not-an-email')).rejects.toThrow(/email/);
    expect(calls).toHaveLength(0);
  });
});

describe('parseMailboxAddress', () => {
  it.each([
    ['"Jane Doe" <Jane@Example.com>', 'jane@example.com'],
    ['Jane Doe <jane@example.com>', 'jane@example.com'],
    ['"Doe, Jane" <jane@example.com>', 'jane@example.com'],
    ['<jane@example.com>', 'jane@example.com'],
    ['  JANE@example.com ', 'jane@example.com'],
    ['mailto:jane@example.com', 'jane@example.com'],
  ])('%j -> %j', (header, expected) => {
    expect(parseMailboxAddress(header)).toBe(expected);
  });

  it.each([null, undefined, '', '   ', 'Jane Doe', '<>', '@example.com', 'jane@', 'a@b@c.com', 'jane doe@example.com', 'a@b.com, c@d.com'])('%j -> null', header => {
    expect(parseMailboxAddress(header)).toBeNull();
  });

  // These would act as LIKE / PostgREST patterns in a contact lookup.
  it.each(['*@*', '*@gmail.com', 'a*b@x.com', 'a%b@x.com', '%@x.com', 'Jane <*@*>', 'jane@*.com', 'jane@x', 'jane@localhost', 'jane@-x.com', 'jane@x-.com', 'jane@x..com', '.jane@x.com', 'jane.@x.com', 'ja..ne@x.com', 'ja"ne@x.com', 'ja,ne@x.com', 'ja\\ne@x.com'])('wildcard / non-strict %j -> null', header => {
    expect(parseMailboxAddress(header)).toBeNull();
  });

  it('keeps legitimate atom characters and underscores', () => {
    expect(parseMailboxAddress("O'Brien+news_1@Mail.Example.co.uk")).toBe("o'brien+news_1@mail.example.co.uk");
  });
});

describe('isStrictEmail', () => {
  it('accepts plain addresses and rejects wildcards and undotted domains', () => {
    expect(isStrictEmail('jane.doe@example.com')).toBe(true);
    for (const v of ['*@*', '*@gmail.com', 'a%b@x.com', 'jane@x', 'jane@@x.com', `${'a'.repeat(65)}@x.com`]) expect(isStrictEmail(v)).toBe(false);
  });
});

describe('parseAddressList', () => {
  it('splits on commas outside quotes and angle brackets, normalises and de-duplicates', () => {
    expect(parseAddressList('"Doe, Jane" <Jane@x.com>, sales@merchanthaus.io; <JANE@x.com>, bogus')).toEqual(['jane@x.com', 'sales@merchanthaus.io']);
  });
  it('returns [] for empty input', () => {
    expect(parseAddressList(null)).toEqual([]);
    expect(parseAddressList('')).toEqual([]);
  });
});

describe('optOutSender', () => {
  const mailboxes = [...OUTREACH_OPTOUT_MAILBOXES, 'Outreach@Partner.com'];

  it('defaults the shared mailbox list to sales@', () => {
    expect(OUTREACH_OPTOUT_MAILBOXES).toEqual(['sales@merchanthaus.io']);
  });
  it('returns the From address for a direct reply', () => {
    expect(optOutSender('Jane <Jane@Example.com>', null, mailboxes)).toBe('jane@example.com');
  });
  it('ignores Reply-To when From is external', () => {
    expect(optOutSender('jane@example.com', 'other@example.com', mailboxes)).toBe('jane@example.com');
  });
  it('uses Reply-To when a Google Group rewrote From to our mailbox', () => {
    expect(optOutSender("'Jane Doe' via Sales <sales@merchanthaus.io>", 'Jane Doe <jane@example.com>', mailboxes)).toBe('jane@example.com');
    expect(optOutSender('outreach@partner.com', 'jane@example.com', mailboxes)).toBe('jane@example.com');
  });
  it('never returns one of our mailboxes or a merchanthaus.io address', () => {
    expect(optOutSender('sales@merchanthaus.io', null, mailboxes)).toBeNull();
    expect(optOutSender('sales@merchanthaus.io', 'sales@merchanthaus.io', mailboxes)).toBeNull();
    expect(optOutSender('sales@merchanthaus.io', 'rep@merchanthaus.io', mailboxes)).toBeNull();
    expect(optOutSender('Rep <Rep@MerchantHaus.io>', 'jane@example.com', mailboxes)).toBeNull();
    expect(optOutSender('outreach@partner.com', 'outreach@partner.com', mailboxes)).toBeNull();
  });
  it('returns null without a usable From', () => {
    expect(optOutSender(null, 'jane@example.com', mailboxes)).toBeNull();
    expect(optOutSender('', 'jane@example.com', mailboxes)).toBeNull();
    expect(optOutSender('Jane Doe', 'jane@example.com', mailboxes)).toBeNull();
  });
  it('refuses wildcard senders in From or in a group-rewritten Reply-To', () => {
    expect(optOutSender('*@*', null, mailboxes)).toBeNull();
    expect(optOutSender('Someone <*@gmail.com>', null, mailboxes)).toBeNull();
    expect(optOutSender('a%b@x.com', null, mailboxes)).toBeNull();
    expect(optOutSender('sales@merchanthaus.io', '*@*', mailboxes)).toBeNull();
    expect(optOutSender('sales@merchanthaus.io', 'a%b@x.com', mailboxes)).toBeNull();
  });
});

describe('recordOptOut', () => {
  const tenant = '00000000-0000-0000-0000-000000000001';
  const fake = (error: unknown) => {
    const calls: { table: string; row: Record<string, unknown> }[] = [];
    const client: SuppressionInsertClient = { from: table => ({ insert: row => { calls.push({ table, row }); return Promise.resolve({ error }); } }) };
    return { client, calls };
  };

  it('inserts an unsubscribe row with the normalised address and the given source', async () => {
    const { client, calls } = fake(null);
    await expect(recordOptOut(client, tenant, ' Jane@Example.COM ', 'inbound_mailbox')).resolves.toBe('inserted');
    expect(calls).toEqual([{ table: 'outreach_suppressions', row: { tenant_id: tenant, email: 'jane@example.com', reason: 'unsubscribe', source: 'inbound_mailbox' } }]);
  });
  it('treats a unique violation as already suppressed', async () => {
    await expect(recordOptOut(fake({ code: '23505', message: 'duplicate key' }).client, tenant, 'a@b.co', 'reply_sweep')).resolves.toBe('exists');
  });
  it('writes nothing for an unusable address or a missing tenant', async () => {
    const { client, calls } = fake(null);
    await expect(recordOptOut(client, tenant, 'not-an-email', 'reply_sweep')).resolves.toBe('invalid');
    await expect(recordOptOut(client, tenant, null, 'reply_sweep')).resolves.toBe('invalid');
    await expect(recordOptOut(client, null, 'a@b.co', 'reply_sweep')).resolves.toBe('invalid');
    expect(calls).toHaveLength(0);
  });
  it('throws on any other database error', async () => {
    await expect(recordOptOut(fake({ code: '42501', message: 'permission denied' }).client, tenant, 'a@b.co', 'reply_sweep')).rejects.toThrow(/permission denied/);
  });
});

describe('optOutTenants', () => {
  const A = 'tenant-a';
  const B = 'tenant-b';
  const C = 'tenant-c';
  const shared = OUTREACH_OPTOUT_MAILBOXES;
  const campaignSenders = [
    { tenant_id: A, from_email: 'Outreach@A.com' },
    { tenant_id: B, from_email: 'hello@b.com' },
    { tenant_id: C, from_email: null },
  ];

  it('a reply to sales@ applies only to organisations where the sender is a lead (contact linked to an opportunity)', () => {
    expect(optOutTenants({ recipients: ['sales@merchanthaus.io'], sharedMailboxes: shared, campaignSenders, leadTenants: [B, A, A], contactTenants: [] })).toEqual([A, B]);
  });
  it('being only an outreach contact is not enough for a reply to sales@', () => {
    expect(optOutTenants({ recipients: ['sales@merchanthaus.io'], sharedMailboxes: shared, campaignSenders, leadTenants: [], contactTenants: [A, B] })).toEqual([]);
    expect(optOutTenants({ recipients: ['sales@merchanthaus.io'], sharedMailboxes: shared, campaignSenders, leadTenants: [A], contactTenants: [B] })).toEqual([A]);
  });
  it('a campaign whose from_email is sales@ still qualifies through the campaign rule', () => {
    const withSales = [...campaignSenders, { tenant_id: C, from_email: 'Sales@MerchantHaus.io' }];
    expect(optOutTenants({ recipients: ['sales@merchanthaus.io'], sharedMailboxes: shared, campaignSenders: withSales, leadTenants: [], contactTenants: [C, B] })).toEqual([C]);
  });
  it('a reply to a campaign from_email applies only to the owning organisation, and only if it knows the sender', () => {
    expect(optOutTenants({ recipients: ['outreach@a.com'], sharedMailboxes: shared, campaignSenders, leadTenants: [], contactTenants: [A, B] })).toEqual([A]);
    expect(optOutTenants({ recipients: ['outreach@a.com'], sharedMailboxes: shared, campaignSenders, leadTenants: [A], contactTenants: [] })).toEqual([A]);
    expect(optOutTenants({ recipients: ['outreach@a.com'], sharedMailboxes: shared, campaignSenders, leadTenants: [B], contactTenants: [B] })).toEqual([]);
  });
  it('never invents an organisation for an unknown sender or an unrelated recipient', () => {
    expect(optOutTenants({ recipients: ['sales@merchanthaus.io', 'outreach@a.com'], sharedMailboxes: shared, campaignSenders, leadTenants: [], contactTenants: [] })).toEqual([]);
    expect(optOutTenants({ recipients: ['someone@else.com'], sharedMailboxes: shared, campaignSenders, leadTenants: [A], contactTenants: [A, B] })).toEqual([]);
  });
});
