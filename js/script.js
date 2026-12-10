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

