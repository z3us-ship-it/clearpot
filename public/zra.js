(function () {
  const { escapeHtml, formatK, formatWholeK, subscribeLiveUpdates } = window.ClearPot;

  const tabOrder = ['overview', 'taxpayers', 'followup'];
  const tabBtns = {
    overview: document.getElementById('tab-btn-overview'),
    taxpayers: document.getElementById('tab-btn-taxpayers'),
    followup: document.getElementById('tab-btn-followup'),
  };
  const tabPanels = {
    overview: document.getElementById('tab-overview'),
    taxpayers: document.getElementById('tab-taxpayers'),
    followup: document.getElementById('tab-followup'),
  };

  const tileOntimeRate = document.getElementById('tile-ontime-rate');
  const tileNewRegs = document.getElementById('tile-new-regs');
  const tileTotalRemitted = document.getElementById('tile-total-remitted');
  const tileFollowupCount = document.getElementById('tile-followup-count');

  const kpiOntimeRate = document.getElementById('kpi-ontime-rate');
  const kpiOntimeSplit = document.getElementById('kpi-ontime-split');
  const kpiNewRegs = document.getElementById('kpi-new-regs');
  const kpiTotalTraders = document.getElementById('kpi-total-traders');
  const kpiTotalRemitted = document.getElementById('kpi-total-remitted');
  const kpiFollowupCount = document.getElementById('kpi-followup-count');
  const marketSvgChart = document.getElementById('market-svg-chart');

  const searchInput = document.getElementById('zra-search-input');
  const statusFilter = document.getElementById('zra-status-filter');
  const tableCount = document.getElementById('zra-table-count');
  const taxpayersTableBody = document.getElementById('taxpayers-table-body');
  const followupTableBody = document.getElementById('followup-table-body');
  const followupCountLabel = document.getElementById('followup-count-label');

  const drawer = document.getElementById('zra-drawer');
  const drawerBackdrop = document.getElementById('zra-drawer-backdrop');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerName = document.getElementById('drawer-taxpayer-name');
  const drawerMeta = document.getElementById('drawer-taxpayer-meta');
  const drawerStatusWrap = document.getElementById('drawer-status-wrap');
  const drawerTotalPaid = document.getElementById('drawer-total-paid');
  const drawerPaymentsBody = document.getElementById('drawer-payments-body');

  let cachedTaxpayers = [];
  let prevKpis = null;
  let prevTaxpayerMap = null;
  let lastPayloadSignature = '';
  let activeDrawerTpin = '';
  let lastFocusedEl = null;

  function triggerFlash(el) {
    if (!el) return;
    el.classList.remove('flash-highlight');
    void el.offsetWidth;
    el.classList.add('flash-highlight');
  }

  function flashTraderRows(traderId) {
    if (!traderId) return;
    const selector = 'tr[data-id="' + String(Number(traderId)) + '"]';
    [taxpayersTableBody, followupTableBody].forEach((tbody) => {
      if (!tbody) return;
      const row = tbody.querySelector(selector);
      if (row) triggerFlash(row);
    });
  }

  function switchTab(tabName, moveFocus) {
    tabOrder.forEach((key) => {
      const active = key === tabName;
      tabBtns[key].setAttribute('aria-selected', active ? 'true' : 'false');
      tabBtns[key].setAttribute('tabindex', active ? '0' : '-1');
      tabPanels[key].hidden = !active;
      if (active && moveFocus) {
        tabBtns[key].focus();
      }
    });
  }

  tabOrder.forEach((key, idx) => {
    tabBtns[key].addEventListener('click', () => switchTab(key, false));
    tabBtns[key].addEventListener('keydown', (evt) => {
      let nextIdx = null;
      if (evt.key === 'ArrowRight') nextIdx = (idx + 1) % tabOrder.length;
      else if (evt.key === 'ArrowLeft') nextIdx = (idx - 1 + tabOrder.length) % tabOrder.length;
      else if (evt.key === 'Home') nextIdx = 0;
      else if (evt.key === 'End') nextIdx = tabOrder.length - 1;
      if (nextIdx !== null) {
        evt.preventDefault();
        switchTab(tabOrder[nextIdx], true);
      }
    });
  });

  function renderStatusBadge(status, statusTone) {
    const icon =
      statusTone === 'ontime'
        ? '✓'
        : statusTone === 'partial'
          ? '◐'
          : statusTone === 'late'
            ? '!'
            : '✕';
    return (
      '<span class="status-badge ' +
      escapeHtml(statusTone) +
      '">' +
      '<span aria-hidden="true">' +
      icon +
      '</span>' +
      '<span>' +
      escapeHtml(status) +
      '</span>' +
      '</span>'
    );
  }

  function renderCreditScoreBadge(cs) {
    if (!cs) {
      return '<span style="color: var(--text-muted)">—</span>';
    }
    const tierColors = {
      A: '#16a34a',
      B: '#22c55e',
      C: '#eab308',
      D: '#f97316',
      E: '#ef4444',
    };
    const color = tierColors[cs.tier] || '#64748b';
    return (
      '<span style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 0.88rem; color: ' +
      color +
      '">' +
      cs.score +
      ' <span style="background: ' +
      color +
      '; color: white; padding: 1px 6px; border-radius: 4px; font-size: 0.7rem; font-weight: 800">Tier ' +
      cs.tier +
      '</span>' +
      '</span>'
    );
  }

  function renderLast3Months(months) {
    if (!months || months.length === 0) {
      return '<span style="color: var(--text-muted)">—</span>';
    }
    return (
      '<div class="month-chips">' +
      months
        .map((m) => {
          if (m.state === 'on_time') {
            return (
              '<span class="month-chip on-time" title="' +
              escapeHtml(m.month + ': Paid on time') +
              '">' +
              escapeHtml(m.label) +
              ' <span aria-hidden="true">✓</span></span>'
            );
          }
          if (m.state === 'late') {
            return (
              '<span class="month-chip late" title="' +
              escapeHtml(m.month + ': Paid late') +
              '">' +
              escapeHtml(m.label) +
              ' <span aria-hidden="true">!</span> Late</span>'
            );
          }
          return (
            '<span class="month-chip missing" title="' +
            escapeHtml(m.month + ': Not paid') +
            '">' +
            escapeHtml(m.label) +
            ' <span aria-hidden="true">—</span> Unpaid</span>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderMarketSvgChart(markets) {
    if (!markets || markets.length === 0) {
      marketSvgChart.innerHTML = '<p style="color: var(--text-muted)">No market payment data yet.</p>';
      return;
    }

    const sortedMarkets = [...markets].sort((a, b) => {
      const diff = Number(b.onTimeRate || 0) - Number(a.onTimeRate || 0);
      if (diff !== 0) return diff;
      return String(a.label || '').localeCompare(String(b.label || ''));
    });

    const rowHeight = 34;
    const width = 820;
    const height = sortedMarkets.length * rowHeight + 14;
    const labelW = 165;
    const barMaxW = 505;
    const startX = labelW + 10;

    const rowsSvg = sortedMarkets
      .map((m, idx) => {
        const y = idx * rowHeight + 8;
        const pct = Math.max(0, Math.min(100, Number(m.onTimeRate || 0)));
        const barW = Math.max(pct > 0 ? 8 : 2, (pct / 100) * barMaxW);
        const fill = pct >= 85 ? '#0f213e' : pct >= 65 ? '#224376' : '#ea580c';
        return (
          '<g>' +
          '<text x="0" y="' + (y + 17) + '" fill="#0f213e" font-size="13" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">' +
          escapeHtml(m.label) +
          '</text>' +
          '<rect x="' + startX + '" y="' + (y + 4) + '" width="' + barMaxW + '" height="18" rx="4" fill="#e8eef7" />' +
          '<rect x="' + startX + '" y="' + (y + 4) + '" width="' + barW.toFixed(1) + '" height="18" rx="4" fill="' + fill + '" />' +
          '<text x="' + (startX + barMaxW + 12) + '" y="' + (y + 17) + '" fill="#475569" font-size="13" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">' +
          pct + '% (' + m.onTimeCount + '/' + m.paymentCount + ')' +
          '</text>' +
          '</g>'
        );
      })
      .join('');

    marketSvgChart.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" style="width: 100%; height: auto; display: block;" role="img" aria-label="On-time rate by market bar chart">' +
      rowsSvg +
      '</svg>';
  }

  function getFilteredTaxpayers() {
    const query = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    return cachedTaxpayers.filter((t) => {
      if (status !== 'all' && t.status !== status) return false;
      if (!query) return true;
      const haystack = [t.name, t.tpin, t.market, t.sector].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }

  function renderDrawerContent(record) {
    const t = record.taxpayer || record;
    drawerName.textContent = t.name;
    drawerMeta.innerHTML =
      '<span class="mono">TPIN ' + escapeHtml(t.tpin) + '</span>' +
      '<span aria-hidden="true">·</span>' +
      '<span>' + escapeHtml(t.market) + '</span>' +
      '<span aria-hidden="true">·</span>' +
      '<span>' + escapeHtml(t.sector) + '</span>';
    drawerStatusWrap.innerHTML = renderStatusBadge(record.status, record.statusTone);
    drawerTotalPaid.textContent = formatK(record.totalPaid);

    const payments = record.payments || [];
    if (payments.length === 0) {
      drawerPaymentsBody.innerHTML =
        '<tr><td colspan="4" style="color: var(--text-muted)">No tax payments recorded.</td></tr>';
      return;
    }

    drawerPaymentsBody.innerHTML = payments
      .map(
        (p) =>
          '<tr>' +
          '<td class="mono" style="white-space: nowrap">' + escapeHtml(p.month) + '</td>' +
          '<td class="mono" style="white-space: nowrap">' + escapeHtml(p.zra_ref) + '</td>' +
          '<td class="num-col" style="white-space: nowrap">' + escapeHtml(formatK(p.amount)) + '</td>' +
          '<td style="text-align: right; white-space: nowrap">' +
          '<span class="' + (p.paid_on_time ? 'text-ok' : 'text-fail') + '">' +
          (p.paid_on_time ? '✓ On time' : '! Late') +
          '</span>' +
          '</td>' +
          '</tr>'
      )
      .join('');
  }

  function renderDrawerState(title, message) {
    drawerName.textContent = title;
    drawerMeta.textContent = '';
    drawerStatusWrap.innerHTML = '<span style="color: var(--text-muted)">—</span>';
    drawerTotalPaid.textContent = 'K0.00';
    drawerPaymentsBody.innerHTML =
      '<tr><td colspan="4" style="color: var(--text-muted)">' + escapeHtml(message) + '</td></tr>';
  }

  async function openDrawerForTaxpayer(tpin) {
    if (!drawer.contains(document.activeElement)) {
      lastFocusedEl = document.activeElement;
    }
    activeDrawerTpin = tpin;
    const localMatch = cachedTaxpayers.find((t) => t.tpin === tpin);
    if (localMatch) {
      renderDrawerContent(localMatch);
    } else {
      renderDrawerState('Looking up TPIN ' + tpin + '…', 'Checking ZRA taxpayer receipts…');
    }
    drawerBackdrop.hidden = false;
    drawer.hidden = false;
    drawerCloseBtn.focus();

    try {
      const res = await fetch('/api/zra/verify?tpin=' + encodeURIComponent(tpin));
      const payload = await res.json();
      if (activeDrawerTpin !== tpin) return;
      if (res.ok) {
        renderDrawerContent(payload);
      } else if (!localMatch) {
        renderDrawerState('Taxpayer not found', payload.error || 'No ZRA taxpayer matched "' + tpin + '".');
      }
    } catch {
      if (!localMatch && activeDrawerTpin === tpin) {
        renderDrawerState('Lookup unavailable', 'Could not reach ZRA verification service.');
      }
    }
  }

  function closeDrawer() {
    activeDrawerTpin = '';
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function' && document.contains(lastFocusedEl)) {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  drawerCloseBtn.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (evt) => {
    if (evt.key === 'Escape' && !drawer.hidden) {
      closeDrawer();
    }
  });

  function bindRowClicks(tbody) {
    tbody.querySelectorAll('.clickable-row').forEach((row) => {
      const tpin = row.getAttribute('data-tpin');
      row.addEventListener('click', () => {
        if (tpin) openDrawerForTaxpayer(tpin);
      });
      row.addEventListener('keydown', (evt) => {
        if ((evt.key === 'Enter' || evt.key === ' ') && tpin) {
          evt.preventDefault();
          openDrawerForTaxpayer(tpin);
        }
      });
    });
  }

  function renderTaxpayersTable(changedIds) {
    const activeRow =
      document.activeElement && taxpayersTableBody.contains(document.activeElement)
        ? document.activeElement.getAttribute('data-tpin')
        : null;

    const rows = getFilteredTaxpayers();
    tableCount.textContent =
      rows.length + ' of ' + cachedTaxpayers.length + (cachedTaxpayers.length === 1 ? ' taxpayer' : ' taxpayers');

    if (rows.length === 0) {
      taxpayersTableBody.innerHTML =
        '<tr><td colspan="6" style="color: var(--text-muted)">No taxpayers match the current search or status filter.</td></tr>';
      return;
    }

    taxpayersTableBody.innerHTML = rows
      .map((t) => {
        const flashCls = changedIds && changedIds.has(t.id) ? ' flash-highlight' : '';
        return (
          '<tr class="clickable-row' + flashCls + '" tabindex="0" data-id="' + Number(t.id) + '" data-tpin="' + escapeHtml(t.tpin) + '">' +
          '<td>' +
          '<div><strong>' + escapeHtml(t.name) + '</strong></div>' +
          '<div style="font-size: 0.84rem; color: var(--text-muted)">' + escapeHtml(t.market) + '</div>' +
          '</td>' +
          '<td class="mono">' + escapeHtml(t.tpin) + '</td>' +
          '<td>' + renderStatusBadge(t.status, t.statusTone) + '</td>' +
          '<td>' + renderCreditScoreBadge(t.creditScore) + '</td>' +
          '<td>' + renderLast3Months(t.last3Months) + '</td>' +
          '<td class="num-col">' + escapeHtml(formatK(t.totalPaid)) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    bindRowClicks(taxpayersTableBody);
    if (activeRow) {
      const restored = Array.from(taxpayersTableBody.querySelectorAll('.clickable-row')).find(
        (r) => r.getAttribute('data-tpin') === activeRow
      );
      if (restored) restored.focus();
    }
  }

  function renderFollowupTable(changedIds) {
    const activeRow =
      document.activeElement && followupTableBody.contains(document.activeElement)
        ? document.activeElement.getAttribute('data-tpin')
        : null;

    const list = cachedTaxpayers
      .filter((t) => t.status === 'Late' || t.status === 'Not paid')
      .sort((a, b) => Number(b.amountOwed || 0) - Number(a.amountOwed || 0));

    followupCountLabel.textContent = list.length + ' taxpayer(s) · Sorted by amount owed';

    if (list.length === 0) {
      followupTableBody.innerHTML =
        '<tr><td colspan="7" style="color: var(--text-muted)">No taxpayers are currently Late or Not paid.</td></tr>';
      return;
    }

    followupTableBody.innerHTML = list
      .map((t) => {
        const flashCls = changedIds && changedIds.has(t.id) ? ' flash-highlight' : '';
        return (
          '<tr class="clickable-row' + flashCls + '" tabindex="0" data-id="' + Number(t.id) + '" data-tpin="' + escapeHtml(t.tpin) + '">' +
          '<td>' +
          '<div><strong>' + escapeHtml(t.name) + '</strong></div>' +
          '<div style="font-size: 0.84rem; color: var(--text-muted)">' + escapeHtml(t.market) + '</div>' +
          '</td>' +
          '<td class="mono">' + escapeHtml(t.tpin) + '</td>' +
          '<td>' + renderStatusBadge(t.status, t.statusTone) + '</td>' +
          '<td>' + renderCreditScoreBadge(t.creditScore) + '</td>' +
          '<td>' + renderLast3Months(t.last3Months) + '</td>' +
          '<td class="num-col text-fail">' + escapeHtml(formatK(t.amountOwed)) + '</td>' +
          '<td class="num-col">' + escapeHtml(formatK(t.totalPaid)) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    bindRowClicks(followupTableBody);
    if (activeRow) {
      const restored = Array.from(followupTableBody.querySelectorAll('.clickable-row')).find(
        (r) => r.getAttribute('data-tpin') === activeRow
      );
      if (restored) restored.focus();
    }
  }

  async function loadZraDashboard(reason, msg) {
    try {
      const res = await fetch('/api/zra/dashboard');
      if (!res.ok) return;
      const data = await res.json();
      const sig = JSON.stringify(data);
      const sseFlashTraderId =
        (reason === 'ussd_setaside' || reason === 'zamtel_customer_payment') && msg && msg.traderId
          ? Number(msg.traderId)
          : null;

      if (sig === lastPayloadSignature) {
        if (sseFlashTraderId) {
          flashTraderRows(sseFlashTraderId);
        }
        return;
      }
      lastPayloadSignature = sig;

      const k = data.kpis;
      if (prevKpis) {
        if (prevKpis.onTimeRate !== k.onTimeRate || prevKpis.onTimePayments !== k.onTimePayments || prevKpis.latePayments !== k.latePayments) {
          triggerFlash(tileOntimeRate);
        }
        if (prevKpis.newRegistrations !== k.newRegistrations || prevKpis.totalTraders !== k.totalTraders) {
          triggerFlash(tileNewRegs);
        }
        if (prevKpis.totalRemitted !== k.totalRemitted) {
          triggerFlash(tileTotalRemitted);
        }
        if (prevKpis.followUpCount !== k.followUpCount) {
          triggerFlash(tileFollowupCount);
        }
      }
      prevKpis = { ...k };

      kpiOntimeRate.textContent = k.onTimeRate + '%';
      kpiOntimeSplit.textContent = k.onTimePayments + ' on time · ' + k.latePayments + ' late';
      kpiNewRegs.textContent = String(k.newRegistrations);
      kpiTotalTraders.textContent = 'Total registered: ' + k.totalTraders;
      kpiTotalRemitted.textContent = formatWholeK(k.totalRemitted);
      kpiFollowupCount.textContent = String(k.followUpCount);

      renderMarketSvgChart(data.byMarket);

      const newList = data.taxpayers || [];
      const changedIds = new Set();
      if (prevTaxpayerMap) {
        for (const t of newList) {
          const prev = prevTaxpayerMap.get(t.id);
          if (!prev || prev.totalPaid !== t.totalPaid || prev.status !== t.status || prev.totalPayments !== t.totalPayments) {
            changedIds.add(t.id);
          }
        }
      }
      if (sseFlashTraderId) {
        changedIds.add(sseFlashTraderId);
      }

      prevTaxpayerMap = new Map(
        newList.map((t) => [t.id, { totalPaid: t.totalPaid, status: t.status, totalPayments: t.totalPayments }])
      );

      cachedTaxpayers = newList;
      renderTaxpayersTable(changedIds);
      renderFollowupTable(changedIds);

      if (activeDrawerTpin && !drawer.hidden) {
        const updated = cachedTaxpayers.find((t) => t.tpin === activeDrawerTpin);
        if (updated) renderDrawerContent(updated);
      }
    } catch {
      // ignore transient poll error
    }
  }

  searchInput.addEventListener('input', () => renderTaxpayersTable(null));
  statusFilter.addEventListener('change', () => renderTaxpayersTable(null));

  loadZraDashboard('init').then(() => {
    const params = new URLSearchParams(window.location.search);
    const tpin = params.get('tpin') || params.get('q');
    if (tpin) {
      switchTab('taxpayers', false);
      searchInput.value = tpin;
      renderTaxpayersTable(null);
      openDrawerForTaxpayer(tpin);
    }
  });

  subscribeLiveUpdates(loadZraDashboard);
})();
