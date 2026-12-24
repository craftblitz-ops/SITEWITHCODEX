/* ==========================================================================
   LANDING PAGE SETTINGS  (agrawalco.in/landing-a)

   You can edit this file on GitHub at any time:
   open the file → click the pencil icon → change a value → "Commit changes".
   The site updates by itself a minute or two later.

   Only change the text between the quote marks " ". Keep the commas.
   ========================================================================== */

window.FUNNEL = {

  /* ---- 1. VIDEO -----------------------------------------------------------
     Paste your YouTube link here. Any normal YouTube link works:
       https://www.youtube.com/watch?v=XXXXXXXXXXX
       https://youtu.be/XXXXXXXXXXX
       https://www.youtube.com/shorts/XXXXXXXXXXX
     Leave it empty ("") to hide the video section. */
  youtubeLink: "",

  /* ---- 2. WHERE QUALIFIED LEADS GO -----------------------------------------
     whatsappNumber: country code + number, no spaces or "+".
     bookingLink: your Calendly / Google Calendar booking page.
       Leave it empty ("") and the "Book a call" button becomes "Call us". */
  whatsappNumber: "919232111200",
  phoneNumber: "+919232111200",
  bookingLink: "",

  /* ---- 2b. SAVE ANSWERS TO GOOGLE SHEET ------------------------------------
     Paste the "Web app URL" from the Google Sheet's Apps Script here
     (see setup/google-sheet-script.gs for the 3-minute setup).
     Every visitor gets one row. It updates after each answer, so you also
     see people who stopped halfway or were not a fit.
     Leave it empty ("") and nothing is saved; answers go in the WhatsApp text. */
  sheetUrl: "https://script.google.com/macros/s/AKfycbzPGKBHeHn14oWRf_i7mlfYzZs5MozbQ_AzthqZ25olnTrO7fUly-moq1U60LQ1qpczjQ/exec",

  /* ---- 3. QUESTIONS --------------------------------------------------------
     Each question is one screen.
       type: "choice" = pick one, "multi" = pick several,
             "text" = free text, "fields" = contact details
       score: points for that answer (higher = better lead)
       disqualify: true  → anyone who picks this answer is NOT a fit.
                           They see a polite "not a fit" message and do not
                           get the WhatsApp / book-a-call buttons.
     To make an answer disqualify someone, add  disqualify: true
     To stop it disqualifying, delete  disqualify: true  (and the comma before it). */
  questions: [
    { id: "contact", title: "First, where can we reach you?", hint: "So we can get back to you. We don't share it.", type: "fields", fields: [
      { name: "name", label: "Your name", type: "text", autocomplete: "name" },
      { name: "agency", label: "Agency name", type: "text", autocomplete: "organization" },
      { name: "city", label: "City", type: "text", autocomplete: "address-level2" },
      { name: "phone", label: "WhatsApp number", type: "tel", autocomplete: "tel", pattern: "^[+0-9 ]{10,15}$" },
      { name: "email", label: "Email", type: "email", autocomplete: "email" } ] },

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
      { label: "Under ₹2 lakh", score: 0, disqualify: true },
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
      { label: "No, I'm looking for something free", score: 0, disqualify: true } ] },

    { id: "when", title: "When would you like to start?", type: "choice", options: [
      { label: "This month", score: 3 },
      { label: "Next month", score: 2 },
      { label: "Just exploring", score: 0, disqualify: true } ] },

    { id: "context", title: "Anything else we should know?", hint: "You can skip this. A line or two is fine.", type: "text", optional: true,
      placeholder: "e.g. We have 6 retainer clients and two in the US." }

  ],

  /* ---- 4. MESSAGES ---------------------------------------------------------- */
  qualifiedTitle: "You're a fit. Let's talk.",
  qualifiedText: "We have your answers. Message us on WhatsApp or call us to talk now. We reply in less than 1 hour.",
  disqualifiedTitle: "Thanks for your answers.",
  disqualifiedText: "Right now, we may not be the best fit for you. Thank you for your time."
};
