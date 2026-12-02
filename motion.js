(() => {
"use strict";
const definitions = [
  ["Live Transform", "beauty"],
  ["Chat Interaction", "chat"],
  ["Virtual Try-on", "tryon"],
  ["Style Shift", "beauty"],
  ["Spatial Interaction", "stream"],
  ["Free Edit", "retail"]
];
const stage = document.querySelector("#stage");
const tabs = document.querySelector("#tabs");
const uline = document.querySelector("#uline");
const query = new URLSearchParams(location.search);
const RM = query.has("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;

function element(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent.append(node);
  return node;
}

const slides = definitions.map(([title, image], index) => {
  const el = element("div", "slide", stage);
  el.id = `scene-${index}`;
  el.setAttribute("role", "tabpanel");
  el.setAttribute("aria-labelledby", `tab-${index}`);
  if (index === 2) el.dataset.default = "";
  const frame = element("div", "frame", el);
  frame.style.width = "100%";
  const media = element("div", "layer media", frame);
  const img = element("img", "", media);
  img.src = `assets/${image}.webp`;
  img.alt = title;
  const word = element("div", "layer word", frame);
  element("span", "", word).textContent = title;
  const tab = element("button", "", tabs);
  tab.id = `tab-${index}`;
  tab.type = "button";
  tab.textContent = title;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", el.id);
  tab.addEventListener("click", () => { user(); go(index); });
  return { el, tab, layers: { word, bottle: media } };
});

function syncAccessibility() {
  slides.forEach(({ el, tab }, index) => {
    el.setAttribute("aria-hidden", String(index !== cur));
    tab.setAttribute("aria-selected", String(index === cur));
    tab.tabIndex = index === cur ? 0 : -1;
  });
}
const IN={word:.40,shadow:.30,bottle:.15,fruit:.55,corner:.75};
/* measured old-panel coverage (reference Pear->Exotic, 0.97 s) */
const T=[[0,0],[.031,.006],[.134,.012],[.206,.023],[.278,.047],[.34,.07],[.412,.105],[.485,.158],[.546,.246],[.583,.55],[.62,.825],[.69,.9],[.79,.94],[.85,.956],[.93,.975],[1,1]];
function cover(t){for(let i=1;i<T.length;i++){if(t<=T[i][0]){const [a,pa]=T[i-1],[b,pb]=T[i],k=(t-a)/(b-a),s=k*k*(3-2*k);return pa+(pb-pa)*s}}return 1}
const DUR=970,IN_DELAY=.5,IN_DUR=.42;
let cur=2,busy=false;
function placeLine(i,anim=true){const b=tabs.querySelectorAll('button')[i];if(!b)return;uline.style.transition=anim&&!RM?'transform .6s cubic-bezier(.65,0,.35,1), width .6s cubic-bezier(.65,0,.35,1)':'none';uline.style.width=b.offsetWidth+'px';uline.style.transform=`translateX(${b.offsetLeft}px)`;tabs.querySelectorAll('button').forEach((x,k)=>x.setAttribute('aria-current',k===i?'true':'false'))}
function setZ(){slides.forEach((s,i)=>{s.el.style.zIndex=i===cur?2:0;s.el.style.visibility=i===cur?'visible':'hidden';s.el.style.clipPath='none';Object.values(s.layers).forEach(l=>l.style.transform='')});syncAccessibility()}
const eo=k=>1-(1-k)*(1-k);
function go(n,dir){
  n=(n+slides.length)%slides.length;if(busy||n===cur)return;if(dir==null)dir=n>cur?1:-1;
  const A=slides[cur],B=slides[n];placeLine(n);
  if(RM){cur=n;setZ();return}
  busy=true;B.el.style.visibility='visible';B.el.style.zIndex=1;A.el.style.zIndex=2;
  const W=B.el.querySelector('.frame').getBoundingClientRect().width,t0=performance.now();
  (function step(now){
    const t=Math.min(1,(now-t0)/DUR),c=cover(t);
    A.el.style.clipPath=dir>0?`inset(0 ${c*100}% 0 0)`:`inset(0 0 0 ${c*100}%)`;
    const drift=-dir*c*.14*W;Object.values(A.layers).forEach(l=>l.style.transform=`translate3d(${drift}px,0,0)`);
    const k=eo(Math.max(0,Math.min(1,(t-IN_DELAY)/IN_DUR)));
    for(const key in B.layers)B.layers[key].style.transform=`translate3d(${dir*(1-k)*IN[key]*W}px,0,0)`;
    if(t<1||k<1)requestAnimationFrame(step);else{cur=n;setZ();busy=false}
  })(t0);
}

let hold = 0;
let inView = false;
function user() { hold = performance.now() + 6000; }

new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { threshold: .6 }).observe(stage);
if (!RM && !query.has("noauto")) {
  setInterval(() => {
    if (inView && !document.hidden && performance.now() > hold && !tabs.matches(":focus-within")) go(cur + 1, 1);
  }, 2600);
}
tabs.addEventListener("keydown", (event) => {
  const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (!step && event.key !== "Home" && event.key !== "End") return;
  if (busy) return;
  event.preventDefault();
  const target = step ? (cur + step + slides.length) % slides.length : event.key === "Home" ? 0 : slides.length - 1;
  user();
  slides[target].tab.focus();
  go(target, step || undefined);
});
let pointer;
stage.addEventListener("pointerdown", event => { pointer = { x: event.clientX, y: event.clientY }; });
stage.addEventListener("pointercancel", () => { pointer = undefined; });
stage.addEventListener("pointerup", event => {
  if (!pointer) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  pointer = undefined;
  if (Math.abs(dx) <= 45 || Math.abs(dx) <= Math.abs(dy)) return;
  user();
  go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});

const gallery = document.querySelector("#gallery");
const scenes = [
  ["Live Streaming", "Give every broadcast a look that can change with the audience.", "stream"],
  ["Virtual Try-on", "Preview new looks as the camera keeps rolling.", "retail"],
  ["Video Chat", "Change the way you appear during a live conversation.", "chat"],
  ["Style Shift", "Transform your look directly in the live feed.", "beauty"]
];
const galleryButtons = scenes.map(([title, description, image], index) => {
  const button = element("button", "", gallery);
  button.type = "button";
  button.setAttribute("aria-label", title);
  const img = element("img", "", button);
  img.src = `assets/${image}.webp`;
  img.alt = "";
  button.addEventListener("click", () => selectScene(index));
  return button;
});
function selectScene(index) {
  galleryButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  document.querySelector("#scene-title").textContent = scenes[index][0];
  document.querySelector("#scene-description").textContent = scenes[index][1];
}
selectScene(0);
setZ();
placeLine(cur, false);
document.fonts.ready.then(() => placeLine(cur, false));
addEventListener("resize", () => placeLine(inView && busy ? slides.findIndex(({ el }) => el.style.zIndex === "1") : cur, false));

if (!RM) {
  const layers = [
    [document.querySelector(".hero-copy"), IN.word],
    [document.querySelector(".portrait"), IN.bottle],
    ...[...document.querySelectorAll(".prop")].map(node => [node, IN.fruit])
  ];
  for (const [node, offset] of layers) {
    node.animate([{ transform: `translate3d(${offset * innerWidth}px,0,0)` }, { transform: "translate3d(0,0,0)" }], {
      duration: 900, easing: "cubic-bezier(.22,.8,.3,1)", fill: "backwards"
    });
  }
}
})();
