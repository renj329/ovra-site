import { mountModelNav, renderModel } from "./model.js";
import { renderKeys, renderUsage, renderCredits } from "./workspace.js";

const main = document.querySelector("main");
const dialog = document.querySelector("#workspace-dialog");

export const asset = (name) => "./" + name;
export function showDialog(title, content) {
  dialog.querySelector("h2").textContent = title;
  dialog.querySelector("#dialog-body").replaceChildren();
  dialog.querySelector("#dialog-body").insertAdjacentHTML("afterbegin", content);
  if (!dialog.open) dialog.showModal();
  return dialog;
}
export function previewNotice(title, description) {
  showDialog(title, `<p>${description}</p><form method="dialog" class="actions"><button class="pill pill-dark">Done</button></form>`);
}
export function route(page, options = {}) {
  return "?" + new URLSearchParams({page, ...options});
}
export function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
export function table(headers, rows) {
  return `<div class="table-scroll"><table><thead><tr>${headers.map(header => `<th scope="col">${header}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function renderSignIn() {
  document.title = "Sign in · Xmax AI";
  document.querySelector(".platform").hidden = true;
  const screen = document.createElement("main");
  screen.className = "signin";
  screen.innerHTML = `
    <div class="signin-art"><img src="${asset("imgImage38.png")}" alt=""><a class="pill" href="./platform.html" aria-label="Back to platform"><img src="${asset("imgBackArrow.svg")}" alt=""></a></div>
    <section>
      <img class="signin-logo" src="${asset("imgXmaxAiLogo.svg")}" alt="Xmax AI">
      <h1>Welcome to Xmax<br>API Platform</h1><p>Sign in to the Xmax API Platform.</p>
      ${["GitHub","Google"].map(provider => `<button type="button" data-provider="${provider}"><img src="${asset("imgContinueWith" + provider + "Icon.svg")}" alt="">Continue with ${provider}</button>`).join("")}
      <details><summary>Have an invite code?</summary><form><input name="invite" required aria-label="Invite code" placeholder="Enter invite code"><button class="pill pill-dark">Continue</button></form></details>
      <p>By creating an account, you agree to our <a href="https://platform.xmax.ai/docs/resources/terms">Terms of Service</a> and acknowledge our <a href="https://platform.xmax.ai/docs/resources/privacy">Privacy Policy</a>.</p>
    </section>`;
  document.querySelector(".platform").after(screen);
  screen.querySelectorAll("[data-provider]").forEach(button => button.addEventListener("click", () => previewNotice(button.textContent, "This preview does not connect to an authentication provider.")));
  screen.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    previewNotice("Invite code", "Invite code verification is unavailable in this preview.");
  });
}

const profile = document.querySelector(".profile");
const account = document.querySelector("#account-menu");
let accountClose;
function positionAccount() {
  const trigger = profile.getBoundingClientRect();
  const sidebar = profile.closest(".sidebar").getBoundingClientRect();
  account.style.setProperty("--account-left", `${sidebar.right + 12}px`);
  account.style.setProperty("--account-bottom", `${Math.max(12, innerHeight - trigger.bottom)}px`);
}
function cancelAccountClose() {
  clearTimeout(accountClose);
}
function scheduleAccountClose(event) {
  if (event.pointerType !== "mouse") return;
  cancelAccountClose();
  accountClose = setTimeout(() => {
    if (account.matches(":popover-open") && !account.matches(":hover, :focus-within") && !profile.matches(":hover")) {
      account.hidePopover();
    }
  }, 240);
}
profile.addEventListener("pointerenter", event => {
  if (event.pointerType !== "mouse") return;
  cancelAccountClose();
  if (!account.matches(":popover-open")) account.showPopover({source:profile});
});
profile.addEventListener("pointerleave", scheduleAccountClose);
account.addEventListener("pointerenter", cancelAccountClose);
account.addEventListener("pointerleave", scheduleAccountClose);
account.addEventListener("beforetoggle", event => {
  if (event.newState === "open") positionAccount();
});
window.addEventListener("resize", positionAccount);
account.querySelectorAll("[data-account-action]").forEach(button => {
  button.onclick = () => {
    account.hidePopover();
    switch (button.dataset.accountAction) {
      case "change":
        showDialog("Change account", '<p>Choose a sign-in method to switch accounts.</p><a class="pill pill-dark" href="?page=signin">Continue to sign in</a>');
        break;
      case "identity":
        previewNotice("Identity verification", "Verification details are unavailable in this preview.");
        break;
      case "delete":
        previewNotice("Delete account", "Account deletion is unavailable in this preview.");
        break;
    }
  };
});

