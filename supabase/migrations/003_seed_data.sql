-- ============================================================================
-- MIGRATION 003: PRODUCTION SEED DATA
-- Author: Senior Database Architect
-- Description: Inserts verified profile, education, certifications, projects,
--              experiences, and 20 services into the PostgreSQL tables.
-- ============================================================================

-- 1. SEED PROFILE
INSERT INTO public.profiles (
    id, full_name, brand_name, title, headline_primary, headline_secondary,
    bio, philosophy_quote, location, email, phone, avatar_url, status_badge,
    social_links
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Gurpreet Singh',
    'GSK',
    'Cybersecurity Student | Aspiring Ethical Hacker | Data Analyst | AI Enthusiast | Technology Professional',
    'Securing Technology. Understanding Data. Building Digital Solutions.',
    'An ambitious technology learner with a passion for cybersecurity, innovation, AI and solving real-world problems. Located in Pakistan.',
    'I am Gurpreet Singh, a technology enthusiast, cybersecurity student, aspiring ethical hacker and continuously developing IT professional with interests across cybersecurity, data analytics, artificial intelligence, programming and digital solutions. I have a strong interest in understanding how technology works, identifying security weaknesses, solving technical problems and building useful digital products. Alongside my technical interests, I bring approximately four years of client communication and sales-related customer service experience.',
    'Technology is not just about using tools; it is about understanding problems, developing solutions and creating meaningful impact.',
    'Pakistan',
    'technicalgsk001@gmail.com',
    NULL,
    'avatar.jpg',
    'Available for Internships & Projects',
    '{"github": "https://github.com/gurpreet-singh-king", "linkedin": "", "whatsapp": ""}'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- 2. SEED EDUCATION
INSERT INTO public.education (degree_title, institution, period, status, description, display_order) VALUES
('BS Computer Science / Cybersecurity Studies', 'Higher Education Studies (Institution details editable in Admin)', 'Current Academic Studies', 'in_progress', 'Core coursework focusing on computing theory, network architectures, systems security, programming languages, and analytical problem-solving.', 1),
('DIT (Diploma in Information Technology)', 'Board of Technical Education / IT Institute', 'Diploma Program', 'completed', 'Comprehensive practical training covering computer systems, hardware fundamentals, networking basics, office suites, database concepts, and operating systems.', 2),
('FSc (Faculty of Science)', 'Science & Mathematics', 'Higher Secondary Education', 'completed', 'Developed analytical rigor through mathematics, physics, and scientific methodology.', 3),
('Matriculation (Science)', 'Board of Intermediate & Secondary Education', 'Secondary Education', 'completed', 'Foundational sciences, computer literacy, and mathematical reasoning.', 4);

-- 3. SEED CERTIFICATIONS (14 Credentials)
INSERT INTO public.certifications (title, issuer, completion_date, status, credential_id, credential_url, description, icon, display_order) VALUES
('Data Essentials', 'Foundational Data Program', 'Verified', 'verified', NULL, NULL, 'Core principles of data lifecycle, data types, analytical interpretation, and spreadsheet modeling.', 'fa-database', 1),
('OpenAI AI Assessment', 'OpenAI Assessment Track', 'Verified', 'verified', NULL, NULL, 'Comprehensive evaluation covering prompt engineering, AI safety, context windows, and modern LLM capabilities.', 'fa-robot', 2),
('OpenAI AI Foundation', 'OpenAI Educational Track', 'Verified', 'verified', NULL, NULL, 'Foundational architectural principles of machine learning, transformers, generative workflows, and responsible AI.', 'fa-microchip', 3),
('Introduction to Cyber Security Fundamentals', 'Cybersecurity Academy', 'Verified', 'verified', NULL, NULL, 'Network topology security, firewall concepts, defense-in-depth, and essential threat vectors.', 'fa-shield-halved', 4),
('Cybersecurity Fundamentals Learning', 'Security Training Modules', 'Verified', 'verified', NULL, NULL, 'Information security policy, CIA triad compliance, cyber hygiene, and vulnerability awareness.', 'fa-lock', 5),
('Data Analytics Fundamentals', 'Data Analytics Track', 'Verified', 'verified', NULL, NULL, 'Data aggregation, data cleaning workflows, formulaic Excel operations, and visualization dashboards.', 'fa-chart-simple', 6),
('Information Technology Learning', 'IT Fundamentals Program', 'Verified', 'verified', NULL, NULL, 'Operating system administration, hardware assembly, client troubleshooting, and IT infrastructure.', 'fa-laptop-file', 7),
('DIT (Diploma in Information Technology)', 'Technical Education Board', 'Completed 1-Year', 'verified', NULL, NULL, 'Comprehensive 1-Year Diploma in software suites, web foundations, data management, and computer hardware.', 'fa-graduation-cap', 8),
('Ethical Hacking Concepts', 'Active Learning Track', 'In Progress', 'ongoing', NULL, NULL, 'Penetration testing fundamentals, reconnaissance, web application testing, and laboratory environments.', 'fa-user-ninja', 9),
('Network Security Testing', 'Active Learning Track', 'In Progress', 'ongoing', NULL, NULL, 'Packet inspection fundamentals, Wireshark lab analysis, port scanning mechanics, and router safety protocols.', 'fa-network-wired', 10),
('Web Security Fundamentals', 'Security Exploration', 'In Progress', 'ongoing', NULL, NULL, 'OWASP Top 10 awareness, input validation, SQL injection concepts, and cross-site scripting prevention.', 'fa-bug', 11),
('Prompt Engineering & AI Workflows', 'Applied AI Practice', 'Verified', 'verified', NULL, NULL, 'Advanced prompting techniques, zero-shot/few-shot prompting, and automated research workflows.', 'fa-bolt', 12),
('Customer Service & Communication', 'Professional Experience Track', 'Verified', 'verified', NULL, NULL, 'Customer query resolution, professional sales dialogue, conflict management, and client retention.', 'fa-comments', 13),
('IT Support & Helpdesk Operations', 'Helpdesk Training', 'Verified', 'verified', NULL, NULL, 'User technical support, documentation standards, remote assistance workflows, and incident escalation.', 'fa-headset', 14);

-- 4. SEED EXPERIENCES
INSERT INTO public.experiences (title, track, duration, bullet_points, display_order) VALUES
('Client Services & Sales Support', 'Client & Sales Track', 'Approximately 4 Years Experience', '[
    "Direct client communication, consultative inquiry responses, and personalized service guidance.",
    "Understanding customer requirements, solving product bottlenecks, and ensuring customer satisfaction.",
    "Sales-related assistance, inbound query resolution, and active client relationship maintenance.",
    "High-standard professional English telephone and digital communication etiquette.",
    "Handling client follow-ups, resolving service feedback, and coordinating deliverables smoothly."
]'::jsonb, 1),
('Independent Technology Projects & Digital Solutions', 'Development & Innovation', 'Independent Project Development', '[
    "Architecting digital product concepts such as the GSK Smart School Management ERP system.",
    "Designing educational platforms (GSK Cyber Tech) with quiz verification and automated PDF certification.",
    "Developing medical clinic websites including the Shafiq Medical Center & Dental Clinic web prototype.",
    "Prototyping responsive web interfaces, wireframing navigation hierarchies, and testing mobile accessibility.",
    "Implementing AI-assisted workflows to accelerate coding, research synthesis, and documentation."
]'::jsonb, 2),
('Cybersecurity Practical Learning & Research', 'Cybersecurity Laboratory', 'Continuous Technical Labs', '[
    "Active study of cybersecurity defense postures, threat vectors, and risk mitigation models.",
    "Hands-on learning of ethical reconnaissance, network scanning, and vulnerability detection tools.",
    "Investigating web application weaknesses (OWASP Top 10 concepts) within legal sandbox environments.",
    "Adhering strictly to responsible disclosure principles and ethical security conduct guidelines.",
    "Building technical security literacy through rigorous coursework, labs, and modern threat intelligence."
]'::jsonb, 3);

-- 5. SEED PROJECTS
INSERT INTO public.projects (slug, title, brand, badge, category, summary, features, technologies, status, graphic_icon, is_black_gold, is_published, display_order) VALUES
('gsk-smart-school-management', 'GSK Smart School Management System', 'GSK Solutions', 'Demo Development', 'systems',
 'An integrated, comprehensive school & college ERP platform designed for automated academic operations, security logs, and parent-student engagement.',
 '["Student & Parent Dashboards", "WhatsApp Parent Alerts", "Fee Management", "Examination Records", "Audit & Security Logs"]'::jsonb,
 'HTML5, CSS3, JavaScript, Database Architecture, WhatsApp API Integration',
 'In Demo Development — Update according to future live deployment.', 'fa-school', false, true, 1),

('gsk-cyber-tech', 'GSK Cyber Tech', 'GSK Cyber Brand', 'Black & Gold Edition', 'security',
 'An online educational and cybersecurity assessment platform featuring dynamic 25-question quizzes, automated PDF certificate generation, and QR verification.',
 '["Online Testing Engine", "PDF Cert Generation", "QR-Based Verification", "Admin Revocation Logs", "Daily Backup Planning"]'::jsonb,
 'Web Standards, Client Testing Logic, PDF Rendering Engine, QR Code Generator',
 'Designed Platform Prototype — Active development.', 'fa-shield-halved', true, true, 2),

('shafiq-medical-center', 'Shafiq Medical Center & Dental Clinic', 'Dewanababa, Pakistan', 'Clinic Prototype', 'web',
 'A clean, bilingual healthcare portal prototype designed for Dr. Eshant Singh (Dental Surgeon) and medical staff, featuring digital appointments and patient records.',
 '["Doctor Profiles", "Appointment Booking", "English & Urdu UI", "Staff Management", "Mobile-First Layout"]'::jsonb,
 'Responsive Web Design, Multilingual Localization, Contact Handling',
 'Healthcare Concept / Prototype — Ready for clinic deployment.', 'fa-tooth', false, true, 3),

('gsk-personal-portfolio', 'GSK Personal Portfolio Website', 'GSK – Gurpreet Singh', 'Live On GitHub Pages', 'web',
 'High-performance personal branding platform showcasing verified credentials, interactive skills, resume export, and real-time customizer controls.',
 '["Dark / Light Modes", "Interactive Modals", "Admin LocalStorage", "Printable CV Sheet", "Vanilla CSS Performance"]'::jsonb,
 'HTML5, Vanilla CSS, Modern JavaScript, PostgreSQL, Supabase RLS',
 'Live & Continuously Maintained.', 'fa-id-card-clip', false, true, 4),

('ai-assisted-digital-workflows', 'AI-Assisted Digital Workflows', 'Research & Automation', 'AI Exploration', 'ai',
 'Automated multi-step prompt engineering frameworks for deep technical research synthesis, structured code prototyping, and administrative task acceleration.',
 '["Prompt Engineering", "Automated Research", "Code Structuring", "Content Formatting", "Productivity Systems"]'::jsonb,
 'LLMs, Prompt Architecture, Markdown Workflows, Productivity Suites',
 'Active Daily Workflow Practice.', 'fa-brain', false, true, 5);

-- 6. SEED 20 PROFESSIONAL SERVICES
INSERT INTO public.services (service_number, title, description, icon, status, display_order) VALUES
(1, '1. Basic Website Development', 'Responsive HTML/CSS landing pages and multi-page static sites.', 'fa-code', 'available', 1),
(2, '2. School & College Web Solutions', 'Informational portals, admissions layouts, and noticeboard pages.', 'fa-school', 'available', 2),
(3, '3. Website Planning & Prototyping', 'Information architecture, layout wireframes, and design planning.', 'fa-compass-drafting', 'available', 3),
(4, '4. School Management Concepts', 'Architecture blueprints and functional specifications for school ERPs.', 'fa-laptop-code', 'available', 4),
(5, '5. Cybersecurity Awareness', 'Educating staff and students on cyber hygiene, phishing, and passwords.', 'fa-shield-halved', 'available', 5),
(6, '6. Basic Security Assessment', 'Preliminary checks and security posture concepts for small websites.', 'fa-magnifying-glass-shield', 'developing', 6),
(7, '7. Data Entry', 'Accurate, high-speed input, verification, and database record keeping.', 'fa-keyboard', 'available', 7),
(8, '8. Spreadsheet Management', 'Excel and Google Sheets formula setup, formatting, and data tables.', 'fa-file-excel', 'available', 8),
(9, '9. Basic Data Analysis', 'Data cleaning, summarizing trends, and preparing visual charts.', 'fa-chart-column', 'available', 9),
(10, '10. Customer Support', 'Professional chat, email, and live inquiry handling.', 'fa-headset', 'available', 10),
(11, '11. Virtual Assistance', 'Calendar scheduling, administrative tasks, and inbox organization.', 'fa-user-clock', 'available', 11),
(12, '12. Email Support', 'Courteous, prompt email responses and ticket triage.', 'fa-envelope-open-text', 'available', 12),
(13, '13. Client Communication', 'Bridging customer inquiries with appropriate technical solutions.', 'fa-comments', 'available', 13),
(14, '14. Sales Support', 'Product explanations, lead nurturing, and client follow-ups.', 'fa-handshake', 'available', 14),
(15, '15. Helpdesk Assistance', 'Tier 1 end-user technical guidance and issue documentation.', 'fa-screwdriver-wrench', 'available', 15),
(16, '16. AI-Assisted Research', 'Deep topic synthesis, competitive reviews, and research summaries.', 'fa-brain', 'available', 16),
(17, '17. Prompt Engineering Assistance', 'Crafting precise LLM prompts for optimized business outputs.', 'fa-terminal', 'available', 17),
(18, '18. Document Formatting', 'Polishing reports, presentations, and formal word documents.', 'fa-file-lines', 'available', 18),
(19, '19. PDF & Digital Doc Management', 'Converting, merging, signing, and organizing digital documents.', 'fa-file-pdf', 'available', 19),
(20, '20. Basic IT Support', 'PC setup, software installation, and system health checks.', 'fa-desktop', 'available', 20);

-- 7. SEED WEBSITE SETTINGS
INSERT INTO public.website_settings (key, value, description) VALUES
('contact_info', '{"email": "technicalgsk001@gmail.com", "phone": "", "location": "Pakistan"}'::jsonb, 'Public contact details'),
('security_status', '{"open_for_roles": true, "rls_active": true, "public_registration": false}'::jsonb, 'Site security flags and availability toggles'),
('seo_metadata', '{"title": "Gurpreet Singh (GSK) — Cybersecurity, Data Analytics & Tech Professional", "keywords": "Cybersecurity, Ethical Hacking, Data Analytics, Python"}'::jsonb, 'SEO parameters')
ON CONFLICT (key) DO NOTHING;
