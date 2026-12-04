import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './src/db/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Language Support (English, Bemba, Nyanja)
// ---------------------------------------------------------------------------
const translations = {
  en: {
    welcome: 'Welcome to ClearPot',
    setAside: 'Set aside today',
    taxStatus: 'My tax status',
    shareRecord: 'Share my record',
    help: 'Help',
    salesPrompt: 'Sales today (K)?',
    confirm: 'Confirm',
    cancel: 'Cancel',
    invalidAmount: 'Invalid sales amount.',
    saved: 'Saved! {amount} added to tax pot.',
    runningTotal: 'Running total: {total}',
    statusLabel: '{label}\nTax pot: {pot}\n1. Withdraw early',
    withdrawPrompt: 'Withdraw {amount} early?\nCurrent month will be marked "Not on track" and logged.',
    withdrawn: '{amount} released.\nMonth {month} marked "Not on track" and logged.',
    withdrawalCancelled: 'Withdrawal cancelled. Your tax pot stays on track.',
    emptyPot: 'Tax pot is K0.00. Nothing available to withdraw.',
    shareCode: 'Share this 6-digit code with your lender:\n{code}\nExpires in 24 hours (single use).',
    helpText: 'ClearPot sets aside 5% of daily sales (K5 per K100) into your tax pot, tracks on-time ZRA payments, and lets you share a 1-time code with lenders.',
    invalidChoice: 'Invalid menu choice. Please dial again and select 1 to 4.',
    notRegistered: 'Phone not registered in ClearPot sandbox.\nTry 0977 000 000 or 0977 111 222.',
  },
  bem: {
    welcome: 'Mwabuka ku ClearPot',
    setAside: 'Konkola lelo',
    taxStatus: 'Malaiti yanga',
    shareRecord: 'Panga chilolezo cha nchito',
    help: 'Chithandizo',
    salesPrompt: 'Malaiti gha lelo (K)?',
    confirm: 'Thekeza',
    cancel: 'Kansela',
    invalidAmount: 'Malaiti yosatheka.',
    saved: 'Yapangidwa! {amount} yakonkezelapo ku malaiti.',
    runningTotal: 'Malaiti yose: {total}',
    statusLabel: '{label}\nMalaiti: {pot}\n1. Gulitsa mapera',
    withdrawPrompt: 'Kugulitsa {amount} mapera?\nMwezi uno uzindikira "Si kale" ngati mukagulitsa.',
    withdrawn: '{amount} yagulitsidwa.\nMwezi {month} wadzindikira "Si kale" ndipo walogidwa.',
    withdrawalCancelled: 'Kugulitsa kukanselidwa. Malaiti ghanu gakhalapo kale.',
    emptyPot: 'Malaiti ni K0.00. Palibe chomwe kuchulukira.',
    shareCode: 'Pangitsani nambala iyi ya 6 kwa mupangidwe:\n{code}\nInayendera mawa 24 (chilolezo chimodzi).',
    helpText: 'ClearPot ikonkeza 5% ya malaiti gha lero (K5 pa K100) ku malaiti ghanu, ikulola malipiro a ZRA, ndikupatsani chilolezo chimodzi kwa amapangidwe.',
    invalidChoice: 'Chokhitidwa chosatheka. Yesaninso ndi kuchita 1 kuchokera 4.',
    notRegistered: 'Nambala ya foni haikupangidwe mu ClearPot sandbox.\nYesani 0977 000 000 kapena 0977 111 222.',
  },
  nya: {
    welcome: 'Mwauka ku ClearPot',
    setAside: 'Konzekera lero',
    taxStatus: 'Malipiro anga',
    shareRecord: 'Patsa chilolezo',
    help: 'Chithandizo',
    salesPrompt: 'Malipiro a lero (K)?',
    confirm: 'Imikira',
    cancel: 'Kansala',
    invalidAmount: 'Malipiro osatheka.',
    saved: 'Yapangidwa! {amount} yakonkezelapo ku malipiro.',
    runningTotal: 'Malipiro onse: {total}',
    statusLabel: '{label}\nMalipiro: {pot}\n1. Gulitsa ndalama',
    withdrawPrompt: 'Kugulitsa {amount} ndalama?\nMwezi uno uzindikira "Si bwino" ngati mukagulitsa.',
    withdrawn: '{amount} yagulitsidwa.\nMwezi {month} wadzindikira "Si bwino" ndipo walogidwa.',
    withdrawalCancelled: 'Kugulitsa kukanselidwa. Malipiro anu akhalapo bwino.',
    emptyPot: 'Malipiro ndi K0.00. Palibe chomwe kuchulukira.',
    shareCode: 'Patsani mtengo wa 6 ndi 6 kwa mupangidwe:\n{code}\nUyenera masiku 24 (chilolezo chimodzi).',
    helpText: 'ClearPot ikonkeza 5% ya malipiro a lero (K5 pa K100) ku malipiro anu, ikulola malipiro a ZRA, ndikupatsani chilolezo chimodzi kwa amapangidwe.',
    invalidChoice: 'Chokhitidwa chosatheka. Yesaninso ndi kuchita 1 kuchokera 4.',
    notRegistered: 'Nambala ya foni sizikupangidwa mu ClearPot sandbox.\nYesani 0977 000 000 kapena 0977 111 222.',
  },
};

function t(lang, key, params = {}) {
  const dict = translations[lang] || translations.en;
  let str = dict[key] || translations.en[key] || key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return str;
}

// ---------------------------------------------------------------------------
// Date Helpers
// ---------------------------------------------------------------------------
function getMonthString(offsetMonths = 0) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offsetMonths);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getDateString(daysAgo = 0) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return d.toISOString().slice(0, 10);
}

function getTimestampString(daysAgo = 0, hour = 10) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  d.setUTCHours(hour, 15, 0, 0);
  return d.toISOString();
}

function formatK(amount) {
  return `K${Number(amount || 0).toFixed(2)}`;
}

// ---------------------------------------------------------------------------
// Phone Normalization
// ---------------------------------------------------------------------------
function normalizeDigits(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('260') && digits.length === 12) {
    digits = '0' + digits.slice(3);
  }
  return digits;
}

function findTraderByPhone(phone) {
  const digits = normalizeDigits(phone);
  if (!digits) return null;
  return db
    .prepare("SELECT * FROM traders WHERE REPLACE(phone, ' ', '') = ?")
    .get(digits);
}

function maskPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length >= 7) {
    return `${d.slice(0, 4)} ••• ${d.slice(-3)}`;
  }
  return '0977 ••• 000';
}

// ---------------------------------------------------------------------------
// Customer Feed (for Zamtel live demo)
// ---------------------------------------------------------------------------
const customerFeed = [];

function resetCustomerFeed() {
  customerFeed.length = 0;
  const defaults = [
    { suffix: '412', phone: '0977 000 000', name: 'Mutinta Banda', amount: 100, minsAgo: 12 },
    { suffix: '889', phone: '0977 200 102', name: 'Lombe Tembo', amount: 240, minsAgo: 38 },
    { suffix: '204', phone: '0977 200 104', name: 'Kabwe Mulenga', amount: 160, minsAgo: 95 },
  ];
  defaults.forEach((d, idx) => {
    customerFeed.push({
      id: idx + 1,
      maskedCustomer: `Customer ····${d.suffix}`,
      traderName: d.name,
      maskedWallet: maskPhone(d.phone),
      amount: d.amount,
      taxSaved: +(d.amount * 0.05).toFixed(2),
      timestamp: new Date(Date.now() - d.minsAgo * 60000).toISOString(),
    });
  });
}

