(() => {
  'use strict';
  const scriptUrl = document.currentScript.src;
  const welcomeKey = 'diabetesai-welcome-shown';
  function markWelcomeShown() {
    try {
      window.sessionStorage.setItem(welcomeKey, '1');
    } catch {
      // The app must remain accessible when browser storage is unavailable.
    }
  }
  if (!document.body.classList.contains('loading-page')) {
    const url = new URL(window.location.href);
    if (url.searchParams.get('welcome') === 'done') {
      url.searchParams.delete('welcome');
      window.history.replaceState(null, '', url);
      markWelcomeShown();
      return;
    }
    try {
      if (window.sessionStorage.getItem(welcomeKey) === '1') return;
    } catch {
      // Continue with the welcome screen if browser storage is unavailable.
    }
    markWelcomeShown();
    const frame = document.createElement('iframe');
    frame.src = new URL('../html/loading.html', scriptUrl).href;
    frame.title = 'Selamat datang di DiabetesAI';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#fff0f8;';
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(frame);
    const cleanup = () => {
      frame.remove();
      document.documentElement.style.overflow = previousOverflow;
      window.removeEventListener('message', onComplete);
      window.clearTimeout(fallback);
    };
    const onComplete = (event) => {
      if (event.source === frame.contentWindow && event.data === 'diabetes-ai:welcome-complete') cleanup();
    };
    window.addEventListener('message', onComplete);
    // Keep the main app accessible even if the welcome page fails to load.
    const fallback = window.setTimeout(cleanup, 10000);
    return;
  }

  markWelcomeShown();
  const bar = document.querySelector('.progress-track');
  const fill = document.querySelector('.progress-fill');
  const value = document.getElementById('progress-value');
  const message = document.getElementById('loading-message');
  const steps = [...document.querySelectorAll('.step')];
  const messages = ['Menyiapkan ruang konsultasi Anda…', 'Asisten kesehatan Anda hampir siap…', 'Selamat datang! Mari mulai bersama.'];
  const duration = 4200;
  const start = performance.now();
  function tick(now) {
    const progress = Math.min(100, Math.floor((now - start) / duration * 100));
    fill.style.width = `${progress}%`;
    value.textContent = `${progress}%`;
    bar.setAttribute('aria-valuenow', String(progress));
    const active = progress < 35 ? 0 : progress < 75 ? 1 : 2;
    steps.forEach((step, index) => {
      step.classList.toggle('is-active', index === active && progress < 100);
      step.classList.toggle('is-complete', index < active || progress === 100);
    });
    if (message.textContent !== messages[active]) message.textContent = messages[active];
    if (progress < 100) return requestAnimationFrame(tick);
    window.setTimeout(() => {
      document.body.classList.add('is-leaving');
      window.setTimeout(() => {
        if (window.parent !== window) {
          window.parent.postMessage('diabetes-ai:welcome-complete', window.location.origin === 'null' ? '*' : window.location.origin);
        } else {
          window.location.replace(new URL('index.html?welcome=done', window.location.href).href);
        }
      }, 450);
    }, 350);
  }
  requestAnimationFrame(tick);
})();
