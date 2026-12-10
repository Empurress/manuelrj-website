/* ==========================================================
   Kamuning Bakery Cafe - main.js

   Everything below uses techniques from our JavaScript
   lecture slides: variables, arrays, hash tables, if/else,
   loops, functions, getElementById, innerHTML, className,
   DOM events (onload, onclick, onchange, onkeyup, onscroll,
   onsubmit), pop-up boxes, Date, Math, timers, window.open,
   document.location and console.log.
   ========================================================== */


/* ---------- Settings (change these if the bakery changes) ---------- */

// TODO: swap in the bakery's real email once the owner confirms it
var BAKERY_EMAIL = "hello@kamuningbakery.example";

// Opening hours in 24-hour time: 6:00 AM to 8:00 PM
var OPEN_HOUR = 6;
var CLOSE_HOUR = 20;

// Plain arrays (slide: Data Types). We use them to write dates in words.
var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
                   "August", "September", "October", "November", "December"];

// Ids of the order items that need 2 days' notice (cakes, pancit, chicken, fruitcake).
// Bread only needs 1 day.
var TWO_DAY_ITEMS = ["q-mocha", "q-dedication", "q-chicken", "q-pancit", "q-fruitcake"];

// The ids of our page sections, in the same order as the menu links
var SECTION_IDS = ["home", "story", "menu", "order", "events", "contact"];

// A hash table (slide: Associative arrays) that remembers the last order sent,
// so the email and print buttons know what to use
var lastOrder = {};

// How many days of notice the current order needs (set in updateOrder)
var waitDays = 1;


/* ---------- Small helpers ---------- */

// Shortcut so we don't retype document.getElementById all day (slide: Accessing Elements)
function byId(id) {
  return document.getElementById(id);
}

// Adds a leading zero, so 5 becomes "05"
function pad(n) {
  if (n < 10) {
    return "0" + n;
  }
  return "" + n;
}

// Turns 1250 into "₱1,250". Walks through the digits one by one
// and drops in a comma every three (slide: charAt on strings).
function peso(amount) {
  var digits = "" + amount;
  var out = "";
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) {
      out += ",";
    }
    out += digits.charAt(i);
  }
  return "\u20B1" + out;
}

