document.documentElement.classList.add('page-loading');
document.body.classList.add('page-loading');

const overlay = document.querySelector('[data-transition]');
const transitionCommand = document.querySelector('[data-transition-command]');
const transitionOutput = document.querySelector('[data-transition-output]');
const dockOutput = document.querySelector('[data-console-output]');
const transitionPanel = document.querySelector('.transition-panel');
const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#main-menu');
const navLinks = [...document.querySelectorAll('.nav-link')];
const revealItems = document.querySelectorAll('.reveal');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const currentPage = document.body.dataset.page || 'inicio';
const transitionStorageKey = 'renan-portfolio-console-transition';
let arrivedFromConsole = false;
try {
  arrivedFromConsole = window.sessionStorage.getItem(transitionStorageKey) === 'pending';
  window.sessionStorage.removeItem(transitionStorageKey);
} catch {
  arrivedFromConsole = false;
}
let interactionInFlight = false;
let activeElementBeforeConsole = null;
let consoleTimer;
let revealTimer;
let cascadeCursor;
let cascadeCursorTimers = [];

const pageLabels = {
  inicio: 'início',
  sobre: 'sobre',
  toolkit: 'toolkit',
  projetos: 'projetos',
  contato: 'contato',
  mail: 'e-mail',
};

const setMenuState = (isOpen) => {
  menuToggle?.setAttribute('aria-expanded', String(isOpen));
  menuToggle?.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  menu?.classList.toggle('is-open', isOpen);
  document.body.classList.toggle('menu-open', isOpen);
};

const sleep = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));

const getPageName = (href, link) => {
  if (link?.dataset.consolePage) return link.dataset.consolePage;
  if (href.startsWith('#')) return href.slice(1) || currentPage;

  try {
    const url = new URL(href, window.location.href);
    const file = url.pathname.split('/').pop()?.replace(/\.html$/, '') || 'index';
    return file === 'index' ? 'inicio' : file;
  } catch {
    return href;
  }
};

const getCommand = (href, link) => {
  const page = getPageName(href, link);
  if (href.startsWith('mailto:')) return `console --mail ${href.replace('mailto:', '')}`;
  if (href.startsWith('#')) return `console --jump ${page}`;
  if (href.startsWith('http')) return `console --open ${href}`;
  return `console --open ${page}`;
};

const writeDock = (command, result = 'comando concluído') => {
  if (!dockOutput) return;
  dockOutput.textContent = `${command} · ${result}`;
  dockOutput.classList.remove('is-flashing');
  window.requestAnimationFrame(() => dockOutput.classList.add('is-flashing'));
};

const clearCascadeCursor = () => {
  cascadeCursorTimers.forEach((timerId) => window.clearTimeout(timerId));
  cascadeCursorTimers = [];
  cascadeCursor?.classList.remove('is-active');
};

const ensureCascadeCursor = () => {
  if (cascadeCursor) return cascadeCursor;
  cascadeCursor = document.createElement('span');
  cascadeCursor.className = 'cascade-cursor';
  cascadeCursor.setAttribute('aria-hidden', 'true');
  cascadeCursor.textContent = '▍';
  document.body.appendChild(cascadeCursor);
  return cascadeCursor;
};

const positionCascadeCursor = (target) => {
  const cursor = ensureCascadeCursor();
  const anchor = target.matches('.site-header') ? (target.querySelector('.nav') || target) : target;
  const rect = anchor.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const inViewport = rect.top >= -12 && rect.top <= window.innerHeight - 24;
  const fallbackRect = !inViewport ? document.querySelector('.console-dock')?.getBoundingClientRect() : null;
  const activeRect = inViewport ? rect : fallbackRect;
  if (!activeRect) return;

  const x = Math.max(6, activeRect.left - 18);
  const y = target.matches('.site-header') && inViewport
    ? activeRect.top + activeRect.height / 2 - 8
    : Math.max(10, Math.min(window.innerHeight - 26, activeRect.top + 6));

  cursor.style.setProperty('--cursor-x', `${Math.round(x)}px`);
  cursor.style.setProperty('--cursor-y', `${Math.round(y)}px`);
  cursor.classList.add('is-active');
};

