import { asset, escapeText, previewNotice, showDialog, table } from "./platform.js";

const keyStorage = "ovra-preview-keys";
const format = new Intl.NumberFormat("en-US");
const iconButton = (label, icon, action) => `<button class="icon-button" type="button" data-action="${action}" aria-label="${label}" title="${label}"><img src="${asset(icon + ".svg")}" alt=""></button>`;

export function renderKeys(root) {
  let keys = JSON.parse(localStorage.getItem(keyStorage) ?? "[]");
  const revealed = new Set();
  const save = () => localStorage.setItem(keyStorage, JSON.stringify(keys));
  function draw() {
    root.innerHTML = keys.length ? `<section class="panel"><div class="between"><h2>Manage API keys</h2><button class="pill pill-dark" data-create>Create API key</button></div>
      ${table(["Name","Secret key","Created","Actions"],keys.map(key => [
        escapeText(key.name),
        `<div class="key-value"><code>${revealed.has(key.id) ? key.secret : "••••••••••••••••••••••••"}</code>${iconButton("Show or hide preview key","imgEyeIcon","toggle")}${iconButton("Copy preview key","imgCopyIcon","copy")}</div>`,
        escapeText(key.created),
        iconButton("Edit key name","imgEditIcon","edit") + iconButton("Delete key","imgTrashIcon","delete")
      ]))}<p class="footnote">${keys.length} preview ${keys.length === 1 ? "key" : "keys"}</p></section>` : `<section class="panel empty-keys"><h2>No API keys yet</h2><p>Create an API key to preview how key management works.</p><button class="pill pill-dark" data-create>Create API key</button></section>`;
    root.querySelector("[data-create]").onclick = () => edit();
    root.querySelectorAll("tbody tr").forEach((row,index) => {
      const key = keys[index];
      row.querySelectorAll("[data-action]").forEach(button => button.onclick = async () => {
        switch (button.dataset.action) {
          case "toggle":
            if (!revealed.delete(key.id)) revealed.add(key.id);
            draw();
            break;
          case "copy":
            try {
              await navigator.clipboard.writeText(key.secret);
              button.title = "Copied";
            } catch {
              previewNotice("Copy unavailable","Select the revealed preview key to copy it manually.");
            }
            break;
          case "edit": edit(key); break;
          case "delete": remove(key); break;
        }
      });
    });
  }
  function edit(key) {
    const title = key ? "Edit API key name" : "Create API key";
    const modal = showDialog(title, `<p>Give this key a name so you can identify it later.</p>
      <form id="key-form"><label for="key-name">Name *</label><input id="key-name" name="name" placeholder="e.g., Production API key" value="${escapeText(key?.name ?? "")}" maxlength="80" required autofocus>
      <div class="actions"><button class="pill" type="button" data-cancel>Cancel</button><button class="pill pill-dark">${key ? "Save changes" : "Create API key"}</button></div></form>`);
    modal.querySelector("[data-cancel]").onclick = () => modal.close();
    modal.querySelector("#key-form").onsubmit = event => {
      event.preventDefault();
      const field = modal.querySelector("#key-name");
      const name = field.value.trim();
      if (!name) { field.value = ""; field.reportValidity(); return; }
      if (key) {
        key.name = name;
        save();
        draw();
        modal.close();
        return;
      }
      const id = crypto.randomUUID();
      const secret = "demo_xmax_" + id.replaceAll("-","");
      keys.unshift({id,name,secret,created:new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"short"}).format(new Date())});
      save();
      draw();
      const created = showDialog("API key created", `<p>This preview key is stored in this browser and cannot call the Xmax API.</p><label for="preview-key">Secret key</label><div class="copy-row"><input id="preview-key" readonly value="${secret}">${iconButton("Copy preview key","imgCopyIcon","copy")}</div><form method="dialog" class="actions"><button class="pill pill-dark">Done</button></form>`);
      created.querySelector("[data-action=copy]").onclick = async () => {
        const field = created.querySelector("#preview-key");
        field.select();
        try { await navigator.clipboard.writeText(secret); } catch { /* The selection stays available for manual copy. */ }
      };
    };
  }
  function remove(key) {
    const modal = showDialog("Delete API key", `<p>Delete <strong>${escapeText(key.name)}</strong> from this browser?</p><form method="dialog" class="actions"><button class="pill">Cancel</button><button type="button" class="pill danger" data-delete>Delete</button></form>`);
    modal.querySelector("[data-delete]").onclick = () => {
      keys = keys.filter(item => item !== key);
      revealed.delete(key.id);
      save();
      draw();
      modal.close();
    };
  }
  draw();
}

