/* Aspire Olympiad fee slip: https://gautamrulyan.cloud/pay/?s=<slip id>
   The admin makes the slip (admin site, Fees). This page shows it, a UPI QR with the amount, and an
   "I have paid" button. Only the admin can mark a slip paid; then this page shows the receipt.
   The key below is the public web key of the app (it is in every page of the portal too); the database
   rules decide what this page may read or change. */
(function () {
  'use strict';
  var KEY = 'AIzaSyDz2Az7B19bQQeYtXMhMrrm1PDapXfQHzw';
  var DOC = 'https://firestore.googleapis.com/v1/projects/aspire-olympiad-live/databases/(default)/documents';
  var UPI = { id: 'aspire.olympiad@ptyes', name: 'ASPIRE OLYMPIAD' };
  var id = new URLSearchParams(location.search).get('s') || '';
  var body = document.getElementById('body');
  // Phones and tablets: by name, or by touch screen (iPads and "Desktop site" mode hide the name).
  var phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints || 0) > 1 ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  if (phone) document.documentElement.classList.add('is-phone');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rupees(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function date(ms) { return ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; }
  function value(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    return null;
  }
  function show(html) { body.innerHTML = html; }
  function problem(text) { show('<h1>Fee slip</h1><p class="note">' + text + '</p><p class="note">For help, WhatsApp or call +91 70151 89741.</p>'); }

  function upiLink(s) {
    return 'upi://pay?pa=' + encodeURIComponent(UPI.id).replace('%40', '@') + '&pn=' + encodeURIComponent(UPI.name) +
      '&am=' + Number(s.amount).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(('Fee ' + s.no + ' ' + s.studentName).slice(0, 50));
  }

  function load() {
    if (!/^[A-Za-z0-9]{20,40}$/.test(id)) { problem('This link is not complete. Please open the link from the WhatsApp message again.'); return; }
    fetch(DOC + '/feeSlips/' + id + '?key=' + KEY, { cache: 'no-store' }).then(function (r) {
      if (r.status === 404 || r.status === 403) { problem('We could not find this fee slip. Please open the link from the WhatsApp message again.'); return null; }
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (d) {
      if (!d) return;
      var f = d.fields || {}, s = {};
      Object.keys(f).forEach(function (k) { s[k] = value(f[k]); });
      draw(s);
    }).catch(function () { problem('Could not load the fee slip. Check your internet and refresh this page.'); });
  }

  function details(s, title) {
    var tag = { unpaid: ['Not paid', ''], claimed: ['Payment being checked', ''], paid: ['Paid', ' paid'], cancelled: ['Cancelled', ' cancelled'] }[s.status] || ['', ''];
    return '<h1>' + title + '</h1><p class="sub">' + esc(s.no) + ' · ' + date(s.createdAt) + ' · <span class="status' + tag[1] + '">' + tag[0] + '</span></p>' +
      '<dl class="rows">' +
      '<div><dt>Student</dt><dd>' + esc(s.studentName) + '</dd></div>' +
      (s.batch ? '<div><dt>Batch</dt><dd>' + esc(s.batch) + '</dd></div>' : '') +
      '<div><dt>For</dt><dd>' + esc(s.item) + '</dd></div>' +
      (s.status === 'paid' ? '<div><dt>Paid on</dt><dd>' + date(s.paidAt) + '</dd></div>' : '') +
      '<div class="total"><dt>Amount</dt><dd>' + rupees(s.amount) + '</dd></div></dl>';
  }

  function draw(s) {
    if (s.status === 'paid') {
      show(details(s, 'Fee receipt') + '<div class="stamp">PAID</div>' +
        '<p class="note">We have received ' + rupees(s.amount) + ' for ' + esc(s.studentName) + '. Thank you.</p>' +
        '<button type="button" class="btn navy noprint" onclick="window.print()">Print or save as PDF</button>' +
        '<p class="foot">This receipt was issued by Aspire Olympiad, Karnal.</p>');
      return;
    }
    if (s.status === 'cancelled') {
      show(details(s, 'Fee slip') + '<p class="note">This slip was cancelled. Please do not pay it. If you have a newer slip, use that link.</p>');
      return;
    }
    if (s.status === 'claimed') {
      show(details(s, 'Fee slip') + '<div class="done"><b>Thank you.</b> We will check the payment and send you the receipt on WhatsApp. This same link will then show the receipt.</div>' +
        '<p class="note">Did not pay yet? Please wait for our message, or WhatsApp +91 70151 89741.</p>');
      return;
    }
    show(details(s, 'Fee slip') +
      '<section class="pay noprint">' +
      '<h2>Pay ' + rupees(s.amount) + ' by UPI</h2>' +
      '<p>Scan with any UPI app. The amount is already filled in.</p>' +
      '<div class="qr" id="qr"></div>' +
      '<div class="upi">UPI ID: <b>' + esc(UPI.id) + '</b><br>Name: <b>' + esc(UPI.name) + '</b></div>' +
      '<a class="btn main mobile-only" href="' + esc(upiLink(s)) + '">Pay with UPI app</a>' +
      '<button type="button" class="btn plain" id="save">Save QR code</button>' +
      '<ol class="steps"><li>Pay ' + rupees(s.amount) + ' with Google Pay, PhonePe, Paytm or any UPI app.</li>' +
      (phone ? '<li>Paying from this phone? Tap "Pay with UPI app", or save the QR code and pick it from your gallery in the UPI app.</li>' : '') +
      '<li>When the payment is done, come back here and tap "I have paid".</li></ol>' +
      '<button type="button" class="btn navy" id="claim">I have paid</button>' +
      '</section>');
    var qr = window.qrcode(0, 'M');
    qr.addData(upiLink(s));
    qr.make();
    var box = document.getElementById('qr');
    box.innerHTML = qr.createImgTag(6, 8, 'UPI QR code to pay ' + rupees(s.amount) + ' to ' + UPI.name);
    document.getElementById('save').onclick = function () { saveQr(qr, s); };
    document.getElementById('claim').onclick = function () { claim(s, this); };
  }

  function saveQr(qr, s) {
    var n = qr.getModuleCount(), cell = 10, pad = 40, size = n * cell + pad * 2;
    var c = document.createElement('canvas');
    c.width = size; c.height = size + 70;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect(pad + k * cell, pad + r * cell, cell, cell);
    g.fillStyle = '#1f3b6e'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center';
    g.fillText('ASPIRE OLYMPIAD  ' + rupees(s.amount), size / 2, size + 20);
    g.font = '18px sans-serif'; g.fillText(s.no + '  ' + s.studentName, size / 2, size + 50);
    var a = document.createElement('a');
    a.download = 'Aspire-fee-' + s.no + '.png';
    a.href = c.toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove();
  }

  function claim(s, btn) {
    if (!window.confirm('Have you paid ' + rupees(s.amount) + ' to ASPIRE OLYMPIAD?\n\nPress OK only after the payment is done.')) return;
    btn.disabled = true; btn.textContent = 'Saving…';
    var name = DOC.replace('https://firestore.googleapis.com/v1/', '') + '/feeSlips/' + id;
    fetch(DOC.replace('/documents', '/documents:commit') + '?key=' + KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{
        update: { name: name, fields: { status: { stringValue: 'claimed' } } },
        updateMask: { fieldPaths: ['status'] },
        updateTransforms: [{ fieldPath: 'claimedAt', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: true }
      }] })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      load();
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'I have paid';
      window.alert('Could not save. Check your internet and try again. If it still does not work, WhatsApp +91 70151 89741.');
    });
  }

  load();
})();