resetCustomerFeed();

// ---------------------------------------------------------------------------
// SSE Real-Time Broadcaster
// ---------------------------------------------------------------------------
const sseClients = new Set();

function broadcastUpdate(reason, meta = {}) {
  const payload = `data: ${JSON.stringify({ type: 'refresh', reason, ...meta, ts: new Date().toISOString() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({ type: 'connected', ts: new Date().toISOString() })}\n\n`);
  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

// ---------------------------------------------------------------------------
// Domain Helpers
// ---------------------------------------------------------------------------
function getTraderSummary(traderId) {
  const trader = db.prepare('SELECT * FROM traders WHERE id = ?').get(traderId);
  if (!trader) return null;

  const setasides = db
    .prepare('SELECT * FROM setasides WHERE trader_id = ? ORDER BY date DESC, id DESC')
    .all(traderId);

  const payments = db
    .prepare('SELECT * FROM payments WHERE trader_id = ? ORDER BY month DESC, id DESC')
    .all(traderId);

  const withdrawals = db
    .prepare('SELECT * FROM withdrawals WHERE trader_id = ? ORDER BY date DESC, id DESC')
    .all(traderId);

  const viewLog = db
    .prepare('SELECT * FROM view_log WHERE trader_id = ? ORDER BY timestamp DESC, id DESC')
    .all(traderId);

  const totalSetAside = setasides.reduce((sum, s) => sum + Number(s.setaside_amount), 0);
  const totalSales = setasides.reduce((sum, s) => sum + Number(s.sales_amount), 0);
  const totalWithdrawn = withdrawals.reduce((sum, w) => sum + Number(w.amount), 0);
  const potBalance = Math.max(0, +(totalSetAside - totalWithdrawn).toFixed(2));

  const totalPayments = payments.length;
  const onTimeCount = payments.filter((p) => p.paid_on_time === 1).length;
  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  let consecutiveOnTimeMonths = 0;
  for (const p of payments) {
    if (p.paid_on_time === 1) {
      consecutiveOnTimeMonths += 1;
    } else {
      break;
    }
  }

  const hasFlaggedWithdrawal = withdrawals.length > 0;
  const currentMonth = getMonthString(0);
  const currentMonthFlagged = withdrawals.some((w) => w.flagged_month === currentMonth);

  const condConsecutive = consecutiveOnTimeMonths >= 3;
  const condNoWithdrawal = !hasFlaggedWithdrawal;
  const loanApproved = condConsecutive && condNoWithdrawal;

  let statusLabel = '';
  let statusTone = 'ok';
  if (hasFlaggedWithdrawal || currentMonthFlagged) {
    statusTone = 'flagged';
    statusLabel = `Not on track: Early withdrawal flagged (${withdrawals[0].flagged_month}). ${onTimeCount} of ${totalPayments} prior months paid on time.`;
  } else if (condConsecutive) {
    statusTone = 'ok';
    statusLabel = `On track: ${onTimeCount} of ${totalPayments} months paid on time. TCC-eligible once returns are filed.`;
  } else {
    statusTone = 'building';
    statusLabel = `Not on track for TCC yet: ${consecutiveOnTimeMonths} of 3 consecutive months paid on time.`;
  }

  return {
    trader,
    potBalance,
    totalSales: +totalSales.toFixed(2),
    totalSetAside: +totalSetAside.toFixed(2),
    totalWithdrawn: +totalWithdrawn.toFixed(2),
    totalPaid: +totalPaid.toFixed(2),
    totalPayments,
    onTimeCount,
    consecutiveOnTimeMonths,
    hasFlaggedWithdrawal,
    statusLabel,
    statusTone,
    loanDecision: {
      approved: loanApproved,
      maxAmount: loanApproved ? 2000 : 0,
      conditions: [
        {
          label: '3+ consecutive verified on-time months',
          passed: condConsecutive,
          detail: `${consecutiveOnTimeMonths} consecutive month(s) on time`,
        },
        {
          label: 'No flagged early withdrawal',
          passed: condNoWithdrawal,
          detail: hasFlaggedWithdrawal
            ? `${withdrawals.length} flagged withdrawal(s) (${withdrawals[0].flagged_month})`
            : '0 flagged withdrawals',
        },
      ],
    },
    setasides,
    payments,
    withdrawals,
    viewLog,
  };
}

function generateUniqueShareCode(traderId) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const checkStmt = db.prepare('SELECT 1 FROM share_codes WHERE code = ?');
  const insertStmt = db.prepare(
    'INSERT INTO share_codes (code, trader_id, expires_at, used) VALUES (?, ?, ?, 0)'
  );

  for (let i = 0; i < 20; i++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!checkStmt.get(code)) {
      insertStmt.run(code, traderId, expiresAt);
      return { code, expiresAt };
    }
  }
  throw new Error('Could not generate unique share code');
}

// ---------------------------------------------------------------------------
// AI-Powered Credit Scoring
// ---------------------------------------------------------------------------
function calculateCreditScore(summary) {
  let score = 300; // Base score

  // Payment history (35% weight)
  if (summary.totalPayments > 0) {
    const onTimeRate = summary.onTimeCount / summary.totalPayments;
    score += Math.round(onTimeRate * 175); // Up to 175 points
  }

  // Consecutive on-time months (20% weight)
  if (summary.consecutiveOnTimeMonths >= 3) {
    score += 100;
  } else {
    score += summary.consecutiveOnTimeMonths * 30;
  }

  // Tax pot discipline - regular set-asides (15% weight)
  const monthlySetasides = new Map();
  for (const s of summary.setasides) {
    const month = s.date.slice(0, 7);
    monthlySetasides.set(month, (monthlySetasides.get(month) || 0) + 1);
  }
  const regularMonths = Array.from(monthlySetasides.values()).filter(c => c >= 3).length;
  score += Math.min(regularMonths * 25, 75);

  // Pot balance relative to sales (15% weight)
  if (summary.totalSales > 0) {
    const potRatio = summary.potBalance / summary.totalSales;
    score += Math.min(Math.round(potRatio * 300), 75);
  }

  // No early withdrawals (10% weight)
  if (!summary.hasFlaggedWithdrawal) {
    score += 50;
  } else {
    score -= summary.withdrawals.length * 25;
  }

  // Market/Sector stability (5% weight)
  const establishedMarkets = ['Soweto Market', 'City Market', 'Kamwala Market'];
  if (establishedMarkets.includes(summary.trader.market)) {
    score += 25;
  }

  // Clamp score
  score = Math.max(300, Math.min(850, score));

  // Risk tier
  let tier, tierLabel, interestRate;
  if (score >= 750) {
    tier = 'A'; tierLabel = 'Excellent'; interestRate = '12-15%';
  } else if (score >= 700) {
    tier = 'B'; tierLabel = 'Good'; interestRate = '16-19%';
  } else if (score >= 650) {
    tier = 'C'; tierLabel = 'Fair'; interestRate = '20-24%';
  } else if (score >= 600) {
    tier = 'D'; tierLabel = 'Poor'; interestRate = '25-29%';
  } else {
    tier = 'E'; tierLabel = 'High Risk'; interestRate = '30%+';
  }

  return {
    score,
    tier,
    tierLabel,
    interestRate,
    factors: {
      paymentHistory: summary.totalPayments > 0 ? Math.round((summary.onTimeCount / summary.totalPayments) * 100) : 0,
      consecutiveMonths: summary.consecutiveOnTimeMonths,
      regularSavings: regularMonths,
      potDiscipline: summary.totalSales > 0 ? Math.round((summary.potBalance / summary.totalSales) * 100) : 0,
      noEarlyWithdrawal: !summary.hasFlaggedWithdrawal,
    },
  };
}

