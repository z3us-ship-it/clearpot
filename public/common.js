window.ClearPot = (function () {
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatK(amount) {
    const num = Number(amount || 0);
    return 'K' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatWholeK(amount) {
    const num = Math.round(Number(amount || 0));
    return 'K' + num.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  function formatTime(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return escapeHtml(isoString);
    return d.toLocaleString('en-ZM', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function showToast(message) {
    let el = document.getElementById('ct-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ct-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.classList.remove('visible');
    }, 3000);
  }

  function bindResetButton(onResetDone) {
    const btn = document.getElementById('reset-demo-btn');
    const confirmBox = document.getElementById('reset-confirm-box');
    const confirmYes = document.getElementById('reset-confirm-yes');
    const confirmNo = document.getElementById('reset-confirm-no');
    if (!btn) return;

    async function executeReset() {
      btn.disabled = true;
      if (confirmYes) confirmYes.disabled = true;
      try {
        const res = await fetch('/api/reset', { method: 'POST' });
        if (!res.ok) throw new Error('Reset failed');
        showToast('Demo seed data restored.');
        if (typeof onResetDone === 'function') {
          onResetDone();
        }
      } catch {
        showToast('Could not reset demo data.');
      } finally {
        btn.disabled = false;
        if (confirmYes) confirmYes.disabled = false;
        if (confirmBox) confirmBox.hidden = true;
        btn.hidden = false;
      }
    }

    btn.addEventListener('click', () => {
      if (confirmBox) {
        btn.hidden = true;
        confirmBox.hidden = false;
        if (confirmNo) confirmNo.focus();
      } else {
        executeReset();
      }
    });

    if (confirmYes) {
      confirmYes.addEventListener('click', executeReset);
    }
    if (confirmNo) {
      confirmNo.addEventListener('click', () => {
        if (confirmBox) confirmBox.hidden = true;
        btn.hidden = false;
        btn.focus();
      });
    }
  }

  function subscribeLiveUpdates(onRefresh) {
    let timer = null;

    if (typeof EventSource !== 'undefined') {
      const es = new EventSource('/api/events');
      es.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'refresh') {
            onRefresh(msg.reason || 'update', msg);
          }
        } catch {
          // ignore malformed event
        }
      };
    }

    // 2-second poll fallback so shared SQLite state is always synchronized
    timer = setInterval(() => {
      onRefresh('poll');
    }, 2000);

    return () => {
      if (timer) clearInterval(timer);
    };
  }

  function csvCell(value) {
    if (value === null || value === undefined) return '""';
    let str = String(value);
    if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [headers.map(csvCell).join(',')];
    for (const row of rows) {
      lines.push(row.map(csvCell).join(','));
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported ' + rows.length + ' record(s) to ' + filename);
  }

  return {
    escapeHtml,
    formatK,
    formatWholeK,
    formatTime,
    showToast,
    bindResetButton,
    subscribeLiveUpdates,
    downloadCsv,
  };
})();
