(function () {
  const SIM_PHONE = '0977 000 000';

  const stage = document.querySelector('.phone-stage');
  const scaleWrap = document.getElementById('phone-scale-wrap');
  const smsBanner = document.getElementById('handset-sms-banner');
  const messageEl = document.getElementById('handset-message');
  const inputTextEl = document.getElementById('handset-input-text');

  const callBtn = document.getElementById('key-call');
  const deleteBtn = document.getElementById('key-delete');
  const endBtn = document.getElementById('key-end');
  const keypadBtns = document.querySelectorAll('.handset-key');
  const langBtns = document.querySelectorAll('.handset-lang-btn');

  let sessionActive = false;
  let endedPrompt = false;
  let atMainMenu = false;
  let maskInput = false;
  let sessionId = '';
  let menuPath = [];
  let inputBuffer = '';
  let sending = false;
  let smsTimer = null;
  let currentLang = 'en';

  function formatKwacha(amount) {
    const num = Number(amount || 0);
    if (Number.isInteger(num)) {
      return 'K' + num.toLocaleString('en-US');
    }
    return 'K' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function updateScale() {
    if (!stage || !scaleWrap) return;
    const availW = Math.max(200, stage.clientWidth - 24);
    const availH = Math.max(200, stage.clientHeight - 24);
    const scale = Math.min(1.15, availW / 380, availH / 760);
    scaleWrap.style.transform = 'scale(' + scale.toFixed(4) + ')';
  }

  function renderInputLine() {
    if (inputBuffer.length > 0) {
      inputTextEl.textContent = maskInput ? '*'.repeat(inputBuffer.length) : inputBuffer;
      inputTextEl.classList.remove('is-hint');
    } else if (endedPrompt && !sessionActive) {
      inputTextEl.textContent = 'Dial again';
      inputTextEl.classList.add('is-hint');
    } else {
      inputTextEl.textContent = '';
      inputTextEl.classList.remove('is-hint');
    }
  }

  function resetToIdle() {
    sessionActive = false;
    endedPrompt = false;
    atMainMenu = false;
    maskInput = false;
    sessionId = '';
    menuPath = [];
    inputBuffer = '';
    messageEl.textContent = 'Dial *789#';
    messageEl.scrollTop = 0;
    renderInputLine();
  }

  function showSmsBanner(text) {
    if (!smsBanner) return;
    clearTimeout(smsTimer);
    smsBanner.textContent = text;
    smsBanner.setAttribute('aria-hidden', 'false');
    smsBanner.classList.add('visible');
    smsTimer = setTimeout(() => {
      smsBanner.classList.remove('visible');
      smsBanner.setAttribute('aria-hidden', 'true');
    }, 4000);
  }

  function formatOption2Message(data) {
    const saved = formatKwacha(data.potBalance);
    let readiness = '';
    if (data.statusTone === 'ok') {
      readiness = 'On track: ' + data.onTimeCount + ' of ' + data.totalPayments + ' months paid on time';
    } else if (data.statusTone === 'flagged') {
      readiness = 'Not on track: Early withdrawal flagged';
    } else {
      readiness = 'Not on track: ' + data.consecutiveOnTimeMonths + ' of 3 months on time';
    }

    const lastPayment = data.payments && data.payments.length > 0 ? data.payments[0] : null;
    const lastPaid = lastPayment
      ? 'Last paid: ' + formatKwacha(lastPayment.amount) + ' on ' + lastPayment.month
      : 'Last paid: K0 on —';

    const viewCount = (data.viewLog || []).length;
    const viewedLine = 'Your record was viewed ' + viewCount + (viewCount === 1 ? ' time.' : ' times.');

    return ['Saved this month: ' + saved, readiness, lastPaid, viewedLine, '', '1. Withdraw early'].join('\n');
  }

  async function fetchTraderData() {
    try {
      const res = await fetch('/api/trader/' + encodeURIComponent(SIM_PHONE));
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function sendUssdStep(reply) {
    if (sending) return;
    sending = true;

    const startingNew = !sessionActive;
    const wasAtMainMenu = atMainMenu;
    const wasMasked = maskInput;

    if (startingNew) {
      sessionActive = true;
      endedPrompt = false;
      atMainMenu = false;
      maskInput = false;
      sessionId = 'sess-' + Date.now();
      menuPath = [];
    } else {
      menuPath.push(reply);
    }

    const text = menuPath.join('*');
    if (wasMasked && menuPath.length > 0) {
      menuPath[menuPath.length - 1] = '****';
    }

    const isOption2Select = !startingNew && wasAtMainMenu && reply === '2';

    try {
      const [ussdRes, option2Data] = await Promise.all([
        fetch('/ussd', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, phoneNumber: SIM_PHONE, text, lang: currentLang }),
        }),
        isOption2Select ? fetchTraderData() : Promise.resolve(null),
      ]);

      const shouldMaskNext = ussdRes.headers.get('X-USSD-Mask') === 'true';
      const raw = await ussdRes.text();
      const isCon = raw.startsWith('CON ');
      const isEnd = raw.startsWith('END ');
      const body = isCon || isEnd ? raw.slice(4) : raw;

      inputBuffer = '';

      if (isOption2Select && isCon && option2Data) {
        messageEl.textContent = formatOption2Message(option2Data);
      } else {
        messageEl.textContent = body;
      }
      messageEl.scrollTop = 0;

      if (isCon) {
        sessionActive = true;
        endedPrompt = false;
        maskInput = shouldMaskNext;
        atMainMenu = body.includes('1. Set aside today') && body.includes('2. My tax status');
      } else {
        sessionActive = false;
        endedPrompt = true;
        maskInput = false;
        atMainMenu = false;
      }

      renderInputLine();

      if (isEnd && body.startsWith('Saved!')) {
        const freshData = await fetchTraderData();
        const paidMatch = body.match(/Saved!\s*K([\d,.]+)/i);
        const totalMatch = body.match(/Running total:\s*K([\d,.]+)/i);
        const paidAmount = paidMatch ? Number(paidMatch[1].replace(/,/g, '')) : 0;
        const totalAmount = freshData
          ? freshData.potBalance
          : totalMatch
            ? Number(totalMatch[1].replace(/,/g, ''))
            : paidAmount;
        const statusPhrase =
          freshData && freshData.statusTone === 'flagged'
            ? 'Not on track.'
            : freshData && freshData.statusTone === 'building'
              ? 'Building record.'
              : 'You are on track.';

        showSmsBanner(
          'ClearPot: Paid ' +
            formatKwacha(paidAmount) +
            '. Total this month ' +
            formatKwacha(totalAmount) +
            '. ' +
            statusPhrase
        );
      }
    } catch {
      sessionActive = false;
      endedPrompt = true;
      atMainMenu = false;
      maskInput = false;
      inputBuffer = '';
      messageEl.textContent = 'Network error. Please dial again.';
      renderInputLine();
    } finally {
      sending = false;
    }
  }

  function appendKey(key) {
    if (inputBuffer.length >= 20) return;
    inputBuffer += key;
    renderInputLine();
  }

  function handleDelete() {
    if (inputBuffer.length === 0) return;
    inputBuffer = inputBuffer.slice(0, -1);
    renderInputLine();
  }

  function handleCallOrSend() {
    if (!sessionActive) {
      sendUssdStep('');
      return;
    }
    const reply = inputBuffer.trim();
    if (!reply) return;
    sendUssdStep(reply);
  }

  function handleEnd() {
    resetToIdle();
  }

  keypadBtns.forEach((btn) => {
    btn.addEventListener('click', (evt) => {
      if (evt.detail > 0) btn.blur();
      const key = btn.getAttribute('data-key');
      if (key) appendKey(key);
    });
  });

  langBtns.forEach((btn) => {
    btn.addEventListener('click', (evt) => {
      if (evt.detail > 0) btn.blur();
      const lang = btn.getAttribute('data-lang');
      if (lang) setLanguage(lang);
    });
  });

  function setLanguage(lang) {
    currentLang = lang;
    langBtns.forEach((b) => {
      const isActive = b.getAttribute('data-lang') === lang;
      b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      b.style.background = isActive ? 'var(--navy-900)' : '';
      b.style.color = isActive ? 'white' : '';
    });
    // If at main menu, refresh to show new language
    if (sessionActive && atMainMenu) {
      sendUssdStep('');
    }
  }

  callBtn.addEventListener('click', (evt) => {
    if (evt.detail > 0) callBtn.blur();
    handleCallOrSend();
  });

  deleteBtn.addEventListener('click', (evt) => {
    if (evt.detail > 0) deleteBtn.blur();
    handleDelete();
  });

  endBtn.addEventListener('click', (evt) => {
    if (evt.detail > 0) endBtn.blur();
    handleEnd();
  });

  document.addEventListener('keydown', (evt) => {
    const sidebar = document.getElementById('cp-sidebar');
    if (sidebar && sidebar.classList.contains('open')) return;

    const target = evt.target;
    if (target && target.closest && target.closest('#cp-sidebar, #cp-menu-btn')) {
      return;
    }

    if (evt.ctrlKey || evt.metaKey || evt.altKey) return;

    if (/^[0-9*#]$/.test(evt.key)) {
      evt.preventDefault();
      appendKey(evt.key);
      return;
    }

    if (evt.key === 'Backspace') {
      evt.preventDefault();
      handleDelete();
      return;
    }

    if (evt.key === 'Enter') {
      if (target && target.closest && target.closest('.handset-key, #key-delete, #key-end')) {
        return;
      }
      evt.preventDefault();
      handleCallOrSend();
      return;
    }

    if (evt.key === 'Escape') {
      evt.preventDefault();
      handleEnd();
    }
  });

  if (typeof EventSource !== 'undefined') {
    const es = new EventSource('/api/events');
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.reason === 'demo_reset') {
          resetToIdle();
        }
      } catch {
        // ignore
      }
    };
  }

  window.addEventListener('resize', updateScale);
  if (typeof ResizeObserver !== 'undefined' && stage) {
    const ro = new ResizeObserver(updateScale);
    ro.observe(stage);
  }

  updateScale();
  renderInputLine();
})();