// ---------------------------------------------------------------------------
// 1) USSD Sandbox Endpoint (Africa's Talking format) with Language Support
// ---------------------------------------------------------------------------
app.post('/ussd', (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  const { phoneNumber = '', text = '', lang: requestLang } = req.body || {};

  const trader = findTraderByPhone(phoneNumber);
  if (!trader) {
    return res.send(t('en', 'notRegistered'));
  }

  const cleanText = String(text || '').trim();
  const parts = cleanText === '' ? [] : cleanText.split('*');

  // Language selection: use request lang if provided, otherwise trader's preferred
  const lang = requestLang || trader.preferred_lang || 'en';

  // Language selection at root if not registered
  if (parts.length === 0) {
    return res.send(
      `CON ${t(lang, 'welcome')} (${trader.name})\n1. ${t(lang, 'setAside')}\n2. ${t(lang, 'taxStatus')}\n3. ${t(lang, 'shareRecord')}\n4. ${t(lang, 'help')}`
    );
  }

  const choice = parts[0];

  // Option 1: Set aside today
  if (choice === '1') {
    if (parts.length === 1) {
      return res.send(`CON ${t(lang, 'salesPrompt')}`);
    }

    const salesAmount = Number(parts[1]);
    if (!Number.isFinite(salesAmount) || salesAmount <= 0 || salesAmount > 1000000) {
      return res.send(`END ${t(lang, 'invalidAmount')}`);
    }

    const setasideAmount = +(salesAmount * 0.05).toFixed(2);

    if (parts.length === 2) {
      return res.send(
        `CON ${t(lang, 'salesPrompt').replace('?', '')}: ${formatK(salesAmount)}\n5% tax set aside (K5 per K100): ${formatK(setasideAmount)}\n1. ${t(lang, 'confirm')}\n2. ${t(lang, 'cancel')}`
      );
    }

    if (parts[2] === '1') {
      db.prepare(
        'INSERT INTO setasides (trader_id, sales_amount, setaside_amount, date) VALUES (?, ?, ?, ?)'
      ).run(trader.id, salesAmount, setasideAmount, getDateString(0));

      const summary = getTraderSummary(trader.id);
      broadcastUpdate('ussd_setaside', { traderId: trader.id });

      return res.send(
        `END ${t(lang, 'saved', { amount: formatK(setasideAmount) })}\n${t(lang, 'runningTotal', { total: formatK(summary.potBalance) })}\n(Simulated Zamtel Money transfer)`
      );
    }

    return res.send(`END ${t(lang, 'cancel')}. No money moved.`);
  }

  // Option 2: My tax status (+ Withdraw early sub-menu)
  if (choice === '2') {
    const summary = getTraderSummary(trader.id);

    if (parts.length === 1) {
      return res.send(
        `CON ${t(lang, 'statusLabel', { label: summary.statusLabel, pot: formatK(summary.potBalance) })}`
      );
    }

    if (parts[1] === '1') {
      if (summary.potBalance <= 0) {
        return res.send(`END ${t(lang, 'emptyPot')}`);
      }

      if (parts.length === 2) {
        return res.send(
          `CON ${t(lang, 'withdrawPrompt', { amount: formatK(summary.potBalance) })}`
        );
      }

      if (parts[2] === '1') {
        const currentMonth = getMonthString(0);
        db.prepare(
          'INSERT INTO withdrawals (trader_id, amount, date, flagged_month) VALUES (?, ?, ?, ?)'
        ).run(trader.id, summary.potBalance, getDateString(0), currentMonth);

        broadcastUpdate('ussd_withdrawal');
        return res.send(
          `END ${t(lang, 'withdrawn', { amount: formatK(summary.potBalance), month: currentMonth })}`
        );
      }

      return res.send(`END ${t(lang, 'withdrawalCancelled')}`);
    }

    return res.send(`END ${t(lang, 'invalidChoice')}`);
  }

  // Option 3: Share my record
  if (choice === '3') {
    const { code } = generateUniqueShareCode(trader.id);
    broadcastUpdate('ussd_share_code');
    return res.send(
      `END ${t(lang, 'shareCode', { code })}`
    );
  }

  // Option 4: Help
  if (choice === '4') {
    return res.send(`END ${t(lang, 'helpText')}`);
  }

  return res.send(`END ${t(lang, 'invalidChoice')}`);
});

// ---------------------------------------------------------------------------
// API Routes for Web Frontends
// ---------------------------------------------------------------------------
app.get('/api/traders', (_req, res) => {
  const rows = db
    .prepare('SELECT id, phone, name, market, sector, preferred_lang FROM traders ORDER BY id ASC')
    .all();
  res.json({ traders: rows });
});

app.get('/api/trader/:phone', (req, res) => {
  const trader = findTraderByPhone(req.params.phone);
  if (!trader) {
    return res.status(404).json({ error: 'Trader not found' });
  }
  const summary = getTraderSummary(trader.id);
  if (!summary) {
    return res.status(404).json({ error: 'Trader summary not found' });
  }
  // Add credit score
  summary.creditScore = calculateCreditScore(summary);
  res.json(summary);
});

// Enhanced Lender Verification with Credit Score
app.post('/api/lender/verify', (req, res) => {
  const code = String(req.body?.code || '').trim();
  const viewer = String(req.body?.viewer || 'Zanaco Microfinance').trim() || 'Zanaco Microfinance';

  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter a valid 6-digit numeric share code.' });
  }

  const share = db.prepare('SELECT * FROM share_codes WHERE code = ?').get(code);
  if (!share) {
    return res.status(404).json({
      error: 'Code not found. Check the 6-digit code generated by the trader.',
    });
  }

  if (share.used === 1) {
    return res.status(400).json({
      error: 'Code already used. Single-use codes expire after one lender view. Ask the trader to dial option 3 for a new code.',
    });
  }

  if (new Date(share.expires_at).getTime() < Date.now()) {
    return res.status(400).json({
      error: 'Code expired. Share codes are valid for 24 hours. Ask the trader to generate a new code.',
    });
  }

  const nowIso = new Date().toISOString();
  const consumeTx = db.transaction(() => {
    const updated = db
      .prepare('UPDATE share_codes SET used = 1 WHERE code = ? AND used = 0')
      .run(code);
    if (updated.changes === 0) {
      throw new Error('ALREADY_USED');
    }
    db.prepare(
      'INSERT INTO view_log (trader_id, viewer, code, timestamp) VALUES (?, ?, ?, ?)'
    ).run(share.trader_id, viewer.slice(0, 80), code, nowIso);
  });

  try {
    consumeTx();
  } catch {
    return res.status(400).json({ error: 'Code already used.' });
  }

  const summary = getTraderSummary(share.trader_id);
  const creditScore = calculateCreditScore(summary);
  broadcastUpdate('lender_view');

  res.json({
    viewedAt: nowIso,
    viewer,
    code,
    trader: {
      name: summary.trader.name,
      phone: summary.trader.phone,
      tpin: summary.trader.tpin,
      market: summary.trader.market,
      sector: summary.trader.sector,
    },
    verified: {
      payments: summary.payments,
      totalPaid: summary.totalPaid,
      onTimeCount: summary.onTimeCount,
      totalPayments: summary.totalPayments,
      consecutiveOnTimeMonths: summary.consecutiveOnTimeMonths,
    },
    selfReported: {
      setasides: summary.setasides,
      totalSales: summary.totalSales,
      totalSetAside: summary.totalSetAside,
      potBalance: summary.potBalance,
    },
    withdrawals: summary.withdrawals,
    decision: summary.loanDecision,
    creditScore,
  });
});