const usageRows = [44,78,90,40,62,320,45,101,216].map((credits,index) => ({
  day:"2026-06-" + String(index+4).padStart(2,"0"),
  credits,
  id:"tsk_06c" + (4560 + index * 73).toString(16),
  model:index % 3 === 1 ? "Xmax X2.0" : "Xmax X2.1",
  key:index % 2 ? "Production" : "Development"
}));

export function renderUsage(root) {
  root.innerHTML = `<section class="panel usage-panel"><div class="between filter-bar">
    <div class="tabs"><button class="chip" data-view="overview" aria-pressed="false">Overview</button><button class="chip" data-view="details" aria-pressed="true">Details</button><span class="chip">Total credits used <strong id="usage-total"></strong></span></div>
    <div class="tabs"><button class="chip" popovertarget="usage-dates" id="date-label">Jun 4–12, 2026</button><select aria-label="Model filter" id="usage-model"><option>All models</option><option>Xmax X2.1</option><option>Xmax X2.0</option></select><select aria-label="API key filter" id="usage-key"><option>All API keys</option><option>Production</option><option>Development</option></select></div>
    </div><div id="usage-content"></div></section>
    <form id="usage-dates" class="settings" popover><div class="between calendar-heading"><button type="button" class="chip" data-month="-1" aria-label="Previous month">‹</button><h2></h2><button type="button" class="chip" data-month="1" aria-label="Next month">›</button></div><div class="calendar-grid"></div><label>Start <input type="date" name="start" value="2026-06-04" required></label><label>End <input type="date" name="end" value="2026-06-12" required></label><button class="chip purple">Apply</button></form>`;
  const dates = root.querySelector("#usage-dates");
  let start = dates.elements.start.value;
  let end = dates.elements.end.value;
  let month = new Date(2026, 5, 1);
  let choosingEnd = false;
  const dateHeading = new Intl.DateTimeFormat("en-US", {month:"long", year:"numeric"});
  const grid = dates.querySelector(".calendar-grid");
  const iso = (year, month, day) => [year, month + 1, day].map((part,index) => String(part).padStart(index === 0 ? 4 : 2,"0")).join("-");
  function drawCalendar() {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const offset = (month.getDay() + 6) % 7;
    const days = new Date(year,monthIndex + 1,0).getDate();
    dates.querySelector("h2").textContent = dateHeading.format(month);
    grid.innerHTML = ["M","T","W","T","F","S","S"].map(day => `<small aria-hidden="true">${day}</small>`).join("") +
      "<span></span>".repeat(offset) +
      Array.from({length:days},(_,index) => {
        const day = index + 1;
        const value = iso(year,monthIndex,day);
        const selected = value >= dates.elements.start.value && value <= dates.elements.end.value;
        return `<button type="button" data-date="${value}" aria-label="${value}" aria-pressed="${selected}">${day}</button>`;
      }).join("");
  }
  dates.querySelectorAll("[data-month]").forEach(button => button.onclick = () => {
    month = new Date(month.getFullYear(),month.getMonth() + Number(button.dataset.month),1);
    drawCalendar();
  });
  grid.onclick = event => {
    const day = event.target.closest("[data-date]")?.dataset.date;
    if (!day) return;
    if (!choosingEnd) {
      dates.elements.start.value = dates.elements.end.value = day;
    } else {
      const first = dates.elements.start.value;
      dates.elements.start.value = first < day ? first : day;
      dates.elements.end.value = first > day ? first : day;
    }
    choosingEnd = !choosingEnd;
    drawCalendar();
  };
  dates.addEventListener("input", drawCalendar);
  dates.addEventListener("toggle", event => {
    if (event.newState === "open") choosingEnd = false;
  });
  drawCalendar();
  let view = "details";
  const model = root.querySelector("#usage-model");
  const key = root.querySelector("#usage-key");
  function draw() {
    const rows = usageRows.filter(row => row.day >= start && row.day <= end &&
      (model.selectedIndex === 0 || row.model === model.value) &&
      (key.selectedIndex === 0 || row.key === key.value));
    root.querySelector("#usage-total").textContent = format.format(rows.reduce((total,row) => total + row.credits,0));
    const content = root.querySelector("#usage-content");
    if (!rows.length) {
      content.innerHTML = '<p class="no-results">No usage in this date range.</p>';
    } else if (view === "overview") {
      content.innerHTML = `<div class="chart"><h2>Credits by day</h2><div class="bars">${rows.map(row => `<div><span class="bar" style="--bar:${row.credits / 3.2}%" title="${row.credits} credits"></span><small>Jun ${Number(row.day.slice(-2))}</small></div>`).join("")}</div></div>`;
    } else {
      content.innerHTML = table(["Task ID","Start time","End time","Duration","Model","API key","Credits used"],rows.toReversed().map(row => [row.id,row.day+" 14:40:00",row.day+" 14:42:00","2m 00s",row.model,row.key,format.format(row.credits)]));
    }
  }
  root.querySelectorAll("[data-view]").forEach(button => button.onclick = () => {
    root.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed","false");
    button.setAttribute("aria-pressed","true");
    view = button.dataset.view;
    draw();
  });
  model.onchange = key.onchange = draw;
  dates.onsubmit = event => {
    event.preventDefault();
    if (dates.elements.start.value > dates.elements.end.value) {
      dates.elements.end.min = dates.elements.start.value;
      dates.elements.end.reportValidity();
      return;
    }
    dates.elements.end.removeAttribute("min");
    start = dates.elements.start.value;
    end = dates.elements.end.value;
    root.querySelector("#date-label").textContent = start + " – " + end;
    dates.hidePopover();
    draw();
  };
  draw();
}

