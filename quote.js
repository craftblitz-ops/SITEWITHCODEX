// Step-by-step qualifying form. All questions, links and messages come from
// window.FUNNEL (see landing-a-settings.js). Nothing here needs editing.
(function () {
  const C = window.FUNNEL;
  if (!C || !document.getElementById("quoteForm")) return;

  const QUESTIONS = C.questions || [];
  const $ = (id) => document.getElementById(id);
  const answers = {};
  let i = 0;
  let firstRender = true;

  // One ID per visitor, so every answer updates the same row in the sheet
  const leadId = (() => {
    try {
      let v = sessionStorage.getItem("leadId");
      if (!v) { v = "L" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); sessionStorage.setItem("leadId", v); }
      return v;
    } catch (e) { return "L" + Date.now().toString(36).toUpperCase(); }
  })();
  const params = new URLSearchParams(location.search);

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function scrollToForm() {
    if (firstRender) { firstRender = false; return; }
    // Fade the new question in
    const screen = $("qScreen");
    screen.classList.remove("quote-step-in");
    void screen.offsetWidth;
    screen.classList.add("quote-step-in");
    const top = $("qBar").getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.4) $("qBar").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function render() {
    $("qError").textContent = "";
    const total = QUESTIONS.length;
    if (i >= total) return renderDone();

    const q = QUESTIONS[i];
    $("qBar").style.width = (i / total * 100) + "%";
    $("qStep").textContent = `Question ${i + 1} of ${total}`;
    $("qBack").style.visibility = i === 0 ? "hidden" : "visible";
    $("qNext").textContent = i === total - 1 ? "See my result" : "Continue";
    $("qNext").style.display = "";

    let html = `<h3 class="quote-title">${esc(q.title)}</h3>`;
    if (q.hint) html += `<p class="muted">${esc(q.hint)}</p>`;

    if (q.type === "choice" || q.type === "multi") {
      const kind = q.type === "choice" ? "radio" : "checkbox";
      const current = answers[q.id];
      html += `<div class="choices">` + q.options.map((o) => {
        const checked = q.type === "choice" ? current === o.label : (current || []).includes(o.label);
        return `<label class="choice"><input type="${kind}" name="${q.id}" value="${esc(o.label)}" ${checked ? "checked" : ""}><span>${esc(o.label)}</span></label>`;
      }).join("") + `</div>`;
    } else if (q.type === "text") {
      html += `<div class="field"><textarea name="${q.id}" placeholder="${esc(q.placeholder || "")}">${esc(answers[q.id] || "")}</textarea></div>`;
    } else if (q.type === "fields") {
      const v = answers[q.id] || {};
      html += q.fields.map((f) => `<div class="field"><label for="f_${f.name}">${esc(f.label)}</label>
        <input id="f_${f.name}" name="${f.name}" type="${f.type}" autocomplete="${f.autocomplete || "off"}" value="${esc(v[f.name] || "")}" required ${f.pattern ? `pattern="${f.pattern}"` : ""}></div>`).join("");
    }

    $("qScreen").innerHTML = html;

    // Single-choice questions move on as soon as an answer is picked
    if (q.type === "choice") {
      $("qScreen").querySelectorAll("input").forEach((el) => el.addEventListener("change", () => setTimeout(next, 180)));
    }
    const first = $("qScreen").querySelector("input, textarea");
    if (first && q.type !== "choice" && !firstRender) first.focus({ preventScroll: true });
    scrollToForm();
  }

  function collect() {
    const q = QUESTIONS[i];
    const form = $("quoteForm");
    if (q.type === "choice") {
      const el = form.querySelector(`input[name="${q.id}"]:checked`);
      if (!el) return "Please pick one.";
      answers[q.id] = el.value;
    } else if (q.type === "multi") {
      const vals = [...form.querySelectorAll(`input[name="${q.id}"]:checked`)].map((e) => e.value);
      if (!vals.length && !q.optional) return "Please pick at least one.";
      answers[q.id] = vals;
    } else if (q.type === "text") {
      const v = form.querySelector(`textarea[name="${q.id}"]`).value.trim();
      if (!v && !q.optional) return "Please fill this in.";
      answers[q.id] = v;
    } else if (q.type === "fields") {
      const out = {};
      for (const f of q.fields) {
        const el = form.querySelector(`[name="${f.name}"]`);
        if (!el.checkValidity() || !el.value.trim()) { el.focus(); return `Please check: ${f.label}.`; }
        out[f.name] = el.value.trim();
      }
      answers[q.id] = out;
    }
    return null;
  }

  function next() {
    const err = collect();
    if (err) { $("qError").textContent = err; return; }
    i++;
    if (i < QUESTIONS.length) save(`In progress (${i}/${QUESTIONS.length})`);
    render();
  }

  // Send everything answered so far to the Google Sheet (if set up)
  function save(status) {
    if (!C.sheetUrl) return;
    const c = answers.contact || {};
    const fields = {
      "Lead ID": leadId,
      "Status": status,
      "Grade": status.startsWith("In progress") ? "" : grade(),
      "Name": c.name, "Agency": c.agency, "City": c.city, "Phone": c.phone, "Email": c.email,
    };
    for (const q of QUESTIONS) {
      if (q.type === "fields") continue;
      const a = answers[q.id];
      fields[q.title] = Array.isArray(a) ? a.join(", ") : a;
    }
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((k) => { if (params.get(k)) fields[k] = params.get(k); });
    if (params.get("fbclid")) fields["From ad"] = "Meta";
    else if (params.get("gclid")) fields["From ad"] = "Google";
    fields["Page"] = location.pathname;
    try {
      fetch(C.sheetUrl, { method: "POST", mode: "no-cors", keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fields }) });
    } catch (e) { /* saving must never block the form */ }
  }

  function chosenOptions() {
    const picked = [];
    for (const q of QUESTIONS) {
      if (!q.options) continue;
      const a = answers[q.id];
      const labels = Array.isArray(a) ? a : [a];
      q.options.forEach((o) => { if (labels.includes(o.label)) picked.push(o); });
    }
    return picked;
  }

  function isDisqualified() {
    return chosenOptions().some((o) => o.disqualify);
  }

  // A = hot, B = warm, C = cold
  function grade() {
    let score = 0, max = 0;
    for (const q of QUESTIONS) {
      if (q.type !== "choice") continue;
      max += Math.max(0, ...q.options.map((o) => o.score || 0));
    }
    chosenOptions().forEach((o) => { score += o.score || 0; });
    const pct = max ? score / max : 0;
    return pct >= 0.75 ? "A" : pct >= 0.5 ? "B" : "C";
  }

  function message() {
    const c = answers.contact || {};
    const who = [c.agency, c.city].filter(Boolean).join(", ");
    if (C.sheetUrl) {
      return `Hi, I'm ${c.name || ""}${who ? ` (${who})` : ""}. I just answered the questions on your website. I'd like to talk.\nRef: ${leadId}`;
    }
    const lines = [`Hi, I'm ${c.name || ""}${who ? ` (${who})` : ""}. I watched your video and answered your questions:`, ""];
    for (const q of QUESTIONS) {
      if (q.type === "fields") continue;
      const a = answers[q.id];
      const val = Array.isArray(a) ? a.join(", ") : a;
      if (val) lines.push(`${q.title}\n→ ${val}`);
    }
    if (c.phone) lines.push("", `WhatsApp: ${c.phone}`);
    if (c.email) lines.push(`Email: ${c.email}`);
    lines.push(`Ref: ${leadId}`);
    return lines.join("\n");
  }

  function renderDone() {
    $("qBar").style.width = "100%";
    $("qBack").style.visibility = "visible";
    $("qNext").style.display = "none";

    const out = isDisqualified();
    save(out ? "Not a fit" : "Qualified");

    if (out) {
      $("qStep").textContent = "Result";
      $("qScreen").innerHTML = `
        <h3 class="quote-title">${esc(C.disqualifiedTitle)}</h3>
        <p class="muted">${esc(C.disqualifiedText)}</p>
        <p><a class="link-arrow" href="index.html">Visit our website</a></p>`;
      scrollToForm();
      return;
    }

    $("qStep").textContent = "Last step";
    const msg = message();
    const wa = `https://wa.me/${C.whatsappNumber}?text=${encodeURIComponent(msg)}`;
    const call = C.bookingLink
      ? `<a class="btn btn-secondary" target="_blank" rel="noopener" href="${esc(C.bookingLink)}">Book a call</a>`
      : `<a class="btn btn-secondary" href="tel:${esc(C.phoneNumber)}">Call us</a>`;

    $("qScreen").innerHTML = `
      <h3 class="quote-title">${esc(C.qualifiedTitle)}</h3>
      <p class="muted">${esc(C.qualifiedText)}</p>
      <div class="send-options">
        <a class="btn" target="_blank" rel="noopener" href="${wa}">${C.sheetUrl ? "Chat on WhatsApp" : "Send on WhatsApp"}</a>
        ${call}
      </div>
      ${C.sheetUrl ? "" : `<details class="faq-item" style="margin-top: var(--space-4);"><summary>Review your answers</summary><p style="white-space:pre-line;">${esc(msg.split("\nRef:")[0])}</p></details>`}`;
    scrollToForm();
  }

  $("quoteForm").addEventListener("submit", (e) => { e.preventDefault(); next(); });
  $("qBack").addEventListener("click", () => { if (i > 0) { i--; render(); } });
  render();
})();

// YouTube video from window.FUNNEL.youtubeLink
(function () {
  const C = window.FUNNEL;
  const box = document.getElementById("vsl");
  if (!C || !box) return;

  const link = (C.youtubeLink || "").trim();
  const m = link.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || link.match(/^([A-Za-z0-9_-]{11})$/);
  const section = document.getElementById("vslSection");

  if (!m) { if (section) section.hidden = true; return; }

  box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1"
    title="Watch this first" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
})();
