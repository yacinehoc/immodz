/* ============================================
   ImmoDZ — SPA Application Engine
   ============================================ */

(() => {
  'use strict';

  // ── State ──────────────────────────────────────
  const state = {
    token: localStorage.getItem('immodz_token'),
    user: JSON.parse(localStorage.getItem('immodz_user') || 'null'),
    currentPage: 'dashboard',
  };

  // ── DOM Cache ──────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const loginView = $('#login-view');
  const appView = $('#app-view');
  const contentArea = $('#content-area');
  const pageTitle = $('#page-title');
  const pageSubtitle = $('#page-subtitle');
  const lateBadge = $('#late-badge');
  const toastContainer = $('#toast-container');
  const modalOverlay = $('#modal-overlay');
  const modalTitle = $('#modal-title');
  const modalBody = $('#modal-body');

  // ── API Service ────────────────────────────────
  const api = {
    base: '/api/v1',

    async request(method, path, body = null) {
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };
      if (state.token) opts.headers['Authorization'] = `Bearer ${state.token}`;
      if (body) opts.body = JSON.stringify(body);

      const res = await fetch(`${this.base}${path}`, opts);
      const data = await res.json();

      if (res.status === 401) {
        logout();
        throw new Error('Session expirée');
      }
      if (!res.ok) throw new Error(data.error || data.errors?.[0]?.msg || 'Erreur serveur');
      return data;
    },

    get(path)        { return this.request('GET', path); },
    post(path, body) { return this.request('POST', path, body); },
    put(path, body)  { return this.request('PUT', path, body); },
    del(path)        { return this.request('DELETE', path); },
  };

  // ── Toast Notifications ────────────────────────
  function toast(message, type = 'info') {
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
    toastContainer.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3500);
  }

  // ── Modal ──────────────────────────────────────
  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalOverlay.classList.add('open');
  }

  function closeModal() {
    modalOverlay.classList.remove('open');
  }

  $('#modal-close').addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

  // ── Auth ───────────────────────────────────────
  function setAuth(user, token) {
    state.token = token;
    state.user = user;
    localStorage.setItem('immodz_token', token);
    localStorage.setItem('immodz_user', JSON.stringify(user));
  }

  function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('immodz_token');
    localStorage.removeItem('immodz_user');
    showLogin();
  }

  function showLogin() {
    loginView.style.display = 'flex';
    appView.style.display = 'none';
  }

  function showApp() {
    loginView.style.display = 'none';
    appView.style.display = 'flex';
    updateUserInfo();
    navigate('dashboard');
  }

  function updateUserInfo() {
    if (!state.user) return;
    $('#user-name').textContent = state.user.full_name || state.user.email;
    $('#user-avatar').textContent = (state.user.full_name || 'A')[0].toUpperCase();
    $('#user-role').textContent = state.user.role === 'admin' ? 'Administrateur' : state.user.role;
  }

  // Login form
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#login-email').value;
    const password = $('#login-password').value;
    const errEl = $('#login-error');
    errEl.textContent = '';

    try {
      const data = await api.post('/auth/login', { email, password });
      setAuth(data.user, data.token);
      toast('Bienvenue, ' + data.user.full_name + ' !', 'success');
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  // Register form
  $('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const full_name = $('#reg-name').value;
    const email = $('#reg-email').value;
    const password = $('#reg-password').value;
    const errEl = $('#register-error');
    errEl.textContent = '';

    try {
      const data = await api.post('/auth/register', { full_name, email, password });
      setAuth(data.user, data.token);
      toast('Compte créé avec succès !', 'success');
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  // Toggle login/register
  $('#show-register').addEventListener('click', (e) => {
    e.preventDefault();
    $('#login-form-container').style.display = 'none';
    $('#register-form-container').style.display = 'block';
  });
  $('#show-login').addEventListener('click', (e) => {
    e.preventDefault();
    $('#register-form-container').style.display = 'none';
    $('#login-form-container').style.display = 'block';
  });

  // Logout
  $('#logout-btn').addEventListener('click', () => {
    logout();
    toast('Déconnexion réussie', 'info');
  });

  // ── Navigation ─────────────────────────────────
  const pages = {
    dashboard:       { title: 'Tableau de bord',  sub: 'Vue d\'ensemble de votre portefeuille' },
    'late-payments': { title: 'Impayés',           sub: 'Loyers en retard de paiement' },
    tenants:         { title: 'Locataires',        sub: 'Gestion de vos locataires' },
    units:           { title: 'Unités',            sub: 'Gestion de vos biens immobiliers' },
    payments:        { title: 'Paiements',         sub: 'Historique des transactions' },
  };

  function navigate(page) {
    state.currentPage = page;
    const info = pages[page] || pages.dashboard;
    pageTitle.textContent = info.title;
    pageSubtitle.textContent = info.sub;

    // Active nav
    $$('.nav-item').forEach(el => el.classList.remove('active'));
    const navEl = $(`[data-page="${page}"]`);
    if (navEl) navEl.classList.add('active');

    // Close mobile sidebar
    $('#sidebar').classList.remove('open');

    // Render
    contentArea.innerHTML = '<div class="loading-overlay"><div class="spinner"></div><span>Chargement...</span></div>';
    contentArea.style.animation = 'none';
    requestAnimationFrame(() => { contentArea.style.animation = ''; });

    renderers[page] ? renderers[page]() : renderers.dashboard();
  }

  // Nav clicks
  $$('.nav-item').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.dataset.page);
    });
  });

  // Mobile menu
  $('#mobile-menu-btn').addEventListener('click', () => {
    $('#sidebar').classList.toggle('open');
  });

  // ── DateTime ───────────────────────────────────
  function updateDateTime() {
    const now = new Date();
    const opts = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    $('#datetime').textContent = now.toLocaleDateString('fr-FR', opts);
  }
  updateDateTime();
  setInterval(updateDateTime, 60000);

  // ── Helpers ────────────────────────────────────
  function formatCurrency(amount) {
    return new Intl.NumberFormat('fr-DZ', { style: 'decimal', minimumFractionDigits: 2 }).format(amount) + ' DZD';
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function statusBadge(status) {
    const labels = {
      paid: 'Payé', pending: 'En attente', late: 'En retard', cancelled: 'Annulé',
      active: 'Actif', expired: 'Expiré', terminated: 'Résilié',
      occupied: 'Occupé', vacant: 'Vacant', maintenance: 'Maintenance',
    };
    return `<span class="status status-${status}"><span class="status-dot"></span>${labels[status] || status}</span>`;
  }

  function paginationHTML(pagination) {
    if (!pagination || pagination.pages <= 1) return '';
    let html = '<div class="pagination">';
    html += `<button ${pagination.page <= 1 ? 'disabled' : ''} data-page="${pagination.page - 1}">‹</button>`;
    for (let i = 1; i <= Math.min(pagination.pages, 7); i++) {
      html += `<button class="${i === pagination.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button ${pagination.page >= pagination.pages ? 'disabled' : ''} data-page="${pagination.page + 1}">›</button>`;
    html += '</div>';
    return html;
  }

  // ── SVG Icons ──────────────────────────────────
  const icons = {
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  // ============================================
  //  PAGE RENDERERS
  // ============================================

  const renderers = {};

  // ── Dashboard ──────────────────────────────────
  renderers.dashboard = async () => {
    try {
      const stats = await api.get('/dashboard/stats');

      // Update late badge
      if (stats.late_payments > 0) {
        lateBadge.textContent = stats.late_payments;
        lateBadge.classList.add('visible');
      } else {
        lateBadge.classList.remove('visible');
      }

      contentArea.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">Locataires</span>
              <div class="kpi-icon blue">👥</div>
            </div>
            <div class="kpi-value">${stats.tenants}</div>
            <div class="kpi-sub">Locataires enregistrés</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">Unités</span>
              <div class="kpi-icon purple">🏠</div>
            </div>
            <div class="kpi-value">${stats.units}</div>
            <div class="kpi-sub">${stats.occupied_units} occupées / ${stats.units - stats.occupied_units} vacantes</div>
            <div class="occupancy-bar">
              <div class="occupancy-fill" style="width: ${stats.occupancy_rate}%"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">Revenus Total</span>
              <div class="kpi-icon green">💰</div>
            </div>
            <div class="kpi-value">${formatCurrency(stats.total_revenue)}</div>
            <div class="kpi-sub">Paiements encaissés</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">Impayés</span>
              <div class="kpi-icon red">⏰</div>
            </div>
            <div class="kpi-value">${stats.late_payments}</div>
            <div class="kpi-sub">Paiements en retard</div>
          </div>
        </div>

        <div class="section">
          <div class="section-header">
            <h3 class="section-title">Transactions récentes</h3>
          </div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Locataire</th>
                  <th>Unité</th>
                  <th>Montant</th>
                  <th>Échéance</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                ${stats.recent_transactions && stats.recent_transactions.length > 0
                  ? stats.recent_transactions.map(t => `
                    <tr>
                      <td>${t.tenant_name}</td>
                      <td>${t.unit_number}</td>
                      <td><strong>${formatCurrency(t.amount)}</strong></td>
                      <td>${formatDate(t.due_date)}</td>
                      <td>${statusBadge(t.status)}</td>
                    </tr>
                  `).join('')
                  : '<tr><td colspan="5" class="empty-state"><div class="empty-state-icon">📋</div><h3>Aucune transaction</h3><p>Les transactions apparaîtront ici</p></td></tr>'
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      contentArea.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-header"><span class="kpi-label">Locataires</span><div class="kpi-icon blue">👥</div></div><div class="kpi-value">—</div></div>
          <div class="kpi-card"><div class="kpi-header"><span class="kpi-label">Unités</span><div class="kpi-icon purple">🏠</div></div><div class="kpi-value">—</div></div>
          <div class="kpi-card"><div class="kpi-header"><span class="kpi-label">Revenus</span><div class="kpi-icon green">💰</div></div><div class="kpi-value">—</div></div>
          <div class="kpi-card"><div class="kpi-header"><span class="kpi-label">Impayés</span><div class="kpi-icon red">⏰</div></div><div class="kpi-value">—</div></div>
        </div>
        <div class="empty-state"><div class="empty-state-icon">🔌</div><h3>Connexion à la base de données requise</h3><p>Configurez votre fichier .env pour voir les données</p></div>
      `;
    }
  };

  // ── Late Payments ──────────────────────────────
  renderers['late-payments'] = async () => {
    try {
      const data = await api.get('/payments/late');
      contentArea.innerHTML = `
        <div class="table-wrapper">
          <div class="table-toolbar">
            <span style="color:var(--danger);font-weight:700;">⚠️ ${data.pagination.total} impayé(s)</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Locataire</th>
                <th>Unité</th>
                <th>Adresse</th>
                <th>Montant</th>
                <th>Échéance</th>
                <th>Jours de retard</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${data.data.length > 0
                ? data.data.map(p => `
                  <tr>
                    <td><strong>${p.tenant_name}</strong>${p.tenant_phone ? `<br><small style="color:var(--text-muted)">${p.tenant_phone}</small>` : ''}</td>
                    <td>${p.unit_number}</td>
                    <td>${p.address || '—'}</td>
                    <td><strong style="color:var(--danger)">${formatCurrency(p.amount)}</strong></td>
                    <td>${formatDate(p.due_date)}</td>
                    <td><span class="status status-late"><span class="status-dot"></span>${p.days_late}j</span></td>
                    <td class="actions">
                      <button title="Marquer comme payé" onclick="markPaid(${p.id})">${icons.check}</button>
                    </td>
                  </tr>
                `).join('')
                : '<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">🎉</div><h3>Aucun impayé !</h3><p>Tous les paiements sont à jour</p></div></td></tr>'
              }
            </tbody>
          </table>
          <div class="table-footer">
            <span>Total: ${data.pagination.total} résultat(s)</span>
            ${paginationHTML(data.pagination)}
          </div>
        </div>
      `;
    } catch (err) {
      contentArea.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔌</div><h3>Impossible de charger les impayés</h3><p>' + err.message + '</p></div>';
    }
  };

  // Mark as paid (global)
  window.markPaid = async (id) => {
    try {
      await api.put(`/payments/${id}`, { status: 'paid', paid_date: new Date().toISOString().split('T')[0] });
      toast('Paiement marqué comme payé', 'success');
      navigate(state.currentPage);
    } catch (err) { toast(err.message, 'error'); }
  };

  // ── Tenants ────────────────────────────────────
  renderers.tenants = async (page = 1, search = '') => {
    try {
      const qs = `?page=${page}&limit=15${search ? `&search=${encodeURIComponent(search)}` : ''}`;
      const data = await api.get(`/tenants${qs}`);

      contentArea.innerHTML = `
        <div class="table-wrapper">
          <div class="table-toolbar">
            <input type="text" class="search-input" id="tenant-search" placeholder="Rechercher un locataire..." value="${search}">
            <button class="btn btn-primary btn-sm" id="add-tenant-btn">${icons.plus} <span>Ajouter</span></button>
          </div>
          <table>
            <thead>
              <tr><th>Nom</th><th>Email</th><th>Téléphone</th><th>N° Identité</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${data.data.length > 0
                ? data.data.map(t => `
                  <tr>
                    <td><strong>${t.full_name}</strong></td>
                    <td>${t.email || '—'}</td>
                    <td>${t.phone || '—'}</td>
                    <td>${t.id_number || '—'}</td>
                    <td class="actions">
                      <button title="Modifier" onclick="editTenant(${t.id})">${icons.edit}</button>
                      <button title="Supprimer" class="delete" onclick="deleteTenant(${t.id},'${t.full_name}')">${icons.trash}</button>
                    </td>
                  </tr>
                `).join('')
                : '<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">👥</div><h3>Aucun locataire</h3><p>Ajoutez votre premier locataire</p></div></td></tr>'
              }
            </tbody>
          </table>
          <div class="table-footer">
            <span>${data.pagination.total} locataire(s)</span>
            ${paginationHTML(data.pagination)}
          </div>
        </div>
      `;

      // Search listener
      let searchTimeout;
      $('#tenant-search').addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => renderers.tenants(1, e.target.value), 400);
      });

      // Add button
      $('#add-tenant-btn').addEventListener('click', () => tenantFormModal());

      // Pagination
      contentArea.querySelectorAll('.pagination button').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = parseInt(btn.dataset.page);
          if (p >= 1) renderers.tenants(p, search);
        });
      });
    } catch (err) {
      contentArea.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔌</div><h3>Erreur</h3><p>' + err.message + '</p></div>';
    }
  };

  function tenantFormModal(tenant = null) {
    const isEdit = !!tenant;
    openModal(isEdit ? 'Modifier le locataire' : 'Nouveau locataire', `
      <form id="tenant-form">
        <div class="form-group"><label>Nom complet *</label><input type="text" id="tf-name" value="${tenant?.full_name || ''}" required></div>
        <div class="form-row">
          <div class="form-group"><label>Email</label><input type="email" id="tf-email" value="${tenant?.email || ''}"></div>
          <div class="form-group"><label>Téléphone</label><input type="text" id="tf-phone" value="${tenant?.phone || ''}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>N° Identité</label><input type="text" id="tf-idnum" value="${tenant?.id_number || ''}"></div>
          <div class="form-group"></div>
        </div>
        <div class="form-group"><label>Notes</label><textarea id="tf-notes" rows="3">${tenant?.notes || ''}</textarea></div>
        <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Enregistrer' : 'Ajouter'}</button>
      </form>
    `);

    $('#tenant-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        full_name: $('#tf-name').value,
        email: $('#tf-email').value || null,
        phone: $('#tf-phone').value || null,
        id_number: $('#tf-idnum').value || null,
        notes: $('#tf-notes').value || null,
      };
      try {
        if (isEdit) await api.put(`/tenants/${tenant.id}`, body);
        else await api.post('/tenants', body);
        toast(isEdit ? 'Locataire modifié' : 'Locataire ajouté', 'success');
        closeModal();
        renderers.tenants();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  window.editTenant = async (id) => {
    try {
      const tenant = await api.get(`/tenants/${id}`);
      tenantFormModal(tenant);
    } catch (err) { toast(err.message, 'error'); }
  };

  window.deleteTenant = async (id, name) => {
    if (!confirm(`Supprimer le locataire "${name}" ?`)) return;
    try {
      await api.del(`/tenants/${id}`);
      toast('Locataire supprimé', 'success');
      renderers.tenants();
    } catch (err) { toast(err.message, 'error'); }
  };

  // ── Units ──────────────────────────────────────
  renderers.units = async (page = 1, status = '') => {
    try {
      const qs = `?page=${page}&limit=15${status ? `&status=${status}` : ''}`;
      const data = await api.get(`/units${qs}`);

      contentArea.innerHTML = `
        <div class="table-wrapper">
          <div class="table-toolbar">
            <select class="search-input" id="unit-filter" style="flex:0 0 auto;min-width:150px;">
              <option value="">Tous les statuts</option>
              <option value="occupied" ${status==='occupied'?'selected':''}>Occupé</option>
              <option value="vacant" ${status==='vacant'?'selected':''}>Vacant</option>
              <option value="maintenance" ${status==='maintenance'?'selected':''}>Maintenance</option>
            </select>
            <div style="flex:1"></div>
            <button class="btn btn-primary btn-sm" id="add-unit-btn">${icons.plus} <span>Ajouter</span></button>
          </div>
          <table>
            <thead>
              <tr><th>N° Unité</th><th>Adresse</th><th>Type</th><th>Loyer</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${data.data.length > 0
                ? data.data.map(u => `
                  <tr>
                    <td><strong>${u.unit_number}</strong></td>
                    <td>${u.address}</td>
                    <td style="text-transform:capitalize">${u.type}</td>
                    <td><strong>${formatCurrency(u.rent_amount)}</strong></td>
                    <td>${statusBadge(u.status)}</td>
                    <td class="actions">
                      <button title="Modifier" onclick="editUnit(${u.id})">${icons.edit}</button>
                      <button title="Supprimer" class="delete" onclick="deleteUnit(${u.id},'${u.unit_number}')">${icons.trash}</button>
                    </td>
                  </tr>
                `).join('')
                : '<tr><td colspan="6"><div class="empty-state"><div class="empty-state-icon">🏠</div><h3>Aucune unité</h3><p>Ajoutez votre premier bien</p></div></td></tr>'
              }
            </tbody>
          </table>
          <div class="table-footer">
            <span>${data.pagination.total} unité(s)</span>
            ${paginationHTML(data.pagination)}
          </div>
        </div>
      `;

      // Filter
      $('#unit-filter').addEventListener('change', (e) => renderers.units(1, e.target.value));
      // Add
      $('#add-unit-btn').addEventListener('click', () => unitFormModal());
      // Pagination
      contentArea.querySelectorAll('.pagination button').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = parseInt(btn.dataset.page);
          if (p >= 1) renderers.units(p, status);
        });
      });
    } catch (err) {
      contentArea.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔌</div><h3>Erreur</h3><p>' + err.message + '</p></div>';
    }
  };

  function unitFormModal(unit = null) {
    const isEdit = !!unit;
    openModal(isEdit ? 'Modifier l\'unité' : 'Nouvelle unité', `
      <form id="unit-form">
        <div class="form-row">
          <div class="form-group"><label>N° Unité *</label><input type="text" id="uf-number" value="${unit?.unit_number || ''}" required></div>
          <div class="form-group"><label>Type</label>
            <select id="uf-type">
              <option value="apartment" ${unit?.type==='apartment'?'selected':''}>Appartement</option>
              <option value="studio" ${unit?.type==='studio'?'selected':''}>Studio</option>
              <option value="villa" ${unit?.type==='villa'?'selected':''}>Villa</option>
              <option value="commercial" ${unit?.type==='commercial'?'selected':''}>Commercial</option>
              <option value="parking" ${unit?.type==='parking'?'selected':''}>Parking</option>
            </select>
          </div>
        </div>
        <div class="form-group"><label>Adresse *</label><input type="text" id="uf-address" value="${unit?.address || ''}" required></div>
        <div class="form-row">
          <div class="form-group"><label>Loyer (DZD) *</label><input type="number" step="0.01" id="uf-rent" value="${unit?.rent_amount || ''}" required></div>
          <div class="form-group"><label>Surface (m²)</label><input type="number" step="0.01" id="uf-area" value="${unit?.area_sqm || ''}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Chambres</label><input type="number" id="uf-bed" value="${unit?.bedrooms || 1}" min="0"></div>
          <div class="form-group"><label>Salles de bain</label><input type="number" id="uf-bath" value="${unit?.bathrooms || 1}" min="0"></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Enregistrer' : 'Ajouter'}</button>
      </form>
    `);

    $('#unit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        unit_number: $('#uf-number').value,
        address: $('#uf-address').value,
        type: $('#uf-type').value,
        rent_amount: parseFloat($('#uf-rent').value),
        area_sqm: parseFloat($('#uf-area').value) || null,
        bedrooms: parseInt($('#uf-bed').value) || 1,
        bathrooms: parseInt($('#uf-bath').value) || 1,
      };
      try {
        if (isEdit) await api.put(`/units/${unit.id}`, body);
        else await api.post('/units', body);
        toast(isEdit ? 'Unité modifiée' : 'Unité ajoutée', 'success');
        closeModal();
        renderers.units();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  window.editUnit = async (id) => {
    try {
      const unit = await api.get(`/units/${id}`);
      unitFormModal(unit);
    } catch (err) { toast(err.message, 'error'); }
  };

  window.deleteUnit = async (id, number) => {
    if (!confirm(`Supprimer l'unité "${number}" ?`)) return;
    try {
      await api.del(`/units/${id}`);
      toast('Unité supprimée', 'success');
      renderers.units();
    } catch (err) { toast(err.message, 'error'); }
  };

  // ── Payments ───────────────────────────────────
  renderers.payments = async (page = 1, status = '') => {
    try {
      const qs = `?page=${page}&limit=15${status ? `&status=${status}` : ''}`;
      const data = await api.get(`/payments${qs}`);

      contentArea.innerHTML = `
        <div class="table-wrapper">
          <div class="table-toolbar">
            <select class="search-input" id="payment-filter" style="flex:0 0 auto;min-width:150px;">
              <option value="">Tous les statuts</option>
              <option value="paid" ${status==='paid'?'selected':''}>Payé</option>
              <option value="pending" ${status==='pending'?'selected':''}>En attente</option>
              <option value="late" ${status==='late'?'selected':''}>En retard</option>
              <option value="cancelled" ${status==='cancelled'?'selected':''}>Annulé</option>
            </select>
            <div style="flex:1"></div>
            <button class="btn btn-primary btn-sm" id="add-payment-btn">${icons.plus} <span>Ajouter</span></button>
          </div>
          <table>
            <thead>
              <tr><th>Locataire</th><th>Unité</th><th>Montant</th><th>Échéance</th><th>Type</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${data.data.length > 0
                ? data.data.map(t => `
                  <tr>
                    <td><strong>${t.tenant_name}</strong></td>
                    <td>${t.unit_number}</td>
                    <td><strong>${formatCurrency(t.amount)}</strong></td>
                    <td>${formatDate(t.due_date)}</td>
                    <td style="text-transform:capitalize">${t.type}</td>
                    <td>${statusBadge(t.status)}</td>
                    <td class="actions">
                      ${t.status !== 'paid' ? `<button title="Marquer payé" onclick="markPaid(${t.id})">${icons.check}</button>` : ''}
                      <button title="Supprimer" class="delete" onclick="deletePayment(${t.id})">${icons.trash}</button>
                    </td>
                  </tr>
                `).join('')
                : '<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">💳</div><h3>Aucune transaction</h3><p>Ajoutez un paiement pour commencer</p></div></td></tr>'
              }
            </tbody>
          </table>
          <div class="table-footer">
            <span>${data.pagination.total} transaction(s)</span>
            ${paginationHTML(data.pagination)}
          </div>
        </div>
      `;

      // Filter
      $('#payment-filter').addEventListener('change', (e) => renderers.payments(1, e.target.value));
      // Add (simplified — needs lease reference)
      $('#add-payment-btn').addEventListener('click', () => {
        openModal('Nouveau paiement', `
          <form id="payment-form">
            <div class="form-group"><label>ID du bail *</label><input type="number" id="pf-lease" required></div>
            <div class="form-row">
              <div class="form-group"><label>Montant (DZD) *</label><input type="number" step="0.01" id="pf-amount" required></div>
              <div class="form-group"><label>Type</label>
                <select id="pf-type">
                  <option value="rent">Loyer</option>
                  <option value="deposit">Dépôt</option>
                  <option value="penalty">Pénalité</option>
                  <option value="other">Autre</option>
                </select>
              </div>
            </div>
            <div class="form-group"><label>Date d'échéance *</label><input type="date" id="pf-due" required></div>
            <div class="form-group"><label>Notes</label><textarea id="pf-notes" rows="2"></textarea></div>
            <button type="submit" class="btn btn-primary btn-full">Ajouter</button>
          </form>
        `);
        $('#payment-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.post('/payments', {
              lease_id: parseInt($('#pf-lease').value),
              amount: parseFloat($('#pf-amount').value),
              type: $('#pf-type').value,
              due_date: $('#pf-due').value,
              notes: $('#pf-notes').value || null,
            });
            toast('Transaction ajoutée', 'success');
            closeModal();
            renderers.payments();
          } catch (err) { toast(err.message, 'error'); }
        });
      });

      // Pagination
      contentArea.querySelectorAll('.pagination button').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = parseInt(btn.dataset.page);
          if (p >= 1) renderers.payments(p, status);
        });
      });
    } catch (err) {
      contentArea.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔌</div><h3>Erreur</h3><p>' + err.message + '</p></div>';
    }
  };

  window.deletePayment = async (id) => {
    if (!confirm('Supprimer cette transaction ?')) return;
    try {
      await api.del(`/payments/${id}`);
      toast('Transaction supprimée', 'success');
      renderers.payments();
    } catch (err) { toast(err.message, 'error'); }
  };

  // ── Init ───────────────────────────────────────
  if (state.token && state.user) {
    showApp();
  } else {
    showLogin();
  }

})();
