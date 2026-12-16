const menuIcon = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');
const sections = document.querySelectorAll('section');
const navLinks = document.querySelectorAll('Header nav a');

function formatTime12(time24) {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

window.onscroll = () => {
  const top = window.scrollY;
  sections.forEach((sec) => {
    const offset = sec.offsetTop - 150;
    const height = sec.offsetHeight;
    const id = sec.getAttribute('id');
    if (id && top >= offset && top < offset + height) {
      navLinks.forEach((l) => l.classList.remove('active'));
      const active = document.querySelector(`Header nav a[href*="${id}"]`);
      if (active) active.classList.add('active');
    }
  });
};

if (menuIcon && navbar) {
  menuIcon.onclick = () => {
    menuIcon.classList.toggle('bx-x');
    navbar.classList.toggle('active');
  };
}

// === Booking Modal Logic ===
const bookingModal = document.getElementById('bookingModal');
const closeBookingModal = document.getElementById('closeBookingModal');
const slotDate = document.getElementById('slotDate');
const slotPills = document.getElementById('slotPills');
const selectedSlotId = document.getElementById('selectedSlotId');
const bookingForm = document.getElementById('bookingForm');
const bookingReceipt = document.getElementById('bookingReceipt');
const receiptDetails = document.getElementById('receiptDetails');
const bookingError = document.getElementById('bookingError');
const serviceSelect = document.getElementById('service');
const packageSelect = document.getElementById('packageType');

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
slotDate.value = today;
slotDate.min = today;

function openBooking(service = '', pkg = 'None') {
  bookingReceipt.style.display = 'none';
  bookingForm.style.display = 'block';
  bookingError.textContent = '';
  if (service) serviceSelect.value = service;
  packageSelect.value = pkg;
  bookingModal.classList.add('show');
  loadSlots(slotDate.value);
}

document.querySelector('.home .btn-outline')?.addEventListener('click', (e) => {
  e.preventDefault();
  openBooking();
});

document.querySelectorAll('.package .card .btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const pkgName = btn.closest('.card').querySelector('.card-title h1').textContent.trim();
    openBooking('Bridal Package', pkgName);
  });
});

document.querySelectorAll('.services .box').forEach((box) => {
  box.style.cursor = 'pointer';
  box.addEventListener('click', () => {
    const srv = box.querySelector('p').textContent.trim();
    openBooking(srv, 'None');
  });
});

closeBookingModal.onclick = () => bookingModal.classList.remove('show');
slotDate.addEventListener('change', () => loadSlots(slotDate.value));

async function loadSlots(date) {
  selectedSlotId.value = '';
  slotPills.innerHTML = 'Loading slots...';
  try {
    const res = await fetch(`/api/slots?date=${date}`);
    const slots = await res.json();
    if (!slots.length) {
      slotPills.innerHTML = '<span style="color:#888">No slots available for this date.</span>';
      return;
    }
    slotPills.innerHTML = '';
    slots.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `slot-pill ${s.isBooked ? 'booked' : ''}`;
      btn.textContent = `${formatTime12(s.startTime)} - ${formatTime12(s.endTime)}`;
      btn.disabled = s.isBooked;
      if (!s.isBooked) {
        btn.onclick = () => {
          document.querySelectorAll('.slot-pill').forEach((p) => p.classList.remove('selected'));
          btn.classList.add('selected');
          selectedSlotId.value = s._id;
        };
      }
      slotPills.appendChild(btn);
    });
  } catch {
    slotPills.innerHTML = '<span style="color:#b3261e">Unable to load slots. Please try again.</span>';
  }
}

bookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  bookingError.textContent = '';
  if (!selectedSlotId.value) {
    bookingError.textContent = 'Please select a time slot first!';
    return;
  }

  const res = await fetch('/api/appointments/book', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientName: document.getElementById('clientName').value.trim(),
      clientPhone: document.getElementById('clientPhone').value.trim(),
      clientEmail: document.getElementById('clientEmail').value.trim(),
      service: serviceSelect.value,
      packageType: packageSelect.value,
      slotId: selectedSlotId.value
    })
  });
  const data = await res.json();
  if (!res.ok) {
    bookingError.textContent = data.message;
    return;
  }

  bookingForm.style.display = 'none';
  bookingReceipt.style.display = 'block';
  receiptDetails.innerHTML = `
    <b>${data.appointment.clientName}</b>, your <b>${data.appointment.service}</b>
    (${data.appointment.packageType !== 'None' ? data.appointment.packageType + ' Package' : 'Standard'})
    appointment is confirmed for <b>${data.appointment.slot.date}</b> at <b>${formatTime12(data.appointment.slot.startTime)}</b>!
    <br><small style="color:${data.emailStatus === 'sent' ? '#1b6e35' : '#b3261e'};display:block;margin-top:8px;">
      Confirmation Email: ${data.emailStatus || 'unknown'}
    </small>
  `;
});