// Date object -> "2026-12-11", which is what a date input understands
function isoDate(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// "2026-12-11" -> "Friday, December 11, 2026"
function prettyDate(iso) {
  var parts = iso.split("-");
  var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return DAY_NAMES[d.getDay()] + ", " + MONTH_NAMES[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
}

// Makes text safe to drop into the receipt window, so something like
// "<b>" typed by a customer shows up as text and not as HTML
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}


/* ---------- 1. Phone menu button ----------- */

function closeMenu() {
  byId("site-nav").className = "site-nav";
  byId("nav-toggle").setAttribute("aria-expanded", "false");
}

function setupMenuButton() {
  var button = byId("nav-toggle");
  var nav = byId("site-nav");

  // Tapping the button shows or hides the links. The CSS does the actual
  // hiding, we only switch the class name (slide: className property).
  button.onclick = function () {
    if (nav.className == "site-nav") {
      nav.className = "site-nav open";
      button.setAttribute("aria-expanded", "true");
    } else {
      closeMenu();
    }
  };

  // After picking a link the page jumps to the section, so close the menu
  var links = nav.getElementsByTagName("a");
  for (var i = 0; i < links.length; i++) {
    links[i].onclick = closeMenu;
  }
}


/* ---------- 2. Highlight the link of the section you're reading ---------- */

function updateActiveLink() {
  var scrolled = document.documentElement.scrollTop || document.body.scrollTop;
  var current = SECTION_IDS[0];

  // The last section whose top we've scrolled past is the one we're in.
  // The 140 leaves room for the sticky header.
  for (var i = 0; i < SECTION_IDS.length; i++) {
    var section = byId(SECTION_IDS[i]);
    if (section.offsetTop - 140 <= scrolled) {
      current = SECTION_IDS[i];
    }
  }

  // Contact is short, so when we hit the bottom of the page we count it as current
  if (scrolled + window.innerHeight >= document.body.offsetHeight - 4) {
    current = SECTION_IDS[SECTION_IDS.length - 1];
  }

  // The header gets a shadow and shrinks a bit once we scroll down (see .scrolled in the CSS)
  var header = document.getElementById("top");
  if (scrolled > 20) {
    header.className = "site-header scrolled";
  } else {
    header.className = "site-header";
  }

  // The thin bar under the header fills up as we scroll through the page
  var pageHeight = document.body.offsetHeight - window.innerHeight;
  var percent = 0;
  if (pageHeight > 0) {
    percent = Math.min(100, Math.round(scrolled / pageHeight * 100));
  }
  byId("scroll-progress").style.width = percent + "%";

  var links = byId("site-nav").getElementsByTagName("a");
  for (var j = 0; j < links.length; j++) {
    if (links[j].getAttribute("href") == "#" + current) {
      links[j].className = "active";
      links[j].setAttribute("aria-current", "true");
    } else {
      links[j].className = "";
      links[j].removeAttribute("aria-current");
    }
  }
}

/* ---------- 3. "Open now" / "Closed now" message ---------- */

function updateShopStatus() {
  var box = byId("shop-status");
  if (!box) {
    return;
  }

  // Date object (slide: The Date Object). A visitor's clock could be in any
  // country, so we work out Manila time: UTC plus 8 hours.
  var now = new Date();
  var hour = (now.getUTCHours() + 8) % 24;

  if (hour >= OPEN_HOUR && hour < CLOSE_HOUR) {
    box.className = "shop-status is-open";
    box.textContent = "Open now, closing at 8:00 PM";
  } else {
    box.className = "shop-status is-closed";
    box.textContent = "Closed now, opening at 6:00 AM";
  }
}


/* ---------- 4. Order form: totals and pickup date ---------- */

// Finds every quantity box in the order form. Those are the inputs that
// carry a data-price attribute. Results go into an array with push().
function getItemInputs() {
  var all = byId("order-form").getElementsByTagName("input");
  var items = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].getAttribute("data-price") !== null) {
      items.push(all[i]);
    }
  }
  return items;
}

// Reads a quantity and cleans it up. Blank, negative or too big
// values are fixed (slide: parseInt turns the text into a number).
function getQuantity(input) {
  var qty = parseInt(input.value, 10);
  var max = parseInt(input.max, 10);
  if (isNaN(qty) || qty < 0) {
    qty = 0;
  }
  if (!isNaN(max) && qty > max) {
    qty = max;
  }
  return qty;
}

// Runs whenever a quantity changes. It adds up the total and sets the
// earliest pickup date: 2 days if there's a cake, pancit, chicken or
// fruitcake in the order, otherwise 1 day.
function updateOrder() {
  var items = getItemInputs();
  var total = 0;
  var needsTwoDays = false;

  for (var i = 0; i < items.length; i++) {
    var qty = getQuantity(items[i]);
    total += qty * parseInt(items[i].getAttribute("data-price"), 10);
    if (qty > 0 && TWO_DAY_ITEMS.indexOf(items[i].id) != -1) {
      needsTwoDays = true;
    }
  }

  byId("order-total").textContent = peso(total);

  // Once something is in the order, the "add an item" warning can go away
  if (total > 0) {
    byId("items-error").hidden = true;
  }

  if (needsTwoDays) {
    waitDays = 2;
  } else {
    waitDays = 1;
  }
  var earliest = new Date();
  earliest.setDate(earliest.getDate() + waitDays);
  byId("pickup-date").min = isoDate(earliest);

  return total;
}


/* ---------- 5. Form checking (same idea as checkForm in the slides) ---------- */

// Shows or clears the red message under a field. Each input sits inside a
// div.field, so parentNode gets us to its wrapper (slide: DOM tree).
function setError(input, message) {
  var field = input.parentNode;
  var note = field.getElementsByTagName("p")[0];

  if (message) {
    field.className = "field invalid";
    input.setAttribute("aria-invalid", "true");
    note.textContent = message;
    note.hidden = false;
  } else {
    field.className = "field";
    input.removeAttribute("aria-invalid");
    note.hidden = true;
  }
}

