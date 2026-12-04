(function () {
  const NAV_ITEMS = [
    {
      href: '/phone',
      label: 'Phone USSD',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="6" y="2" width="12" height="20" rx="2" />' +
        '<line x1="12" y1="18" x2="12.01" y2="18" />' +
        '</svg>',
    },
    {
      href: '/lender',
      label: 'Lender',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />' +
        '<polyline points="9 12 11 14 15 10" />' +
        '</svg>',
    },
    {
      href: '/zra',
      label: 'ZRA',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<line x1="3" y1="21" x2="21" y2="21" />' +
        '<line x1="6" y1="18" x2="6" y2="10" />' +
        '<line x1="10" y1="18" x2="10" y2="10" />' +
        '<line x1="14" y1="18" x2="14" y2="10" />' +
        '<line x1="18" y1="18" x2="18" y2="10" />' +
        '<polygon points="12 2 2 7 22 7 12 2" />' +
        '</svg>',
    },
    {
      href: '/zamtel',
      label: 'Zamtel',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="2" y="6" width="20" height="14" rx="2" />' +
        '<path d="M16 14h2" />' +
        '<path d="M2 10h20" />' +
        '</svg>',
    },
  ];

  const currentPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';

  // Wrap existing page content in .cp-main-shell so it sits to the right and scrolls independently
  const mainShell = document.createElement('div');
  mainShell.className = 'cp-main-shell';
  Array.from(document.body.childNodes).forEach((node) => {
    if (node.nodeType === 1 && node.tagName === 'SCRIPT') return;
    mainShell.appendChild(node);
  });

  // Mobile slim top bar (< 800px)
  const mobileBar = document.createElement('div');
  mobileBar.className = 'cp-mobile-bar';
  mobileBar.innerHTML =
    '<button id="cp-menu-btn" type="button" class="cp-menu-btn" aria-label="Open navigation menu" aria-expanded="false" aria-controls="cp-sidebar">' +
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
    '<line x1="3" y1="6" x2="21" y2="6" />' +
    '<line x1="3" y1="12" x2="21" y2="12" />' +
    '<line x1="3" y1="18" x2="21" y2="18" />' +
    '</svg>' +
    '<span>Menu</span>' +
    '</button>' +
    '<span class="cp-mobile-wordmark">' +
    '<img src="/logo.svg" alt="" class="logo-icon" width="24" height="24" aria-hidden="true">' +
    'Clear<span class="cp-wordmark-accent">Pot</span>' +
    '</span>';

  // Backdrop for mobile drawer
  const backdrop = document.createElement('div');
  backdrop.id = 'cp-backdrop';
  backdrop.className = 'cp-backdrop';
  backdrop.hidden = true;

  // Persistent fixed left sidebar (220px)
  const sidebar = document.createElement('aside');
  sidebar.id = 'cp-sidebar';
  sidebar.className = 'cp-sidebar';
  sidebar.setAttribute('aria-label', 'Sidebar navigation');

  const navHtml = NAV_ITEMS.map((item) => {
    const isActive = currentPath === item.href;
    return (
      '<a href="' +
      item.href +
      '" class="cp-nav-item' +
      (isActive ? ' active' : '') +
      '"' +
      (isActive ? ' aria-current="page"' : '') +
      '>' +
      item.icon +
      '<span>' +
      item.label +
      '</span>' +
      '</a>'
    );
  }).join('');

  sidebar.innerHTML =
    '<div class="cp-wordmark">' +
    '<img src="/logo.svg" alt="" class="logo-icon" width="28" height="28" aria-hidden="true">' +
    '<span>Clear<span class="cp-wordmark-accent">Pot</span></span>' +
    '</div>' +
    '<nav class="cp-nav" aria-label="Primary navigation">' +
    navHtml +
    '</nav>' +
    '<div class="cp-sidebar-note">Sandbox: simulated</div>';

  document.body.appendChild(sidebar);
  document.body.appendChild(backdrop);
  document.body.appendChild(mobileBar);
  document.body.appendChild(mainShell);

  const menuBtn = document.getElementById('cp-menu-btn');
  const mq = window.matchMedia('(max-width: 799px)');

  function syncAriaForViewport() {
    if (!mq.matches) {
      sidebar.classList.remove('open');
      sidebar.removeAttribute('aria-hidden');
      backdrop.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
    } else if (!sidebar.classList.contains('open')) {
      sidebar.setAttribute('aria-hidden', 'true');
      backdrop.hidden = true;
    }
  }

  function openMenu() {
    sidebar.classList.add('open');
    sidebar.removeAttribute('aria-hidden');
    backdrop.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    const firstTarget = sidebar.querySelector('.cp-nav-item.active') || sidebar.querySelector('.cp-nav-item');
    if (firstTarget) firstTarget.focus();
  }

  function closeMenu(restoreFocus) {
    sidebar.classList.remove('open');
    if (mq.matches) {
      sidebar.setAttribute('aria-hidden', 'true');
    }
    backdrop.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) menuBtn.focus();
  }

  menuBtn.addEventListener('click', () => {
    if (sidebar.classList.contains('open')) {
      closeMenu(true);
    } else {
      openMenu();
    }
  });

  backdrop.addEventListener('click', () => closeMenu(true));

  document.addEventListener('keydown', (evt) => {
    if (evt.key === 'Escape' && sidebar.classList.contains('open')) {
      closeMenu(true);
    }
  });

  sidebar.querySelectorAll('.cp-nav-item').forEach((link) => {
    link.addEventListener('click', () => {
      if (mq.matches) closeMenu(false);
    });
  });

  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', syncAriaForViewport);
  }
  syncAriaForViewport();
})();
