(function () {
  const { escapeHtml, formatK, formatWholeK, bindResetButton, subscribeLiveUpdates } = window.ClearPot;

  const tileActiveWallets = document.getElementById('tile-active-wallets');
  const tileWeeklyVolume = document.getElementById('tile-weekly-volume');
  const tileNewWallets = document.getElementById('tile-new-wallets');
  const tileCurrentHoldings = document.getElementById('tile-current-holdings');

  const kpiWallets = document.getElementById('kpi-active-wallets');
  const kpiWeeklyVol = document.getElementById('kpi-weekly-volume');
  const kpiWeeklyTx = document.getElementById('kpi-weekly-tx');
  const kpiNewWallets = document.getElementById('kpi-new-wallets');
  const kpiCurrentHoldings = document.getElementById('kpi-current-holdings');

  const weeklyChart = document.getElementById('weekly-volume-chart');
  const tableCount = document.getElementById('zamtel-table-count');
  const walletsBody = document.getElementById('zamtel-wallets-body');
  const topSaversList = document.getElementById('top-savers-list');

  let prevKpis = null;
  let prevWalletMap = null;
  let lastPayloadSignature = '';

  function triggerFlash(el) {
    if (!el) return;
    el.classList.remove('flash-highlight');
    void el.offsetWidth;
    el.classList.add('flash-highlight');
  }

  function renderTopSavers(topSavers) {
    if (!topSaversList) return;
    if (!topSavers || topSavers.length === 0) {
      topSaversList.innerHTML = '<p style="color: var(--text-muted)">No savings data yet.</p>';
      return;
    }
    topSaversList.innerHTML = topSavers
      .slice(0, 5)
      .map(
        (w, idx) =>
          '<div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border-subtle)">' +
          '<div style="display: flex; align-items: center; gap: 10px">' +
          '<span style="width: 24px; height: 24px; border-radius: 50%; background: var(--navy-900); color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8rem">' +
          (idx + 1) +
          '</span>' +
          '<div>' +
          '<div style="font-weight: 600; font-size: 0.9rem">' +
          escapeHtml(w.name) +
          '</div>' +
          '<div style="font-size: 0.75rem; color: var(--text-muted)">' +
          escapeHtml(w.maskedPhone) +
          ' · ' +
          escapeHtml(w.market) +
          '</div>' +
          '</div>' +
          '</div>' +
          '<div class="mono" style="font-weight: 700; color: var(--green-700)">' +
          escapeHtml(formatWholeK(w.holdings)) +
          '</div>' +
          '</div>'
      )
      .join('');
  }

  function renderDailyVolumeChart(days) {
    if (!days || days.length === 0) {
      weeklyChart.innerHTML = '<p style="color: var(--text-muted)">No weekly savings volume yet.</p>';
      return;
    }

    const maxVal = Math.max(50, ...days.map((d) => Number(d.savingsVolume || 0)));
    const width = 820;
    const height = 200;
    const padLeft = 20;
    const padRight = 20;
    const padTop = 26;
    const padBottom = 32;
    const chartH = height - padTop - padBottom;
    const slotW = (width - padLeft - padRight) / days.length;
    const barW = Math.min(54, slotW * 0.52);

    const bars = days
      .map((d, idx) => {
        const val = Number(d.savingsVolume || 0);
        const h = Math.max(val > 0 ? 6 : 2, (val / maxVal) * chartH);
        const x = padLeft + idx * slotW + (slotW - barW) / 2;
        const y = padTop + (chartH - h);
        const cx = x + barW / 2;
        const fill = idx === days.length - 1 ? '#ea580c' : '#0f213e';
        return (
          '<g>' +
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="5" fill="' + fill + '" />' +
          '<text x="' + cx.toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle" fill="#0f213e" font-size="13" font-weight="700" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">K' + Math.round(val) + '</text>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" fill="#475569" font-size="13" font-weight="600" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">' + escapeHtml(d.label.split(',')[0]) + '</text>' +
          '</g>'
        );
      })
      .join('');

    weeklyChart.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" style="width: 100%; height: auto; display: block;" role="img" aria-label="7-day tax savings volume bar chart">' +
      '<line x1="' + padLeft + '" y1="' + (padTop + chartH) + '" x2="' + (width - padRight) + '" y2="' + (padTop + chartH) + '" stroke="#cbd5e1" stroke-width="1" />' +
      bars +
      '</svg>';
  }

  function renderWalletsTable(wallets, changedIds) {
    tableCount.textContent = wallets.length + (wallets.length === 1 ? ' wallet' : ' wallets');
    if (wallets.length === 0) {
      walletsBody.innerHTML = '<tr><td colspan="4" style="color: var(--text-muted)">No wallets found.</td></tr>';
      return;
    }

    walletsBody.innerHTML = wallets
      .map((w) => {
        const flashCls = changedIds && changedIds.has(w.id) ? ' class="flash-highlight"' : '';
        const rem = w.lastRemittance
          ? '<span class="mono">' + escapeHtml(formatK(w.lastRemittance.amount)) + '</span>' +
            ' <span style="color: var(--text-muted)">·</span> ' +
            '<span class="mono" style="font-size: 0.85rem">' + escapeHtml(w.lastRemittance.zraRef) + '</span>' +
            ' <span style="color: var(--text-muted)">·</span> ' +
            '<span class="mono" style="font-size: 0.85rem; color: var(--text-muted)">' + escapeHtml(w.lastRemittance.date) + '</span>'
          : '<span style="color: var(--text-muted)">—</span>';

        return (
          '<tr' + flashCls + '>' +
          '<td>' +
          '<div class="mono" style="font-weight: 700">' + escapeHtml(w.maskedPhone) + '</div>' +
          '<div style="font-size: 0.84rem; color: var(--text-muted)">' + escapeHtml(w.name) + ' · ' + escapeHtml(w.market) + '</div>' +
          '</td>' +
          '<td class="num-col">' +
          '<div>' + escapeHtml(formatK(w.weeklySavingsVolume)) + '</div>' +
          '<div style="font-size: 0.82rem; color: var(--text-muted); font-weight: 500">Holdings: ' + escapeHtml(formatK(w.holdings)) + '</div>' +
          '</td>' +
          '<td>' + rem + '</td>' +
          '<td class="mono" style="font-size: 0.85rem; color: var(--text-secondary)">' + escapeHtml(w.lastActivityLabel) + '</td>' +
          '</tr>'
        );
      })
      .join('');
  }

  async function loadZamtelDashboard() {
    try {
      const res = await fetch('/api/zamtel/dashboard');
      if (!res.ok) return;
      const data = await res.json();
      const sig = JSON.stringify({ kpis: data.kpis, dailyVolume: data.dailyVolume, wallets: data.wallets, topSavers: data.topSavers });
      if (sig === lastPayloadSignature) return;
      lastPayloadSignature = sig;

      const k = data.kpis;
      if (prevKpis) {
        if (prevKpis.activeWallets !== k.activeWallets) triggerFlash(tileActiveWallets);
        if (prevKpis.weeklyVolume !== k.weeklyVolume || prevKpis.weeklyTxCount !== k.weeklyTxCount) triggerFlash(tileWeeklyVolume);
        if (prevKpis.newWalletsFromClearPot !== k.newWalletsFromClearPot) triggerFlash(tileNewWallets);
        if (prevKpis.totalHoldings !== k.totalHoldings) triggerFlash(tileCurrentHoldings);
      }
      prevKpis = { ...k };

      kpiWallets.textContent = String(k.activeWallets);
      kpiWeeklyVol.textContent = formatWholeK(k.weeklyVolume);
      kpiWeeklyTx.textContent = k.weeklyTxCount + ' tax savings transactions';
      kpiNewWallets.textContent = String(k.newWalletsFromClearPot);
      kpiCurrentHoldings.textContent = formatWholeK(k.totalHoldings);

      renderDailyVolumeChart(data.dailyVolume);
      renderTopSavers(data.topSavers);

      const wallets = data.wallets || [];
      const changedIds = new Set();
      if (prevWalletMap) {
        for (const w of wallets) {
          const prev = prevWalletMap.get(w.id);
          if (!prev || prev.weeklySavingsVolume !== w.weeklySavingsVolume || prev.holdings !== w.holdings || prev.lastActivityLabel !== w.lastActivityLabel) {
            changedIds.add(w.id);
          }
        }
      }
      prevWalletMap = new Map(
        wallets.map((w) => [
          w.id,
          { weeklySavingsVolume: w.weeklySavingsVolume, holdings: w.holdings, lastActivityLabel: w.lastActivityLabel },
        ])
      );

      renderWalletsTable(wallets, changedIds);
    } catch {
      // ignore transient error
    }
  }

  bindResetButton(() => {
    lastPayloadSignature = '';
    loadZamtelDashboard();
  });

  loadZamtelDashboard();
  subscribeLiveUpdates(loadZamtelDashboard);
})();
