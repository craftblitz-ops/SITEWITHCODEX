// Step-by-step quote form, used on get-a-quote.html and the ad landing pages.
/* ------------------------------------------------------------------
   QUESTIONS
   Edit this list to change the form. Each question is one screen.
   type: "choice" (pick one), "multi" (pick several), "text", "fields"
   score: points for that answer (higher = better lead)
   stop: true marks an answer that means "not a fit"
   ------------------------------------------------------------------ */
const QUESTIONS = [
  { id: "work", title: "What does your agency do?", type: "choice", options: [
    { label: "Social media / performance marketing", score: 2 },
    { label: "Design or branding", score: 2 },
    { label: "Web, app or software development", score: 2 },
    { label: "Consulting", score: 2 },
    { label: "Something else", score: 1 } ] },

  { id: "accounts", title: "Who handles your accounts today?", type: "choice", options: [
    { label: "I do it myself", score: 3 },
    { label: "Someone on my team", score: 3 },
    { label: "A freelance bookkeeper", score: 2 },
    { label: "A CA firm", score: 0 },
    { label: "Nobody, honestly", score: 3 } ] },

  { id: "gst", title: "Are you registered under GST?", type: "choice", options: [
    { label: "Yes, and returns are up to date", score: 2 },
    { label: "Yes, but we're behind", score: 3 },
    { label: "Not yet", score: 1 } ] },

  { id: "invoices", title: "How many invoices do you raise in a month?", type: "choice", options: [
    { label: "Fewer than 10", score: 1 },
    { label: "10 to 30", score: 2 },
    { label: "More than 30", score: 3 } ] },

  { id: "revenue", title: "What's your average monthly revenue?", type: "choice", options: [
    { label: "Under ₹2 lakh", score: 0, stop: true },
    { label: "₹2–5 lakh", score: 2 },
    { label: "₹5–15 lakh", score: 3 },
    { label: "More than ₹15 lakh", score: 3 } ] },

  { id: "pain", title: "What's giving you the most trouble?", hint: "Pick all that apply.", type: "multi", options: [
    { label: "Books are behind" },
    { label: "Not sure GST is right" },
    { label: "No idea what we actually make" },
    { label: "Paying too much tax" },
    { label: "Cash flow" },
    { label: "All of it" } ] },

  { id: "partner", title: "What are you looking for?", type: "choice", options: [
    { label: "One team for all our accounting and finance, every month", score: 3 },
    { label: "Just help with filing", score: 1 },
    { label: "A one-time clean-up", score: 1 } ] },

  { id: "paid", title: "Are you ready to pay a monthly fee for this?", type: "choice", options: [
    { label: "Yes, if the scope is right", score: 3 },
    { label: "Maybe, depends on the quote", score: 1 },
    { label: "No, I'm looking for something free", score: 0, stop: true } ] },

  { id: "when", title: "When would you like to start?", type: "choice", options: [
    { label: "This month", score: 3 },
    { label: "Next month", score: 2 },
    { label: "Just exploring", score: 0 } ] },

  { id: "context", title: "Anything else we should know?", hint: "You can skip this. A line or two is fine.", type: "text", optional: true,
    placeholder: "e.g. We have 6 retainer clients and two in the US." },

  { id: "contact", title: "Where should we send your quote?", type: "fields", fields: [
    { name: "name", label: "Your name", type: "text", autocomplete: "name" },
    { name: "agency", label: "Agency name", type: "text", autocomplete: "organization" },
    { name: "city", label: "City", type: "text", autocomplete: "address-level2" },
    { name: "phone", label: "WhatsApp number", type: "tel", autocomplete: "tel", pattern: "^[+0-9 ]{10,15}$" },
    { name: "email", label: "Email", type: "email", autocomplete: "email" } ] }
];

const WHATSAPP = "919232111200";
const EMAIL = "businessrahul.1191@gmail.com";

(function () {
  const $ = (id) => document.getElementById(id);
  const answers = {};
  let i = 0;
  let firstRender = true;

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render() {
    $("qError").textContent = "";
    const total = QUESTIONS.length;

    if (i >= total) return renderDone();

    const q = QUESTIONS[i];
    $("qBar").style.width = ((i) / total * 100) + "%";
    $("qStep").textContent = `Question ${i + 1} of ${total}`;
    $("qBack").style.visibility = i === 0 ? "hidden" : "visible";
    $("qNext").textContent = i === total - 1 ? "Send my details" : "Continue";
    $("qNext").style.display = "";

    let html = `<h1 class="quote-title">${esc(q.title)}</h1>`;
    if (q.hint) html += `<p class="muted">${esc(q.hint)}</p>`;

    if (q.type === "choice" || q.type === "multi") {
      const kind = q.type === "choice" ? "radio" : "checkbox";
      const current = answers[q.id];
      html += `<div class="choices">` + q.options.map((o, k) => {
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
    if (!firstRender) {
      const top = $("qBar").getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.4) $("qBar").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    firstRender = false;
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
        if (!el.checkValidity() || !el.value.trim()) { el.focus(); return `Please enter a valid ${f.label.toLowerCase()}.`; }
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
    render();
  }

  function grade() {
    let score = 0, max = 0, stop = false;
    for (const q of QUESTIONS) {
      if (q.type !== "choice") continue;
      max += Math.max(...q.options.map((o) => o.score || 0));
      const o = q.options.find((o) => o.label === answers[q.id]);
      if (o) { score += o.score || 0; if (o.stop) stop = true; }
    }
    const pct = max ? score / max : 0;
    return stop ? "C" : pct >= 0.75 ? "A" : pct >= 0.5 ? "B" : "C";
  }

  function message() {
    const c = answers.contact;
    const lines = [`Quote request from ${c.name} (${c.agency}, ${c.city})`, ""];
    for (const q of QUESTIONS) {
      if (q.type === "fields") continue;
      const a = answers[q.id];
      const val = Array.isArray(a) ? a.join(", ") : a;
      if (val) lines.push(`${q.title}\n→ ${val}`);
    }
    lines.push("", `WhatsApp: ${c.phone}`, `Email: ${c.email}`, `Ref: ${grade()}-${Date.now().toString(36).toUpperCase()}`);
    return lines.join("\n");
  }

  function renderDone() {
    $("qBar").style.width = "100%";
    $("qStep").textContent = "Last step";
    $("qBack").style.visibility = "visible";
    $("qNext").style.display = "none";
    const msg = message();
    $("qScreen").innerHTML = `
      <h1 class="quote-title">Send it to the team.</h1>
      <p class="muted">Your answers are ready. Send them on WhatsApp or email. We will send you a price, most times in less than 1 hour.</p>
      <div class="send-options">
        <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}">Send on WhatsApp</a>
        <a class="btn btn-secondary" href="mailto:${EMAIL}?subject=${encodeURIComponent("Quote request: " + answers.contact.agency)}&body=${encodeURIComponent(msg)}">Send by email</a>
      </div>
      <details class="faq-item" style="margin-top: var(--space-4);"><summary>Review your answers</summary><p style="white-space:pre-line;">${esc(msg.split("\nRef:")[0])}</p></details>`;
  }

  $("quoteForm").addEventListener("submit", (e) => { e.preventDefault(); next(); });
  $("qBack").addEventListener("click", () => { if (i > 0) { i--; render(); } });
  render();
})();