// ---------------------------------------------------------------------------
// Enhanced ZRA Dashboard with Analytics
// ---------------------------------------------------------------------------
function getShortMonthLabel(yyyyMm) {
  const parts = String(yyyyMm || '').split('-');
  if (parts.length !== 2) return yyyyMm;
  const idx = Number(parts[1]) - 1;
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return names[idx] || yyyyMm;
}

function classifyTaxStatus(pList) {
  const totalPayments = pList.length;
  const onTimeCount = pList.filter((p) => p.paid_on_time === 1).length;
  const lateCount = pList.filter((p) => p.paid_on_time === 0).length;

  if (totalPayments === 0) {
    return { status: 'Not paid', statusTone: 'unpaid' };
  }
  if (pList[0].paid_on_time === 0 || lateCount >= 2) {
    return { status: 'Late', statusTone: 'late' };
  }
  if (onTimeCount >= 3 && lateCount === 0) {
    return { status: 'On time', statusTone: 'ontime' };
  }
  return { status: 'Partial', statusTone: 'partial' };
}

app.get('/api/zra/dashboard', (_req, res) => {
  const totalTraders = db.prepare('SELECT COUNT(*) AS c FROM traders').get().c;
  const cutoff30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const newRegistrations = db
    .prepare('SELECT COUNT(*) AS c FROM traders WHERE created_at >= ?')
    .get(cutoff30).c;

  const paymentAgg = db
    .prepare(`
      SELECT
        SUM(CASE WHEN paid_on_time = 1 THEN 1 ELSE 0 END) AS on_time,
        SUM(CASE WHEN paid_on_time = 0 THEN 1 ELSE 0 END) AS late,
        SUM(amount) AS total_remitted
      FROM payments
    `)
    .get();

  const onTimePayments = paymentAgg.on_time || 0;
  const latePayments = paymentAgg.late || 0;
  const totalPaymentRows = onTimePayments + latePayments;
  const onTimeRate = totalPaymentRows > 0 ? Math.round((onTimePayments / totalPaymentRows) * 100) : 0;

  const byMarket = db
    .prepare(`
      SELECT
        t.market AS label,
        COUNT(DISTINCT t.id) AS trader_count,
        COUNT(p.id) AS payment_count,
        SUM(CASE WHEN p.paid_on_time = 1 THEN 1 ELSE 0 END) AS on_time_count,
        COALESCE(SUM(p.amount), 0) AS remitted_amount
      FROM traders t
      LEFT JOIN payments p ON p.trader_id = t.id
      GROUP BY t.market
      ORDER BY trader_count DESC, label ASC
    `)
    .all()
    .map((r) => ({
      label: r.label,
      traderCount: r.trader_count,
      paymentCount: r.payment_count,
      onTimeCount: r.on_time_count || 0,
      onTimeRate: r.payment_count > 0 ? Math.round(((r.on_time_count || 0) / r.payment_count) * 100) : 0,
      remittedAmount: +Number(r.remitted_amount || 0).toFixed(2),
    }));

  const bySector = db
    .prepare(`
      SELECT
        t.sector AS label,
        COUNT(DISTINCT t.id) AS trader_count,
        COUNT(p.id) AS payment_count,
        SUM(CASE WHEN p.paid_on_time = 1 THEN 1 ELSE 0 END) AS on_time_count,
        COALESCE(SUM(p.amount), 0) AS remitted_amount
      FROM traders t
      LEFT JOIN payments p ON p.trader_id = t.id
      GROUP BY t.sector
      ORDER BY trader_count DESC, label ASC
    `)
    .all()
    .map((r) => ({
      label: r.label,
      traderCount: r.trader_count,
      paymentCount: r.payment_count,
      onTimeCount: r.on_time_count || 0,
      onTimeRate: r.payment_count > 0 ? Math.round(((r.on_time_count || 0) / r.payment_count) * 100) : 0,
      remittedAmount: +Number(r.remitted_amount || 0).toFixed(2),
    }));

  const traderRows = db
    .prepare('SELECT id, name, tpin, market, sector, preferred_lang FROM traders ORDER BY id ASC')
    .all();

  const allPayments = db
    .prepare('SELECT trader_id, month, amount, zra_ref, paid_on_time, simulated FROM payments ORDER BY month DESC, id DESC')
    .all();

  const payByTrader = new Map();
  for (const p of allPayments) {
    if (!payByTrader.has(p.trader_id)) payByTrader.set(p.trader_id, []);
    payByTrader.get(p.trader_id).push({
      month: p.month,
      amount: +Number(p.amount).toFixed(2),
      zra_ref: p.zra_ref,
      paid_on_time: p.paid_on_time,
      simulated: p.simulated,
    });
  }

  const recentMonths = [getMonthString(-3), getMonthString(-2), getMonthString(-1)];

  const taxpayers = traderRows.map((t) => {
    const pList = payByTrader.get(t.id) || [];
    const totalPaid = +pList.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2);
    const onTimeCount = pList.filter((p) => p.paid_on_time === 1).length;
    const { status, statusTone } = classifyTaxStatus(pList);

    const byMonth = new Map(pList.map((p) => [p.month, p]));
    const last3Months = recentMonths.map((m) => {
      const p = byMonth.get(m);
      if (!p) {
        return { month: m, label: getShortMonthLabel(m), state: 'missing', amount: 0 };
      }
      return {
        month: m,
        label: getShortMonthLabel(m),
        state: p.paid_on_time === 1 ? 'on_time' : 'late',
        amount: p.amount,
      };
    });

    const avgMonthly = pList.length > 0 ? totalPaid / pList.length : 200;
    const missedOrLate = Math.max(0, 3 - onTimeCount);
    const amountOwed = status === 'On time' ? 0 : +(missedOrLate * avgMonthly).toFixed(2);

    // Calculate credit score for ZRA view
    const summary = getTraderSummary(t.id);
    const creditScore = summary ? calculateCreditScore(summary) : null;

    return {
      id: t.id,
      name: t.name,
      tpin: t.tpin,
      market: t.market,
      sector: t.sector,
      preferredLang: t.preferred_lang,
      totalPaid,
      onTimeCount,
      totalPayments: pList.length,
      status,
      statusTone,
      amountOwed,
      latestRef: pList[0]?.zra_ref || '—',
      last3Months,
      payments: pList,
      creditScore: creditScore ? { score: creditScore.score, tier: creditScore.tier, tierLabel: creditScore.tierLabel } : null,
    };
  });

  const followUpCount = taxpayers.filter((t) => t.status === 'Late' || t.status === 'Not paid').length;

  // Monthly trend
  const monthlyTrend = db
    .prepare(`
      SELECT
        month,
        SUM(CASE WHEN paid_on_time = 1 THEN amount ELSE 0 END) AS on_time_amount,
        SUM(CASE WHEN paid_on_time = 0 THEN amount ELSE 0 END) AS late_amount,
        COUNT(*) AS total_payments
      FROM payments
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `)
    .all()
    .reverse()
    .map(r => ({
      month: r.month,
      label: getShortMonthLabel(r.month),
      onTimeAmount: +Number(r.on_time_amount || 0).toFixed(2),
      lateAmount: +Number(r.late_amount || 0).toFixed(2),
      totalPayments: r.total_payments,
    }));

  res.json({
    kpis: {
      totalTraders,
      newRegistrations,
      onTimePayments,
      latePayments,
      onTimeRate,
      totalRemitted: +Number(paymentAgg.total_remitted || 0).toFixed(2),
      followUpCount,
    },
    byMarket,
    bySector,
    monthlyTrend,
    taxpayers,
  });
});

