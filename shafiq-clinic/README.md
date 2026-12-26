# Shafiq Medical Center & Dental Clinic: Website + Software

Website se online booking/registration ka data server par **store hota hai**
(SQLite database `clinic.db`) aur **admin panel mein nazar aata hai**.

## Folder ka structure

- `server.py`: backend (API, login, booking, patients, billing, reports, backup).
  Sirf Python standard library, koi package install nahi karna.
- `public/index.html`: website (Home, About Clinic, Doctors, Services, Gallery,
  Contact + Map, Online Booking, About Developer).
- `public/admin.html`: owner aur reception ka admin panel (mobile par bhi chalta hai).
- `public/assets/logo.svg`: clinic ka logo (agar rakhein).
- `public/assets/gallery/`: procedure ki photos (neeche dekhein).
- `clinic.db`: database. Pehli dafa server chalne par khud ban jata hai.

## Chalane ke steps

1. Python 3.9 ya naya install karein (python.org).
2. Is folder mein terminal kholein aur chalayein:
   - Windows: `python server.py`
   - Mac/Linux: `python3 server.py`
3. Browser mein kholein:
   - Website: http://localhost:8000
   - Admin panel: http://localhost:8000/admin

## Login aur passwords (zaroor parhein)

- Do accounts hain: `owner` (sab kuch: services/rates, reports, backup) aur
  `reception` (booking, patients, billing, messages).
- Pehli dafa chalane se pehle mazboot passwords environment variables se set karein:
  `OWNER_PASSWORD=<mazboot-password> RECEPTION_PASSWORD=<mazboot-password> python3 server.py`
- Agar environment variables na diye jayein to puranay default passwords lagte hain
  aur system pehle login par password change karne ki warning deta hai.
  **Live karne se pehle passwords lazmi change karein**
  (Admin > Settings > Change password).
- Passwords database mein hashed (PBKDF2) store hote hain, plain text nahi.
- Login par rate limiting hai (baar baar ghalat password par kuch dair rok).

## Data kahan jata hai

- Patient website par booking form submit kare -> data `clinic.db` mein save
  -> admin panel ke Appointments aur Patients mein foran nazar aata hai.
- Contact form ke messages Admin > Messages mein aate hain.
- Booking ID (SMC-YYMMDD-XXXX) se patient apni booking website par check bhi
  kar sakta hai.
- Backup: Admin > Settings > Download backup (sirf owner).
  Restore: server band karein, backup file ka naam `clinic.db` karke folder
  mein rakh dein, server dobara chalayein.

## Settings (server.py ke top par)

- `SESSIONS`: Morning 9 AM-1 PM, Evening 1 PM-6 PM.
- `CLOSED_WEEKDAY = 4`: Friday band hai.
- `MAX_PER_SESSION`: ek staff member ke liye ek session mein kitne patients (6).
- `MAX_DAYS_AHEAD`: online booking kitne din aage tak (60).
- `STAFF`: auto-assign in staff members mein sab se kam load walay ko hota hai.
- `HOST` / `PORT`: environment variables se bhi badal sakte hain.

## Gallery ki photos

`public/assets/gallery/` mein ye file names se photos rakhein (jpg):
`checkup.jpg, cleaning.jpg, filling.jpg, rct.jpg, implant.jpg, braces.jpg,
whitening.jpg, veneers.jpg, extraction.jpg, xray.jpg, dentures.jpg, kids.jpg`
Jo photo nahi hogi, us ki jagah colored tile dikhegi.

## Live (internet par) karne ke steps

GitHub Pages jaisi static hosting par ye **nahi chalega**, kyunke wahan
server/database nahi hota aur data save nahi hoga. Backend hosting chahiye:

1. Domain lein (jaise shafiqdental.com) aur VPS (Ubuntu) ya Python hosting
   (jaise Render/Railway/PythonAnywhere) lein jahan persistent disk ho,
   taake `clinic.db` mehfooz rahe.
2. Server par `HOST=127.0.0.1` rakhein aur nginx reverse proxy se bahar
   connect karein. `OWNER_PASSWORD` / `RECEPTION_PASSWORD` set karein.
3. HTTPS (SSL, Let's Encrypt se free) lazmi lagayein, kyunke ye patient
   ka data hai.
4. `clinic.db` ka regular backup rakhein (Admin > Settings > Download backup).

## Limits

- **WhatsApp:** buttons message pehle se bhara hua khol dete hain.
  Automatic message ke liye WhatsApp Business API chahiye (paid).
- **Online payment:** EasyPaisa/JazzCash gateway ke liye merchant account
  chahiye. Abhi staff payment record karta hai (cash, EasyPaisa, JazzCash, bank).
- **Rates:** services ki rates abhi blank hain. Admin > Services & rates
  mein enter karein.