const closeConsole = () => {
  window.clearTimeout(consoleTimer);
  overlay?.classList.remove('is-active');
  overlay?.setAttribute('aria-hidden', 'true');
  transitionOutput?.classList.remove('is-ready');
  document.body.classList.remove('console-busy');
  interactionInFlight = false;
  activeElementBeforeConsole?.focus?.({ preventScroll: true });
  activeElementBeforeConsole = null;
};

const waitForConsoleClose = () => new Promise((resolve) => {
  if (!overlay) {
    resolve();
    return;
  }

  const durations = window.getComputedStyle(overlay).transitionDuration
    .split(',')
    .map((value) => parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
    .filter((value) => Number.isFinite(value));
  const maxDuration = Math.max(0, ...durations);

  if (maxDuration === 0) {
    resolve();
    return;
  }

  let settled = false;
  let fallbackTimer;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(fallbackTimer);
    overlay.removeEventListener('transitionend', onTransitionEnd);
    resolve();
  };

  const onTransitionEnd = (event) => {
    if (event.target === overlay && event.propertyName === 'opacity') {
      finish();
    }
  };

  overlay.addEventListener('transitionend', onTransitionEnd);
  fallbackTimer = window.setTimeout(finish, maxDuration + 50);
});

const runConsoleCommand = async (command, action, result = 'comando concluído') => {
  if (!overlay || !transitionCommand) {
    action?.();
    return;
  }
  if (interactionInFlight) return;

  interactionInFlight = true;
  clearCascadeCursor();
  activeElementBeforeConsole = document.activeElement;
  overlay.classList.add('is-active');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('console-busy');
  transitionCommand.textContent = '';
  if (transitionOutput) {
    transitionOutput.textContent = '';
    transitionOutput.classList.remove('is-ready');
  }
  if (transitionPanel) {
    transitionPanel.classList.remove('is-cascading');
    void transitionPanel.offsetWidth;
    transitionPanel.classList.add('is-cascading');
  }
  transitionPanel?.focus({ preventScroll: true });

  await sleep(320);

  const typeSpeed = prefersReducedMotion ? 0 : 54;
  for (let position = 1; position <= command.length; position += 1) {
    transitionCommand.textContent = command.slice(0, position);
    if (typeSpeed) await sleep(typeSpeed);
  }

  if (transitionOutput) {
    transitionOutput.textContent = result;
    transitionOutput.classList.add('is-ready');
  }
  const holdTime = 2000;
  writeDock(command, result);
  await sleep(holdTime);
  action?.();
  if (!action) closeConsole();
};

const getSamePageUrl = (href) => {
  try {
    return new URL(href, window.location.href).pathname === window.location.pathname;
  } catch {
    return false;
  }
};

const navigateTo = (href, link) => {
  const url = new URL(href, window.location.href);
  const command = getCommand(href, link);

  if (url.protocol === 'mailto:') {
    closeConsole();
    window.location.assign(url.href);
    return;
  }

  if (getSamePageUrl(href) && url.hash) {
    closeConsole();
    window.history.pushState({}, '', url.hash);
    document.querySelector(url.hash)?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    writeDock(command, `ancorado em ${url.hash.slice(1)}`);
    return;
  }

  if (getSamePageUrl(href)) {
    closeConsole();
    writeDock(command, 'página atual');
    return;
  }

  try {
    window.sessionStorage.setItem(transitionStorageKey, 'pending');
  } catch {
    // O carregamento continua mesmo se o armazenamento estiver bloqueado.
  }
  window.location.assign(url.href);
};

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const href = link.getAttribute('href');
  if (!href || href.startsWith('javascript:')) return;

  event.preventDefault();
  setMenuState(false);
  const command = getCommand(href, link);
  runConsoleCommand(command, () => navigateTo(href, link), `executando ${pageLabels[getPageName(href, link)] || getPageName(href, link)}`);
});

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  const nextState = !isOpen;
  runConsoleCommand(`console --${nextState ? 'open' : 'close'} navigation`, () => {
    setMenuState(nextState);
    closeConsole();
  }, `${nextState ? 'abrindo' : 'fechando'} navegação`);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu?.classList.contains('is-open')) return;
  setMenuState(false);
  writeDock('console --close navigation', 'navegação fechada');
  menuToggle?.focus({ preventScroll: true });
});