app.get('/api/zra/verify', (req, res) => {
  const q = String(req.query.tpin || req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Enter a TPIN, taxpayer name, or ZRA reference.' });
  }

  const likeTerm = `%${q}%`;
  let trader = db
    .prepare(
      'SELECT id, name, tpin, market, sector FROM traders WHERE tpin = ? OR LOWER(name) LIKE LOWER(?) LIMIT 1'
    )
    .get(q, likeTerm);

  if (!trader) {
    const payMatch = db
      .prepare('SELECT trader_id FROM payments WHERE UPPER(zra_ref) = UPPER(?) LIMIT 1')
      .get(q);
    if (payMatch) {
      trader = db
        .prepare('SELECT id, name, tpin, market, sector FROM traders WHERE id = ?')
        .get(payMatch.trader_id);
    }
  }

  if (!trader) {
    return res.status(404).json({ error: 'No ZRA taxpayer or payment reference matched "' + q + '".' });
  }

  const payments = db
    .prepare('SELECT month, amount, zra_ref, paid_on_time, simulated FROM payments WHERE trader_id = ? ORDER BY month DESC, id DESC')
    .all(trader.id)
    .map((p) => ({
      month: p.month,
      amount: +Number(p.amount).toFixed(2),
      zra_ref: p.zra_ref,
      paid_on_time: p.paid_on_time,
      simulated: p.simulated,
    }));

  const totalPaid = +payments.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2);
  const onTimeCount = payments.filter((p) => p.paid_on_time === 1).length;
  const { status, statusTone } = classifyTaxStatus(payments);

  const summary = getTraderSummary(trader.id);
  const creditScore = summary ? calculateCreditScore(summary) : null;

  res.json({
    verifiedAt: new Date().toISOString(),
    taxpayer: {
      name: trader.name,
      tpin: trader.tpin,
      market: trader.market,
      sector: trader.sector,
    },
    totalPaid,
    onTimeCount,
    totalPayments: payments.length,
    status,
    statusTone,
    payments,
    creditScore,
  });
});

// ---------------------------------------------------------------------------
// Zamtel Dashboard with Enhanced Analytics
// ---------------------------------------------------------------------------
app.get('/api/zamtel/dashboard', (_req, res) => {
  const cutoff7 = getDateString(6);
  const cutoff30 = new Date(Date.now() - 30 * 86400000).toISOString();

  const activeWallets = db
    .prepare('SELECT COUNT(DISTINCT trader_id) AS c FROM setasides')
    .get().c;

  const newWalletsFromClearPot = db
    .prepare('SELECT COUNT(*) AS c FROM traders WHERE created_at >= ?')
    .get(cutoff30).c;

  const weeklySavings = db
    .prepare(`
      SELECT
        COALESCE(SUM(setaside_amount), 0) AS volume,
        COUNT(*) AS tx_count
      FROM setasides
      WHERE date >= ?
    `)
    .get(cutoff7);

  const totalSetasideAll = db
    .prepare('SELECT COALESCE(SUM(setaside_amount), 0) AS v FROM setasides')
    .get().v;
  const totalWithdrawAll = db
    .prepare('SELECT COALESCE(SUM(amount), 0) AS v FROM withdrawals')
    .get().v;

  const dailyRows = db
    .prepare(`
      SELECT date, COALESCE(SUM(setaside_amount), 0) AS volume, COUNT(*) AS tx_count
      FROM setasides
      WHERE date >= ?
      GROUP BY date
    `)
    .all(cutoff7);

  const setMap = new Map(dailyRows.map((r) => [r.date, r]));

  const dailyVolume = [];
  for (let i = 6; i >= 0; i--) {
    const dateStr = getDateString(i);
    const dObj = new Date(dateStr + 'T00:00:00Z');
    const shortLabel = dObj.toLocaleDateString('en-ZM', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const s = setMap.get(dateStr);
    dailyVolume.push({
      date: dateStr,
      label: i === 0 ? 'Today' : shortLabel,
      savingsVolume: +Number(s?.volume || 0).toFixed(2),
      txCount: s?.tx_count || 0,
    });
  }

  const allTraders = db
    .prepare('SELECT id, name, phone, market FROM traders ORDER BY id ASC')
    .all();

  const allSetasides = db
    .prepare('SELECT trader_id, sales_amount, setaside_amount, date FROM setasides ORDER BY date DESC, id DESC')
    .all();

  const allWithdrawals = db
    .prepare('SELECT trader_id, amount, date FROM withdrawals ORDER BY date DESC, id DESC')
    .all();

  const allPayments = db
    .prepare('SELECT trader_id, month, amount, zra_ref FROM payments ORDER BY month DESC, id DESC')
    .all();

  const setMapByTrader = new Map();
  for (const row of allSetasides) {
    if (!setMapByTrader.has(row.trader_id)) setMapByTrader.set(row.trader_id, []);
    setMapByTrader.get(row.trader_id).push(row);
  }

  const wdMapByTrader = new Map();
  for (const row of allWithdrawals) {
    if (!wdMapByTrader.has(row.trader_id)) wdMapByTrader.set(row.trader_id, []);
    wdMapByTrader.get(row.trader_id).push(row);
  }

  const payMapByTrader = new Map();
  for (const row of allPayments) {
    if (!payMapByTrader.has(row.trader_id)) payMapByTrader.set(row.trader_id, []);
    payMapByTrader.get(row.trader_id).push(row);
  }

  const wallets = allTraders.map((t) => {
    const sList = setMapByTrader.get(t.id) || [];
    const wList = wdMapByTrader.get(t.id) || [];
    const pList = payMapByTrader.get(t.id) || [];

    const totalSaved = sList.reduce((sum, r) => sum + Number(r.setaside_amount), 0);
    const totalWithdrawn = wList.reduce((sum, r) => sum + Number(r.amount), 0);
    const holdings = Math.max(0, +(totalSaved - totalWithdrawn).toFixed(2));

    const weeklyRows = sList.filter((r) => r.date >= cutoff7);
    const weeklySavingsVolume = +weeklyRows.reduce((sum, r) => sum + Number(r.setaside_amount), 0).toFixed(2);
    const weeklyTxCount = weeklyRows.length;

    const latestPay = pList[0] || null;
    const latestSet = sList[0] || null;
    const latestWd = wList[0] || null;

    let lastActivityDate = '—';
    let lastActivityLabel = 'No activity';
    if (latestSet && (!latestWd || latestSet.date >= latestWd.date)) {
      lastActivityDate = latestSet.date;
      lastActivityLabel = `${latestSet.date} · +K${Number(latestSet.setaside_amount).toFixed(2)} saved`;
    } else if (latestWd) {
      lastActivityDate = latestWd.date;
      lastActivityLabel = `${latestWd.date} · -K${Number(latestWd.amount).toFixed(2)} released`;
    }

    // Monthly savings trend
    const monthlySavings = new Map();
    for (const s of sList) {
      const month = s.date.slice(0, 7);
      monthlySavings.set(month, (monthlySavings.get(month) || 0) + Number(s.setaside_amount));
    }
    const monthlyTrend = Array.from(monthlySavings.entries())
      .map(([month, amount]) => ({ month, amount: +amount.toFixed(2) }))
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 6);

    return {
      id: t.id,
      name: t.name,
      maskedPhone: maskPhone(t.phone),
      market: t.market,
      holdings,
      weeklySavingsVolume,
      weeklyTxCount,
      monthlyTrend,
      lastRemittance: latestPay
        ? {
            amount: +Number(latestPay.amount).toFixed(2),
            zraRef: latestPay.zra_ref,
            date: latestPay.month,
          }
        : null,
      lastActivityDate,
      lastActivityLabel,
    };
  });

  // Top savers
  const topSavers = [...wallets]
    .sort((a, b) => b.holdings - a.holdings)
    .slice(0, 10)
    .map(w => ({ name: w.name, market: w.market, holdings: w.holdings, maskedPhone: w.maskedPhone }));

  res.json({
    kpis: {
      activeWallets,
      weeklyVolume: +Number(weeklySavings.volume || 0).toFixed(2),
      weeklyTxCount: weeklySavings.tx_count || 0,
      newWalletsFromClearPot,
      totalHoldings: Math.max(0, +(totalSetasideAll - totalWithdrawAll).toFixed(2)),
    },
    dailyVolume,
    wallets,
    topSavers,
    customerFeed: customerFeed.slice(0, 12),
  });
});

