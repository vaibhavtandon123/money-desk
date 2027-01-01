// What changed in each version. p = for everyone, a = shown only to the admin. Newest first.
export const NEWS = [
  { v: '1.7.0', d: '1 Jan 2027', s: 'Long term money on its own, and many fixes', p: ['Mutual funds and insurance have their own Long term part, so the total shows what you can use', 'Mark any bank or savings account as Long term in Edit', 'Quick add fills in the client, and notes start with a capital letter', 'Fixed: a new bookmark is saved', 'Fixed: importing an Excel file with extra columns reads the right amount', 'Fixed: adding an EMI asks what the money a person already owes is for, and remembers installments they already paid', 'Fixed: no Over budget message when you have no budget', 'The + button steps aside while you scroll'] },
  { v: '1.6.0', d: '1 Jan 2027', s: 'Refundable deposits', p: ['Refundable next to the amount of an expense: enter the part that comes back to you', 'Only the rest counts as spending', 'To get back: every deposit that is still to be returned', 'Got it back puts the money in your account without counting it as income', 'Not returned turns it into spending'] },
  { v: '1.5.0', d: '1 Jan 2027', s: 'Collect reminders and card limits', p: ['When a friend\'s EMI is on your bill, the first screen reminds you to collect it until they pay', 'Send the amount on WhatsApp with a ready message, or record the money in one tap', 'Credit limit on a card: see what is available and how much is used', 'Orange above 30% used, red above 80%. EMIs still to come count as used'] },
  { v: '1.4.0', d: '1 Jan 2027', s: 'Subscriptions in one place', p: ['Subscriptions: every one with its price, card and next charge date', 'See what they cost together each month and each year', 'Each charge is added on its day by itself', 'The first screen tells you 3 days before one renews', 'Pause one, mark it as cancelled, or start it again', 'Pay Day leaves out subscriptions paid by credit card, because they come in the card bill'] },
  { v: '1.3.0', d: '1 Jan 2027', s: 'EMIs you pay for a friend', p: ['Add EMI on a person in Lending: how many are billed, paid and left, and when it ends', 'Each installment is added on the bill date by itself', 'Tick an installment when they pay you back', 'Change the amount of one month, for example when tax is added', 'I got money asks which installment it is for'] },
  { v: '1.2.0', d: '31 Dec 2026', s: 'Log in with a username', p: ['Choose a username and log in with it, or with your email', 'Change your username any time in Account', 'Forgot password accepts your username too'], a: ['People: see, search and change usernames'] },
  { v: '1.1.0', d: '31 Dec 2026', s: 'Your own account, easier entries, and a real iPad and Mac layout', p: [
    'Make an account and see the same data on iPhone, iPad and Mac',
    'Quick add: type or say one line, such as Petrol 500 cash',
    'The app remembers which category a note belongs to',
    'Pay Day: every bill of the month in one list, tick them off as you pay',
    'Balance check: compare with your bank and fix the difference in one tap',
    'A short setup for your bank, card, cash and lending',
    'Simple mode keeps extra options out of the way. Turn it off in More',
    'New layout for iPad and Mac, with keyboard shortcuts',
    'A readable copy and a full backup every night around 12, and you can restore an older copy',
    'This What\'s New page'], a: ['People: see every account, reset passwords, block, log out, delete and bring back', 'Open or close new accounts, and set how many are allowed'] },
  { v: '1.0.1', d: '31 Dec 2026', s: 'Cleaner look on iPhone', p: ['Solid top strip, with no blur', 'The tab bar sits at the bottom of the screen', 'Smaller text, tighter spacing and corrected colors'] },
  { v: '1.0.0', d: '31 Dec 2026', s: 'First version', p: ['Income, expenses and transfers, with calendar, monthly and summary views', 'Accounts, credit card bills, repeats, installments and budgets', 'Lending, and Work & Clients', 'Stats, search, filters, bookmarks, tags and notes', 'Excel export and import, passcode with Face ID'] },
];