export function renderCredits(root) {
  const plans = [20,200,2000,20000];
  const orders = [
    ["ord_371974","Jun 26, 2026 · 10:12","WeChat Pay","Paid","3,600","¥20","Request invoice"],
    ["ord_378091","Jun 24, 2026 · 13:22","Alipay","Paid","36,000","¥200","Processing"],
    ["ord_374602","Jun 22, 2026 · 16:48","Credit card","Pending","3,600","¥20","—"],
    ["ord_372866","Jun 20, 2026 · 12:20","Credit card","Failed","3,600","¥20","—"],
    ["ord_372701","Jun 18, 2026 · 10:02","Credit card","Expired","3,600","¥20","—"]
  ];
  root.innerHTML = `<section class="panel"><div class="between filter-bar"><div class="tabs"><h2>Add credits</h2><span class="chip">Available credits <strong>1,000</strong></span></div><button class="chip" aria-pressed="true" id="credit-alerts">Low-credit alerts on</button></div>
  <div class="credit-packages">${plans.map(plan => `<article><h3>${format.format(plan*180)} credits</h3><button type="button" class="pill" data-buy="${plan}">Buy · ¥${format.format(plan)}</button></article>`).join("")}
  <form id="custom-credits"><h3>Custom amount</h3><label>¥ <input name="amount" type="number" step="10" min="20" max="1000000" value="1000" required aria-label="Amount in yuan"></label><small><output>180,000</output> credits</small><small>Minimum ¥20 · multiple of ¥10</small><button class="chip purple">Buy · ¥1,000</button></form></div></section>
  <section class="panel"><div class="tabs"><button type="button" class="chip" data-history="orders" aria-pressed="true">Purchase history</button><button type="button" class="chip" data-history="invoices" aria-pressed="false">Invoices</button></div><div id="credit-history"></div></section>`;
  const history = root.querySelector("#credit-history");
  const draw = kind => {
    history.innerHTML = table(["Order ID","Purchase date","Payment method","Status","Credits","Price","Invoice"],kind === "invoices" ? orders.filter(order => order[3] === "Paid") : orders);
  };
  draw("orders");
  root.querySelectorAll("[data-history]").forEach(button => button.onclick = () => {
    root.querySelectorAll("[data-history]").forEach(item => item.setAttribute("aria-pressed",String(item === button)));
    draw(button.dataset.history);
  });
  const alerts = root.querySelector("#credit-alerts");
  const setAlerts = enabled => {
    alerts.setAttribute("aria-pressed",String(enabled));
    alerts.textContent = "Low-credit alerts " + (enabled ? "on" : "off");
  };
  setAlerts(localStorage.getItem("ovra-credit-alerts") !== "false");
  alerts.onclick = () => {
    const enabled = alerts.getAttribute("aria-pressed") !== "true";
    setAlerts(enabled);
    localStorage.setItem("ovra-credit-alerts",String(enabled));
  };
  const buy = amount => previewNotice("Buy credits",`${format.format(amount * 180)} credits · ¥${format.format(amount)}. Checkout is unavailable in this preview.`);
  root.querySelectorAll("[data-buy]").forEach(button => button.onclick = () => buy(Number(button.dataset.buy)));
  const form = root.querySelector("#custom-credits");
  const amount = form.elements.amount;
  amount.oninput = () => {
    form.querySelector("output").value = format.format(amount.valueAsNumber * 180 || 0);
    form.querySelector("button").textContent = "Buy · ¥" + format.format(amount.valueAsNumber || 0);
  };
  form.onsubmit = event => { event.preventDefault(); buy(amount.valueAsNumber); };
}