const updateModelNav = mountModelNav();
const screens = new Map([["model", ["Model", renderModel]], ["keys", ["API Keys", renderKeys]], ["usage", ["Usage", renderUsage]], ["credits", ["Credits", renderCredits]]]);
const toolbar = main.querySelector(".toolbar");
const homeElements = [...main.children].filter(element => element !== toolbar);
const experiences = main.querySelector("#experiences");
const heroArt = main.querySelector(".hero-art");
const tryOnImage = heroArt.getAttribute("src");
const sidebar = document.querySelector(".sidebar");
const platform = document.querySelector(".platform");
const homeNav = sidebar.querySelector("[aria-current=page]");
const homeTitle = document.title;
let cleanUp;

experiences.addEventListener("click", event => {
  const selected = event.target.closest("button[data-image]");
  if (!selected) return;
  experiences.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
  selected.setAttribute("aria-pressed", "true");
  heroArt.src = selected.dataset.image;
  heroArt.classList.toggle("alternate", selected.dataset.image !== tryOnImage);
});

function renderPage() {
  const params = new URLSearchParams(location.search);
  const page = params.get("page");
  cleanUp?.();
  cleanUp = undefined;
  if (dialog.open) dialog.close();
  if (account.matches(":popover-open")) account.hidePopover();
  platform.classList.remove("realtime-page");
  main.classList.remove("workspace-main");
  updateModelNav(params);
  const screen = screens.get(page);
  const active = screen ? sidebar.querySelector(`[data-page="${page}"]`) : homeNav;
  const previous = sidebar.querySelector("[aria-current=page]");
  if (previous !== active) {
    previous?.removeAttribute("aria-current");
    active.setAttribute("aria-current", "page");
  }
  toolbar.querySelector(".page-title")?.remove();
  while (toolbar.nextElementSibling) toolbar.nextElementSibling.remove();
  if (!screen) {
    document.title = homeTitle;
    main.append(...homeElements);
    return;
  }
  const [title, render] = screen;
  document.title = title + " · Xmax AI";
  const content = document.createElement("div");
  content.className = "workspace-content";
  main.append(content);
  main.classList.add("workspace-main");
  if (page !== "model") {
    const heading = document.createElement("h1");
    heading.className = "page-title";
    heading.textContent = title;
    toolbar.prepend(heading);
  }
  cleanUp = render(content, params);
}

if (new URLSearchParams(location.search).get("page") === "signin") {
  renderSignIn();
} else {
  renderPage();
  platform.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || destination.pathname !== location.pathname ||
        destination.hash || destination.searchParams.get("page") === "signin") return;
    event.preventDefault();
    if (destination.href !== location.href) history.pushState(null, "", destination.href);
    renderPage();
    window.scrollTo(0, 0);
  });
  window.addEventListener("popstate", renderPage);
  window.addEventListener("pagehide", () => { cleanUp?.(); cleanUp = undefined; });
  window.addEventListener("pageshow", event => { if (event.persisted) renderPage(); });
}
document.querySelector("[data-section='Contact us']").addEventListener("click", () => {
  showDialog("Contact us", '<p>Get in touch with Xmax AI.</p><a class="pill pill-dark" href="https://xmax.ai/contact/index.html">Open contact page</a>');
});
