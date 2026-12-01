/* ClutchMetrics – Shop-Logik (Mock, keine Datenübertragung) */
(function () {
  "use strict";

  /* ---------- Speicher (localStorage mit Fallback) ---------- */
  var memory = {};
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return key in memory ? memory[key] : fallback; }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignorieren */ }
  }

  var PRODUCTS = {
    advanced: { name: "Advanced (monatlich)", price: 9.99 },
    proteam: { name: "Pro-Team (monatlich)", price: 49.99 }
  };
  function euro(n) { return n.toLocaleString("de-AT", { style: "currency", currency: "EUR" }); }

  function getCart() { return load("cm_cart", []); }
  function setCart(c) { save("cm_cart", c); renderCount(); }

  function renderCount() {
    var n = getCart().length;
    document.querySelectorAll("[data-cart-count]").forEach(function (el) { el.textContent = n; });
    document.querySelectorAll("[data-cart-label]").forEach(function (el) {
      el.textContent = n === 1 ? "1 Artikel im Warenkorb" : n + " Artikel im Warenkorb";
    });
  }

  function announce(msg) {
    var live = document.getElementById("live-region");
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 50);
  }

  /* ---------- In den Warenkorb ---------- */
  document.querySelectorAll("[data-add]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-add");
      var cart = getCart();
      if (cart.indexOf(id) === -1) cart.push(id);
      setCart(cart);
      announce(PRODUCTS[id].name + " wurde in den Warenkorb gelegt.");
    });
  });

  /* ---------- Warenkorb-Seite ---------- */
  var cartList = document.getElementById("cart-list");
  function renderCart() {
    if (!cartList) return;
    var cart = getCart();
    var totalEl = document.getElementById("cart-total");
    var checkout = document.getElementById("checkout");
    cartList.innerHTML = "";
    if (!cart.length) {
      cartList.innerHTML = '<p>Ihr Warenkorb ist leer. <a href="preise.html">Zu den Tarifen</a></p>';
      if (checkout) checkout.hidden = true;
      if (totalEl) totalEl.textContent = euro(0);
      return;
    }
    if (checkout) checkout.hidden = false;
    var sum = 0;
    cart.forEach(function (id) {
      var p = PRODUCTS[id]; if (!p) return; sum += p.price;
      var row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = '<div><strong>' + p.name + '</strong><br><span class="muted">' + euro(p.price) +
        ' pro Monat, monatlich kündbar</span></div>' +
        '<button type="button" class="btn secondary" data-remove="' + id + '">Entfernen<span class="visually-hidden">: ' + p.name + '</span></button>';
      cartList.appendChild(row);
    });
    if (totalEl) totalEl.textContent = euro(sum);
    var summary = document.getElementById("order-summary");
    if (summary) {
      summary.innerHTML = "";
      var ul = document.createElement("ul");
      cart.forEach(function (id) {
        var p = PRODUCTS[id]; if (!p) return;
        var li = document.createElement("li");
        li.textContent = p.name + ": " + euro(p.price) + " pro Monat inkl. 20 % USt.";
        ul.appendChild(li);
      });
      summary.appendChild(ul);
      var tot = document.createElement("p");
      tot.innerHTML = "<strong>Gesamt: " + euro(sum) + " pro Monat inkl. 20 % USt.</strong>";
      summary.appendChild(tot);
    }
    cartList.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-remove");
        setCart(getCart().filter(function (x) { return x !== id; }));
        renderCart();
        announce(PRODUCTS[id].name + " wurde entfernt.");
        var h = document.getElementById("cart-heading"); if (h) h.focus();
      });
    });
  }
  renderCart();

  /* ---------- Formularvalidierung (3.3.1 / 3.3.3) ---------- */
  function validate(form) {
    var firstInvalid = null;
    form.querySelectorAll("[required]").forEach(function (f) {
      var err = document.getElementById(f.id + "-error");
      var ok = f.type === "checkbox" ? f.checked : f.value.trim() !== "" && f.checkValidity();
      f.setAttribute("aria-invalid", ok ? "false" : "true");
      if (err) {
        err.hidden = ok;
        if (!ok) err.textContent = f.getAttribute("data-error") || "Bitte füllen Sie dieses Feld aus.";
      }
      if (!ok && !firstInvalid) firstInvalid = f;
    });
    if (firstInvalid) { firstInvalid.focus(); return false; }
    return true;
  }

  document.querySelectorAll("form[data-mock]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) { announce("Das Formular enthält Fehler. Bitte prüfen Sie die markierten Felder."); return; }
      var out = document.getElementById(form.getAttribute("data-mock"));
      if (form.id === "checkout-form") setCart([]);
      if (out) {
        var now = new Date();
        out.querySelectorAll("[data-order-no]").forEach(function (el) {
          el.textContent = "CM-" + now.getFullYear() + "-" + String(Math.floor(10000 + Math.random() * 90000));
        });
        out.querySelectorAll("[data-now-date]").forEach(function (el) {
          el.textContent = now.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });
        });
        out.querySelectorAll("[data-now-time]").forEach(function (el) {
          el.textContent = now.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" });
        });
      }
      form.hidden = true;
      if (out) { out.hidden = false; out.focus(); }
    });
  });

  /* ---------- Cookie-Einwilligung (Mock, § 165 Abs 3 TKG 2021) ---------- */
  var banner = document.getElementById("consent");
  function applyConsent(c) {
    // Analyse (Matomo) würde NUR hier geladen werden – im Mock wird nichts geladen.
    document.querySelectorAll("[data-consent-status]").forEach(function (el) {
      el.textContent = c ? (c.analytics ? "Analyse-Cookies: erlaubt" : "Analyse-Cookies: abgelehnt") : "Noch keine Auswahl getroffen";
    });
  }
  function closeBanner() { if (banner) banner.hidden = true; }
  var consent = load("cm_consent", null);
  if (banner && !consent) banner.hidden = false;
  applyConsent(consent);
  document.querySelectorAll("[data-consent]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-consent");
      var analytics = v === "all" ? true : v === "none" ? false :
        !!(document.getElementById("consent-analytics") || {}).checked;
      var c = { necessary: true, analytics: analytics, date: new Date().toISOString() };
      save("cm_consent", c);
      applyConsent(c);
      closeBanner();
      announce("Ihre Cookie-Einstellungen wurden gespeichert.");
      var main = document.getElementById("main"); if (main && banner && banner.contains(b)) main.focus();
    });
  });
  document.querySelectorAll("[data-open-consent]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!banner) return;
      banner.hidden = false;
      var h = document.getElementById("consent-title"); if (h) h.focus();
    });
  });

  renderCount();
})();