// Returns true if the box has something in it, otherwise shows the message
function checkRequired(input, message) {
  if (input.value.replace(/\s/g, "") == "") {
    setError(input, message);
    return false;
  }
  setError(input, "");
  return true;
}

// A simple email test: needs an @ with something before it, and a dot after it
function looksLikeEmail(text) {
  var at = text.indexOf("@");
  var dot = text.lastIndexOf(".");
  return at > 0 && dot > at + 1 && dot < text.length - 1 && text.indexOf(" ") == -1;
}

// Checks the whole order form. Returns true only when everything is fine,
// just like checkForm() in the slides.
function checkOrderForm() {
  var valid = true;
  var firstBad = null;

  // Remembers the first problem so we can jump the cursor there
  function flag(input) {
    valid = false;
    if (firstBad === null) {
      firstBad = input;
    }
  }

  var items = getItemInputs();
  if (updateOrder() === 0) {
    byId("items-error").hidden = false;
    flag(items[0]);
  }

  var date = byId("pickup-date");
  if (date.value == "") {
    setError(date, "Choose a pickup date.");
    flag(date);
  } else if (date.value < date.min) {
    // Date text like 2026-12-11 sorts correctly, so < works for comparing
    if (waitDays == 2) {
      setError(date, "Cakes, pancit, chicken and fruitcake need at least 2 days' notice. Please choose a later date.");
    } else {
      setError(date, "Please choose tomorrow or a later date.");
    }
    flag(date);
  } else {
    setError(date, "");
  }

  var time = byId("pickup-time");
  if (!checkRequired(time, "Choose a pickup time.")) {
    flag(time);
  }

  var name = byId("cust-name");
  if (!checkRequired(name, "Enter the name of the person picking up.")) {
    flag(name);
  }

  // Philippine mobile numbers: 09XXXXXXXXX or +639XXXXXXXXX once spaces and dashes are removed
  var phone = byId("cust-phone");
  var digits = phone.value.replace(/\D/g, "");
  if (digits == "") {
    setError(phone, "Enter a mobile number so we can confirm your order.");
    flag(phone);
  } else if (!((digits.length == 11 && digits.substring(0, 2) == "09") ||
               (digits.length == 12 && digits.substring(0, 3) == "639"))) {
    setError(phone, "Enter a valid mobile number, for example 0917 123 4567.");
    flag(phone);
  } else {
    setError(phone, "");
  }

  // Email is optional, but if it's filled in it has to look right
  var email = byId("cust-email");
  if (email.value != "" && !looksLikeEmail(email.value.replace(/\s/g, ""))) {
    setError(email, "Enter a valid email address or leave this blank.");
    flag(email);
  } else {
    setError(email, "");
  }

  if (firstBad !== null) {
    firstBad.focus();
  }
  return valid;
}


/* ---------- 6. Sending the order and showing the receipt ---------- */

// Reference number like KB-261209-4821: today's date plus a random 4-digit number
// (slide: The Math Object)
function makeReference() {
  var now = new Date();
  var stamp = ("" + now.getFullYear()).substring(2) + pad(now.getMonth() + 1) + pad(now.getDate());
  var random = Math.floor(1000 + Math.random() * 9000);
  return "KB-" + stamp + "-" + random;
}

// Turns the saved order into plain text, used for the email body
function orderToText(order) {
  var text = "Order reference: " + order.ref + "\n" +
             "Name: " + order.name + "\n" +
             "Mobile: " + order.phone + "\n";
  if (order.email != "") {
    text += "Email: " + order.email + "\n";
  }
  text += "Pickup: " + order.pickup + "\n\nItems:\n" + order.lines.join("\n") +
          "\n\nEstimated total: " + peso(order.total) + "\n";
  if (order.cakeMessage != "") {
    text += "Cake message: " + order.cakeMessage + "\n";
  }
  if (order.notes != "") {
    text += "Notes: " + order.notes + "\n";
  }
  return text;
}