document.getElementById('newBookingBtn').onclick = () => openBooking();

// === My Bookings Modal ===
const myModal = document.getElementById('myBookingsModal');
document.getElementById('openMyBookings').onclick = (e) => {
  e.preventDefault();
  myModal.classList.add('show');
};
document.getElementById('closeMyBookings').onclick = () => myModal.classList.remove('show');

document.getElementById('searchBookingsBtn').onclick = async () => {
  const phone = document.getElementById('searchPhone').value.trim();
  const listDiv = document.getElementById('myBookingsList');
  if (!phone) return;
  const res = await fetch(`/api/appointments/my?phone=${encodeURIComponent(phone)}`);
  const items = await res.json();
  if (!items.length) {
    listDiv.innerHTML = '<p>No bookings found for this phone number.</p>';
    return;
  }
  listDiv.innerHTML = items.map((a) => `
    <div class="booking-card">
      <div>
        <b>${a.service}</b> (${a.status.toUpperCase()})<br>
        <small>${a.slot ? `${a.slot.date} | ${formatTime12(a.slot.startTime)}` : ''}</small>
      </div>
      ${a.status === 'booked' ? `<button class="btn" style="width:auto;padding:6px 12px;" onclick="cancelBooking('${a._id}', '${phone}')">Cancel</button>` : ''}
    </div>
  `).join('');
};

window.cancelBooking = async (id, phone) => {
  await fetch(`/api/appointments/my/${id}/cancel`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientPhone: phone })
  });
  document.getElementById('searchBookingsBtn').click();
};

// === Gallery See More Toggle ===
const seeMoreBtn = document.querySelector('.gallery-section .btn');
const galleryGrid = document.querySelector('.gallery-grid');
const extraImages = ['img10.png', 'img5.png', 'img6.png', 'img11.png'];
let galleryExpanded = false;

if (seeMoreBtn && galleryGrid) {
  seeMoreBtn.addEventListener('click', () => {
    if (!galleryExpanded) {
      extraImages.forEach((src) => {
        const div = document.createElement('div');
        div.className = 'gallery-item extra-gallery-item';
        div.innerHTML = `<img src="${src}" width="200" height="200">`;
        galleryGrid.insertBefore(div, seeMoreBtn);
      });
      seeMoreBtn.textContent = 'Show Less';
      galleryExpanded = true;
    } else {
      document.querySelectorAll('.extra-gallery-item').forEach((el) => el.remove());
      seeMoreBtn.textContent = 'See More';
      galleryExpanded = false;
    }
  });
}

// === Testimonials (Load & Add Review with Photo) ===
const testimonialsContainer = document.querySelector('.testimonials-card');
const reviewForm = document.getElementById('reviewForm');

function renderReviewCard(rev) {
  const stars = '<i class="fa-solid fa-star" id="star"></i>'.repeat(rev.rating || 5);
  const imgSrc = rev.image || 'images.jpg';
  const div = document.createElement('div');
  div.className = 'testimonials-item';
  div.innerHTML = `
    <div class="testimonials-img"><img src="${imgSrc}"></div>
    <div class="testimonials-box">
      <div class="testimonials-name">
        <h1>${rev.name}</h1>
        ${stars}
      </div>
      <div class="testimonials-description">
        <p>${rev.message}</p>
      </div>
    </div>
  `;
  testimonialsContainer.appendChild(div);
}

function resizeImage(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        canvas.getContext('2d').drawImage(img, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function loadReviews() {
  if (!testimonialsContainer) return;
  try {
    const res = await fetch('/api/testimonials');
    const reviews = await res.json();
    reviews.forEach(renderReviewCard);
  } catch (_) {}
}
loadReviews();

if (reviewForm) {
  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = document.getElementById('revPhoto')?.files[0];
    const imageBase64 = await resizeImage(file);

    const res = await fetch('/api/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('revName').value.trim(),
        rating: document.getElementById('revRating').value,
        message: document.getElementById('revMessage').value.trim(),
        image: imageBase64 || 'images.jpg'
      })
    });
    const data = await res.json();
    if (res.ok) {
      renderReviewCard(data);
      document.getElementById('revMsg').style.color = '#1b6e35';
      document.getElementById('revMsg').textContent = 'Thank you! Your review & photo have been added.';
      reviewForm.reset();
    }
  });
}