document.addEventListener('click', (event) => {
  if (!menu?.classList.contains('is-open') || event.target.closest('.site-header')) return;
  setMenuState(false);
  writeDock('console --close navigation', 'navegação fechada');
});

document.querySelectorAll('[data-copy-email]').forEach((button) => {
  button.addEventListener('click', () => {
    const email = button.dataset.copyEmail;
    const label = button.querySelector('.copy-label');
    const isPlaceholder = !email || email === 'SEU_EMAIL_AQUI';
    const command = `console --copy ${email || 'email'}`;
    const result = isPlaceholder ? 'e-mail não configurado' : 'copiando e-mail';

    runConsoleCommand(command, async () => {
      if (isPlaceholder) {
        if (label) label.textContent = 'configure seu e-mail';
        writeDock(command, result);
        closeConsole();
        window.setTimeout(() => {
          if (label) label.textContent = 'copiar e-mail';
        }, 2200);
        return;
      }

      try {
        await navigator.clipboard.writeText(email);
        if (label) label.textContent = 'e-mail copiado';
        writeDock(command, 'e-mail copiado');
      } catch {
        if (label) label.textContent = 'copie manualmente';
        writeDock(command, 'copie manualmente');
      }

      closeConsole();
      window.setTimeout(() => {
        if (label) label.textContent = 'copiar e-mail';
      }, 2200);
    }, result);
  });
});

window.addEventListener('scroll', () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 24);
}, { passive: true });

navLinks.forEach((link) => {
  const isActive = link.dataset.consolePage === currentPage;
  link.classList.toggle('is-active', isActive);
  if (isActive) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
});

const revealPage = () => {
  const rawTargets = [
    ...new Set(
      document.querySelectorAll(
        '.site-header, .hero-copy > *, .page-hero > div:first-child > *, .page-hero-copy > *, .page-hero-aside, .code-window, .terminal-card, .signal, .section-heading, .route-card, .page-label, .about-lead, .principle, .journey, .page-next-link, .stack-card, .page-cta-inner, .project-card, .contact-lead, .contact-terminal, .contact-page-note, .contact-row, .site-footer',
      ),
    ),
  ];
  const dock = document.querySelector('.console-dock');
  const cascadeTargets = dock ? [...rawTargets, dock] : rawTargets;

  cascadeTargets.forEach((target, index) => {
    target.classList.add('cascade-target');
    target.style.setProperty('--cascade-index', index);
  });

  revealItems.forEach((item) => {
    item.style.transitionDelay = '';
    item.classList.add('is-visible');
  });

  const startAnimation = () => {
    clearCascadeCursor();
    document.documentElement.classList.remove('page-loading');
    document.body.classList.remove('page-loading');
    document.body.classList.add('page-revealing');

    cascadeTargets.forEach((target, index) => {
      const timerId = window.setTimeout(() => positionCascadeCursor(target), index * 150);
      cascadeCursorTimers.push(timerId);
    });

    const totalRevealTime = Math.max(1800, cascadeTargets.length * 150 + 900);
    window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(() => {
      clearCascadeCursor();
      document.body.classList.remove('page-revealing');
    }, totalRevealTime);
  };

  window.requestAnimationFrame(startAnimation);
};

const startPageReveal = async () => {
  const wasActive = overlay?.classList.contains('is-active');
  closeConsole();
  if (wasActive) {
    await waitForConsoleClose();
  }
  revealPage();
};

if (arrivedFromConsole) {
  revealPage();
} else {
  runConsoleCommand(
    `console --boot ${currentPage}`,
    startPageReveal,
    `carregando rota ${pageLabels[currentPage] || currentPage}`,
  );
}

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  closeConsole();
  revealPage();
});

document.querySelectorAll('#current-year').forEach((year) => {
  year.textContent = new Date().getFullYear();
});