// Runs when the customer presses "Send my order" (the slides' onsubmit idea).
// Returning false keeps the page from reloading.
function submitOrder() {
  if (!checkOrderForm()) {
    return false;
  }

  var items = getItemInputs();
  var lines = [];
  var rows = "";
  var total = 0;

  // Go through every item, keep the ones with a quantity, and build
  // the receipt rows. push() adds each line to the array.
  for (var i = 0; i < items.length; i++) {
    var qty = getQuantity(items[i]);
    if (qty > 0) {
      var subtotal = qty * parseInt(items[i].getAttribute("data-price"), 10);
      total += subtotal;
      lines.push(qty + " x " + items[i].name + " - " + peso(subtotal));
      // The item names come from our own HTML, so innerHTML is safe here
      rows += "<li><span>" + qty + " x " + items[i].name + "</span><span>" + peso(subtotal) + "</span></li>";
    }
  }

  var pickup = prettyDate(byId("pickup-date").value) + ", " + byId("pickup-time").value;

  // Confirmation box (slide: Standard Popup Boxes). Cancel means nothing is sent.
  if (!confirm("Send your order?\n\nPickup: " + pickup + "\nEstimated total: " + peso(total))) {
    return false;
  }

  // Save everything in the hash table for the email and print buttons
  lastOrder = {
    ref: makeReference(),
    name: byId("cust-name").value.replace(/^\s+|\s+$/g, ""),
    phone: byId("cust-phone").value.replace(/^\s+|\s+$/g, ""),
    email: byId("cust-email").value.replace(/^\s+|\s+$/g, ""),
    pickup: pickup,
    lines: lines,
    total: total,
    cakeMessage: byId("dedication-text").value.replace(/^\s+|\s+$/g, ""),
    notes: byId("cust-notes").value.replace(/^\s+|\s+$/g, "")
  };

  // Fill in the receipt. Anything the customer typed goes in with textContent,
  // never innerHTML, so it can't turn into code.
  byId("r-name").textContent = lastOrder.name;
  byId("r-ref").textContent = lastOrder.ref;
  byId("r-pickup").textContent = pickup;
  byId("r-contact").textContent = lastOrder.phone + (lastOrder.email != "" ? " / " + lastOrder.email : "");
  byId("r-items").innerHTML = rows;
  byId("r-total").textContent = peso(total);
}

// "Email this order" opens the customer's mail app with the order filled in.
  // encodeURIComponent keeps spaces and line breaks safe inside the link.
  byId("r-mail").href = "mailto:" + BAKERY_EMAIL +
    "?subject=" + encodeURIComponent("Pre-order " + lastOrder.ref) +
    "&body=" + encodeURIComponent(orderToText(lastOrder));

  // Swap the form for the receipt and scroll back up to the Order Ahead section
  byId("order-form").hidden = true;
  byId("receipt").hidden = false;
  byId("receipt").focus();
  document.location = "#order";

  // Handy while testing: open the browser console (F12) to see it (slide: Debugging)
  console.log("New order " + lastOrder.ref + ", total " + peso(total));

  // The order only lives on this page. To receive orders without email, send
  // lastOrder to a server or form service at this point.
  return false;
}