app.post('/api/zamtel/simulate-payment', (req, res) => {
  const traderId = Number(req.body?.traderId || 1);
  const amount = Number(req.body?.amount);

  if (!Number.isInteger(traderId) || traderId <= 0) {
    return res.status(400).json({ error: 'Select a valid demo trader wallet.' });
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return res.status(400).json({ error: 'Enter a valid Kwacha payment amount (K1–K100,000).' });
  }

  const trader = db.prepare('SELECT id, name, phone FROM traders WHERE id = ?').get(traderId);
  if (!trader) {
    return res.status(404).json({ error: 'Selected wallet was not found.' });
  }

  const cleanAmount = +amount.toFixed(2);
  const taxSaved = +(cleanAmount * 0.05).toFixed(2);
  const today = getDateString(0);

  db.prepare(
    'INSERT INTO setasides (trader_id, sales_amount, setaside_amount, date) VALUES (?, ?, ?, ?)'
  ).run(trader.id, cleanAmount, taxSaved, today);

  const suffixes = ['412', '731', '508', '926', '314', '657'];
  const suffix = suffixes[customerFeed.length % suffixes.length];

  const entry = {
    id: Date.now(),
    maskedCustomer: `Customer ····${suffix}`,
    traderId: trader.id,
    traderName: trader.name,
    maskedWallet: maskPhone(trader.phone),
    amount: cleanAmount,
    taxSaved,
    timestamp: new Date().toISOString(),
  };

  customerFeed.unshift(entry);
  if (customerFeed.length > 20) customerFeed.length = 20;

  broadcastUpdate('zamtel_customer_payment', { traderId: trader.id });
  res.json({ ok: true, entry });
});

app.get('/api/zamtel/verify', (req, res) => {
  const q = String(req.query.q || req.query.phone || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Enter a phone number or trader name.' });
  }

  let trader = findTraderByPhone(q);
  if (!trader) {
    const likeTerm = `%${q}%`;
    trader = db
      .prepare('SELECT id, name, phone, market FROM traders WHERE LOWER(name) LIKE LOWER(?) LIMIT 1')
      .get(likeTerm);
  }

  if (!trader) {
    return res.status(404).json({ error: 'No Zamtel Money wallet matched "' + q + '".' });
  }

  const sList = db
    .prepare('SELECT sales_amount, setaside_amount, date FROM setasides WHERE trader_id = ? ORDER BY date DESC, id DESC')
    .all(trader.id);
  const pList = db
    .prepare('SELECT month, amount, zra_ref FROM payments WHERE trader_id = ? ORDER BY month DESC, id DESC')
    .all(trader.id);

  const totalSaved = sList.reduce((sum, r) => sum + Number(r.setaside_amount), 0);
  const totalWithdrawn = db
    .prepare('SELECT COALESCE(SUM(amount), 0) AS v FROM withdrawals WHERE trader_id = ?')
    .get(trader.id).v;

  res.json({
    verifiedAt: new Date().toISOString(),
    wallet: {
      name: trader.name,
      maskedPhone: maskPhone(trader.phone),
      market: trader.market,
    },
    holdings: Math.max(0, +(totalSaved - totalWithdrawn).toFixed(2)),
    totalRemitted: +pList.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2),
    remittances: pList,
  });
});

// ---------------------------------------------------------------------------
// NEW: Analytics & Insights API
// ---------------------------------------------------------------------------
app.get('/api/analytics/overview', (_req, res) => {
  const totalTraders = db.prepare('SELECT COUNT(*) AS c FROM traders').get().c;
  const totalSetasides = db.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(setaside_amount), 0) AS total FROM setasides').get();
  const totalPayments = db.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(amount), 0) AS total FROM payments').get();
  const totalWithdrawals = db.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(amount), 0) AS total FROM withdrawals').get();

  // Credit score distribution
  const allTraders = db.prepare('SELECT id FROM traders').all();
  const scoreDistribution = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  for (const t of allTraders) {
    const summary = getTraderSummary(t.id);
    if (summary) {
      const cs = calculateCreditScore(summary);
      scoreDistribution[cs.tier]++;
    }
  }

  // Market share
  const marketShare = db.prepare(`
    SELECT market, COUNT(*) as count
    FROM traders
    GROUP BY market
    ORDER BY count DESC
  `).all();

  // Sector distribution
  const sectorDist = db.prepare(`
    SELECT sector, COUNT(*) as count
    FROM traders
    GROUP BY sector
    ORDER BY count DESC
  `).all();

  // Monthly growth
  const monthlyGrowth = db.prepare(`
    SELECT
      strftime('%Y-%m', created_at) as month,
      COUNT(*) as new_traders
    FROM traders
    WHERE created_at >= date('now', '-12 months')
    GROUP BY month
    ORDER BY month
  `).all();

  res.json({
    summary: {
      totalTraders,
      totalSetasides: totalSetasides.c,
      totalSetasideAmount: +totalSetasides.total.toFixed(2),
      totalPayments: totalPayments.c,
      totalPaymentAmount: +totalPayments.total.toFixed(2),
      totalWithdrawals: totalWithdrawals.c,
      totalWithdrawalAmount: +totalWithdrawals.total.toFixed(2),
    },
    creditScoreDistribution: scoreDistribution,
    marketShare,
    sectorDistribution: sectorDist,
    monthlyGrowth,
  });
});

