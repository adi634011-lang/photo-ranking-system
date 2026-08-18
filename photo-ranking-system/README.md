# Photo Upload & Dynamic Ranking Management System 📸🏆

Yeh ek modern, responsive aur feature-rich web application hai jisme aap apne device (Mobile/PC) se photos upload karke unhe custom Rank (#1, #2, #3...) assign kar sakte hain. Website automatically photos ko unke ranks ke according sort karke display karti hai.

---

## 🌟 Key Features

1. **Admin / User Upload Control Panel**:
   - Device se koi bhi image (JPG, PNG, WEBP, GIF) upload karne ka Drag & Drop / Browse box.
   - Live Instant Image Preview.
   - Manual Rank Position Input (`#1`, `#2`, `#3` etc.).
   - Smart Auto-Shift: Agar pehle se koi photo us rank par ho, toh remaining photos automatically next position par shift ho jayengi.
   - Suggested Next Rank auto-calculation.

2. **Dynamic Sorting & Live Gallery Grid**:
   - Sabhi uploaded photos automatically **Ascending Order (Rank 1 → 2 → 3...)** mein sort hokar display hoti hain.
   - **Special Rank Badges**:
     - 🥇 **Rank #1**: Golden Crown Badge + Shimmer Glow (Top Champion).
     - 🥈 **Rank #2**: Silver Medal Badge.
     - 🥉 **Rank #3**: Bronze Award Badge.
     - 🎖️ **Rank #4+**: Sleek Dark/Light Modern Pill Badges.
   - Search bar se photo title ya `#rank` search karein.
   - Sort order selector (Ascending, Descending, Newest Added).

3. **Instant Rank Update & Quick Controls**:
   - Har card par **Edit Rank** button: Modal open karke directly rank change karein (`+` / `-` steppers ke sath).
   - Card ke upar quick **⬆️ Move Up** aur **⬇️ Move Down** buttons instant swapping ke liye.
   - **Delete Photo** button: Photo delete hone par remaining photos ke ranks automatically adjust ho jate hain.

4. **Local Storage & Data Persistence**:
   - Sabhi photos browser ke `localStorage` mein persist rehti hain. Page refresh karne ya browser close karne par bhi photos aur ranks safe rehte hain.
   - **HTML5 Canvas Auto-Compression**: Badi images ko automatically optimize kiya jata hai taaki browser ki memory limit exceed na ho.

5. **UI / UX Features**:
   - Modern Tailwind CSS + Glassmorphism Cards.
   - Dark Mode 🌙 / Light Mode ☀️ Toggle.
   - Fullscreen Lightbox Image Preview Modal.
   - Interactive Toast Alerts.
   - "Load Sample Demo" button testing ke liye.

---

## 📁 File Structure

- `index.html` — Main HTML page with responsive layout.
- `style.css` — Custom animations, glow badges, and hover effects.
- `app.js` — Core JavaScript logic (Canvas compression, dynamic sorting, collision handling, LocalStorage).
- `ranking-system-single-file.html` — All-in-one standalone file (HTML + CSS + JS in a single file).

---

## 🚀 Kaise Run Karein (How to Run)

1. **Directly Browser mein kholein**:
   - Is folder (`photo-ranking-system`) mein jakar `index.html` ya `ranking-system-single-file.html` par double click karein.
   - Yeh turant aapke Google Chrome / Edge / Brave browser mein open ho jayega.

2. **Sample Photos test karein**:
   - Top right par diye gaye **"Sample Demo"** button par click karke dekhein ki automatically 4 sample photos Rank 1 se 4 tak sort hokar kaise aati hain.
