[# KD Salon – Appointment & Slot Booking System

A full-stack **Backend Development with Node.js** project built with **Express**, **MongoDB Atlas**, **JWT Authentication**, and **Nodemailer**, integrated with the **KD Salon** frontend and deployed live on **Vercel**.

- **Live Website:** https://kd-salon-booking.vercel.app
- **Admin Dashboard:** https://kd-salon-booking.vercel.app/admin.html
- **GitHub Repository:** https://github.com/kirshnadevi/kd-salon-booking

---

## Features

- **Customer Booking Modal:** Interactive service selection and clickable time-slot pills with Pakistani 12-hour AM/PM formatting (`09:00 AM – 06:00 PM`).
- **Auto-Generated Daily Slots:** Automatically creates slots for any requested future date when slots do not yet exist in MongoDB.
- **Double-Booking Prevention:** Uses atomic MongoDB updates (`Slot.findOneAndUpdate`) so two users cannot book the same slot at the same time.
- **Automatic Confirmation Emails:** Sends booking confirmation emails via **Nodemailer** (`smtp.gmail.com`, port `465`, SSL/TLS) with appointment date, 12-hour time, and booking timestamp in **PKT (`Asia/Karachi`)**.
- **My Bookings & Cancellation:** Clients can search and cancel their own bookings using their phone number, which automatically frees up the slot again.
- **JWT-Protected Admin Dashboard:**
  - Stats overview cards
  - Slot management
  - Appointments table showing both **Appointment Date & Time** and **Booked On (PKT)**
  - **Change Admin Password** feature with Show/Hide password toggles
- **Interactive Gallery & Testimonials:** Gallery with "See More / Show Less" toggle and customer testimonials supporting photo uploads (resized JPEG Base64 stored in MongoDB).

---

## Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & password hashing (`bcryptjs`)
- **Email Service:** Nodemailer (Gmail SMTP with Google App Password)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Hosting & Deployment:** Vercel (Serverless Node.js)

---

## Project Structure

```text
kd-salon-booking/
├── config/
│   └── db.js                    # MongoDB Atlas connection & caching
├── controllers/
│   ├── appointmentController.js # Booking, cancel, lookup & email logic
│   ├── authController.js        # Admin login & password change
│   └── slotController.js        # Slot listing & auto-generation
├── middleware/
│   └── auth.js                  # JWT verification middleware
├── models/
│   ├── Appointment.js
│   ├── Slot.js
│   ├── Testimonial.js
│   └── User.js
├── public/
│   ├── admin.html               # Admin dashboard UI
│   ├── salon.html               # Main KD Salon booking UI
│   └── salon.js                 # Frontend API calls & time formatting
├── routes/                      # Express API routes
├── server.js                    # App entry point
├── vercel.json                  # Vercel deployment config
├── package.json
└── .gitignore
```

---

## Environment Variables

Create a `.env` file locally (never push `.env` to GitHub) and add these variables in **Vercel → Settings → Environment Variables**:

```env
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_key
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_16_character_google_app_password
```

---

## Errors Faced & How I Solved Them (Troubleshooting Log)

During development and deployment, I encountered and resolved several real-world backend errors:

### 1. Local MongoDB Connection Refused (`ECONNREFUSED 127.0.0.1:27017`)
- **Cause:** Local MongoDB service was not running on the machine, and cloud deployment also needs a remote database.
- **Solution:** Migrated the database to **MongoDB Atlas** (cloud), created a database user, and whitelisted IP access (`0.0.0.0/0`) for Vercel serverless access.

### 2. DNS SRV Lookup Error (`querySrv ECONNREFUSED`)
- **Cause:** ISP/local DNS failed to resolve MongoDB Atlas `mongodb+srv://` SRV records.
- **Solution:** Configured custom DNS servers in `config/db.js` using `dns.setServers(['8.8.8.8', '1.1.1.1'])` and forced IPv4 (`family: 4`) in the Mongoose connection options.

### 3. Deployment Platform Payment Card Requirement (Render)
- **Cause:** Render required a payment card for deployment setup.
- **Solution:** Switched deployment to **Vercel** (free tier, no card required) and added `vercel.json` to route requests through `server.js`.

### 4. Vercel Crash: `openUri() must be a string, got "undefined"`
- **Cause:** Found via Vercel Runtime Logs that `MONGO_URI` and `JWT_SECRET` were missing in Vercel Environment Variables (since `.env` is ignored by `.gitignore`).
- **Solution:** Added `MONGO_URI` and `JWT_SECRET` in **Vercel → Project Settings → Environment Variables** and redeployed.

### 5. Gmail Confirmation Emails Not Sending (`skipped` / `failed`)
- **Cause (1):** A placeholder string was accidentally entered in `EMAIL_PASS` instead of the real 16-character Google App Password.
- **Cause (2):** Testing was happening on a duplicate Vercel preview project (`kd-salon-booking-dknl.vercel.app`) that did not have `EMAIL_USER` and `EMAIL_PASS` configured.
- **Cause (3):** Spaces inside the copied Google App Password could break SMTP authentication.
- **Solution:**
  - Generated a fresh 16-character **Google App Password**.
  - Updated `controllers/appointmentController.js` to use `smtp.gmail.com` port `465` (`secure: true`) and strip whitespace from env vars (`.trim()` / `.replace(/\s+/g, '')`).
  - Added an `emailStatus` field to the API response so the receipt shows exact status (`sent`, `skipped`, or `failed`).
  - Verified live on the main production domain `https://kd-salon-booking.vercel.app`.

### 6. No Available Slots on Future Dates
- **Cause:** Slots were only seeded for initial dates, so selecting a later date returned an empty slot list.
- **Solution:** Added automatic slot generation in `controllers/slotController.js` to create daily slots (`09:00 – 18:00`) whenever a requested date has no slots yet.

# 7. Duplicate `<label>Service *</label>` in Booking Modal
- **Cause:** Duplicate HTML markup in `public/salon.html`.
- **Solution:** Cleaned up the modal form markup and verified the layout.

# 8. Timezone & 24-Hour Time Display Issues
- **Cause:** Server runs in UTC, while users in Pakistan expect `12-hour AM/PM` time and `Asia/Karachi (PKT)` booking timestamps.
- **Solution:** Added helper functions (`formatTime12`, `formatDateReadable`, `formatPKTDateTime`) in `public/salon.js`, `public/admin.html`, and `controllers/appointmentController.js`.

---

# Interview / Viva Questions & Answers

# Q1. How do you prevent double booking when two users click the same slot simultaneously?
I use an **atomic MongoDB query** (`Slot.findOneAndUpdate`) that checks `{ _id: slotId, isBooked: false }` and sets `isBooked: true` in a single database operation. Because the check and update happen atomically, only the first request succeeds; the second request receives `null` and returns an error message (`Slot already booked`).

### Q2. Why did you use MongoDB Atlas instead of local MongoDB?
A deployed serverless app on Vercel cannot connect to `127.0.0.1` (localhost) on my computer. MongoDB Atlas is a cloud database accessible over the internet from both local development and production on Vercel.

# Q3. What is JWT authentication and how is it used in your Admin Dashboard?
JWT (JSON Web Token) is a stateless token signed with a secret key (`JWT_SECRET`). When the admin logs in, the server verifies the password and returns a signed token. The frontend sends this token in the `Authorization: Bearer <token>` header for protected routes (like viewing all appointments, managing slots, or changing the password). The `middleware/auth.js` middleware verifies the token before allowing access.

# Q4. Why should `.env` never be pushed to GitHub?
`.env` contains sensitive credentials such as `MONGO_URI`, `JWT_SECRET`, and `EMAIL_PASS`. Pushing it to a public GitHub repository exposes the database and email account. Instead, `.env` is listed in `.gitignore`, and the real values are configured securely inside Vercel's Environment Variables.

# Q5. How does Nodemailer send emails with Gmail?
Modern Gmail accounts block regular passwords for SMTP. I enabled 2-Step Verification and generated a **16-character Google App Password**, then configured Nodemailer with host `smtp.gmail.com`, port `465`, and `secure: true`.

# Q6. Why do you cache the MongoDB connection (`readyState`) in `config/db.js`?
Vercel runs Node.js in a serverless environment where functions can be invoked repeatedly. Checking `mongoose.connection.readyState` reuses an existing open connection instead of opening a new database connection on every API request, which improves speed and prevents hitting MongoDB Atlas connection limits.

# Q7. How are time zones handled between the server and users in Pakistan?
The backend stores standard `Date` timestamps (UTC) in MongoDB. When displaying booking timestamps in the **Admin Dashboard** and **confirmation emails**, I format them using the `Asia/Karachi` (`PKT`, UTC+5) timezone and convert 24-hour slot strings (`13:00`) into readable 12-hour AM/PM format (`01:00 PM`).

# Q8. What happens when a customer cancels their booking?
The customer searches their booking by phone number. On cancellation, the backend deletes/updates the appointment record and resets the linked slot's `isBooked` flag back to `false`, making that time slot immediately available for other customers.

# Q9. What is the difference between `PUT`/`PATCH` and `POST` in your API?
- `POST` is used to create new resources (e.g., creating a booking, logging in, adding a testimonial).
- `PUT` / `PATCH` is used to update existing resources (e.g., changing the admin password or toggling slot availability).
- `DELETE` is used to remove a resource (e.g., cancelling an appointment).

# Q10. How did you handle missing or wrong environment variables during deployment debugging?
I checked **Vercel Runtime Logs** and added diagnostic status reporting (`emailStatus`) in the booking API response without exposing secret values. That immediately showed whether `EMAIL_USER` and `EMAIL_PASS` were loaded or missing in the active deployment.
](https://github.com/kirshnadevi/kd-salon-booking/blob/main/README.md)
