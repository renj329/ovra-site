import { asset, escapeText, previewNotice, route, table } from "./platform.js";

const modes = ["Character Swap", "Virtual Try-on", "Style Change", "General", "Summon", "Motion Control"];
const sampleImage = "imgSample1.png";

function modelView(params) {
  return {
    tab: ["batch", "api"].includes(params.get("tab")) ? params.get("tab") : "realtime",
    model: params.get("model") === "x2.0" ? "x2.0" : "x2.1",
    mode: modes.includes(params.get("mode")) ? params.get("mode") : modes[0],
  };
}

export function mountModelNav() {
  const stateKey = "ovra-model-nav";
  const link = document.querySelector('[data-page="model"]');
  const row = document.createElement("div");
  row.className = "model-nav-row";
  link.before(row);
  row.append(link);
  row.insertAdjacentHTML("beforeend", `<button type="button" class="model-nav-toggle" aria-controls="model-submenu" aria-label="Model submenu"><img class="model-chevron" alt="" src="${asset("imgExpandedChevron.svg")}"></button>`);
  row.insertAdjacentHTML("afterend", `<div class="submenu" id="model-submenu">${modes.map(mode => `<a>${mode}</a>`).join("")}</div>`);
  const toggle = row.querySelector("button");
  const submenu = document.querySelector("#model-submenu");
  function sync() {
    const saved = sessionStorage.getItem(stateKey);
    const expanded = saved === "expanded";
    toggle.setAttribute("aria-expanded", String(expanded));
    submenu.hidden = !expanded;
  }
  toggle.onclick = () => {
    sessionStorage.setItem(stateKey, submenu.hidden ? "expanded" : "collapsed");
    sync();
  };
  link.addEventListener("click", () => sessionStorage.setItem(stateKey, "expanded"));
  window.addEventListener("pageshow", sync);
  return params => {
    const isModelPage = params.get("page") === "model";
    if (isModelPage && sessionStorage.getItem(stateKey) === null) {
      sessionStorage.setItem(stateKey, "expanded");
    }
    const current = modelView(params);
    [...submenu.children].forEach((item,index) => {
      const mode = modes[index];
      item.href = route("model", {...current, mode});
      if (isModelPage && mode === current.mode) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
    sync();
  };
}

export function renderModel(root, params) {
  const {tab, model, mode} = modelView(params);
  const modelRoute = options => route("model", {model, tab, mode, ...options});
  if (tab === "realtime") {
    document.querySelector(".platform").classList.add("realtime-page");
  }
  const batch = tab === "batch";
  const studio = tab !== "api";
  const versions = `<nav class="model-versions" aria-label="Model version">${["x2.1","x2.0"].map(version => `<a href="${escapeText(modelRoute({model:version}))}" ${version === model ? 'aria-current="page"' : ""}>Xmax ${version.toUpperCase()}</a>`).join("")}</nav>`;
  if (studio) root.classList.add("model-studio");
  root.innerHTML = `
    ${studio ? "" : versions}
    <nav class="tabs model-view-tabs" aria-label="Model views">${[["realtime","Realtime"],["batch","Batch"],["api","API"]].map(([key,label]) => `<a class="chip" href="${escapeText(modelRoute({tab:key}))}" ${key === tab ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
    <div id="model-view"></div>`;
  const view = root.querySelector("#model-view");
  if (tab === "api") {
    view.innerHTML = `<div class="api-layout"><div class="panel">
      <h2>Best practices</h2>
      ${table(["Mode","Preset prompt"], [["CharX","将视频角色替换为参考图角色"],["ClothX","将人物服装替换为参考图服装"],["VibeX","将视频改为参考图风格"],["MoX","让画面自然动起来"],["DimX","让指定角色在场景中互动"]])}
      <h2>Parameters</h2>
      ${table(["Parameter","Type","Required","Description"], [["context.prompt","string","Yes","实时视频生成提示词"],["model","RealtimeModel","Yes","实时模型对象"],["stream","MediaStream","Yes","实时视频流"]])}
      </div><div class="panel code-panel"><div class="tabs"><button class="chip" data-code="Overview" aria-pressed="true">Overview</button><button class="chip" data-code="Input">Input</button><button class="chip" data-code="Output">Output</button></div><pre></pre></div></div>`;
    const code = {
      Overview: "// Realtime video example\n\nconst config = {\n  model: " + JSON.stringify("Xmax " + model.toUpperCase()) + ",\n  context: { prompt: \"Describe the transformation\" },\n};\n\n// Supply a local MediaStream as the video input.\n// Use the SDK to start a session and render its output.",
      Input: '{\n  "context": { "prompt": "Transform the subject" },\n  "stream": "<MediaStream>"\n}',
      Output: '{\n  "status": "connected",\n  "output": "<MediaStream>"\n}'
    };
    view.querySelector("pre").textContent = code.Overview;
    view.querySelectorAll("[data-code]").forEach(button => button.onclick = () => {
      view.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed","false");
      button.setAttribute("aria-pressed","true");
      view.querySelector("pre").textContent = code[button.dataset.code];
    });
    return;
  }

  view.innerHTML = `
    <div class="model-layout">
      <section class="panel input-panel">
        <div class="between studio-editor-head"><h2>${mode}</h2>
          <details class="studio-model-picker"><summary>Xmax ${model.toUpperCase()}</summary>
            ${versions.replace('class="model-versions"', 'class="studio-model-options"')}
          </details>
        </div>
        ${batch ? '<div class="between"><h2>Input video</h2><small>2 credits/s</small></div>' : ""}
        ${batch ? `
        <button type="button" class="upload" data-upload><img alt="" src="./imgUpload.svg">Upload video</button>
        <input id="video-file" type="file" accept="video/*" hidden>
        <label for="prompt">Prompt</label>
        <textarea id="prompt" placeholder="Choose a reference image and describe what you want"></textarea>
        <div class="between"><label class="chip upload-reference">+ Reference<input id="reference-file" type="file" accept="image/*" hidden></label><button type="button" class="chip purple" data-generate>Generate</button></div>
        <h2>Presets</h2>
        <div class="tabs preset-tabs">${["General","Character","Cloth","Style","More"].map((category,index) => `<button class="chip" aria-pressed="${index===1}" type="button">${category}</button>`).join("")}</div>
` : `
        <div class="prompt-composer">
          <textarea id="prompt" aria-label="Prompt" ${mode === "General" ? "" : "readonly"}>${mode === "General" ? "" : "视频中角色替换成参考图中角色"}</textarea>
          <div class="between"><img id="reference-image" src="${asset("imgReferenceCharacter.png")}" alt="Selected reference"><button class="pill pill-dark" type="button" data-generate>Generate</button></div>
        </div>
        <div class="tabs preset-tabs">${["General","Character","Outfit","Style","Summon","Touch"].map((category,index) => `<button class="chip" aria-pressed="${index===1}" type="button">${category}</button>`).join("")}</div>
        <input id="video-file" type="file" accept="video/*" hidden>
        <input id="reference-file" type="file" accept="image/*" hidden>
        `}
        <div class="preset-grid">${Array.from({length:batch ? 11 : 23},(_,index) => `<button type="button" aria-label="Reference preset ${index+1}" aria-pressed="${index===0}"><img alt="" src="${asset("imgReferenceCharacter.png")}"></button>`).join("")}<button type="button" aria-label="Upload reference" data-reference><img src="${asset("imgAdd.svg")}" alt=""><span>Reference</span></button></div>
      </section>
      <section class="studio-stage">
      <h1>XMAX ${model.toUpperCase()} ${batch ? "BATCH" : "REALTIME"}</h1>
      <div class="output-area">
        <div class="between output-tools"><span id="session-status" class="chip">Waiting</span>
          ${batch ? "" : '<div class="tabs"><select aria-label="Aspect ratio"><option>16:9</option><option>9:16</option><option>1:1</option></select><button type="button" class="chip" id="record-preview" hidden>Record</button><button type="button" class="chip" id="disconnect" hidden>Stop session</button></div>'}
        </div>
        <div class="panel output-panel">
          <div class="output-empty">
            ${batch ? `<img class="output-icon" alt="" src="${asset("imgVideoOutput.svg")}"><h2>Generated video will appear here</h2><p>Upload an input video to start.</p>` : `<h2>Select a video input</h2><div class="tabs centered"><div class="camera-split"><button class="pill" type="button" id="open-camera">Open camera</button><button type="button" popovertarget="video-settings" aria-label="Camera settings"><img alt="" src="./imgChevron.svg"></button></div><button type="button" class="chip" data-upload>Upload video</button></div><p>Or start with a sample</p><div class="samples">${[1,2,3].map(n => `<button type="button" data-sample aria-label="Start sample ${n}"><img alt="" src="${asset(sampleImage)}"></button>`).join("")}</div>`}
          </div>
          <video id="input-preview" muted autoplay playsinline controls hidden></video>
          <img id="sample-preview" class="sample-preview" alt="Sample video still" src="${asset(sampleImage)}" hidden>
          ${batch ? "" : `<img class="studio-inset" src="${asset(sampleImage)}" alt="" hidden>`}
        </div>
        ${batch ? "" : '<div class="session-bar"><span>Your realtime output includes an AI-generated watermark.</span><button class="chip" type="button" data-watermark>Apply to remove</button></div>'}
      </div>
      </section>
    </div>
    ${batch ? "" : '<div id="video-settings" class="settings" popover><h2>Video settings</h2><label>Resolution <select><option>720p</option><option>1080p</option></select></label><label>Frame rate <select><option>30 FPS</option><option>24 FPS</option></select></label><button class="chip purple" type="button" id="enable-camera">Start camera</button></div>'}`;

  const video = view.querySelector("video");
  const fileInput = view.querySelector("#video-file");
  const referenceInput = view.querySelector("#reference-file");
  const sample = view.querySelector("#sample-preview");
  const empty = view.querySelector(".output-empty");
  const status = view.querySelector("#session-status");
  const disconnect = view.querySelector("#disconnect");
  const record = view.querySelector("#record-preview");
  const inset = view.querySelector(".studio-inset");
  if (record) record.onclick = () => previewNotice("Record", "Recording is unavailable in this preview.");
  let sourceUrl;
  let cameraStream;
  function stopInput() {
    cameraStream?.getTracks().forEach(track => track.stop());
    cameraStream = undefined;
    video.srcObject = null;
    video.removeAttribute("src");
    video.load();
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl = undefined;
  }
  function showPreview(kind) {
    empty.hidden = true;
    video.hidden = kind !== "video";
    sample.hidden = kind !== "sample";
    status.textContent = batch ? "Input ready" : kind === "sample" ? "Sample preview" : "Local preview";
    if (disconnect) {
      disconnect.hidden = false;
      record.hidden = false;
      inset.hidden = kind !== "sample";
      status.dataset.active = "true";
    }
  }
  view.querySelectorAll("[data-upload]").forEach(button => button.onclick = () => fileInput.click());
  fileInput.onchange = () => {
    if (!fileInput.files.length) return;
    stopInput();
    sourceUrl = URL.createObjectURL(fileInput.files[0]);
    video.src = sourceUrl;
    showPreview("video");
  };
  view.querySelectorAll("[data-sample]").forEach(button => button.onclick = () => {
    stopInput();
    showPreview("sample");
  });
  if (disconnect) disconnect.onclick = () => {
    stopInput();
    video.hidden = true;
    sample.hidden = true;
    empty.hidden = false;
    disconnect.hidden = record.hidden = inset.hidden = true;
    delete status.dataset.active;
    status.textContent = "Waiting";
  };
  let disposed = false;
  const camera = view.querySelector("#enable-camera");
  async function startCamera() {
    try {
      stopInput();
      const stream = await navigator.mediaDevices.getUserMedia({video:true, audio:false});
      if (disposed) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      cameraStream = stream;
      video.srcObject = cameraStream;
      const settings = view.querySelector("#video-settings");
      if (settings.matches(":popover-open")) settings.hidePopover();
      showPreview("video");
    } catch {
      if (!disposed) previewNotice("Camera unavailable", "Allow camera access in your browser, or upload a video instead.");
    }
  }
  if (camera) {
    camera.onclick = startCamera;
    view.querySelector("#open-camera").onclick = startCamera;
    view.querySelector("[data-watermark]").onclick = () => previewNotice("Apply to remove", "Watermark removal requests are unavailable in this preview.");
  }

  view.querySelectorAll("[data-reference]").forEach(button => button.onclick = () => referenceInput.click());
  referenceInput.onchange = () => {
    const image = view.querySelector("#reference-image") ?? view.querySelector(".preset-grid img");
    if (!referenceInput.files.length) return;
    const url = URL.createObjectURL(referenceInput.files[0]);
    image.addEventListener("load", () => URL.revokeObjectURL(url), {once:true});
    image.src = url;
  };
  view.querySelectorAll(".preset-tabs, .preset-grid").forEach(group => group.onclick = event => {
    const button = event.target.closest("button[aria-pressed]");
    if (!button) return;
    group.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed","false");
    button.setAttribute("aria-pressed","true");
    if (group.matches(".preset-grid")) {
      const reference = view.querySelector("#reference-image");
      if (reference) reference.src = button.querySelector("img").src;
    }
  });
  const aspect = view.querySelector('[aria-label="Aspect ratio"]');
  if (aspect) aspect.onchange = () => {
    const outputArea = view.querySelector(".output-area");
    outputArea.dataset.ratio = aspect.value;
    outputArea.style.setProperty("--preview-ratio", aspect.value.replace(":", " / "));
  };
  view.querySelectorAll("[data-generate]").forEach(button => button.onclick = () => {
    previewNotice(batch ? "Generate video" : "Apply prompt", "This prototype previews video input locally. Model inference is unavailable.");
  });
  return () => {
    disposed = true;
    stopInput();
  };
}
