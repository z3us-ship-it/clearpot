import db from '../src/db/database.js';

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

async function seedDatabase() {
  console.log('Seeding database...');
  await db.init();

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
      INSERT INTO traders (phone, name, tpin, market, sector, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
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

    // 1. Primary Demo Trader (On Track, 3 consecutive on-time months, tomato seller at Soweto Market)
    const mutintaId = insertTrader.run(
      '0977 000 000',
      'Mutinta Banda',
      '1004829103',
      'Soweto Market',
      'Fresh Produce',
      getTimestampString(95)
    ).lastInsertRowid;

    insertPayment.run(mutintaId, m3, 185, `ZRA-SIM-${m3.replace('-', '')}-4821`, 1);
    insertPayment.run(mutintaId, m2, 210, `ZRA-SIM-${m2.replace('-', '')}-6194`, 1);
    insertPayment.run(mutintaId, m1, 195, `ZRA-SIM-${m1.replace('-', '')}-7730`, 1);
    insertSetaside.run(mutintaId, 300, 15, getDateString(1));

    // 2. Contrast Trader (Fails loan rule: 1 flagged early withdrawal + 1 late payment)
    const chandaId = insertTrader.run(
      '0977 111 222',
      'Chanda Mwansa',
      '1005938214',
      'Kamwala Market',
      'Tailoring & Apparel',
      getTimestampString(92)
    ).lastInsertRowid;

    insertPayment.run(chandaId, m3, 140, `ZRA-SIM-${m3.replace('-', '')}-3302`, 1);
    insertPayment.run(chandaId, m2, 160, `ZRA-SIM-${m2.replace('-', '')}-4418`, 1);
    insertPayment.run(chandaId, m1, 120, `ZRA-SIM-${m1.replace('-', '')}-5509`, 0);
    insertSetaside.run(chandaId, 900, 45, getDateString(3));
    insertSetaside.run(chandaId, 400, 20, getDateString(1));
    insertWithdrawal.run(chandaId, 45, getDateString(2), m0);

    // 3-10. Additional aggregate traders across Lusaka markets & sectors
    const extraTraders = [
      {
        phone: '0977 200 101',
        name: 'Bwalya Phiri',
        tpin: '1006112201',
        market: 'Soweto Market',
        sector: 'Dry Goods & Groceries',
        daysOld: 14,
        payments: [
          [m3, 240, 1],
          [m2, 265, 1],
          [m1, 250, 1],
        ],
        setasides: [
          [5, 600],
          [3, 750],
          [1, 680],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 102',
        name: 'Lombe Tembo',
        tpin: '1006112202',
        market: 'City Market',
        sector: 'Mobile Accessories',
        daysOld: 10,
        payments: [
          [m3, 310, 1],
          [m2, 290, 1],
          [m1, 325, 1],
        ],
        setasides: [
          [6, 900],
          [4, 820],
          [2, 950],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 103',
        name: 'Mwila Zulu',
        tpin: '1006112203',
        market: 'City Market',
        sector: 'Fresh Produce',
        daysOld: 8,
        payments: [
          [m3, 150, 1],
          [m2, 165, 0],
          [m1, 170, 1],
        ],
        setasides: [
          [5, 420],
          [2, 480],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 104',
        name: 'Kabwe Mulenga',
        tpin: '1006112204',
        market: 'Kamwala Market',
        sector: 'Hardware & Spares',
        daysOld: 22,
        payments: [
          [m3, 410, 1],
          [m2, 390, 1],
          [m1, 430, 1],
        ],
        setasides: [
          [6, 1200],
          [4, 1100],
          [1, 1300],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 105',
        name: 'Thandiwe Lungu',
        tpin: '1006112205',
        market: 'Chilenje Market',
        sector: 'Fresh Produce',
        daysOld: 6,
        payments: [
          [m2, 130, 1],
          [m1, 145, 1],
        ],
        setasides: [
          [4, 380],
          [2, 410],
          [0, 350],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 106',
        name: 'Musonda Sakala',
        tpin: '1006112206',
        market: 'Matero Market',
        sector: 'Dry Goods & Groceries',
        daysOld: 5,
        payments: [
          [m3, 175, 0],
          [m2, 180, 1],
          [m1, 160, 0],
        ],
        setasides: [
          [3, 500],
          [1, 450],
        ],
        withdraw: [2, 25],
      },
      {
        phone: '0977 200 107',
        name: 'Ngosa Chileshe',
        tpin: '1006112207',
        market: 'Chilenje Market',
        sector: 'Tailoring & Apparel',
        daysOld: 19,
        payments: [
          [m3, 205, 1],
          [m2, 220, 1],
          [m1, 215, 1],
        ],
        setasides: [
          [5, 560],
          [2, 620],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 108',
        name: 'Kondwani Mumba',
        tpin: '1006112208',
        market: 'Matero Market',
        sector: 'Mobile Accessories',
        daysOld: 3,
        payments: [
          [m1, 230, 1],
        ],
        setasides: [
          [2, 700],
          [0, 640],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 109',
        name: 'Charity Mwanza',
        tpin: '1006112209',
        market: 'Mtendere Market',
        sector: 'Poultry & Fish',
        daysOld: 110,
        payments: [
          [m3, 285, 1],
          [m2, 310, 1],
          [m1, 295, 1],
        ],
        setasides: [
          [6, 780],
          [4, 840],
          [1, 790],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 110',
        name: 'Luyando Hachilenge',
        tpin: '1006112210',
        market: 'Kabwata Market',
        sector: 'Secondhand Clothing',
        daysOld: 88,
        payments: [
          [m3, 340, 1],
          [m2, 360, 1],
          [m1, 355, 1],
        ],
        setasides: [
          [5, 920],
          [3, 880],
          [0, 1050],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 111',
        name: 'Gift Kasonde',
        tpin: '1006112211',
        market: 'Soweto Market',
        sector: 'Poultry & Fish',
        daysOld: 75,
        payments: [
          [m3, 190, 1],
          [m2, 205, 0],
          [m1, 185, 1],
        ],
        setasides: [
          [4, 520],
          [2, 460],
        ],
        withdraw: [1, 24],
      },
      {
        phone: '0977 200 112',
        name: 'Chipo Namukolo',
        tpin: '1006112212',
        market: 'Kabwata Market',
        sector: 'Fresh Produce',
        daysOld: 12,
        payments: [
          [m2, 165, 1],
          [m1, 180, 1],
        ],
        setasides: [
          [6, 410],
          [3, 470],
          [1, 520],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 113',
        name: 'Kelvin Simukonda',
        tpin: '1006112213',
        market: 'City Market',
        sector: 'Hardware & Spares',
        daysOld: 105,
        payments: [
          [m3, 450, 1],
          [m2, 470, 1],
          [m1, 495, 1],
        ],
        setasides: [
          [5, 1400],
          [2, 1250],
          [0, 1380],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 114',
        name: 'Memory Kaluba',
        tpin: '1006112214',
        market: 'Mtendere Market',
        sector: 'Secondhand Clothing',
        daysOld: 64,
        payments: [
          [m3, 210, 1],
          [m2, 195, 1],
          [m1, 225, 0],
        ],
        setasides: [
          [6, 600],
          [3, 550],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 115',
        name: 'Daka Banda',
        tpin: '1006112215',
        market: 'Kamwala Market',
        sector: 'Dry Goods & Groceries',
        daysOld: 115,
        payments: [
          [m3, 275, 1],
          [m2, 290, 1],
          [m1, 305, 1],
        ],
        setasides: [
          [4, 720],
          [1, 810],
        ],
        withdraw: null,
      },
      {
        phone: '0977 200 116',
        name: 'Natasha Sichone',
        tpin: '1006112216',
        market: 'Chilenje Market',
        sector: 'Mobile Accessories',
        daysOld: 16,
        payments: [
          [m1, 260, 1],
        ],
        setasides: [
          [5, 680],
          [3, 710],
          [0, 740],
        ],
        withdraw: null,
      },
    ];

    extraTraders.forEach((t, idx) => {
      const tid = insertTrader.run(
        t.phone,
        t.name,
        t.tpin,
        t.market,
        t.sector,
        getTimestampString(t.daysOld)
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
  console.log('Database seeded successfully!');
}

seedDatabase()
  .then(() => db.close())
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });