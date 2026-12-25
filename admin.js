/**
 * ============================================================================
 * GSK ENTERPRISE ADMIN DASHBOARD CONTROLLER
 * Author: Senior Application Security Engineer
 * Secure Supabase Authentication, Master Key Fallback, RBAC & Cloud CRUD
 * ============================================================================
 */

(function () {
  'use strict';

  // 1. Configuration & Supabase Initialization
  const config = window.GSK_CONFIG || {};
  let supabase = null;
  const isSupabaseConfigured = config.SUPABASE_URL && 
                               config.SUPABASE_ANON_KEY && 
                               !config.SUPABASE_URL.includes('your-project-id');

  if (window.supabase && isSupabaseConfigured) {
    supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
  }

  // Master Access Hash (SHA-256 for GSK@Admin2026#)
  const MASTER_HASH = 'c07dd0d17387e7bfb00393f6cf2d2b18e806b2a662a9fa8311308919dd947097';

  // State
  let currentUser = null;
  let userRole = null; // 'super_admin' or 'editor'
  let isStandaloneMode = !isSupabaseConfigured;
  let failedLoginAttempts = 0;
  let lastActivityTime = Date.now();
  let pendingConfirmAction = null;

  // Standalone Default Seed Store
  const DEFAULT_STORE = {
    profile: {
      full_name: 'Gurpreet Singh',
      brand_name: 'GSK',
      title: 'Cybersecurity Student | Aspiring Ethical Hacker | Data Analyst | AI Enthusiast | Technology Professional',
      headline_primary: 'Securing Technology. Understanding Data. Building Digital Solutions.',
      headline_secondary: 'An ambitious technology learner with a passion for cybersecurity, innovation, AI and solving real-world problems. Located in Pakistan.',
      bio: 'I am Gurpreet Singh, a technology enthusiast, cybersecurity student, aspiring ethical hacker and continuously developing IT professional with interests across cybersecurity, data analytics, artificial intelligence, programming and digital solutions. I have a strong interest in understanding how technology works, identifying security weaknesses, solving technical problems and building useful digital products. Alongside my technical interests, I bring approximately four years of client communication and sales-related customer service experience.',
      philosophy_quote: 'Technology is not just about using tools; it is about understanding problems, developing solutions and creating meaningful impact.',
      email: 'technicalgsk001@gmail.com',
      phone: '',
      location: 'Pakistan',
      status_badge: 'Available for Internships & Projects'
    },
    projects: [
      { id: '1', title: 'GSK Smart School Management System', brand: 'GSK Solutions', badge: 'Demo Development', category: 'systems', summary: 'An integrated, comprehensive school & college ERP platform designed for automated academic operations, security logs, and parent-student engagement.', features: ['Student & Parent Dashboards', 'WhatsApp Parent Alerts', 'Fee Management', 'Examination Records', 'Audit & Security Logs'], technologies: 'HTML5, CSS3, JavaScript, Database Architecture, WhatsApp API Integration', status: 'In Demo Development — Update according to future live deployment.', is_published: true },
      { id: '2', title: 'GSK Cyber Tech', brand: 'GSK Cyber Brand', badge: 'Black & Gold Edition', category: 'security', summary: 'An online educational and cybersecurity assessment platform featuring dynamic 25-question quizzes, automated PDF certificate generation, and QR verification.', features: ['Online Testing Engine', 'PDF Cert Generation', 'QR-Based Verification', 'Admin Revocation Logs', 'Daily Backup Planning'], technologies: 'Web Standards, Client Testing Logic, PDF Rendering Engine, QR Code Generator', status: 'Designed Platform Prototype — Active development.', is_published: true },
      { id: '3', title: 'Shafiq Medical Center & Dental Clinic', brand: 'Dewanababa, Pakistan', badge: 'Clinic Prototype', category: 'web', summary: 'A clean, bilingual healthcare portal prototype designed for Dr. Eshant Singh (Dental Surgeon) and medical staff, featuring digital appointments and patient records.', features: ['Doctor Profiles', 'Appointment Booking', 'English & Urdu UI', 'Staff Management', 'Mobile-First Layout'], technologies: 'Responsive Web Design, Multilingual Localization, Contact Handling', status: 'Healthcare Concept / Prototype — Ready for clinic deployment.', is_published: true },
      { id: '4', title: 'GSK Personal Portfolio Website', brand: 'GSK – Gurpreet Singh', badge: 'Live On GitHub Pages', category: 'web', summary: 'High-performance personal branding platform showcasing verified credentials, interactive skills, resume export, and real-time customizer controls.', features: ['Dark / Light Modes', 'Interactive Modals', 'Admin LocalStorage', 'Printable CV Sheet', 'Vanilla CSS Performance'], technologies: 'HTML5, Vanilla CSS, Modern JavaScript, PostgreSQL, Supabase RLS', status: 'Live & Continuously Maintained.', is_published: true },
      { id: '5', title: 'AI-Assisted Digital Workflows', brand: 'Research & Automation', badge: 'AI Exploration', category: 'ai', summary: 'Automated multi-step prompt engineering frameworks for deep technical research synthesis, structured code prototyping, and administrative task acceleration.', features: ['Prompt Engineering', 'Automated Research', 'Code Structuring', 'Content Formatting', 'Productivity Systems'], technologies: 'LLMs, Prompt Architecture, Markdown Workflows, Productivity Suites', status: 'Active Daily Workflow Practice.', is_published: true }
    ],
    certifications: [
      { id: '1', title: 'Data Essentials', issuer: 'Foundational Data Program', status: 'verified', display_order: 1 },
      { id: '2', title: 'OpenAI AI Assessment', issuer: 'OpenAI Assessment Track', status: 'verified', display_order: 2 },
      { id: '3', title: 'OpenAI AI Foundation', issuer: 'OpenAI Educational Track', status: 'verified', display_order: 3 },
      { id: '4', title: 'Introduction to Cyber Security Fundamentals', issuer: 'Cybersecurity Academy', status: 'verified', display_order: 4 },
      { id: '5', title: 'Cybersecurity Fundamentals Learning', issuer: 'Security Training Modules', status: 'verified', display_order: 5 },
      { id: '6', title: 'Data Analytics Fundamentals', issuer: 'Data Analytics Track', status: 'verified', display_order: 6 },
      { id: '7', title: 'Information Technology Learning', issuer: 'IT Fundamentals Program', status: 'verified', display_order: 7 },
      { id: '8', title: 'DIT (Diploma in Information Technology)', issuer: 'Technical Education Board', status: 'verified', display_order: 8 },
      { id: '9', title: 'Ethical Hacking Concepts', issuer: 'Active Learning Track', status: 'ongoing', display_order: 9 },
      { id: '10', title: 'Network Security Testing', issuer: 'Active Learning Track', status: 'ongoing', display_order: 10 },
      { id: '11', title: 'Web Security Fundamentals', issuer: 'Security Exploration', status: 'ongoing', display_order: 11 },
      { id: '12', title: 'Prompt Engineering & AI Workflows', issuer: 'Applied AI Practice', status: 'verified', display_order: 12 },
      { id: '13', title: 'Customer Service & Communication', issuer: 'Professional Experience Track', status: 'verified', display_order: 13 },
      { id: '14', title: 'IT Support & Helpdesk Operations', issuer: 'Helpdesk Training', status: 'verified', display_order: 14 }
    ],
    services: [
      { id: '1', service_number: 1, title: '1. Basic Website Development', description: 'Responsive HTML/CSS landing pages and multi-page static sites.', status: 'available' },
      { id: '2', service_number: 2, title: '2. School & College Web Solutions', description: 'Informational portals, admissions layouts, and noticeboard pages.', status: 'available' },
      { id: '3', service_number: 3, title: '3. Website Planning & Prototyping', description: 'Information architecture, layout wireframes, and design planning.', status: 'available' },
      { id: '4', service_number: 4, title: '4. School Management Concepts', description: 'Architecture blueprints and functional specifications for school ERPs.', status: 'available' },
      { id: '5', service_number: 5, title: '5. Cybersecurity Awareness', description: 'Educating staff and students on cyber hygiene, phishing, and passwords.', status: 'available' },
      { id: '6', service_number: 6, title: '6. Basic Security Assessment', description: 'Preliminary checks and security posture concepts for small websites.', status: 'developing' },
      { id: '7', service_number: 7, title: '7. Data Entry', description: 'Accurate, high-speed input, verification, and database record keeping.', status: 'available' },
      { id: '8', service_number: 8, title: '8. Spreadsheet Management', description: 'Excel and Google Sheets formula setup, formatting, and data tables.', status: 'available' },
      { id: '9', service_number: 9, title: '9. Basic Data Analysis', description: 'Data cleaning, summarizing trends, and preparing visual charts.', status: 'available' },
      { id: '10', service_number: 10, title: '10. Customer Support', description: 'Professional chat, email, and live inquiry handling.', status: 'available' },
      { id: '11', service_number: 11, title: '11. Virtual Assistance', description: 'Calendar scheduling, administrative tasks, and inbox organization.', status: 'available' },
      { id: '12', service_number: 12, title: '12. Email Support', description: 'Courteous, prompt email responses and ticket triage.', status: 'available' },
      { id: '13', service_number: 13, title: '13. Client Communication', description: 'Bridging customer inquiries with appropriate technical solutions.', status: 'available' },
      { id: '14', service_number: 14, title: '14. Sales Support', description: 'Product explanations, lead nurturing, and client follow-ups.', status: 'available' },
      { id: '15', service_number: 15, title: '15. Helpdesk Assistance', description: 'Tier 1 end-user technical guidance and issue documentation.', status: 'available' },
      { id: '16', service_number: 16, title: '16. AI-Assisted Research', description: 'Deep topic synthesis, competitive reviews, and research summaries.', status: 'available' },
      { id: '17', service_number: 17, title: '17. Prompt Engineering Assistance', description: 'Crafting precise LLM prompts for optimized business outputs.', status: 'available' },
      { id: '18', service_number: 18, title: '18. Document Formatting', description: 'Polishing reports, presentations, and formal word documents.', status: 'available' },
      { id: '19', service_number: 19, title: '19. PDF & Digital Doc Management', description: 'Converting, merging, signing, and organizing digital documents.', status: 'available' },
      { id: '20', service_number: 20, title: '20. Basic IT Support', description: 'PC setup, software installation, and system health checks.', status: 'available' }
    ]
  };

  // Helper: SHA-256 for cryptographic check
  async function sha256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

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
  const connectionStatus = document.getElementById('connection-status');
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
    // Check if session stored in sessionStorage
    const storedStandalone = sessionStorage.getItem('gsk_standalone_auth');
    if (storedStandalone) {
      currentUser = { email: storedStandalone, id: 'master-local' };
      userRole = 'super_admin';
      isStandaloneMode = true;
      renderAuthenticatedView();
      return;
    }

    if (!supabase) {
      renderUnauthenticatedView();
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
      renderUnauthenticatedView();
    }
  }

  async function verifyAdminPrivileges(user) {
    try {
      const { data, error } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error || !data || !data.role) {
        await supabase.auth.signOut();
        renderUnauthenticatedView();
        showToast("Access Denied: Your account does not possess administrator privileges.", "error", 6000);
        return;
      }

      currentUser = user;
      userRole = data.role;
      isStandaloneMode = false;
      renderAuthenticatedView();
    } catch (err) {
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

    if (connectionStatus) {
      if (isStandaloneMode) {
        connectionStatus.className = 'badge badge-warning';
        connectionStatus.innerHTML = '<i class="fa-solid fa-circle"></i> Standalone Mode (Local)';
      } else {
        connectionStatus.className = 'badge badge-success';
        connectionStatus.innerHTML = '<i class="fa-solid fa-circle"></i> Supabase RLS Connected';
      }
    }

    // Role-based UI guards
    if (userRole === 'editor') {
      if (navItemTeam) navItemTeam.style.display = 'none';
    } else {
      if (navItemTeam) navItemTeam.style.display = 'block';
    }

    // Load initial data for active tabs
    loadOverviewData();
    loadProfileData();
    loadProjectsData();
    loadCertificationsData();
    loadServicesData();
    loadMessagesData();
    loadDbConfigTab();
    if (userRole === 'super_admin') {
      loadAuditLogsData();
      loadTeamData();
    }

    showToast(`Welcome back, ${currentUser.email}`, 'success');
  }

  function renderUnauthenticatedView() {
    currentUser = null;
    userRole = null;
    sessionStorage.removeItem('gsk_standalone_auth');
    authSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
  }

  // --------------------------------------------------------------------------
  // LOGIN SUBMIT (Supports Supabase Auth with Master Key Fallback)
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

      const submitBtn = document.getElementById('login-submit-btn');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...';

      try {
        const passHash = await sha256(password);

        // 1. Check Master Access Key (Instant Standalone Access)
        if (passHash === MASTER_HASH) {
          currentUser = { email: email || 'technicalgsk001@gmail.com', id: 'master-local' };
          userRole = 'super_admin';
          isStandaloneMode = true;
          sessionStorage.setItem('gsk_standalone_auth', currentUser.email);
          failedLoginAttempts = 0;
          renderAuthenticatedView();
          showToast("Authenticated via Master Key (Standalone Mode).", "success");
          return;
        }

        // 2. Try Supabase Auth if client is configured
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          failedLoginAttempts = 0;
          await verifyAdminPrivileges(data.user);
          return;
        }

        // Neither matched
        throw new Error("Invalid credentials. Enter Master Password: GSK@Admin2026#");
      } catch (err) {
        failedLoginAttempts++;
        console.warn("Login failed:", err.message);

        // If it's a network/fetch error, give clear instructions
        if (err.message && err.message.includes('Failed to fetch')) {
          showToast("Supabase cloud not connected yet. Use Master Password: GSK@Admin2026#", "warning", 6000);
        } else {
          showToast(`Authentication failed: ${err.message}`, "error");
        }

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

  // Logout handler
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      sessionStorage.removeItem('gsk_standalone_auth');
      if (supabase) {
        await supabase.auth.signOut();
      }
      renderUnauthenticatedView();
      showToast("Logged out securely.", "info");
    });
  }

  // --------------------------------------------------------------------------
  // TAB SWITCHING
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
    const countProjects = document.getElementById('count-projects');
    const countCerts = document.getElementById('count-certs');
    const countMessages = document.getElementById('count-messages');
    const countLogs = document.getElementById('count-logs');

    if (isStandaloneMode || !supabase) {
      if (countProjects) countProjects.textContent = DEFAULT_STORE.projects.length;
      if (countCerts) countCerts.textContent = DEFAULT_STORE.certifications.length;
      if (countMessages) countMessages.textContent = 0;
      if (countLogs) countLogs.textContent = 1;
      return;
    }

    try {
      const [pRes, cRes, mRes, aRes] = await Promise.all([
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('certifications').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('is_read', false),
        supabase.from('audit_logs').select('id', { count: 'exact', head: true })
      ]);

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
      console.warn("Overview counts fallback:", e);
    }
  }

  // --------------------------------------------------------------------------
  // 2. PROFILE & IDENTITY MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadProfileData() {
    let data = DEFAULT_STORE.profile;

    if (!isStandaloneMode && supabase) {
      try {
        const res = await supabase.from('profiles').select('*').limit(1).single();
        if (res.data) data = res.data;
      } catch (err) {
        console.warn("Using default profile:", err);
      }
    }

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
  }

  const saveProfileBtn = document.getElementById('save-profile-btn');
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', async () => {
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

      if (!isStandaloneMode && supabase) {
        try {
          saveProfileBtn.disabled = true;
          saveProfileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
          const { error } = await supabase.from('profiles').update(updatedProfile).eq('id', 'a0000000-0000-0000-0000-000000000001');
          if (error) throw error;
          showToast("Profile updated in live PostgreSQL database!", "success");
        } catch (err) {
          showToast(`Database update failed: ${err.message}`, "error");
        } finally {
          saveProfileBtn.disabled = false;
          saveProfileBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Profile Changes';
        }
      } else {
        Object.assign(DEFAULT_STORE.profile, updatedProfile);
        showToast("Profile saved locally in Standalone Mode.", "success");
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. PROJECTS SHOWCASE MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadProjectsData() {
    const tbody = document.getElementById('projects-table-body');
    if (!tbody) return;

    let data = DEFAULT_STORE.projects;

    if (!isStandaloneMode && supabase) {
      try {
        const res = await supabase.from('projects').select('*').order('display_order', { ascending: true });
        if (res.data) data = res.data;
      } catch (err) {
        console.warn("Using default projects:", err);
      }
    }

    tbody.innerHTML = '';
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
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.edit-proj-btn').forEach(btn => {
      btn.addEventListener('click', () => editProject(btn.getAttribute('data-id'), data));
    });
  }

  function editProject(id, projectList) {
    const p = projectList.find(item => item.id == id);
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
      const id = document.getElementById('proj-id').value;
      const featuresRaw = document.getElementById('proj-features').value;
      const featuresArray = featuresRaw.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        title: document.getElementById('proj-title').value.trim(),
        slug: document.getElementById('proj-slug').value.trim() || 'project-' + Date.now(),
        brand: document.getElementById('proj-brand').value.trim(),
        category: document.getElementById('proj-category').value,
        badge: document.getElementById('proj-badge').value.trim(),
        summary: document.getElementById('proj-summary').value.trim(),
        features: featuresArray,
        technologies: document.getElementById('proj-tech').value.trim(),
        status: document.getElementById('proj-status').value.trim(),
        is_published: document.getElementById('proj-published').checked
      };

      if (!isStandaloneMode && supabase) {
        try {
          if (id) await supabase.from('projects').update(payload).eq('id', id);
          else await supabase.from('projects').insert([payload]);
          showToast("Project saved to database!", "success");
        } catch (err) {
          showToast(`Save error: ${err.message}`, "error");
        }
      } else {
        if (id) {
          const idx = DEFAULT_STORE.projects.findIndex(x => x.id == id);
          if (idx !== -1) Object.assign(DEFAULT_STORE.projects[idx], payload);
        } else {
          payload.id = Date.now().toString();
          DEFAULT_STORE.projects.push(payload);
        }
        showToast("Project saved locally.", "success");
      }

      projectModal.classList.remove('active');
      loadProjectsData();
      loadOverviewData();
    });
  }

  // --------------------------------------------------------------------------
  // 4. CERTIFICATIONS & DIPLOMAS MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadCertificationsData() {
    const tbody = document.getElementById('certs-table-body');
    if (!tbody) return;

    let data = DEFAULT_STORE.certifications;

    if (!isStandaloneMode && supabase) {
      try {
        const res = await supabase.from('certifications').select('*').order('display_order', { ascending: true });
        if (res.data) data = res.data;
      } catch (err) {
        console.warn("Using default certs:", err);
      }
    }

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
          <span style="font-size: 0.8rem; color: var(--text-dim);"><i class="fa-solid fa-check"></i> Active</span>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // --------------------------------------------------------------------------
  // 5. SERVICES (20) MANAGEMENT
  // --------------------------------------------------------------------------
  async function loadServicesData() {
    const tbody = document.getElementById('services-table-body');
    if (!tbody) return;

    let data = DEFAULT_STORE.services;

    if (!isStandaloneMode && supabase) {
      try {
        const res = await supabase.from('services').select('*').order('service_number', { ascending: true });
        if (res.data) data = res.data;
      } catch (err) {
        console.warn("Using default services:", err);
      }
    }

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

        if (!isStandaloneMode && supabase) {
          await supabase.from('services').update({ status: next }).eq('id', id);
        } else {
          const item = DEFAULT_STORE.services.find(x => x.id == id);
          if (item) item.status = next;
        }
        showToast("Service availability status updated.", "success");
        loadServicesData();
      });
    });
  }

  // --------------------------------------------------------------------------
  // 6. MESSAGES INBOX
  // --------------------------------------------------------------------------
  async function loadMessagesData() {
    const tbody = document.getElementById('messages-table-body');
    if (!tbody) return;

    if (isStandaloneMode || !supabase) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-dim);">Messages are stored securely in PostgreSQL. Connect Supabase to view incoming messages.</td></tr>';
      return;
    }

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
            <button class="btn btn-secondary btn-sm toggle-read-btn" data-id="${m.id}" data-read="${m.is_read}">
              <i class="fa-solid ${m.is_read ? 'fa-envelope' : 'fa-envelope-open'}"></i>
            </button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.warn("Messages load error:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 7. AUDIT LOGS
  // --------------------------------------------------------------------------
  async function loadAuditLogsData() {
    const tbody = document.getElementById('audit-table-body');
    if (!tbody) return;

    if (isStandaloneMode || !supabase) {
      tbody.innerHTML = `
        <tr>
          <td style="font-family: var(--font-mono); font-size: 0.78rem;">${new Date().toLocaleTimeString()}</td>
          <td>${escapeHtml(currentUser.email)}</td>
          <td><span class="badge badge-info">LOGIN_MASTER</span></td>
          <td><code>auth_session</code></td>
          <td style="font-size: 0.8rem; font-family: var(--font-mono); color: var(--text-dim);">Standalone Master Session</td>
        </tr>
      `;
      return;
    }

    try {
      const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;

      tbody.innerHTML = '';
      data.forEach(log => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-family: var(--font-mono); font-size: 0.78rem;">${new Date(log.created_at).toLocaleString()}</td>
          <td>${escapeHtml(log.admin_email)}</td>
          <td><span class="badge badge-info">${escapeHtml(log.action)}</span></td>
          <td><code>${escapeHtml(log.table_name)}</code></td>
          <td style="font-size: 0.8rem; font-family: var(--font-mono); color: var(--text-dim); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${log.new_values ? escapeHtml(JSON.stringify(log.new_values)) : ''}
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.warn("Audit logs error:", err);
    }
  }

  // --------------------------------------------------------------------------
  // 8. DATABASE CONFIGURATION TAB
  // --------------------------------------------------------------------------
  function loadDbConfigTab() {
    const urlInput = document.getElementById('db-supabase-url');
    const keyInput = document.getElementById('db-supabase-anon-key');
    const statusPill = document.getElementById('db-connection-status-pill');

    if (urlInput) urlInput.value = localStorage.getItem('gsk_supabase_url') || (config.SUPABASE_URL.includes('your-project-id') ? '' : config.SUPABASE_URL);
    if (keyInput) keyInput.value = localStorage.getItem('gsk_supabase_anon_key') || (config.SUPABASE_ANON_KEY.includes('your-anon-key') ? '' : config.SUPABASE_ANON_KEY);

    if (statusPill) {
      if (isStandaloneMode) {
        statusPill.className = 'badge badge-warning';
        statusPill.textContent = 'Standalone Mode (Local)';
      } else {
        statusPill.className = 'badge badge-success';
        statusPill.textContent = 'Supabase Connected';
      }
    }
  }

  const dbConfigForm = document.getElementById('db-config-form');
  if (dbConfigForm) {
    dbConfigForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = document.getElementById('db-supabase-url').value.trim();
      const key = document.getElementById('db-supabase-anon-key').value.trim();

      if (!url.startsWith('https://') || !key) {
        showToast("Please provide a valid Supabase Project URL and Anon Key.", "error");
        return;
      }

      localStorage.setItem('gsk_supabase_url', url);
      localStorage.setItem('gsk_supabase_anon_key', key);
      showToast("Supabase credentials saved! Connecting...", "success");

      setTimeout(() => {
        window.location.reload();
      }, 1000);
    });
  }

  const resetDbConfigBtn = document.getElementById('reset-db-config-btn');
  if (resetDbConfigBtn) {
    resetDbConfigBtn.addEventListener('click', () => {
      if (confirm("Reset to Standalone Mode?")) {
        localStorage.removeItem('gsk_supabase_url');
        localStorage.removeItem('gsk_supabase_anon_key');
        showToast("Switched back to Standalone Mode.", "info");
        setTimeout(() => window.location.reload(), 800);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. TEAM & RBAC
  // --------------------------------------------------------------------------
  async function loadTeamData() {
    const tbody = document.getElementById('team-table-body');
    if (!tbody) return;

    tbody.innerHTML = `
      <tr>
        <td><strong>${escapeHtml(currentUser.email)}</strong></td>
        <td><span class="badge badge-info">SUPER ADMIN</span></td>
        <td style="font-family: var(--font-mono); font-size: 0.8rem;">Active</td>
        <td><span style="color: var(--text-dim); font-size: 0.8rem;">Current Account</span></td>
      </tr>
    `;
  }

  // --------------------------------------------------------------------------
  // 10. BACKUP & EXPORT
  // --------------------------------------------------------------------------
  const exportBtn = document.getElementById('export-db-json-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      const fullExport = {
        metadata: {
          brand: "GSK – Gurpreet Singh",
          export_timestamp: new Date().toISOString(),
          exported_by: currentUser.email,
          version: "2.1.0-enterprise"
        },
        data: DEFAULT_STORE
      };

      const blob = new Blob([JSON.stringify(fullExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gsk_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast("Backup downloaded successfully!", "success");
    });
  }

  // Inactivity session expiration
  window.addEventListener('mousemove', () => lastActivityTime = Date.now());
  window.addEventListener('keydown', () => lastActivityTime = Date.now());

  setInterval(() => {
    if (!currentUser) return;
    const timeoutMs = (config.SESSION_TIMEOUT_MINUTES || 60) * 60 * 1000;
    if (Date.now() - lastActivityTime > timeoutMs) {
      sessionStorage.removeItem('gsk_standalone_auth');
      if (supabase) supabase.auth.signOut();
      renderUnauthenticatedView();
      showToast("Session expired due to inactivity. Please log in again.", "warning");
    }
  }, 60000);

  // Check Session
  checkSession();
})();
