const formatters = {
  toISO(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return dateStr;
  },
};

const auth = {
  isLogged() {
    // Usa localStorage para simular sessão em ambiente estático
    return localStorage.getItem('loggedIn') === 'true';
  },
  username() {
    return localStorage.getItem('username') || 'visitante';
  },
  login(username) {
    localStorage.setItem('loggedIn', 'true');
    localStorage.setItem('username', username || 'visitante');
    document.body.classList.add('logged-in');
  },
  logout() {
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('username');
    document.body.classList.remove('logged-in');
  },
};

function handleLoginVisibility() {
  const loginLinks = document.querySelectorAll('[data-login-link]');
  const logged = auth.isLogged();
  loginLinks.forEach((item) => {
    item.style.display = logged ? 'none' : '';
  });

  const logoutBtn = document.querySelector('[data-logout]');
  if (logoutBtn) {
    logoutBtn.hidden = !logged;
    logoutBtn.addEventListener('click', () => {
      auth.logout();
      window.location.replace('login.html');
    });
  }

  const welcomeTargets = document.querySelectorAll('[data-username]');
  welcomeTargets.forEach((el) => {
    el.textContent = logged ? auth.username() : 'visitante';
  });
}

function syncBodyLoginState() {
  // Garante que a classe refleita o estado salvo no localStorage
  document.body.classList.toggle('logged-in', auth.isLogged());
}

function enhanceLinkables() {
  const logged = auth.isLogged();
  document.querySelectorAll('[data-linkable]').forEach((wrapper) => {
    const alreadyWrapped = wrapper.dataset.linkWrapped === 'true';
    if (logged && !alreadyWrapped) {
      const url = wrapper.dataset.linkTarget || '#';
      const label = wrapper.textContent.trim();
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.textContent = label;
      anchor.className = 'inline-link';
      wrapper.textContent = '';
      wrapper.appendChild(anchor);
      wrapper.dataset.linkWrapped = 'true';
    }

    if (!logged && alreadyWrapped) {
      const anchor = wrapper.querySelector('a');
      if (anchor) {
        wrapper.textContent = anchor.textContent;
      }
      delete wrapper.dataset.linkWrapped;
    }
  });
}

function lockAuthSections() {
  const logged = auth.isLogged();
  document.querySelectorAll('[data-auth-locked]').forEach((section) => {
    const shouldLock = !logged;
    section.dataset.locked = shouldLock ? 'true' : 'false';
    section.querySelectorAll('input, button, textarea, select').forEach((field) => {
      field.disabled = shouldLock && field.type !== 'button';
    });
  });
}

function handleLoginForm() {
  const form = document.querySelector('#login-form');
  if (!form) return;

  if (auth.isLogged()) {
    syncBodyLoginState();
    window.location.replace('index.html');
    return;
  }

  const status = document.querySelector('[data-login-status]');
  if (status) status.textContent = 'Preencha os campos para fazer login.';

  // Login totalmente no front: valida e guarda estado no localStorage
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const username = form.querySelector('input[name="username"]').value.trim();
    const password = form.querySelector('input[name="password"]').value.trim();

    if (!username || !password) {
      if (status) status.textContent = 'Informe usuário e senha para continuar.';
      return;
    }

    auth.login(username);
    syncBodyLoginState();
    if (status) status.textContent = 'Login realizado com sucesso!';
    // Atualiza UI e redireciona para a home após breve atraso
    setTimeout(() => {
      window.location.replace('index.html');
    }, 600);
  });
}

function setupBookings() {
  const bookingList = document.querySelector('#booking-list');
  const bookingForm = document.querySelector('#new-booking-form');
  const bookingInput = document.querySelector('#booking-date');
  const status = document.querySelector('[data-booking-status]');
  const updateStatus = (message) => {
    if (status) status.textContent = message;
  };

  if (!bookingList || !bookingInput) return;

  // Usar datas indisponíveis do servidor se disponível, senão extrair do DOM
  let unavailableDates = [];
  if (window.unavailableBookingDates) {
    unavailableDates = window.unavailableBookingDates;
  } else {
    unavailableDates = Array.from(bookingList.querySelectorAll('[data-booking-date]')).map((item) => item.dataset.bookingDate);
  }

  let bookingPicker = null;
  if (window.flatpickr) {
    const locale = (window.flatpickr.l10ns && window.flatpickr.l10ns.pt) || 'pt';
    bookingPicker = window.flatpickr(bookingInput, {
      dateFormat: 'd/m/Y',
      minDate: 'today',
      disable: unavailableDates.slice(),
      locale,
    });
  }

  if (bookingForm) {
    // Configurar action do formulário para POST na rota genérica
    bookingForm.action = '/s3/';
    bookingForm.method = 'POST';
    
    bookingForm.addEventListener('submit', (event) => {
      if (!auth.isLogged()) {
        event.preventDefault();
        updateStatus('Faça login para criar um novo agendamento.');
        return;
      }

      const name = bookingForm.querySelector('input[name="booking-name"]').value.trim();
      const dateDisplay = bookingForm.querySelector('input[name="booking-date"]').value.trim();

      if (!name || !dateDisplay) {
        event.preventDefault();
        updateStatus('Informe nome e data do agendamento.');
        return;
      }

      // O formulário será enviado normalmente para o servidor
      // O servidor redirecionará de volta para a rota da agenda após criar a reserva
      updateStatus('Criando agendamento...');
    });
  }
}

function init() {
  syncBodyLoginState();
  handleLoginVisibility();
  enhanceLinkables();
  lockAuthSections();
  handleLoginForm();
  setupBookings();
}

document.addEventListener('DOMContentLoaded', init);