// Opens the receipt in a small new window, with its own print dialog (slide: Opening New Window)
function printReceipt() {
  var order = lastOrder;
  var win = window.open("", "receiptWindow", "width=420,height=640,menubar=yes,scrollbars=yes,resizable=yes");

  // Pop-up blockers can stop window.open, so tell the customer what happened
  if (!win) {
    alert("Your browser blocked the receipt window. Please allow pop-ups for this page and try again.");
    return;
  }

  var html = "<html><head><title>Receipt " + escapeHtml(order.ref) + "</title>" +
    "<style>body{font-family:Georgia,serif;padding:20px;color:#2B2118}" +
    "h1{font-size:20px;color:#6B3E26;margin:0 0 4px}" +
    "p{margin:4px 0}li{margin:4px 0}</style></head><body>" +
    "<h1>Kamuning Bakery Cafe</h1>" +
    "<p>43 Judge Jimenez St. corner K-1st St., Kamuning, Quezon City</p><hr>" +
    "<p><strong>Reference no. " + escapeHtml(order.ref) + "</strong></p>" +
    "<p>Name: " + escapeHtml(order.name) + "</p>" +
    "<p>Mobile: " + escapeHtml(order.phone) + "</p>" +
    "<p>Pickup: " + escapeHtml(order.pickup) + "</p><ul>";

  for (var i = 0; i < order.lines.length; i++) {
    html += "<li>" + escapeHtml(order.lines[i]) + "</li>";
  }
  html += "</ul><p><strong>Estimated total: " + peso(order.total) + "</strong></p>";
  if (order.cakeMessage != "") {
    html += "<p>Cake message: " + escapeHtml(order.cakeMessage) + "</p>";
  }
  html += "<p>Payment is made at pickup. We will confirm your order by phone or text.</p></body></html>";

  win.document.write(html);
  win.document.close();
  win.print();
}

// "Make another order": clears the form and brings it back
function startNewOrder() {
  if (!confirm("Start a new order? This receipt will be cleared.")) {
    return;
  }

  byId("order-form").reset();

  // Wipe the red error states left over from last time
  var fields = byId("order-form").getElementsByTagName("div");
  for (var i = 0; i < fields.length; i++) {
    if (fields[i].className == "field invalid") {
      fields[i].className = "field";
    }
  }
  var notes = byId("order-form").getElementsByTagName("p");
  for (var j = 0; j < notes.length; j++) {
    if (notes[j].className == "field-error") {
      notes[j].hidden = true;
    }
  }

  updateOrder();
  byId("receipt").hidden = true;
  byId("order-form").hidden = false;
  document.location = "#order";
}


/* ---------- 7. Contact form ---------- */

// Same checking idea as the order form, then it opens the visitor's
// email app with the message ready to send (slide: document.location)
function submitContact() {
  var valid = true;
  var name = byId("c-name");
  var email = byId("c-email");
  var message = byId("c-message");

  if (!checkRequired(name, "Enter your name.")) {
    valid = false;
  }

  if (email.value.replace(/\s/g, "") == "") {
    setError(email, "Enter your email so we can reply.");
    valid = false;
  } else if (!looksLikeEmail(email.value.replace(/\s/g, ""))) {
    setError(email, "Enter a valid email address.");
    valid = false;
  } else {
    setError(email, "");
  }

  if (!checkRequired(message, "Write your message.")) {
    valid = false;
  }

  if (!valid) {
    return false;
  }

  var body = "From: " + name.value + " (" + email.value + ")\n\n" + message.value;
  byId("c-sent").textContent = "Your email app should open with the message ready to send.";
  byId("c-sent").hidden = false;
  document.location = "mailto:" + BAKERY_EMAIL +
    "?subject=" + encodeURIComponent("Website message from " + name.value) +
    "&body=" + encodeURIComponent(body);

  return false;
}


/* ---------- Start everything once the page has loaded (slide: onload event) ---------- */

window.onload = function () {
  setupMenuButton();

  // Keep the menu highlight right while scrolling or resizing (slide: onscroll)
  updateActiveLink();
  window.onscroll = updateActiveLink;
  window.onresize = updateActiveLink;

  // Show open/closed now, then check again every minute (slide: setInterval).
  // Passing the function itself works the same as the string version in the slides.
  updateShopStatus();
  setInterval(updateShopStatus, 60000);

  // Recalculate the total as soon as a quantity changes or a key is released
  // (slide: onchange for input fields, onkeyup for key events)
  var items = getItemInputs();
  for (var i = 0; i < items.length; i++) {
    items[i].onchange = updateOrder;
    items[i].onkeyup = updateOrder;
  }
  updateOrder();

  byId("order-form").onsubmit = submitOrder;
  byId("contact-form").onsubmit = submitContact;
  byId("r-print").onclick = printReceipt;
  byId("r-new").onclick = startNewOrder;
};