// ---------------------------------------------------------------------------
// NEW: Webhook Support for Integrations
// ---------------------------------------------------------------------------
app.post('/api/webhooks/register', (req, res) => {
  const { url, events, secret } = req.body;
  if (!url || !events || !Array.isArray(events)) {
    return res.status(400).json({ error: 'url and events array required' });
  }
  // In production, store in database
  res.json({ ok: true, message: 'Webhook registered', webhook: { url, events, secret: secret || 'auto-generated' } });
});

// ---------------------------------------------------------------------------
// NEW: Health Check
// ---------------------------------------------------------------------------
app.get('/health', async (_req, res) => {
  try {
    // Test database connection
    db.prepare('SELECT 1').get();
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: db.usePostgres ? 'postgresql' : 'sqlite',
      uptime: process.uptime(),
    });
  } catch (e) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: e.message,
    });
  }
});

// ---------------------------------------------------------------------------
// NEW: API Documentation Endpoint
// ---------------------------------------------------------------------------
app.get('/api/docs', (_req, res) => {
  res.json({
    name: 'ClearPot API',
    version: '1.0.0',
    description: 'USSD Turnover Tax Pot & Consent Credit Record API',
    baseUrl: `http://localhost:${PORT}`,
    endpoints: {
      ussd: {
        'POST /ussd': "Africa's Talking USSD callback",
      },
      traders: {
        'GET /api/traders': 'List all traders',
        'GET /api/trader/:phone': 'Get trader details with credit score',
      },
      lender: {
        'POST /api/lender/verify': 'Verify share code and get credit report',
      },
      zra: {
        'GET /api/zra/dashboard': 'ZRA compliance dashboard',
        'GET /api/zra/verify': 'Verify taxpayer by TPIN/name/reference',
      },
      zamtel: {
        'GET /api/zamtel/dashboard': 'Zamtel Money wallet dashboard',
        'POST /api/zamtel/simulate-payment': 'Simulate customer payment',
        'GET /api/zamtel/verify': 'Verify wallet by phone/name',
      },
      analytics: {
        'GET /api/analytics/overview': 'Platform analytics overview',
      },
      webhooks: {
        'POST /api/webhooks/register': 'Register webhook for events',
      },
      system: {
        'GET /health': 'Health check',
        'GET /api/docs': 'This documentation',
        'POST /api/reset': 'Reset demo data',
        'GET /api/events': 'Server-Sent Events for real-time updates',
      },
    },
    authentication: 'Demo mode - no authentication required. Production would use API keys.',
    rateLimiting: 'Demo mode - no rate limiting. Production: 100 req/min per IP.',
  });
});

