/**
 * GSK - GURPREET SINGH PORTFOLIO
 * Core Interactive Client Application
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Toast Notification Manager
  const toastContainer = document.getElementById('toast-container');
  function showToast(message, icon = 'fa-circle-check', duration = 3500) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // 2. Dark / Light Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const htmlEl = document.documentElement;

  // Retrieve saved theme or default to dark
  const savedTheme = localStorage.getItem('gsk_theme') || 'dark';
  htmlEl.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = htmlEl.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      htmlEl.setAttribute('data-theme', next);
      localStorage.setItem('gsk_theme', next);
      updateThemeIcon(next);
      showToast(`Switched to ${next} theme mode`, next === 'dark' ? 'fa-moon' : 'fa-sun');
    });
  }

  function updateThemeIcon(theme) {
    if (!themeIcon) return;
    if (theme === 'light') {
      themeIcon.classList.replace('fa-moon', 'fa-sun');
    } else {
      themeIcon.classList.replace('fa-sun', 'fa-moon');
    }
  }

  // 3. Mobile Navigation Menu Toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('mobile-open');
      const isOpen = navMenu.classList.contains('mobile-open');
      mobileToggle.innerHTML = isOpen ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
    });

    // Close menu when clicking any nav link
    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('mobile-open');
        mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
      });
    });
  }

  // 4. Scroll Spy & Navbar Blur on Scroll
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const navbar = document.getElementById('navbar');

  window.addEventListener('scroll', () => {
    const scrollY = window.pageYOffset;

    // Navbar shadow & blur state
    if (navbar) {
      if (scrollY > 50) {
        navbar.style.borderBottomColor = 'rgba(0, 210, 255, 0.2)';
        navbar.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.4)';
      } else {
        navbar.style.borderBottomColor = 'var(--border-subtle)';
        navbar.style.boxShadow = 'none';
      }
    }

    // Active Section Spy
    let currentId = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 120;
      const sectionHeight = section.offsetHeight;
      if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
        currentId = section.getAttribute('id');
      }
    });

    if (currentId) {
      navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${currentId}`) {
          link.classList.add('active');
        }
      });
    }
  });

  // 5. Skills Filter Nav
  const skillFilterBtns = document.querySelectorAll('.filter-btn[data-filter]');
  const skillCards = document.querySelectorAll('.skill-category-card');

  skillFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      skillFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-filter');

      skillCards.forEach(card => {
        const cat = card.getAttribute('data-category');
        if (target === 'all' || cat === target) {
          card.style.display = 'flex';
          card.style.animation = 'fadeIn 0.35s ease';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // 6. Certifications Filter Nav
  const certFilterBtns = document.querySelectorAll('.filter-btn[data-cert-filter]');
  const certCards = document.querySelectorAll('.cert-card');

  certFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      certFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-cert-filter');

      certCards.forEach(card => {
        const status = card.getAttribute('data-status');
        if (target === 'all' || status === target) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // 7. Projects Filter Bar
  const projFilterBtns = document.querySelectorAll('.filter-btn[data-proj-filter]');
  const projectCards = document.querySelectorAll('.project-card');

  projFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      projFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-proj-filter');

      projectCards.forEach(card => {
        const cat = card.getAttribute('data-category');
        if (target === 'all' || cat === target) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // 8. Project Details Data & Modal
  const projectData = {
    p1: {
      title: "GSK Smart School Management System",
      brand: "GSK – Smart Educational Solutions",
      badge: "Concept / Demo Development",
      summary: "An integrated school and college management ERP ecosystem designed to digitize educational administration, streamline operations, and keep parents updated via real-time alerts.",
      features: [
        "Student & Parent Dedicated Dashboards with responsive access",
        "Administrative & Visitor Management portal with role-based access",
        "Automated Student Attendance & Real-time Parent WhatsApp/SMS alerts",
        "Class-wise Examination grading, GPA tracking, and Report Card generation",
        "Fee Management with digital receipts, dues tracking, and payment slips",
        "Automated Generation of Character & School Leaving Certificates",
        "Administrative Approval System with immutable Audit Logs & Security Management"
      ],
      tech: "HTML5, CSS3, JavaScript, Database Architecture, WhatsApp API Integration",
      status: "In Demo Development — Update according to future live deployment."
    },
    p2: {
      title: "GSK Cyber Tech",
      brand: "GSK – Cyber Brand (Black & Gold Visual Identity)",
      badge: "Demo / Platform Development",
      summary: "An online educational and certification platform providing verified courses, automated testing, and fraud-proof digital credential issuance.",
      features: [
        "Executive Dark Black and Gold theme with modern aesthetics",
        "Curated Course Modules with interactive lesson pages",
        "Automated 25-Question Quizzes with randomized question banks",
        "Instant Dynamic PDF Certificate Generation upon passing",
        "Cryptographic Unique Certificate IDs with QR-Based Public Verification",
        "Admin Dashboard with Certificate Revocation and Administrative Audit Logs",
        "Automated Daily Backup Planning and high-availability design"
      ],
      tech: "Web Standards, Client Testing Logic, PDF Rendering Engine, QR Code Generator",
      status: "Designed Platform Prototype — Active development."
    },
    p3: {
      title: "Shafiq Medical Center & Dental Clinic Website",
      brand: "Dewanababa, Pakistan",
      badge: "Healthcare Website Concept",
      summary: "A modern medical clinic web platform designed for Shafiq Medical Center & Dental Clinic, highlighting specialized dental care by Dr. Eshant Singh (Dental Surgeon).",
      features: [
        "Complete Doctor Profile for Dr. Eshant Singh (Dental Surgeon)",
        "Dental Clinic Treatment catalog (Restorations, Extractions, Aesthetics)",
        "Interactive Appointment Booking request form",
        "Bilingual English and Urdu User Interface layout",
        "Staff management overview and clinic working hours schedule",
        "Clear clinic location map and direct phone contact links"
      ],
      tech: "Responsive Web Design, Multilingual Localization, Contact Handling",
      status: "Healthcare Concept / Prototype — Ready for clinic deployment."
    },
    p4: {
      title: "GSK Personal Portfolio Website",
      brand: "GSK – Gurpreet Singh",
      badge: "Live on GitHub Pages",
      summary: "A high-performance personal branding platform showcasing verified academic records, professional experience, technical specializations, and interactive tools.",
      features: [
        "Pure Vanilla CSS architecture for instantaneous page loads",
        "Dark and Light theme switching with localStorage memory",
        "Integrated Resume viewer with one-click print-to-PDF support",
        "Admin Customizer modal with client-side PIN authentication",
        "Strict adherence to truth in credentials — no fabricated claims"
      ],
      tech: "HTML5, Vanilla CSS, Modern JavaScript, GitHub Pages hosting",
      status: "Live & Continuously Maintained."
    },
    p5: {
      title: "AI-Assisted Digital Workflows",
      brand: "Applied AI & Productivity",
      badge: "Exploration & Practice",
      summary: "A systematic framework employing modern generative AI models and structured prompt architectures to optimize technical research, coding productivity, and administrative workflows.",
      features: [
        "Multi-turn Prompt Engineering frameworks (Few-shot, Chain-of-Thought)",
        "Automated Synthesis of technical cybersecurity advisories and papers",
        "AI-accelerated code documentation, schema design, and syntax validation",
        "Intelligent task prioritization and customer service response templates",
        "Comparative evaluations across OpenAI, Anthropic Claude, and Google Gemini"
      ],
      tech: "LLMs, Prompt Architecture, Markdown Workflows, Productivity Suites",
      status: "Active Daily Workflow Practice."
    }
  };

  const projectModal = document.getElementById('project-modal');
  const modalProjectTitle = document.getElementById('modal-project-title');
  const modalProjectBody = document.getElementById('modal-project-body');
  const closeProjectModal = document.getElementById('close-project-modal');

  document.querySelectorAll('.open-project-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const data = projectData[id];
      if (!data || !projectModal) return;

      modalProjectTitle.textContent = data.title;
      modalProjectBody.innerHTML = `
        <div style="margin-bottom: 1.25rem;">
          <span style="display: inline-block; font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent-cyan); text-transform: uppercase;">${data.brand}</span>
          <div style="font-size: 0.85rem; color: var(--accent-amber); font-weight: 600; margin-top: 0.25rem;">
            <i class="fa-solid fa-circle-info"></i> ${data.badge}
          </div>
        </div>
        
        <p style="font-size: 1rem; color: var(--text-primary); line-height: 1.7; margin-bottom: 1.5rem;">
          ${data.summary}
        </p>

        <h4 style="font-size: 1.05rem; margin-bottom: 0.75rem; color: var(--text-highlight);">Key Planned & Built Features:</h4>
        <ul style="list-style: none; margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
          ${data.features.map(f => `<li style="font-size: 0.9rem; color: var(--text-secondary);"><i class="fa-solid fa-check" style="color: var(--accent-cyan); margin-right: 0.5rem;"></i>${f}</li>`).join('')}
        </ul>

        <div style="padding: 1rem; border-radius: var(--radius-sm); background: var(--bg-card); border: 1px solid var(--border-subtle); margin-bottom: 1.5rem;">
          <div style="font-size: 0.8rem; font-family: var(--font-mono); color: var(--text-muted); text-transform: uppercase;">Core Technologies</div>
          <div style="font-size: 0.9rem; color: var(--text-primary); margin-top: 0.25rem; font-weight: 500;">${data.tech}</div>
        </div>

        <div style="display: flex; justify-content: flex-end;">
          <button class="btn btn-primary btn-sm" id="modal-close-action-btn">Close Window</button>
        </div>
      `;

      projectModal.classList.add('active');
      document.body.style.overflow = 'hidden';

      const actionClose = document.getElementById('modal-close-action-btn');
      if (actionClose) {
        actionClose.addEventListener('click', () => {
          projectModal.classList.remove('active');
          document.body.style.overflow = '';
        });
      }
    });
  });

  if (closeProjectModal) {
    closeProjectModal.addEventListener('click', () => {
      projectModal.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  // 9. Certificate Detail Modal
  const certModal = document.getElementById('cert-modal');
  const modalCertTitle = document.getElementById('modal-cert-title');
  const modalCertBody = document.getElementById('modal-cert-body');
  const closeCertModal = document.getElementById('close-cert-modal');

  document.querySelectorAll('.view-cert-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const title = btn.getAttribute('data-title');
      const issuer = btn.getAttribute('data-issuer');
      const type = btn.getAttribute('data-type');
      if (!certModal) return;

      modalCertTitle.textContent = title;
      modalCertBody.innerHTML = `
        <div style="text-align: center; padding: 1.5rem 0;">
          <div style="width: 70px; height: 70px; margin: 0 auto 1.25rem auto; border-radius: 50%; background: rgba(0, 210, 255, 0.1); border: 2px solid var(--accent-cyan); display: flex; align-items: center; justify-content: center; font-size: 2rem; color: var(--accent-cyan);">
            <i class="fa-solid fa-award"></i>
          </div>
          <h3 style="font-size: 1.35rem; margin-bottom: 0.35rem;">${title}</h3>
          <p style="font-size: 0.95rem; color: var(--accent-cyan); font-family: var(--font-mono);">${issuer}</p>
          <span style="display: inline-block; margin-top: 0.75rem; padding: 0.25rem 0.75rem; border-radius: var(--radius-full); background: rgba(16, 185, 129, 0.15); color: #34d399; font-size: 0.8rem; font-weight: 600;">
            ${type}
          </span>
        </div>

        <div style="padding: 1.25rem; border-radius: var(--radius-sm); background: var(--bg-card); border: 1px solid var(--border-subtle); margin-bottom: 1.5rem; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6;">
          <p><strong>Note:</strong> In accordance with Gurpreet Singh's strict professional transparency guidelines, all certificates are presented with authentic learning outcomes. No fabricated registration IDs or unverified degree equivalents are displayed.</p>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button class="btn btn-secondary btn-sm" id="modal-close-cert-btn">Close</button>
        </div>
      `;

      certModal.classList.add('active');
      document.body.style.overflow = 'hidden';

      const certCloseAction = document.getElementById('modal-close-cert-btn');
      if (certCloseAction) {
        certCloseAction.addEventListener('click', () => {
          certModal.classList.remove('active');
          document.body.style.overflow = '';
        });
      }
    });
  });

  if (closeCertModal) {
    closeCertModal.addEventListener('click', () => {
      certModal.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  // 10. Resume Modal Controls
  const resumeModal = document.getElementById('resume-modal');
  const closeResumeModal = document.getElementById('close-resume-modal');
  const viewResumeHero = document.getElementById('view-resume-hero');
  const footerResumeLink = document.getElementById('footer-resume-link');

  function openResume() {
    if (resumeModal) {
      resumeModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  if (viewResumeHero) viewResumeHero.addEventListener('click', openResume);
  if (footerResumeLink) {
    footerResumeLink.addEventListener('click', (e) => {
      e.preventDefault();
      openResume();
    });
  }

  if (closeResumeModal) {
    closeResumeModal.addEventListener('click', () => {
      resumeModal.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  // 11. Admin / Customizer Panel Logic
  const adminModal = document.getElementById('admin-modal');
  const adminModalBtn = document.getElementById('admin-modal-btn');
  const footerAdminLink = document.getElementById('footer-admin-link');
  const closeAdminModal = document.getElementById('close-admin-modal');
  const adminAuthView = document.getElementById('admin-auth-view');
  const adminSettingsView = document.getElementById('admin-settings-view');
  const adminPinInput = document.getElementById('admin-pin-input');
  const adminLoginBtn = document.getElementById('admin-login-btn');
  const adminSettingsForm = document.getElementById('admin-settings-form');
  const adminResetBtn = document.getElementById('admin-reset-btn');

  // Input fields in admin form
  const settingPhone = document.getElementById('setting-phone');
  const settingInstitution = document.getElementById('setting-institution');
  const settingLinkedin = document.getElementById('setting-linkedin');
  const settingGithub = document.getElementById('setting-github');
  const settingEmail = document.getElementById('setting-email');

  // Target UI elements to dynamically update
  const heroWhatsappLink = document.getElementById('hero-whatsapp-link');
  const heroLinkedinLink = document.getElementById('hero-linkedin-link');
  const heroGithubLink = document.getElementById('hero-github-link');
  const heroEmailLink = document.getElementById('hero-email-link');
  const contactDisplayPhone = document.getElementById('contact-display-phone');
  const contactDisplayEmail = document.getElementById('contact-display-email');
  const footerWhatsappLink = document.getElementById('footer-whatsapp-link');
  const eduBsInstitution = document.getElementById('edu-bs-institution');

  const defaultSettings = {
    phone: "",
    institution: "Higher Education Studies (Institution details editable in Admin)",
    linkedin: "",
    github: "https://github.com/gurpreet-singh-king",
    email: "technicalgsk001@gmail.com"
  };

  function loadSettings() {
    try {
      const saved = localStorage.getItem('gsk_settings');
      return saved ? Object.assign({}, defaultSettings, JSON.parse(saved)) : defaultSettings;
    } catch (e) {
      return defaultSettings;
    }
  }

  function applySettings(settings) {
    // 1. Email
    if (contactDisplayEmail) {
      contactDisplayEmail.textContent = settings.email;
      contactDisplayEmail.href = `mailto:${settings.email}`;
    }
    if (heroEmailLink) heroEmailLink.href = `mailto:${settings.email}`;

    // 2. GitHub
    if (heroGithubLink) heroGithubLink.href = settings.github;

    // 3. Institution
    if (eduBsInstitution) {
      eduBsInstitution.innerHTML = `<i class="fa-solid fa-building-columns"></i> <span>${settings.institution}</span>`;
    }

    // 4. Phone / WhatsApp
    if (settings.phone && settings.phone.trim() !== '') {
      const cleanPhone = settings.phone.replace(/[^0-9]/g, '');
      const waUrl = `https://wa.me/${cleanPhone}`;
      if (heroWhatsappLink) {
        heroWhatsappLink.href = waUrl;
        heroWhatsappLink.style.display = 'flex';
      }
      if (footerWhatsappLink) {
        footerWhatsappLink.href = waUrl;
        footerWhatsappLink.style.display = 'flex';
      }
      if (contactDisplayPhone) {
        contactDisplayPhone.textContent = settings.phone;
        contactDisplayPhone.href = waUrl;
      }
    } else {
      if (contactDisplayPhone) {
        contactDisplayPhone.textContent = "Click to set WhatsApp Number in Admin";
        contactDisplayPhone.href = "#";
        contactDisplayPhone.onclick = (e) => {
          e.preventDefault();
          openAdminModal();
        };
      }
    }

    // 5. LinkedIn
    if (settings.linkedin && settings.linkedin.trim() !== '') {
      if (heroLinkedinLink) {
        heroLinkedinLink.href = settings.linkedin;
        heroLinkedinLink.style.display = 'flex';
      }
    } else {
      if (heroLinkedinLink) heroLinkedinLink.style.display = 'none';
    }
  }

  const currentSettings = loadSettings();
  applySettings(currentSettings);

  function openAdminModal() {
    if (adminModal) {
      adminModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (adminPinInput) adminPinInput.focus();
    }
  }

  if (adminModalBtn) adminModalBtn.addEventListener('click', openAdminModal);
  if (footerAdminLink) {
    footerAdminLink.addEventListener('click', (e) => {
      e.preventDefault();
      openAdminModal();
    });
  }

  if (closeAdminModal) {
    closeAdminModal.addEventListener('click', () => {
      adminModal.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  // Admin PIN verification
  if (adminLoginBtn && adminPinInput) {
    adminLoginBtn.addEventListener('click', () => {
      const pin = adminPinInput.value.trim();
      if (pin === 'gsk2026') {
        adminAuthView.style.display = 'none';
        adminSettingsView.style.display = 'block';

        // populate form
        const activeSettings = loadSettings();
        if (settingPhone) settingPhone.value = activeSettings.phone || '';
        if (settingInstitution) settingInstitution.value = activeSettings.institution || '';
        if (settingLinkedin) settingLinkedin.value = activeSettings.linkedin || '';
        if (settingGithub) settingGithub.value = activeSettings.github || '';
        if (settingEmail) settingEmail.value = activeSettings.email || '';

        showToast("Authenticated as Administrator", "fa-lock-open");
      } else {
        showToast("Invalid PIN. Use default: gsk2026", "fa-circle-xmark");
      }
    });
  }

  if (adminSettingsForm) {
    adminSettingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const updated = {
        phone: settingPhone ? settingPhone.value.trim() : "",
        institution: settingInstitution ? settingInstitution.value.trim() : "",
        linkedin: settingLinkedin ? settingLinkedin.value.trim() : "",
        github: settingGithub ? settingGithub.value.trim() : "",
        email: settingEmail ? settingEmail.value.trim() : ""
      };

      localStorage.setItem('gsk_settings', JSON.stringify(updated));
      applySettings(updated);
      showToast("Website settings updated successfully!", "fa-floppy-disk");
      adminModal.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  if (adminResetBtn) {
    adminResetBtn.addEventListener('click', () => {
      if (confirm("Reset all custom settings to initial defaults?")) {
        localStorage.removeItem('gsk_settings');
        applySettings(defaultSettings);
        showToast("Settings reset to defaults", "fa-rotate-left");
        adminModal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

  // 12. Contact Form Submission
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contact-name').value;
      const email = document.getElementById('contact-email').value;
      const subject = document.getElementById('contact-subject').value;
      const message = document.getElementById('contact-message').value;

      // Construct mailto link as reliable client-side dispatch
      const activeSettings = loadSettings();
      const targetEmail = activeSettings.email || "technicalgsk001@gmail.com";
      const mailtoLink = `mailto:${targetEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`;

      showToast("Preparing your message...", "fa-paper-plane");

      setTimeout(() => {
        window.location.href = mailtoLink;
        showToast("Thank you! Opening your email client to send.", "fa-circle-check", 5000);
        contactForm.reset();
      }, 700);
    });
  }

  // 13. Dynamic Current Year
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Close modals on Escape key or overlay backdrop click
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach(modal => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      });
    }
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  });
});
