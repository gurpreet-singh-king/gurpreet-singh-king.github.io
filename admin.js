/**
 * ============================================================================
 * GSK ENTERPRISE ADMIN DASHBOARD CONTROLLER
 * Author: Senior Application Security Engineer
 * Secure Supabase Authentication, RBAC, Real-time CRUD & Audit Trails
 * ============================================================================
 */

(function () {
  'use strict';

  // 1. Configuration & Supabase Initialization
  const config = window.GSK_CONFIG || {};
  let supabase = null;

  if (window.supabase && config.SUPABASE_URL && config.SUPABASE_ANON_KEY) {
    supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
  } else {
    console.warn("Supabase client not initialized. Check config.js credentials.");
  }

  // State
  let currentUser = null;
  let userRole = null; // 'super_admin' or 'editor'
  let failedLoginAttempts = 0;
  let lastActivityTime = Date.now();
  let pendingConfirmAction = null;

  // DOM Elements - Sections
  const authSection = document.getElementById('auth-section');
  const dashboardSection = document.getElementById('dashboard-section');
  const toastContainer = document.getElementById('admin-toast-container');

  // DOM Elements - Auth
  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const forgotPasswordLink = document.getElementById('forgot-password-link');
  const resetPasswordForm = document.getElementById('reset-password-form');
  const resetEmail = document.getElementById('reset-email');
  const cancelResetBtn = document.getElementById('cancel-reset-btn');
  const rateLimitNotice = document.getElementById('rate-limit-notice');
  const logoutBtn = document.getElementById('logout-btn');

  // DOM Elements - Sidebar & Header
  const adminUserEmail = document.getElementById('admin-user-email');
  const adminUserRole = document.getElementById('admin-user-role');
  const navItemTeam = document.getElementById('nav-item-team');
  const pageHeading = document.getElementById('page-heading');
  const unreadMessagesBadge = document.getElementById('unread-messages-badge');
  const navBtns = document.querySelectorAll('.nav-item-btn[data-tab]');
  const tabPanels = document.querySelectorAll('.tab-panel');

  // Modals
  const projectModal = document.getElementById('project-modal');
  const certModal = document.getElementById('cert-modal');
  const confirmModal = document.getElementById('confirm-modal');
  const confirmModalMsg = document.getElementById('confirm-modal-msg');
  const confirmActionBtn = document.getElementById('confirm-action-btn');

  // --------------------------------------------------------------------------
  // TOAST NOTIFICATIONS
  // --------------------------------------------------------------------------
  function showToast(message, type = 'info', duration = 4000) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'admin-toast';
    
    let icon = 'fa-circle-info';
    let iconColor = 'var(--cyan-primary)';
    if (type === 'success') { icon = 'fa-circle-check'; iconColor = 'var(--green-accent)'; }
    if (type === 'error') { icon = 'fa-triangle-exclamation'; iconColor = 'var(--red-accent)'; }
    if (type === 'warning') { icon = 'fa-circle-exclamation'; iconColor = 'var(--amber-accent)'; }

    toast.innerHTML = `<i class="fa-solid ${icon}" style="color: ${iconColor};"></i> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATION & SESSION LIFECYCLE
  // --------------------------------------------------------------------------
  async function checkSession() {
    if (!supabase) {
      showToast("Supabase is not configured. Please supply project credentials in config.js.", "warning", 6000);
      return;
    }

    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;

      if (session && session.user) {
        await verifyAdminPrivileges(session.user);
      } else {
        renderUnauthenticatedView();
      }
    } catch (err) {
      console.error("Session check error:", err);
      renderUnauthenticatedView();
    }
  }

  async function verifyAdminPrivileges(user) {
    try {
      // Query admin_roles table via RLS
      const { data, error } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error || !data || !data.role) {
        // User is authenticated in Supabase but NOT in admin_roles
        console.warn("Unauthorized user attempted admin access:", user.email);
        await supabase.auth.signOut();
        renderUnauthenticatedView();
        showToast("Access Denied: Your account does not possess administrator privileges.", "error", 6000);
        return;
      }

      currentUser = user;
      userRole = data.role;
      renderAuthenticatedView();
    } catch (err) {
      console.error("Error verifying admin role:", err);
      await supabase.auth.signOut();
      renderUnauthenticatedView();
      showToast("Access verification failed.", "error");
    }
  }

  function renderAuthenticatedView() {
    authSection.style.display = 'none';
    dashboardSection.style.display = 'flex';

    if (adminUserEmail) adminUserEmail.textContent = currentUser.email;
    if (adminUserRole) {
      adminUserRole.textContent = userRole.toUpperCase().replace('_', ' ');
      adminUserRole.style.color = userRole === 'super_admin' ? 'var(--cyan-primary)' : 'var(--purple-accent)';
    }

    // Role-based UI guards: Hide Super Admin tabs if Editor
    if (userRole === 'editor') {
      if (navItemTeam) navItemTeam.style.display = 'none';
    } else {
      if (navItemTeam) navItemTeam.style.display = 'block';
    }

    // Load initial data for active tab
    loadOverviewData();
    loadProfileData();
    loadProjectsData();
    loadCertificationsData();
    loadServicesData();
    loadMessagesData();
    if (userRole === 'super_admin') {
      loadAuditLogsData();
      loadTeamData();
    }

    showToast(`Welcome back, ${currentUser.email}`, 'success');
  }

  function renderUnauthenticatedView() {
    currentUser = null;
    userRole = null;
    authSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
  }

  // --------------------------------------------------------------------------
  // LOGIN & RATE LIMITING
  // --------------------------------------------------------------------------
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (failedLoginAttempts >= 5) {
        showToast("Too many failed attempts. Login locked for 60 seconds.", "error");
        return;
      }

      const email = loginEmail.value.trim();
      const password = loginPassword.value;

      if (!supabase) {
        showToast("Supabase is not configured. Set URL and anon key in config.js.", "error");
        return;
      }

      const submitBtn = document.getElementById('login-submit-btn');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...';

      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        failedLoginAttempts = 0;
        await verifyAdminPrivileges(data.user);
      } catch (err) {
        failedLoginAttempts++;
        console.error("Login failed:", err.message);
        showToast(`Authentication failed: ${err.message}`, "error");

        if (failedLoginAttempts >= 5) {
          if (rateLimitNotice) rateLimitNotice.style.display = 'inline';
          setTimeout(() => {
            failedLoginAttempts = 0;
            if (rateLimitNotice) rateLimitNotice.style.display = 'none';
          }, 60000);
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Authenticate & Enter';
      }
    });
  }

  // Forgot password handler
  if (forgotPasswordLink && resetPasswordForm) {
    forgotPasswordLink.addEventListener('click', (e) => {
      e.preventDefault();
      loginForm.style.display = 'none';
      resetPasswordForm.style.display = 'block';
    });

    cancelResetBtn.addEventListener('click', () => {
      resetPasswordForm.style.display = 'none';
      loginForm.style.display = 'block';
    });

    resetPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = resetEmail.value.trim();
      if (!supabase) return;

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        showToast("Password reset link sent to your email address.", "success", 6000);
        resetPasswordForm.style.display = 'none';
        loginForm.style.display = 'block';
      } catch (err) {
        showToast(`Reset error: ${err.message}`, "error");
      }
    });
  }

  // Logout handler
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (supabase) {
        await supabase.auth.signOut();
      }
      renderUnauthenticatedView();
      showToast("Logged out securely.", "info");
    });
  }

  // --------------------------------------------------------------------------
  // INACTIVITY TIMEOUT CHECKER
  // --------------------------------------------------------------------------
  window.addEventListener('mousemove', () => lastActivityTime = Date.now());
  window.addEventListener('keydown', () => lastActivityTime = Date.now());

  setInterval(async () => {
    if (!currentUser) return;
    const timeoutMs = (config.SESSION_TIMEOUT_MINUTES || 60) * 60 * 1000;
    if (Date.now() - lastActivityTime > timeoutMs) {
      if (supabase) await supabase.auth.signOut();
      renderUnauthenticatedView();
      showToast("Session expired due to inactivity. Please log in again.", "warning", 6000);
    }
  }, 60000);

  // --------------------------------------------------------------------------
  // NAVIGATION & TAB SWITCHING
  // --------------------------------------------------------------------------
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.add('active');

      if (pageHeading) {
        pageHeading.innerHTML = btn.innerHTML;
      }
    });
  });

  // --------------------------------------------------------------------------
  // 1. OVERVIEW DATA LOADER
  // --------------------------------------------------------------------------
  async function loadOverviewData() {
    if (!supabase) return;

    try {
      const [pRes, cRes, mRes, aRes] = await Promise.all([
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('certifications').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('is_read', false),
        supabase.from('audit_logs').select('id', { count: 'exact', head: true })
      ]);

      const countProjects = document.getElementById('count-projects');
      const countCerts = document.getElementById('count-certs');
      const countMessages = document.getElementById('count-messages');
      const countLogs = document.getElementById('count-logs');

      if (countProjects && pRes.count !== null) countProjects.textContent = pRes.count;
      if (countCerts && cRes.count !== null) countCerts.textContent = cRes.count;
      if (countMessages && mRes.count !== null) {
        countMessages.textContent = mRes.count;
        if (unreadMessagesBadge) {
          unreadMessagesBadge.textContent = mRes.count;
          unreadMessagesBadge.style.display = mRes.count > 0 ? 'inline-flex' : 'none';
        }
      }
      if (countLogs && aRes.count !== null) countLogs.textContent = aRes.count;
    } catch (e) {
      console.error("Overview counts load error:", e);
    }
  }

  // --------------------------------------------------------------------------
  // 2. PROFILE & IDENTITY MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadProfileData() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('profiles').select('*').limit(1).single();
      if (error) throw error;
      if (!data) return;

      document.getElementById('prof-fullname').value = data.full_name || '';
      document.getElementById('prof-brand').value = data.brand_name || '';
      document.getElementById('prof-title').value = data.title || '';
      document.getElementById('prof-headline-primary').value = data.headline_primary || '';
      document.getElementById('prof-headline-secondary').value = data.headline_secondary || '';
      document.getElementById('prof-bio').value = data.bio || '';
      document.getElementById('prof-quote').value = data.philosophy_quote || '';
      document.getElementById('prof-email').value = data.email || '';
      document.getElementById('prof-phone').value = data.phone || '';
      document.getElementById('prof-location').value = data.location || '';
      document.getElementById('prof-status-badge').value = data.status_badge || '';
    } catch (err) {
      console.error("Error loading profile:", err);
    }
  }

  const saveProfileBtn = document.getElementById('save-profile-btn');
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', async () => {
      if (!supabase) return;

      const updatedProfile = {
        full_name: document.getElementById('prof-fullname').value.trim(),
        brand_name: document.getElementById('prof-brand').value.trim(),
        title: document.getElementById('prof-title').value.trim(),
        headline_primary: document.getElementById('prof-headline-primary').value.trim(),
        headline_secondary: document.getElementById('prof-headline-secondary').value.trim(),
        bio: document.getElementById('prof-bio').value.trim(),
        philosophy_quote: document.getElementById('prof-quote').value.trim(),
        email: document.getElementById('prof-email').value.trim(),
        phone: document.getElementById('prof-phone').value.trim(),
        location: document.getElementById('prof-location').value.trim(),
        status_badge: document.getElementById('prof-status-badge').value.trim()
      };

      try {
        saveProfileBtn.disabled = true;
        saveProfileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

        const { error } = await supabase.from('profiles').update(updatedProfile).eq('id', 'a0000000-0000-0000-0000-000000000001');
        if (error) throw error;

        showToast("Profile successfully updated in PostgreSQL database!", "success");
      } catch (err) {
        showToast(`Failed to update profile: ${err.message}`, "error");
      } finally {
        saveProfileBtn.disabled = false;
        saveProfileBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Profile Changes';
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. PROJECTS SHOWCASE MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadProjectsData() {
    if (!supabase) return;
    const tbody = document.getElementById('projects-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('projects').select('*').order('display_order', { ascending: true });
      if (error) throw error;

      tbody.innerHTML = '';
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-dim);">No projects found.</td></tr>';
        return;
      }

      data.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <strong>${escapeHtml(p.title)}</strong>
            <div style="font-size: 0.8rem; color: var(--text-dim);">${escapeHtml(p.brand)}</div>
          </td>
          <td><span class="badge badge-info">${escapeHtml(p.category)}</span></td>
          <td><span class="badge badge-warning">${escapeHtml(p.badge)}</span></td>
          <td>
            <span class="badge ${p.is_published ? 'badge-success' : 'badge-danger'}">
              ${p.is_published ? 'Published' : 'Draft'}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 0.5rem;">
              <button class="btn btn-secondary btn-sm edit-proj-btn" data-id="${p.id}">
                <i class="fa-solid fa-pen"></i> Edit
              </button>
              <button class="btn btn-danger btn-sm del-proj-btn" data-id="${p.id}" data-title="${escapeHtml(p.title)}">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Attach event listeners
      tbody.querySelectorAll('.edit-proj-btn').forEach(btn => {
        btn.addEventListener('click', () => editProject(btn.getAttribute('data-id'), data));
      });
      tbody.querySelectorAll('.del-proj-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const title = btn.getAttribute('data-title');
          requestConfirm(`Are you sure you want to delete project "${title}"? This cannot be undone.`, async () => {
            await deleteProject(id);
          });
        });
      });
    } catch (err) {
      console.error("Error loading projects:", err);
    }
  }

  function editProject(id, projectList) {
    const p = projectList.find(item => item.id === id);
    if (!p) return;

    document.getElementById('modal-project-heading').textContent = "Edit Project";
    document.getElementById('proj-id').value = p.id;
    document.getElementById('proj-title').value = p.title || '';
    document.getElementById('proj-slug').value = p.slug || '';
    document.getElementById('proj-brand').value = p.brand || '';
    document.getElementById('proj-category').value = p.category || 'web';
    document.getElementById('proj-badge').value = p.badge || '';
    document.getElementById('proj-summary').value = p.summary || '';
    document.getElementById('proj-features').value = Array.isArray(p.features) ? p.features.join(', ') : '';
    document.getElementById('proj-tech').value = p.technologies || '';
    document.getElementById('proj-status').value = p.status || '';
    document.getElementById('proj-published').checked = !!p.is_published;

    projectModal.classList.add('active');
  }

  const addProjectBtn = document.getElementById('add-project-btn');
  if (addProjectBtn) {
    addProjectBtn.addEventListener('click', () => {
      document.getElementById('modal-project-heading').textContent = "Add New Project";
      document.getElementById('project-form').reset();
      document.getElementById('proj-id').value = '';
      projectModal.classList.add('active');
    });
  }

  const projectForm = document.getElementById('project-form');
  if (projectForm) {
    projectForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!supabase) return;

      const id = document.getElementById('proj-id').value;
      const featuresRaw = document.getElementById('proj-features').value;
      const featuresArray = featuresRaw.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        title: document.getElementById('proj-title').value.trim(),
        slug: document.getElementById('proj-slug').value.trim(),
        brand: document.getElementById('proj-brand').value.trim(),
        category: document.getElementById('proj-category').value,
        badge: document.getElementById('proj-badge').value.trim(),
        summary: document.getElementById('proj-summary').value.trim(),
        features: featuresArray,
        technologies: document.getElementById('proj-tech').value.trim(),
        status: document.getElementById('proj-status').value.trim(),
        is_published: document.getElementById('proj-published').checked
      };

      try {
        let error = null;
        if (id) {
          const res = await supabase.from('projects').update(payload).eq('id', id);
          error = res.error;
        } else {
          const res = await supabase.from('projects').insert([payload]);
          error = res.error;
        }

        if (error) throw error;
        showToast("Project saved successfully!", "success");
        projectModal.classList.remove('active');
        loadProjectsData();
        loadOverviewData();
      } catch (err) {
        showToast(`Error saving project: ${err.message}`, "error");
      }
    });
  }

  async function deleteProject(id) {
    if (!supabase) return;
    try {
      const { error } = await supabase.from('projects').delete().eq('id', id);
      if (error) throw error;
      showToast("Project deleted.", "success");
      loadProjectsData();
      loadOverviewData();
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, "error");
    }
  }

  // --------------------------------------------------------------------------
  // 4. CERTIFICATIONS & DIPLOMAS MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadCertificationsData() {
    if (!supabase) return;
    const tbody = document.getElementById('certs-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('certifications').select('*').order('display_order', { ascending: true });
      if (error) throw error;

      tbody.innerHTML = '';
      data.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${escapeHtml(c.title)}</strong></td>
          <td>${escapeHtml(c.issuer)}</td>
          <td>
            <span class="badge ${c.status === 'verified' ? 'badge-success' : 'badge-warning'}">
              ${c.status === 'verified' ? 'Verified' : 'Ongoing'}
            </span>
          </td>
          <td>${c.display_order}</td>
          <td>
            <div style="display: flex; gap: 0.5rem;">
              <button class="btn btn-secondary btn-sm edit-cert-btn" data-id="${c.id}">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="btn btn-danger btn-sm del-cert-btn" data-id="${c.id}" data-title="${escapeHtml(c.title)}">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll('.del-cert-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const title = btn.getAttribute('data-title');
          requestConfirm(`Delete credential "${title}"?`, async () => {
            const { error } = await supabase.from('certifications').delete().eq('id', id);
            if (error) showToast(error.message, "error");
            else {
              showToast("Credential deleted.", "success");
              loadCertificationsData();
            }
          });
        });
      });
    } catch (err) {
      console.error("Error loading certs:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 5. SERVICES (20) MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadServicesData() {
    if (!supabase) return;
    const tbody = document.getElementById('services-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('services').select('*').order('service_number', { ascending: true });
      if (error) throw error;

      tbody.innerHTML = '';
      data.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>#${s.service_number}</strong></td>
          <td>
            <div style="font-weight: 600;">${escapeHtml(s.title)}</div>
            <div style="font-size: 0.82rem; color: var(--text-dim);">${escapeHtml(s.description)}</div>
          </td>
          <td>
            <span class="badge ${s.status === 'available' ? 'badge-success' : 'badge-warning'}">
              ${s.status === 'available' ? 'Available' : 'Developing'}
            </span>
          </td>
          <td>
            <button class="btn btn-secondary btn-sm toggle-service-btn" data-id="${s.id}" data-current="${s.status}">
              Toggle to ${s.status === 'available' ? 'Developing' : 'Available'}
            </button>
          </td>
        `;
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll('.toggle-service-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const current = btn.getAttribute('data-current');
          const next = current === 'available' ? 'developing' : 'available';

          const { error } = await supabase.from('services').update({ status: next }).eq('id', id);
          if (error) showToast(error.message, "error");
          else {
            showToast("Service availability status updated.", "success");
            loadServicesData();
          }
        });
      });
    } catch (err) {
      console.error("Error loading services:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 6. MESSAGES INBOX
  // --------------------------------------------------------------------------
  async function loadMessagesData() {
    if (!supabase) return;
    const tbody = document.getElementById('messages-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
      if (error) throw error;

      tbody.innerHTML = '';
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-dim);">No messages in inbox.</td></tr>';
        return;
      }

      data.forEach(m => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${escapeHtml(m.full_name)}</strong></td>
          <td><a href="mailto:${escapeHtml(m.email)}" style="color: var(--cyan-primary);">${escapeHtml(m.email)}</a></td>
          <td>
            <div><strong>${escapeHtml(m.subject)}</strong></div>
            <div style="font-size: 0.82rem; color: var(--text-sub); margin-top: 0.2rem;">${escapeHtml(m.message)}</div>
          </td>
          <td><span style="font-family: var(--font-mono); font-size: 0.8rem;">${new Date(m.created_at).toLocaleDateString()}</span></td>
          <td>
            <span class="badge ${m.is_read ? 'badge-info' : 'badge-warning'}">
              ${m.is_read ? 'Read' : 'New'}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 0.5rem;">
              <button class="btn btn-secondary btn-sm toggle-read-btn" data-id="${m.id}" data-read="${m.is_read}">
                <i class="fa-solid ${m.is_read ? 'fa-envelope' : 'fa-envelope-open'}"></i>
              </button>
              ${userRole === 'super_admin' ? `
                <button class="btn btn-danger btn-sm del-msg-btn" data-id="${m.id}">
                  <i class="fa-solid fa-trash"></i>
                </button>
              ` : ''}
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll('.toggle-read-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const isRead = btn.getAttribute('data-read') === 'true';
          await supabase.from('contact_messages').update({ is_read: !isRead }).eq('id', id);
          loadMessagesData();
          loadOverviewData();
        });
      });

      tbody.querySelectorAll('.del-msg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          requestConfirm("Permanently delete this message?", async () => {
            await supabase.from('contact_messages').delete().eq('id', id);
            showToast("Message deleted.", "info");
            loadMessagesData();
            loadOverviewData();
          });
        });
      });
    } catch (err) {
      console.error("Error loading messages:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 7. AUDIT LOGS VIEWER (SUPER ADMIN ONLY)
  // --------------------------------------------------------------------------
  async function loadAuditLogsData() {
    if (!supabase || userRole !== 'super_admin') return;
    const tbody = document.getElementById('audit-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;

      tbody.innerHTML = '';
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-dim);">No audit events recorded yet.</td></tr>';
        return;
      }

      data.forEach(log => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-family: var(--font-mono); font-size: 0.78rem;">${new Date(log.created_at).toLocaleString()}</td>
          <td>${escapeHtml(log.admin_email)}</td>
          <td><span class="badge badge-info">${escapeHtml(log.action)}</span></td>
          <td><code>${escapeHtml(log.table_name)}</code></td>
          <td style="font-size: 0.8rem; font-family: var(--font-mono); color: var(--text-dim); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${log.new_values ? escapeHtml(JSON.stringify(log.new_values)) : (log.old_values ? 'Deleted' : '')}
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error("Error loading audit logs:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 8. TEAM & RBAC MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadTeamData() {
    if (!supabase || userRole !== 'super_admin') return;
    const tbody = document.getElementById('team-table-body');
    if (!tbody) return;

    try {
      const { data, error } = await supabase.from('admin_roles').select('*').order('created_at', { ascending: true });
      if (error) throw error;

      tbody.innerHTML = '';
      data.forEach(member => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${escapeHtml(member.email)}</strong></td>
          <td>
            <span class="badge ${member.role === 'super_admin' ? 'badge-info' : 'badge-warning'}">
              ${member.role.toUpperCase()}
            </span>
          </td>
          <td style="font-family: var(--font-mono); font-size: 0.8rem;">${new Date(member.created_at).toLocaleDateString()}</td>
          <td>
            ${member.user_id !== currentUser.id ? `
              <button class="btn btn-danger btn-sm revoke-role-btn" data-email="${escapeHtml(member.email)}">
                Revoke
              </button>
            ` : '<span style="color: var(--text-dim); font-size: 0.8rem;">Current Account</span>'}
          </td>
        `;
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll('.revoke-role-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const email = btn.getAttribute('data-email');
          requestConfirm(`Revoke administrator privileges for ${email}?`, async () => {
            const { data, error } = await supabase.rpc('revoke_admin_role', { target_email: email });
            if (error) showToast(error.message, "error");
            else {
              showToast(data || "Role revoked.", "success");
              loadTeamData();
            }
          });
        });
      });
    } catch (err) {
      console.error("Error loading team:", err);
    }
  }

  const grantEditorBtn = document.getElementById('grant-editor-btn');
  if (grantEditorBtn) {
    grantEditorBtn.addEventListener('click', async () => {
      const emailInput = document.getElementById('new-editor-email');
      const email = emailInput ? emailInput.value.trim() : '';
      if (!email) {
        showToast("Enter a valid user email address.", "error");
        return;
      }

      try {
        const { data, error } = await supabase.rpc('assign_editor_role', { editor_email: email });
        if (error) throw error;
        showToast(data || "Editor access granted.", "success");
        if (emailInput) emailInput.value = '';
        loadTeamData();
      } catch (err) {
        showToast(`Failed to assign role: ${err.message}`, "error");
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. BACKUP & EXPORT
  // --------------------------------------------------------------------------
  const exportBtn = document.getElementById('export-db-json-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      if (!supabase) return;

      try {
        exportBtn.disabled = true;
        exportBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exporting Database...';

        const [prof, edu, certs, exp, proj, serv, msgs, setts] = await Promise.all([
          supabase.from('profiles').select('*'),
          supabase.from('education').select('*'),
          supabase.from('certifications').select('*'),
          supabase.from('experiences').select('*'),
          supabase.from('projects').select('*'),
          supabase.from('services').select('*'),
          supabase.from('contact_messages').select('*'),
          supabase.from('website_settings').select('*')
        ]);

        const fullExport = {
          metadata: {
            brand: "GSK – Gurpreet Singh",
            export_timestamp: new Date().toISOString(),
            exported_by: currentUser.email,
            version: "2.0.0-enterprise"
          },
          tables: {
            profiles: prof.data || [],
            education: edu.data || [],
            certifications: certs.data || [],
            experiences: exp.data || [],
            projects: proj.data || [],
            services: serv.data || [],
            contact_messages: msgs.data || [],
            website_settings: setts.data || []
          }
        };

        const blob = new Blob([JSON.stringify(fullExport, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gsk_database_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast("Database backup downloaded successfully!", "success");
      } catch (err) {
        showToast(`Export failed: ${err.message}`, "error");
      } finally {
        exportBtn.disabled = false;
        exportBtn.innerHTML = '<i class="fa-solid fa-file-export"></i> Download Database JSON Backup';
      }
    });
  }

  // --------------------------------------------------------------------------
  // CONFIRMATION MODAL HELPER
  // --------------------------------------------------------------------------
  function requestConfirm(message, actionCallback) {
    if (!confirmModal) {
      if (confirm(message)) actionCallback();
      return;
    }
    confirmModalMsg.textContent = message;
    pendingConfirmAction = actionCallback;
    confirmModal.classList.add('active');
  }

  if (confirmActionBtn) {
    confirmActionBtn.addEventListener('click', async () => {
      if (pendingConfirmAction) {
        await pendingConfirmAction();
        pendingConfirmAction = null;
      }
      confirmModal.classList.remove('active');
    });
  }

  // Close modals on click
  document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-modal.active').forEach(m => m.classList.remove('active'));
    });
  });

  // Refresh buttons
  const refreshMessagesBtn = document.getElementById('refresh-messages-btn');
  if (refreshMessagesBtn) refreshMessagesBtn.addEventListener('click', loadMessagesData);

  const refreshAuditBtn = document.getElementById('refresh-audit-btn');
  if (refreshAuditBtn) refreshAuditBtn.addEventListener('click', loadAuditLogsData);

  // Initialize
  checkSession();
})();