// ---------------------------------------------------------------------------
// Reset Demo Data
// ---------------------------------------------------------------------------
async function seedDatabase() {
  const resetTx = db.transaction(() => {
    if (db.usePostgres) {
      db.exec(`
        TRUNCATE TABLE view_log, share_codes, withdrawals, payments, setasides, traders RESTART IDENTITY CASCADE;
      `);
    } else {
      db.exec(`
        DELETE FROM view_log;
        DELETE FROM share_codes;
        DELETE FROM withdrawals;
        DELETE FROM payments;
        DELETE FROM setasides;
        DELETE FROM traders;
        DELETE FROM sqlite_sequence WHERE name IN ('traders','setasides','payments','withdrawals','view_log');
      `);
    }

    const insertTrader = db.prepare(`
      INSERT INTO traders (phone, name, tpin, market, sector, created_at, preferred_lang)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSetaside = db.prepare(`
      INSERT INTO setasides (trader_id, sales_amount, setaside_amount, date)
      VALUES (?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO payments (trader_id, month, amount, zra_ref, paid_on_time, simulated)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const insertWithdrawal = db.prepare(`
      INSERT INTO withdrawals (trader_id, amount, date, flagged_month)
      VALUES (?, ?, ?, ?)
    `);

    const m3 = getMonthString(-3);
    const m2 = getMonthString(-2);
    const m1 = getMonthString(-1);
    const m0 = getMonthString(0);

    // 1. Primary Demo Trader
    const mutintaId = insertTrader.run(
      '0977 000 000',
      'Mutinta Banda',
      '1004829103',
      'Soweto Market',
      'Fresh Produce',
      getTimestampString(95),
      'en'
    ).lastInsertRowid;

    insertPayment.run(mutintaId, m3, 185, `ZRA-SIM-${m3.replace('-', '')}-4821`, 1);
    insertPayment.run(mutintaId, m2, 210, `ZRA-SIM-${m2.replace('-', '')}-6194`, 1);
    insertPayment.run(mutintaId, m1, 195, `ZRA-SIM-${m1.replace('-', '')}-7730`, 1);
    insertSetaside.run(mutintaId, 300, 15, getDateString(1));

    // 2. Contrast Trader
    const chandaId = insertTrader.run(
      '0977 111 222',
      'Chanda Mwansa',
      '1005938214',
      'Kamwala Market',
      'Tailoring & Apparel',
      getTimestampString(92),
      'bem'
    ).lastInsertRowid;

    insertPayment.run(chandaId, m3, 140, `ZRA-SIM-${m3.replace('-', '')}-3302`, 1);
    insertPayment.run(chandaId, m2, 160, `ZRA-SIM-${m2.replace('-', '')}-4418`, 1);
    insertPayment.run(chandaId, m1, 120, `ZRA-SIM-${m1.replace('-', '')}-5509`, 0);
    insertSetaside.run(chandaId, 900, 45, getDateString(3));
    insertSetaside.run(chandaId, 400, 20, getDateString(1));
    insertWithdrawal.run(chandaId, 45, getDateString(2), m0);

    // 3-18. Additional traders
    const extraTraders = [
      { phone: '0977 200 101', name: 'Bwalya Phiri', tpin: '1006112201', market: 'Soweto Market', sector: 'Dry Goods & Groceries', daysOld: 14, lang: 'en',
        payments: [[m3, 240, 1], [m2, 265, 1], [m1, 250, 1]],
        setasides: [[5, 600], [3, 750], [1, 680]], withdraw: null },
      { phone: '0977 200 102', name: 'Lombe Tembo', tpin: '1006112202', market: 'City Market', sector: 'Mobile Accessories', daysOld: 10, lang: 'nya',
        payments: [[m3, 310, 1], [m2, 290, 1], [m1, 325, 1]],
        setasides: [[6, 900], [4, 820], [2, 950]], withdraw: null },
      { phone: '0977 200 103', name: 'Mwila Zulu', tpin: '1006112203', market: 'City Market', sector: 'Fresh Produce', daysOld: 8, lang: 'en',
        payments: [[m3, 150, 1], [m2, 165, 0], [m1, 170, 1]],
        setasides: [[5, 420], [2, 480]], withdraw: null },
      { phone: '0977 200 104', name: 'Kabwe Mulenga', tpin: '1006112204', market: 'Kamwala Market', sector: 'Hardware & Spares', daysOld: 22, lang: 'bem',
        payments: [[m3, 410, 1], [m2, 390, 1], [m1, 430, 1]],
        setasides: [[6, 1200], [4, 1100], [1, 1300]], withdraw: null },
      { phone: '0977 200 105', name: 'Thandiwe Lungu', tpin: '1006112205', market: 'Chilenje Market', sector: 'Fresh Produce', daysOld: 6, lang: 'en',
        payments: [[m2, 130, 1], [m1, 145, 1]],
        setasides: [[4, 380], [2, 410], [0, 350]], withdraw: null },
      { phone: '0977 200 106', name: 'Musonda Sakala', tpin: '1006112206', market: 'Matero Market', sector: 'Dry Goods & Groceries', daysOld: 5, lang: 'nya',
        payments: [[m3, 175, 0], [m2, 180, 1], [m1, 160, 0]],
        setasides: [[3, 500], [1, 450]], withdraw: [2, 25] },
      { phone: '0977 200 107', name: 'Ngosa Chileshe', tpin: '1006112207', market: 'Chilenje Market', sector: 'Tailoring & Apparel', daysOld: 19, lang: 'en',
        payments: [[m3, 205, 1], [m2, 220, 1], [m1, 215, 1]],
        setasides: [[5, 560], [2, 620]], withdraw: null },
      { phone: '0977 200 108', name: 'Kondwani Mumba', tpin: '1006112208', market: 'Matero Market', sector: 'Mobile Accessories', daysOld: 3, lang: 'bem',
        payments: [[m1, 230, 1]],
        setasides: [[2, 700], [0, 640]], withdraw: null },
      { phone: '0977 200 109', name: 'Charity Mwanza', tpin: '1006112209', market: 'Mtendere Market', sector: 'Poultry & Fish', daysOld: 110, lang: 'en',
        payments: [[m3, 285, 1], [m2, 310, 1], [m1, 295, 1]],
        setasides: [[6, 780], [4, 840], [1, 790]], withdraw: null },
      { phone: '0977 200 110', name: 'Luyando Hachilenge', tpin: '1006112210', market: 'Kabwata Market', sector: 'Secondhand Clothing', daysOld: 88, lang: 'nya',
        payments: [[m3, 340, 1], [m2, 360, 1], [m1, 355, 1]],
        setasides: [[5, 920], [3, 880], [0, 1050]], withdraw: null },
      { phone: '0977 200 111', name: 'Gift Kasonde', tpin: '1006112211', market: 'Soweto Market', sector: 'Poultry & Fish', daysOld: 75, lang: 'en',
        payments: [[m3, 190, 1], [m2, 205, 0], [m1, 185, 1]],
        setasides: [[4, 520], [2, 460]], withdraw: [1, 24] },
      { phone: '0977 200 112', name: 'Chipo Namukolo', tpin: '1006112212', market: 'Kabwata Market', sector: 'Fresh Produce', daysOld: 12, lang: 'bem',
        payments: [[m2, 165, 1], [m1, 180, 1]],
        setasides: [[6, 410], [3, 470], [1, 520]], withdraw: null },
      { phone: '0977 200 113', name: 'Kelvin Simukonda', tpin: '1006112213', market: 'City Market', sector: 'Hardware & Spares', daysOld: 105, lang: 'en',
        payments: [[m3, 450, 1], [m2, 470, 1], [m1, 495, 1]],
        setasides: [[5, 1400], [2, 1250], [0, 1380]], withdraw: null },
      { phone: '0977 200 114', name: 'Memory Kaluba', tpin: '1006112214', market: 'Mtendere Market', sector: 'Secondhand Clothing', daysOld: 64, lang: 'nya',
        payments: [[m3, 210, 1], [m2, 195, 1], [m1, 225, 0]],
        setasides: [[6, 600], [3, 550]], withdraw: null },
      { phone: '0977 200 115', name: 'Daka Banda', tpin: '1006112215', market: 'Kamwala Market', sector: 'Dry Goods & Groceries', daysOld: 115, lang: 'en',
        payments: [[m3, 275, 1], [m2, 290, 1], [m1, 305, 1]],
        setasides: [[4, 720], [1, 810]], withdraw: null },
      { phone: '0977 200 116', name: 'Natasha Sichone', tpin: '1006112216', market: 'Chilenje Market', sector: 'Mobile Accessories', daysOld: 16, lang: 'bem',
        payments: [[m1, 260, 1]],
        setasides: [[5, 680], [3, 710], [0, 740]], withdraw: null },
    ];

    extraTraders.forEach((t, idx) => {
      const tid = insertTrader.run(
        t.phone, t.name, t.tpin, t.market, t.sector, getTimestampString(t.daysOld), t.lang
      ).lastInsertRowid;

      t.payments.forEach(([month, amount, onTime], pIdx) => {
        const ref = `ZRA-SIM-${month.replace('-', '')}-${8100 + idx * 10 + pIdx}`;
        insertPayment.run(tid, month, amount, ref, onTime);
      });

      t.setasides.forEach(([daysAgo, sales]) => {
        insertSetaside.run(tid, sales, +(sales * 0.05).toFixed(2), getDateString(daysAgo));
      });

      if (t.withdraw) {
        const [daysAgo, amt] = t.withdraw;
        insertWithdrawal.run(tid, amt, getDateString(daysAgo), m0);
      }
    });
  });

  await resetTx();
  resetCustomerFeed();
}

app.post('/api/reset', async (_req, res) => {
  await seedDatabase();
  broadcastUpdate('demo_reset');
  res.json({ ok: true, message: 'Demo seed data restored.' });
});

// ---------------------------------------------------------------------------
// Clean Page Routes
// ---------------------------------------------------------------------------
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/phone', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'phone.html'));
});
app.get('/lender', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'lender.html'));
});
app.get('/zra', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'zra.html'));
});
app.get('/zamtel', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'zamtel.html'));
});

// ---------------------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------------------
async function start() {
  await db.init();

  const traderCount = db.prepare('SELECT COUNT(*) AS count FROM traders').get().count;
  if (traderCount === 0) {
    await seedDatabase();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                    ClearPot Server v1.0.0                      ║
║  USSD Turnover Tax Pot & Consent Credit Record                 ║
╠═══════════════════════════════════════════════════════════════╣
║  Server: http://localhost:${PORT}                                  ║
║  Dashboard: http://localhost:${PORT}/                             ║
║  Phone USSD: http://localhost:${PORT}/phone                        ║
║  Lender: http://localhost:${PORT}/lender                          ║
║  ZRA: http://localhost:${PORT}/zra                                ║
║  Zamtel: http://localhost:${PORT}/zamtel                          ║
║  API Docs: http://localhost:${PORT}/api/docs                      ║
║  Health: http://localhost:${PORT}/health                          ║
╠═══════════════════════════════════════════════════════════════╣
║  Database: ${db.usePostgres ? 'PostgreSQL' : 'SQLite (cholatax.db)'}                            ║
║  Features: Multi-lang (EN/BEM/NYA), AI Credit Scoring,          ║
║            Webhooks, Analytics, Real-time SSE                    ║
╚═══════════════════════════════════════════════════════════════╝
    `);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await db.close();
  process.exit(0);
});