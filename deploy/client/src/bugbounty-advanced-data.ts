/* Advanced Real-Time Bug Bounty track — added 2026-12-31.
   Six advanced modules inside Bug Bounty, on top of the 8-week course.
   Existing weeks/lessons/progress/certificates are untouched: advanced
   lessons use bb-adv-mN topic keys, labs use bb-lab-adv-N keys.
   Everything is fake-target simulation (shop.example style) plus legal
   lab guidance. Scope-only, own test accounts only, never real sites
   without a program's written permission. */

import type { BbLab, BbLesson } from "./bugbounty-data";

export interface BbAdvModule {
  num: number;
  title: string;
  glyph: string;
  focus: string;
  lesson: BbLesson;
  lab: BbLab;
  reportPrompt: string;
  reportExample: string;
}

export const BB_ADV_DAILY_SHAPE =
  "Daily 45 minutes, real-time style: 5 min scope + target map · 10 min advanced concept · 25 min live simulator lab (you decide each step) · 5 min report note.";

export const BB_ADV_MODULES: BbAdvModule[] = [
  {
    num: 1, glyph: "🔬", title: "Burp + HTTP deep",
    focus: "Read raw requests like a hunter: method, path, headers, cookies, JSON body.",
    lesson: {
      id: "bb-adv-m1", title: "Burp + HTTP deep: read the raw request",
      simple: "Every click sends a raw text message. Advanced hunters read that message line by line and change one thing at a time in Burp Repeater.",
      example: "Like a mechanic who listens to the engine instead of only looking at the car body. The request tells you what the server really trusts.",
      hardWords: [["Header", "Extra info line in a request, like Cookie or Content-Type"], ["Repeater", "Burp tool to resend one edited request"], ["CORS", "Rule for which websites may read an API answer in a browser"]],
      points: [
        "Method + path say the action: GET /api/orders/5001 reads order 5001.",
        "Cookies carry your session. Headers like X-User-Id can be faked by the sender — the server must not trust them.",
        "Status codes talk: 200 OK, 401 login needed, 403 forbidden, 404 not found, 429 too many tries, 500 server error.",
        "One change per request. Compare status, length and body. That is how you prove cause and effect.",
        "CORS: if the API reflects any Origin with credentials, other sites may read private answers. Strict allowlist is the fix.",
      ],
      steps: [
        "In a legal lab (PortSwigger), open Burp's built-in browser and log in to the lab.",
        "Find one API request in Proxy history. Send it to Repeater.",
        "Write down method, path, cookie name and one interesting header.",
        "Change one value, resend, and compare status + response length.",
        "Expected: you can explain exactly what changed and why.",
      ],
      expected: "You read a raw request in 30 seconds and run controlled one-change experiments.",
      check: { q: "A request has header X-User-Id: 1001 sent by the browser. Should the server trust it?", options: ["Yes, headers are safe", "No — the sender can change any header", "Only on Fridays"], answer: 1, why: "Anything from the browser can be edited. Server must use the session." },
    },
    lab: {
      id: "bb-lab-adv-1", week: 0, glyph: "🔬", title: "Real-time: read this request",
      scenario: "Fake target shop.example (simulator). Scope: shop.example only. admin.shop.example is OUT of scope. You see: GET /api/orders/5001 · Host: shop.example · Cookie: session=test1 · X-User-Id: 1001. Response 200, order owner 1001, total ₹499.",
      steps: [
        { prompt: "First move as a hunter?", options: ["Test admin.shop.example", "Note scope + map: orders API, IDs in path, session cookie", "Brute force order IDs 1-9999"], correct: 1, why: "Scope first, map second. Admin subdomain is out of scope; brute force is noisy and often banned." },
        { prompt: "Which value is most suspicious to test (with your own 2 accounts)?", options: ["The order ID 5001 in the path", "The Host header spelling", "The ₹ symbol"], correct: 0, why: "Object IDs in the path are the classic IDOR spot." },
        { prompt: "You change X-User-Id to 1002, keep test1 session, and the answer shows user 1002 data. Bug?", options: ["No bug", "Server trusts a fakeable header — broken access control", "CORS only"], correct: 1, why: "Identity must come from the session, never a client header." },
        { prompt: "Safe proof to save?", options: ["Download every order", "One request/response pair using only your test accounts", "Post it public first"], correct: 1, why: "Minimum proof, own accounts, report through the program." },
      ],
      success: "You read the request like a hunter and spotted the trust mistake.",
    },
    reportPrompt: "Write 3 lines: what did the server trust, how did you prove it with your accounts, what is the fix?",
    reportExample: "Title: API trusts X-User-Id header in /api/orders. Proof: test1 session + X-User-Id 1002 returned test2 order. Fix: take user ID from the server session only.",
  },
  {
    num: 2, glyph: "🪪", title: "IDOR / BOLA — two-account method",
    focus: "The highest-value real-world bug class, tested safely with accounts A and B.",
    lesson: {
      id: "bb-adv-m2", title: "IDOR/BOLA: the two-account method",
      simple: "IDOR is when account A can read or change account B's object by changing an ID. BOLA is the same bug in APIs. You prove it only with two accounts you own.",
      example: "Hotel key card opens your room. If changing the room number in the app opens your neighbour's room, access control is broken.",
      hardWords: [["BOLA", "Broken Object Level Authorization — IDOR in APIs"], ["Horizontal", "Reaching another user at your level"], ["Vertical", "Reaching admin level from a normal user"]],
      points: [
        "IDs hide in URL path, query, JSON body and headers. Check all four.",
        "Test read, edit and delete. Edit/delete IDOR is usually higher severity.",
        "200 with B's data = bug. 403/404 = server checked ownership. Both answers teach you.",
        "Random UUIDs slow guessing but are not authorization. The check must still exist.",
        "Bulk/list endpoints can leak many objects at once — higher impact, prove with minimum data.",
      ],
      steps: [
        "Create test accounts A and B in a legal lab or in-scope program.",
        "As A, create an object (order/invoice). Note its ID.",
        "As B, request A's ID once. Observe 200 vs 403.",
        "If 200: stop. Screenshot with your accounts only. Write the report.",
        "Expected: clear proof or a clean 'server checks ownership' note.",
      ],
      expected: "You run the two-account IDOR test cleanly and know what proof looks like.",
      check: { q: "As B you request A's invoice and get 403. Meaning?", options: ["Bug found", "Server checked ownership — good", "Try 1000 more IDs fast"], answer: 1, why: "403 means authorization worked. Note it and move on." },
    },
    lab: {
      id: "bb-lab-adv-2", week: 0, glyph: "🪪", title: "Real-time: order 5002 belongs to test2",
      scenario: "Fake shop.example. Your accounts: test1 (userId 1001, order 5001) and test2 (userId 1002, order 5002). You are logged in as test1.",
      steps: [
        { prompt: "Correct next test?", options: ["As test1, request /api/orders/5002 once", "Log in as a real customer", "Scan admin.shop.example"], correct: 0, why: "Your own second account's object, one request, in scope." },
        { prompt: "Response is 200 with test2's order and address. Verdict?", options: ["Normal shopping", "IDOR/BOLA confirmed", "Need more data first"], correct: 1, why: "test1 read test2's private object. Stop and report." },
        { prompt: "How much data do you collect for proof?", options: ["All orders to show scale", "Only your test2 order, minimum fields", "Other customers' orders"], correct: 1, why: "Minimum proof with your own accounts only." },
        { prompt: "Best severity line in the report?", options: ["'Bug found please pay'", "'Any logged-in user can read any customer's order by changing the ID'", "'Website is bad'"], correct: 1, why: "Clear impact: who, what, how." },
      ],
      success: "IDOR proven the professional way: two own accounts, minimum proof.",
    },
    reportPrompt: "Write the report title + impact line for this IDOR in your own words.",
    reportExample: "Title: IDOR in GET /api/orders/{id} allows reading other customers' orders. Impact: any logged-in user can view names, addresses and totals by changing the ID.",
  },
  {
    num: 3, glyph: "🔐", title: "Auth, session & JWT",
    focus: "Reset flows, OTP logic, session rotation and signed tokens.",
    lesson: {
      id: "bb-adv-m3", title: "Auth deep: reset, OTP, session, JWT",
      simple: "Login systems fail in flows, not only passwords. Reset links, OTP tries, session IDs and JWT signatures each need server checks.",
      example: "A house with a strong main lock but a spare key under the mat that never changes. The flow is the weakness.",
      hardWords: [["JWT", "Signed token: header.payload.signature"], ["Session fixation", "Attacker fixes your session ID before login"], ["Rate limit", "Limit on tries per time window"]],
      points: [
        "Reset token: long, random, expires, one-time, old tokens die when a new one is made.",
        "OTP: rate-limit tries, expire codes, enforce MFA step on the server for protected actions.",
        "Session ID must rotate after login and die at logout on the server.",
        "JWT payload is readable — no secrets inside. Server must verify signature and algorithm strictly.",
        "Error messages must not reveal whether an email exists.",
      ],
      steps: [
        "In a lab, request two password-reset links for your account.",
        "Check: does link 1 still work after link 2? When does it expire?",
        "Note session ID before and after login. Did it rotate?",
        "Decode a sample lab JWT. Read payload. Change it — signature must fail.",
        "Expected: a checklist result for each flow, lab only.",
      ],
      expected: "You audit auth flows step by step like a practitioner.",
      check: { q: "JWT payload contains user role 'user'. You edit it to 'admin'. Safe server does what?", options: ["Accepts, payload is truth", "Rejects — signature no longer matches", "Asks the browser"], answer: 1, why: "Signature verification catches edited payloads." },
    },
    lab: {
      id: "bb-lab-adv-3", week: 0, glyph: "🔐", title: "Real-time: reset flow audit",
      scenario: "Fake lab app lab.example. Your test account only. You requested a reset link; it works twice and never expires. OTP screen allows unlimited tries.",
      steps: [
        { prompt: "Reset link works twice, no expiry. Verdict?", options: ["Convenient, fine", "Weak — tokens must expire and be one-time", "Only a design choice"], correct: 1, why: "A leaked link becomes a permanent spare key." },
        { prompt: "Unlimited OTP tries. Main risk + fix?", options: ["Guessing the code; add rate limit + expiry", "Slow login; remove OTP", "No risk"], correct: 0, why: "6-digit codes need try limits." },
        { prompt: "After login your session ID is the same as before login. Bug name?", options: ["Session fixation risk", "IDOR", "XSS"], correct: 0, why: "Rotate session ID after login." },
        { prompt: "What do you test next, safely?", options: ["Other users' reset links", "Your own second reset link: does the first die?", "Admin account reset"], correct: 1, why: "Own account, one clear question." },
      ],
      success: "Auth flow weaknesses named with fixes.",
    },
    reportPrompt: "Write 3 lines: weakest flow, proof with your account, fix.",
    reportExample: "Password reset tokens never expire and can be reused (proved on my test account, link used twice). Fix: random token, 30-min expiry, single use, invalidate older tokens.",
  },
  {
    num: 4, glyph: "💉", title: "Injection — SQLi, XSS, SSRF",
    focus: "Context decides everything: where does input land, and who runs it?",
    lesson: {
      id: "bb-adv-m4", title: "Injection family: SQLi, XSS, SSRF",
      simple: "Injection means your input is treated as commands. In SQL it changes the database question, in XSS it runs as script, in SSRF the server fetches your chosen URL.",
      example: "Writing 'and give me the keys' on a form, and staff obeying the note instead of reading it as a name.",
      hardWords: [["Context", "Where input lands: HTML, attribute, script, SQL"], ["Blind", "No visible answer; confirm by timing or your own server"], ["Allowlist", "Only approved values/destinations pass"]],
      points: [
        "SQLi fix: prepared statements. Input stays data, never query code.",
        "XSS fix: encode output for its context. Reflected, stored and DOM are different landing spots.",
        "SSRF fix: allowlist hosts/schemes, block private/internal addresses, no redirects to internal.",
        "Blind bugs: confirm with minimum proof — timing or a callback to a server you control, in labs/scope.",
        "Error messages that leak SQL or stack traces are a small finding and a big clue.",
      ],
      steps: [
        "In PortSwigger labs, do one SQLi Apprentice lab. Note where input lands.",
        "Do one reflected XSS lab. Note the context (HTML vs attribute).",
        "Read one SSRF lab. List the allowlist the fix needs.",
        "For each: write bug, landing context, fix in 3 lines.",
        "Expected: you classify injection by context, not by payload.",
      ],
      expected: "You think in contexts and fixes, not copied payloads.",
      check: { q: "Search input appears inside an HTML attribute value. XSS defence must?", options: ["Encode for attribute context", "Only block the word script", "Make search slower"], answer: 0, why: "Encoding must match the landing context." },
    },
    lab: {
      id: "bb-lab-adv-4", week: 0, glyph: "💉", title: "Real-time: classify the injection",
      scenario: "Fake lab.example features: search box reflects input, profile bio is saved and shown to others, 'import from URL' fetches a link you paste.",
      steps: [
        { prompt: "Bio text runs as script in visitors' browsers. Bug + fix?", options: ["Stored XSS; encode output", "IDOR; bigger IDs", "SSRF; allowlist"], correct: 0, why: "Saved input shown to others = stored XSS." },
        { prompt: "Import-from-URL accepts internal addresses. Bug + fix?", options: ["XSS; encode", "SSRF; allowlist hosts, block private IPs", "SQLi; prepared statements"], correct: 1, why: "Server fetching attacker URL = SSRF." },
        { prompt: "Login error shows raw SQL syntax. Best next step in lab?", options: ["Dump the database", "Note info leak; test prepared-statement behaviour in the lab only", "Post the error public"], correct: 1, why: "Clue noted, minimum proof, lab only." },
        { prompt: "Blind bug with no visible result. Confirm how?", options: ["Other users' data", "Timing or callback to your own endpoint, minimum proof", "Guess in report"], correct: 1, why: "Out-of-band with your own server." },
      ],
      success: "Injection bugs classified by context with correct fixes.",
    },
    reportPrompt: "Pick one feature: write bug type, landing context, fix.",
    reportExample: "Stored XSS in profile bio: saved text renders unencoded on public profile. Fix: context-aware output encoding + CSP as extra layer.",
  },
  {
    num: 5, glyph: "🛒", title: "Business logic, race & API",
    focus: "Rules scanners miss: price, coupon, workflow, timing, hidden fields.",
    lesson: {
      id: "bb-adv-m5", title: "Business logic, race conditions, API abuse",
      simple: "Logic bugs break the app's own rules: negative quantity, reused coupon, skipped payment, two requests racing one balance. APIs add hidden fields and excess data.",
      example: "A shop till that accepts quantity -1 and pays you. The code runs fine; the rule is broken.",
      hardWords: [["Race condition", "Two parallel requests both pass one check"], ["Mass assignment", "Sending extra fields like role=admin that server accepts"], ["Atomic", "Check-and-act as one unbreakable step"]],
      points: [
        "Boundaries: zero, negative, huge, decimal prices. Server must re-price everything.",
        "One-time things (coupon, trial, reset) need server-side single-use enforcement.",
        "Workflow: server must verify each step happened, in order, for this user.",
        "Race: check-then-act must be atomic — locks, transactions, unique constraints.",
        "API: hidden endpoints, old versions, mass assignment, excessive data in responses.",
      ],
      steps: [
        "In a lab shop, try quantity 0 and -1. Watch the total.",
        "Reuse a lab coupon twice. Note the server answer.",
        "Skip a checkout step in the lab. Does order confirm?",
        "Send an extra field (like discount) in a lab API request. Accepted?",
        "Expected: rule-by-rule results, lab only.",
      ],
      expected: "You hunt rule-breaking bugs systematically.",
      check: { q: "Coupon race: two parallel requests both succeed. Fix?", options: ["Slower website", "Atomic single-use check with lock/transaction", "Longer coupon code"], answer: 1, why: "Check-and-use must be one atomic step." },
    },
    lab: {
      id: "bb-lab-adv-5", week: 0, glyph: "🛒", title: "Real-time: bend the shop rules",
      scenario: "Fake shop.example lab. Cart total comes from the browser as total=499. Coupon SAVE10 is one-time. Checkout: cart → pay → confirm.",
      steps: [
        { prompt: "You edit total=499 to total=1 and order confirms at ₹1. Bug?", options: ["Price tampering — server must re-price", "Good discount", "XSS"], correct: 0, why: "Never trust client-sent prices." },
        { prompt: "SAVE10 works on 3 orders. Rule broken?", options: ["One-time enforcement missing server-side", "Font rule", "No rule"], correct: 0, why: "Single-use must be enforced by server state." },
        { prompt: "You jump straight to /confirm without paying; order confirms. Bug?", options: ["Workflow step not verified", "Race only", "CORS"], correct: 0, why: "Server must verify payment step for this order." },
        { prompt: "API response includes other fields like costPrice and supplier. Finding type?", options: ["Excessive data exposure", "IDOR", "SSRF"], correct: 0, why: "API returns more than the UI needs." },
      ],
      success: "Logic, workflow and API rule bugs spotted.",
    },
    reportPrompt: "Write impact for price tampering in one strong line.",
    reportExample: "Any user can buy any item for ₹1 by editing the total field; server does not re-price the cart.",
  },
  {
    num: 6, glyph: "🎯", title: "Real program readiness + reports",
    focus: "Read policy, avoid duplicates, write reports triage accepts.",
    lesson: {
      id: "bb-adv-m6", title: "Real programs: policy, duplicates, reports",
      simple: "A real program is a contract: scope, allowed methods, excluded bugs, disclosure rules. Reports win when triage can reproduce in minutes with your test accounts.",
      example: "A cricket match: skill matters, but playing outside the boundary lines still gets you out.",
      hardWords: [["Triage", "Team that first checks your report"], ["Duplicate", "Same bug reported earlier by someone else"], ["Severity", "Impact + how easy it is to abuse"]],
      points: [
        "Read the full policy before any test: in-scope, out-of-scope, banned methods, rate limits.",
        "Start with less-touched features and new releases; duplicates live on famous endpoints.",
        "Report: title with impact, asset, numbered steps, proof (own accounts), impact, fix suggestion.",
        "Prove minimum impact. Never collect other users' real data to 'show scale'.",
        "Disclosure only per program rules. Reputation compounds; shortcuts end accounts.",
      ],
      steps: [
        "Pick one public program page (reading only). List in-scope and out-of-scope.",
        "List banned methods and rate rules in your notes.",
        "Read two disclosed reports. Note what made them clear.",
        "Draft a mock report from a lab finding using the template.",
        "Expected: policy map + mock report ready before any real test.",
      ],
      expected: "You are ready to read a real program safely — testing only after policy + labs.",
      check: { q: "Program policy says 'no automated scanning'. You?", options: ["Scan slowly anyway", "Manual testing only, as policy says", "Scan at night"], answer: 1, why: "Policy is the contract. Break it, lose the account." },
    },
    lab: {
      id: "bb-lab-adv-6", week: 0, glyph: "🎯", title: "Real-time: first program decision",
      scenario: "Fake program page: scope app.example.com only, manual testing only, no social engineering, reports via program page, disclosure after fix + permission.",
      steps: [
        { prompt: "You find api.example.com in JS. It is not in scope. Action?", options: ["Test it, it is related", "Note it, do not test; maybe ask program", "Share it public"], correct: 1, why: "Not listed = not allowed." },
        { prompt: "Best first feature to test manually?", options: ["Homepage footer", "New invoice-sharing feature with your 2 accounts", "Login brute force"], correct: 1, why: "New features + object sharing = fresh logic bugs, fewer duplicates." },
        { prompt: "You confirm IDOR with your accounts. Next?", options: ["Collect real users' invoices", "Stop, write report with minimum proof", "Post on social media"], correct: 1, why: "Minimum proof, report privately." },
        { prompt: "Triage marks duplicate. Professional reply?", options: ["Argue angrily", "Thank them, ask what to improve, hunt deeper logic", "Re-submit same bug"], correct: 1, why: "Duplicates are normal; reputation matters." },
      ],
      success: "Program-ready mindset: policy first, minimum proof, clear report.",
    },
    reportPrompt: "Write a full mock report title + 3 steps from any lab finding.",
    reportExample: "Title: IDOR in invoice sharing allows reading other users' invoices. Steps: 1) Login test1 2) Open shared invoice ID of test2 3) Invoice loads. Impact: private billing data exposure.",
  },
];

export const BB_ADV_LABS: BbLab[] = BB_ADV_MODULES.map((m) => m.lab);
export const BB_ADV_LESSON_IDS = BB_ADV_MODULES.map((m) => m.lesson.id);
