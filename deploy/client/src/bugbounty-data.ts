/* Bug Bounty branch data — Branch 2 of Cyber Sec Academy.
   Same shape as the SOC branch (weeks -> lessons -> Knowledge Check ->
   certificate) but its own curriculum, progress keys (bb-*) and labs.
   Everything here is safe simulation: fake accounts, fake sites, and
   legal scope-only testing. No real targets, ever. */

export interface BbLesson {
  id: string;
  title: string;
  simple: string;
  example: string;
  hardWords: [string, string][];
  points: string[];
  steps: string[];
  expected: string;
  check: { q: string; options: string[]; answer: number; why: string };
}

export interface BbWeek {
  week: number;
  level: "Apprentice" | "Practitioner" | "Expert";
  title: string;
  focus: string;
  lessons: BbLesson[];
}

export interface BbLabStep {
  prompt: string;
  options: string[];
  correct: number;
  why: string;
}
export interface BbLab {
  id: string;
  week: number;
  title: string;
  glyph: string;
  scenario: string;
  steps: BbLabStep[];
  success: string;
}

function L(
  week: number, n: number, title: string, simple: string, example: string,
  hardWords: [string, string][], points: string[], steps: string[], expected: string,
  check: BbLesson["check"],
): BbLesson {
  return { id: `bb-w${week}t${n}`, title, simple, example, hardWords, points, steps, expected, check };
}

export const BB_GOLDEN_RULES = [
  "Scope is the permission list. If it is not listed, do not test it.",
  "Test only legal labs and programs that invite you. Never random websites.",
  "Use only your own test accounts. Never open another user's data.",
  "No DDoS, no spam, no social engineering, no password attacks on real people.",
  "Read the full program policy before you start. Rules change per program.",
  "Found a bug? Report it through the program. Do not post it public first.",
  "Stop and ask when you are not sure. Safe is always better than fast.",
];

export const BB_WEEKS: BbWeek[] = [
  {
    week: 1, level: "Apprentice", title: "Foundations — scope, HTTP & Burp",
    focus: "The legal base. Permission first, tools second.",
    lessons: [
      L(1, 1, "What is bug bounty?",
        "Companies invite good hackers to find bugs safely. You report the bug. They fix it. Sometimes they pay a reward.",
        "Like a shop owner who says: 'Find a broken lock in my shop, tell me first, I will thank you.' You do not break into other shops.",
        [["Scope", "The list of sites you are allowed to test"], ["Disclosure", "Telling the company about the bug in the right way"]],
        ["Bug bounty is permission-based testing, not random hacking.", "The program page is your contract: scope, rules, rewards.", "A good report is worth more than a clever trick."],
        ["Open a legal practice site (PortSwigger Academy).", "Read one sample program policy fully.", "Write the scope list in your notes.", "Write 3 things the policy says NOT to do."],
        "Your notes have a scope list and a not-allowed list. That is your safety map.",
        { q: "A site is not in the program scope. What do you do?", options: ["Test it anyway, same company", "Do not test it", "Test only a little", "Ask a friend to test"], answer: 1, why: "Scope is permission. Not listed = not allowed." }),
      L(1, 2, "Scope: the permission list",
        "Scope tells you exactly which domains and apps you may test. Everything else is out, even subdomains that look similar.",
        "A cricket ground ticket lets you enter one ground. It does not open every ground in the city.",
        [["Subdomain", "A part before the main name, like admin.example.com"], ["Out of scope", "Not allowed to test"]],
        ["example.com in scope does not include admin.example.com unless listed.", "Wildcards like *.example.com mean all subdomains — only when written.", "When unsure, ask the program. Guessing can get you banned."],
        ["Look at a sample scope: app.example.com only.", "List 5 addresses. Mark in or out.", "Check admin.example.com: out.", "Write the rule in your own words."],
        "You can sort in-scope and out-of-scope addresses without guessing.",
        { q: "Scope says app.example.com. Is admin.example.com allowed?", options: ["Yes, same company", "Yes, it is smaller", "No, it is not listed", "Only on weekends"], answer: 2, why: "Only listed assets are allowed." }),
      L(1, 3, "HTTP request and response",
        "Your browser sends a request. The server sends a response. Bug bounty is mostly reading and changing these messages carefully.",
        "Request is like ordering food. Response is the food that comes back, with a bill that says OK or not found.",
        [["Request", "Message your browser sends to the server"], ["Status code", "Number that says what happened: 200 OK, 404 not found"]],
        ["200 = OK, 302 = redirect, 403 = forbidden, 404 = not found, 500 = server error.", "Headers carry extra info, like cookies and content type.", "GET reads data. POST sends data, like a login form."],
        ["Open browser DevTools, Network tab.", "Reload a practice page.", "Click one request. Find method and status.", "Find one response header. Write what it means."],
        "You can point to method, URL, status code and one header in any request.",
        { q: "Status code 403 means what?", options: ["OK", "Forbidden — not allowed", "Server crashed", "Redirect"], answer: 1, why: "403 = the server understood but refuses." }),
      L(1, 4, "Burp Suite Community — first look",
        "Burp is a free tool that sits between browser and server. You can see every request and change it before it goes.",
        "Like a postman who shows you the letter before delivering it, so you can check the address.",
        [["Proxy", "A middle step that passes messages along"], ["Intercept", "Stop a message to look at it or change it"]],
        ["Burp Community is free and enough for learning.", "Proxy history shows every request your browser made.", "Repeater lets you send the same request again with small changes."],
        ["Install Burp Suite Community (free).", "Open the built-in browser in Burp.", "Visit a practice lab page.", "Find the request in Proxy history."],
        "You see your own practice traffic inside Burp. Nothing real is touched.",
        { q: "What does Burp Proxy do?", options: ["Hacks sites for you", "Shows requests between browser and server", "Makes passwords", "Pays rewards"], answer: 1, why: "Burp shows and lets you edit your own traffic." }),
      L(1, 5, "Notes and the 45-minute habit",
        "Good hunters write notes. What you tested, what you saw, what to try next. Small daily practice beats one long day.",
        "Like a cricket diary: every practice session, write what worked. Match day becomes easy.",
        [["Recon", "Learning about the target before testing"], ["Triage", "The team that checks your report first"]],
        ["Daily 45 minutes: 15 learn + 25 lab + 5 notes.", "Notes save you from testing the same thing twice.", "Write bugs like a story: steps, result, why it matters."],
        ["Make a notes page for this branch.", "Write today's 3-line note: learned, tried, next.", "Set a daily 45-minute time.", "Keep SOC study first; bug bounty is the side skill."],
        "You have a notes habit and a fixed daily slot.",
        { q: "The daily bug bounty split is?", options: ["45 min only videos", "15 learn + 25 lab + 5 notes", "5 learn + 40 notes", "No plan needed"], answer: 1, why: "15 + 25 + 5 = 45 minutes, every day." }),
    ],
  },
  {
    week: 2, level: "Apprentice", title: "Web basics — parameters, cookies, access",
    focus: "How web apps remember you and decide what you may see.",
    lessons: [
      L(2, 1, "URLs and parameters",
        "A URL can carry values after the question mark, like ?id=5. The server uses that value to choose what to show.",
        "Like a bus ticket with seat number 5. Change the number, you get a different seat — if nobody checks.",
        [["Parameter", "A named value in the URL or form"], ["IDOR", "Seeing another user's data by changing an ID"]],
        ["?id=5 means parameter id has value 5.", "Changing IDs is a classic test — only with your own two test accounts.", "The server must check: does this data belong to you?"],
        ["In a practice lab, open a profile page.", "Note the id value in the URL.", "Log in as your second test account.", "Compare: can account B see account A's page? Report only in the lab."],
        "You understand parameters and why ownership checks matter.",
        { q: "?id=5 — what is id?", options: ["A password", "A parameter with value 5", "A cookie", "A status code"], answer: 1, why: "id is the parameter name, 5 is its value." }),
      L(2, 2, "Cookies and sessions",
        "After login, the server gives your browser a cookie. It is like a token that says 'this is me' on every request.",
        "Like a cinema wristband. Show it at every door instead of buying a ticket again.",
        [["Cookie", "Small data the browser stores and sends back"], ["Session", "The server's memory of your login"]],
        ["Session cookies must be random and hard to guess.", "HttpOnly cookies cannot be read by page scripts.", "Logout should kill the session on the server too."],
        ["Log in to a practice lab.", "In DevTools, find the session cookie.", "Check HttpOnly and Secure flags.", "Log out. Try the old cookie in the lab only."],
        "You can find session cookies and explain their flags simply.",
        { q: "A session cookie is like what?", options: ["A wristband that proves login", "A virus", "A reward", "A scope list"], answer: 0, why: "It proves you already logged in." }),
      L(2, 3, "Authentication basics",
        "Authentication asks: who are you? Login, password reset and MFA all belong here. Small mistakes open big doors.",
        "Like a house key plus a second lock. One weak lock is still a risk.",
        [["MFA", "Second proof, like a code from your phone"], ["Brute force", "Trying many passwords — not allowed on real accounts"]],
        ["Never brute force real accounts. Labs only, your accounts only.", "Password reset links must expire and work one time.", "Error messages should not reveal if an email exists."],
        ["In a lab, try a wrong password.", "Read the error message carefully.", "Check reset link expiry in the lab.", "Write what a safe message looks like."],
        "You can spot weak login messages in a lab safely.",
        { q: "Safe login error message is?", options: ["'Email not found'", "'Wrong password for this email'", "'Email or password is wrong'", "'Try admin123'"], answer: 2, why: "It does not reveal which part was wrong." }),
      L(2, 4, "Access control and IDOR",
        "Access control asks: what may you do? IDOR is when changing an ID shows another user's data because the server forgot to check.",
        "Hotel room key opens only your room. If it opens every room, that is broken access control.",
        [["Authorization", "Checking what a logged-in user may access"], ["Horizontal access", "Reaching another user at the same level"]],
        ["Always test with two accounts you own.", "Check read, edit and delete actions, not only viewing.", "APIs need the same checks as web pages."],
        ["Create test accounts A and B in a lab.", "As A, note your document ID.", "As B, request A's ID in the lab.", "If B sees it, write a clear lab report."],
        "You can prove IDOR safely with your own accounts.",
        { q: "IDOR testing must use?", options: ["Real users' accounts", "Your own two test accounts", "Admin account", "No account"], answer: 1, why: "Only your own accounts — never real user data." }),
      L(2, 5, "Input and output",
        "Apps take input and show output. Bugs happen when input is trusted too much or output is not cleaned.",
        "Like a suggestion box. If someone writes instructions and staff follow blindly, trouble starts.",
        [["Validation", "Checking input is safe and expected"], ["Encoding", "Showing special characters safely as text"]],
        ["Never trust input from the browser.", "Output must be encoded for where it appears.", "Length, type and range checks stop many bugs."],
        ["In a lab search box, type a quote mark.", "Watch how the page reacts.", "Try a very long input in the lab.", "Note any error messages."],
        "You notice how apps handle strange input, in labs only.",
        { q: "The golden rule for input is?", options: ["Trust the browser", "Never trust input; validate it", "Accept everything", "Hide the form"], answer: 1, why: "All browser input can be changed by the user." }),
    ],
  },
  {
    week: 3, level: "Apprentice", title: "Injection concepts — in the simulator only",
    focus: "Understand XSS, SQLi, SSRF ideas safely. Concepts first, labs only.",
    lessons: [
      L(3, 1, "XSS concept: script in the page",
        "XSS is when attacker text runs as script in another user's browser. We learn the idea in a simulator, never on real sites.",
        "Like writing on a notice board, and the board reads your note aloud as an order.",
        [["XSS", "Cross-site scripting: script injected into a page"], ["Reflected", "Input comes back in the same response"]],
        ["Reflected XSS: input returns immediately in the page.", "Stored XSS: input is saved and shown to others later.", "Fix: encode output, use safe frameworks, CSP as extra layer."],
        ["Open the XSS simulator lab here.", "See how unencoded text becomes script.", "See the encoded, safe version.", "Write the fix in one line."],
        "You can explain XSS and its fix without touching a real site.",
        { q: "The main fix for XSS is?", options: ["Longer passwords", "Encode output so text stays text", "Hide the page", "More cookies"], answer: 1, why: "Encoding stops text becoming script." }),
      L(3, 2, "SQL injection concept",
        "SQLi is when input changes a database question. Safe apps use prepared statements so input stays data, never commands.",
        "Like asking a librarian for a book. A trick sentence should not let you rewrite the library rules.",
        [["Query", "A question sent to the database"], ["Prepared statement", "Safe query where input is only data"]],
        ["String-built queries are dangerous.", "Prepared statements separate code from data.", "Error messages can leak database details."],
        ["Open the SQLi simulator lab here.", "Compare unsafe vs prepared query.", "See why the trick input fails when safe.", "Write the fix in one line."],
        "You understand SQLi concept and the prepared-statement fix.",
        { q: "Prepared statements help because?", options: ["They are faster only", "Input stays data, not commands", "They hide the database", "They need no password"], answer: 1, why: "Code and data stay separate." }),
      L(3, 3, "Command injection concept",
        "Some apps run system commands. If user input joins the command, extra commands may run. Safe apps avoid shell calls with input.",
        "Like telling a driver 'go to station'. Extra words should not change the whole route.",
        [["Shell", "The system command runner"], ["Allowlist", "Only approved values are accepted"]],
        ["Best fix: do not build shell commands from input.", "If needed, allowlist exact values.", "Run with least privilege so damage is small."],
        ["Read a simulator example of a ping tool.", "Spot where input joins the command.", "Choose the allowlist fix.", "Note least-privilege meaning."],
        "You can spot risky command building in examples.",
        { q: "Safest fix for command injection?", options: ["Longer input", "Avoid shell with input; allowlist values", "Hide the tool", "Use admin rights"], answer: 1, why: "No shell building from input, or strict allowlist." }),
      L(3, 4, "SSRF concept",
        "SSRF is when the server fetches a URL the attacker chose, possibly reaching internal systems. Safe apps allowlist destinations.",
        "Like asking office staff to fetch a parcel. They should not enter the secret room for you.",
        [["SSRF", "Server-side request forgery"], ["Allowlist", "Only listed destinations are allowed"]],
        ["URL fetch features are SSRF-prone.", "Block private/internal addresses.", "Allowlist hosts and schemes like https only."],
        ["Open the SSRF simulator example.", "See a public URL fetch work.", "See an internal address blocked.", "Write two SSRF defences."],
        "You can explain SSRF and its defences simply.",
        { q: "SSRF defence includes?", options: ["Allow any URL", "Allowlist hosts, block internal addresses", "Remove login", "Bigger images"], answer: 1, why: "Only approved destinations may be fetched." }),
      L(3, 5, "Safe testing mindset",
        "Curiosity is good. Permission is mandatory. Labs like PortSwigger exist so you can break things safely and learn fast.",
        "Like a driving school ground. Practice there, not on the highway.",
        [["Lab", "A safe practice environment made for testing"], ["Proof of concept", "Small safe proof that a bug exists"]],
        ["Prove impact with minimum harm.", "One clear proof beats ten noisy tries.", "If a test might affect others, stop."],
        ["List 3 legal lab sources.", "Pick one lab for today.", "Write your proof steps before starting.", "Stop at proof; do not go deeper."],
        "You test with minimum proof, maximum care.",
        { q: "Good proof of concept is?", options: ["Maximum damage", "Small, safe, clear proof", "Public post first", "Other users' data"], answer: 1, why: "Minimum harm, clear evidence." }),
    ],
  },
  {
    week: 4, level: "Practitioner", title: "Auth deep-dive — reset, MFA, JWT, OAuth",
    focus: "Login systems are high-value. Learn their weak points in labs.",
    lessons: [
      L(4, 1, "Password reset flows",
        "Reset links must be random, expire soon, and work once. Weak tokens let attackers take accounts.",
        "Like a spare key that must melt after one use.",
        [["Token", "A secret random value in the link"], ["Expiry", "Time after which the link stops working"]],
        ["Tokens must be long and random.", "Old tokens die when a new one is made.", "Reset should log out other sessions."],
        ["In a lab, request two reset links.", "Check if the first still works.", "Check expiry time.", "Write the safe behaviour."],
        "You can audit a reset flow in a lab.",
        { q: "A safe reset token is?", options: ["123456", "Random, expiring, one-time", "Your birthdate", "Same for all users"], answer: 1, why: "Random + expiry + one use." }),
      L(4, 2, "MFA and its bypass ideas",
        "MFA adds a second proof. Bugs appear when the second step can be skipped or codes never expire.",
        "Two locks on a door. Useless if the second lock is already open.",
        [["OTP", "One-time password code"], ["Rate limit", "Limit on tries in a time window"]],
        ["OTP tries must be rate-limited.", "MFA step must be required by the server, not only the page.", "Recovery codes need the same care as passwords."],
        ["In a lab, enable MFA on your test account.", "Try opening a protected page mid-login.", "Check OTP expiry and try limits.", "Note server-side enforcement."],
        "You understand MFA enforcement checks.",
        { q: "MFA must be enforced where?", options: ["Only in the page design", "On the server for protected actions", "In the cookie name", "Nowhere"], answer: 1, why: "Server checks cannot be skipped by editing the page." }),
      L(4, 3, "JWT basics",
        "JWT is a signed token with header, payload and signature. The server must verify the signature every time.",
        "Like an ID card with a hologram. Without checking the hologram, anyone can print one.",
        [["JWT", "JSON Web Token, a signed login token"], ["Signature", "Proof the token was not changed"]],
        ["Payload is readable — never put secrets inside.", "Weak secrets can be guessed offline in labs.", "Algorithm confusion is a known lab topic; verify strictly."],
        ["Decode a sample JWT in a lab tool.", "Read header and payload.", "Change payload; see signature fail.", "Write why verification matters."],
        "You can read a JWT and explain signature checks.",
        { q: "JWT payload is?", options: ["Encrypted always", "Readable; do not store secrets", "Invisible", "A password"], answer: 1, why: "Anyone can decode the payload part." }),
      L(4, 4, "OAuth basics",
        "OAuth lets you log in with another account, like Google. Redirect addresses must be strictly checked.",
        "Like a hotel giving a guest pass. The pass must name the right guest and room.",
        [["Redirect URI", "Address sent back after login"], ["State parameter", "Random value that stops login CSRF"]],
        ["Redirect URI allowlist must be exact.", "State parameter prevents forged login flows.", "Tokens must not leak in URLs."],
        ["Trace a lab OAuth login flow.", "Find redirect_uri and state.", "See a wrong redirect rejected.", "Write the two key checks."],
        "You can trace OAuth and name its key checks.",
        { q: "OAuth redirect URI must be?", options: ["Any address", "Exact allowlist match", "Short", "Hidden"], answer: 1, why: "Exact match stops token theft via fake sites." }),
      L(4, 5, "Session management",
        "Sessions should rotate after login, expire when idle, and die at logout. Old sessions are a quiet risk.",
        "Change the lock when a new tenant arrives.",
        [["Session fixation", "Attacker sets your session ID before login"], ["Rotation", "Giving a fresh session ID after login"]],
        ["Rotate session ID after login and privilege change.", "Idle and absolute timeouts limit stolen sessions.", "Logout must invalidate server-side."],
        ["In a lab, note session ID before login.", "Log in; check if it changed.", "Log out; replay old cookie in lab.", "Record results."],
        "You can test session rotation and logout in labs.",
        { q: "After login, session ID should?", options: ["Stay same forever", "Rotate to a fresh value", "Become your name", "Be shared"], answer: 1, why: "Rotation stops fixation attacks." }),
    ],
  },
  {
    week: 5, level: "Practitioner", title: "Access & business logic",
    focus: "The bugs scanners miss: rules of the app itself.",
    lessons: [
      L(5, 1, "IDOR deep-dive: APIs",
        "APIs often hide IDs in JSON. The same ownership check must run for every API call, not only pages.",
        "The front door is locked, but the side window API is open.",
        [["API", "How apps talk to servers with data"], ["Endpoint", "One API address for one action"]],
        ["Check GET, PUT, DELETE on other IDs with your accounts.", "UUIDs are not access control.", "Bulk endpoints can leak many records at once."],
        ["In a lab, capture an API call in Burp.", "As account B, call A's object ID.", "Try edit and delete in the lab.", "Write impact clearly."],
        "You test APIs for IDOR with your own accounts.",
        { q: "A random UUID instead of 1,2,3 means?", options: ["Fully safe", "Still needs ownership checks", "No login needed", "Faster bugs"], answer: 1, why: "Hard to guess is not the same as authorized." }),
      L(5, 2, "Privilege escalation ideas",
        "Vertical access bugs let a normal user act as admin. Role checks must run on the server for every admin action.",
        "A visitor badge should not open the manager's cabin.",
        [["Role", "User type like member or admin"], ["Vertical access", "Reaching a higher privilege level"]],
        ["Hiding admin buttons is not security.", "Test admin endpoints as a normal test user in labs.", "Mass assignment can set role fields if unchecked."],
        ["As lab user, list actions you can do.", "Try an admin-only lab endpoint.", "Check if role field can be added.", "Report only lab findings."],
        "You check role enforcement server-side.",
        { q: "Hiding the admin button is?", options: ["Enough security", "Not security; server must check role", "A firewall", "Encryption"], answer: 1, why: "Attackers call endpoints directly." }),
      L(5, 3, "Business logic flaws",
        "Logic bugs break app rules: negative prices, reused coupons, skipping payment steps. Think like the app designer, then bend rules.",
        "A shop that accepts minus-one quantity and pays you back.",
        [["Logic flaw", "Bug in app rules, not code syntax"], ["Workflow", "Steps in order, like checkout"]],
        ["Test boundaries: zero, negative, very large.", "Skip steps in multi-step flows in labs.", "Reuse one-time things: coupons, trials, resets."],
        ["In a lab shop, try quantity zero/negative.", "Reuse a coupon in the lab.", "Skip a checkout step.", "Note which rule broke."],
        "You hunt rule-breaking bugs systematically.",
        { q: "Business logic bugs are found by?", options: ["Only scanners", "Thinking about rules and bending them in labs", "Guessing passwords", "DDoS"], answer: 1, why: "Rules need human thinking." }),
      L(5, 4, "Race conditions",
        "Two requests at the same moment can both pass a check, like spending one coupon twice. Labs teach timing safely.",
        "Two people enter through one ticket check at the same second.",
        [["Race condition", "Timing bug from parallel requests"], ["Atomic", "Done as one unbreakable step"]],
        ["Check-then-act must be atomic.", "Balance and coupon flows are classic targets.", "Fix: locks, transactions, unique constraints."],
        ["Read a lab race example.", "See two parallel requests succeed.", "See the locked, safe version.", "Write the fix."],
        "You understand race conditions and fixes.",
        { q: "Race condition fix is?", options: ["Slower site", "Atomic checks with locks/transactions", "More coupons", "Hide balance"], answer: 1, why: "Make check-and-act one step." }),
      L(5, 5, "File upload safety",
        "Uploads must check type, size and storage. A profile photo should never become a runnable file.",
        "A parcel counter that checks every box before storing it inside.",
        [["MIME type", "Declared file type, can be faked"], ["Extension", "File ending like .jpg or .php"]],
        ["Check content, not only extension.", "Store uploads outside web root, random names.", "Serve with safe content type."],
        ["In a lab, upload a normal image.", "Try a double extension in the lab.", "Check where the file is stored.", "List three upload defences."],
        "You can audit upload defences in labs.",
        { q: "Safe upload handling includes?", options: ["Trust extension only", "Check content, random name, safe storage", "Run every file", "No size limit"], answer: 1, why: "Content check + safe storage stops abuse." }),
    ],
  },
  {
    week: 6, level: "Practitioner", title: "Recon & mapping — authorized only",
    focus: "Know the surface before testing. Scope decides everything.",
    lessons: [
      L(6, 1, "Asset discovery within scope",
        "Recon means listing what exists: domains, apps, APIs — only inside scope. Out-of-scope finds are noted, never tested.",
        "Reading the map of the ground you are allowed to play on.",
        [["Asset", "A domain, app or API in scope"], ["Wildcard scope", "*.example.com when the program says so"]],
        ["Start from the program scope page.", "Certificate logs and DNS help map subdomains.", "Found out-of-scope? Do not test. Maybe inform politely."],
        ["Take a sample wildcard scope.", "List assets from public sources in a lab exercise.", "Mark each in or out.", "Remove out-of-scope from your test list."],
        "Your recon list matches scope exactly.",
        { q: "Recon finds an out-of-scope admin site. You?", options: ["Test it quickly", "Note it, do not test", "Share it public", "Brute force it"], answer: 1, why: "Out of scope stays untouched." }),
      L(6, 2, "JavaScript files and endpoints",
        "JS files reveal API endpoints and feature flags. Reading public JS of in-scope apps is normal recon.",
        "The app's own instruction book, left on the table.",
        [["Endpoint", "An API address"], ["Source map", "File that reveals original code structure"]],
        ["Search JS for /api/ paths.", "Old endpoints may lack new checks.", "Keys in JS are a finding only if truly secret and usable."],
        ["In a lab app, open its JS file.", "Search for api paths.", "List 5 endpoints.", "Test one with your test account."],
        "You extract endpoints from JS methodically.",
        { q: "JS recon mainly gives?", options: ["Passwords always", "Endpoints and app structure", "Rewards", "Admin access"], answer: 1, why: "Structure and endpoints to test legally." }),
      L(6, 3, "API mapping",
        "Map API versions, methods and objects. Old versions and mobile APIs often check less.",
        "Every door of the building, including the old back door.",
        [["Versioning", "API v1, v2 and so on"], ["Method", "GET, POST, PUT, DELETE actions"]],
        ["Try v1 when v2 exists, in scope.", "Each method needs its own auth check.", "GraphQL needs field-level authorization."],
        ["Map a lab API's endpoints.", "Note methods per endpoint.", "Check an old version path.", "Prioritize object endpoints."],
        "You build an API map before deep testing.",
        { q: "Old API versions are interesting because?", options: ["They are faster", "They may miss new security checks", "They pay more", "They need no scope"], answer: 1, why: "Old code, old checks." }),
      L(6, 4, "Content discovery ethics",
        "Finding hidden paths must stay gentle: small wordlists, slow rate, in scope only. Heavy scanning can harm and break rules.",
        "Knocking softly on doors you may enter, not breaking walls.",
        [["Wordlist", "List of common path names"], ["Rate limit", "Speed limit for requests"]],
        ["Respect program rate rules.", "Avoid destructive or heavy scans.", "A 403 path existing is not automatically a bug."],
        ["Read a sample program's scanning rules.", "Plan a gentle lab discovery.", "Set slow rate in your tool.", "Stop on errors or slowdowns."],
        "Your discovery is gentle and rule-abiding.",
        { q: "Content discovery must be?", options: ["As fast as possible", "Gentle, in scope, rule-abiding", "On any site", "With DDoS"], answer: 1, why: "Care protects the target and your account." }),
      L(6, 5, "Prioritizing targets",
        "Test high-value flows first: auth, payments, admin, APIs with objects. New features often have fresh bugs.",
        "Check the main gate and treasury before the garden fence.",
        [["Attack surface", "All places input enters the app"], ["Changelog", "List of recent feature changes"]],
        ["New features = new bugs.", "Money and identity flows pay best.", "Deep on one app beats shallow on ten."],
        ["Pick one lab app.", "List its top 5 flows by value.", "Rank by data sensitivity.", "Plan today's 25 lab minutes."],
        "You spend lab time where impact lives.",
        { q: "Best first targets are?", options: ["Static pages", "Auth, payment, admin, object APIs", "Footer links", "Images"], answer: 1, why: "High value flows, high impact bugs." }),
    ],
  },
  {
    week: 7, level: "Expert", title: "Practitioner labs & chaining",
    focus: "Burp fluency, blind bugs, CORS, cache and API depth.",
    lessons: [
      L(7, 1, "Burp Repeater and Intruder ethics",
        "Repeater is your lab bench: change one thing, observe. Intruder automates tries — use tiny lists, labs and scope only.",
        "Change one ingredient at a time when cooking, so you know what changed taste.",
        [["Repeater", "Resend edited requests manually"], ["Intruder", "Automated request variations"]],
        ["One change per request teaches cause and effect.", "Automation needs rate care and permission.", "Compare responses: status, length, timing."],
        ["Send a lab request to Repeater.", "Change one parameter.", "Compare response length/status.", "Write what changed and why."],
        "You run controlled experiments in Burp.",
        { q: "Good Repeater habit is?", options: ["Change everything at once", "One change, observe result", "Never save notes", "Test real users"], answer: 1, why: "Controlled changes reveal the bug." }),
      L(7, 2, "Blind vulnerabilities and OOB",
        "Some bugs show no direct answer. Out-of-band checks use a server you control to confirm, in labs and scope.",
        "Throw a ball over the wall; a bell rings if it lands inside.",
        [["Blind", "No visible result in response"], ["OOB", "Out-of-band confirmation channel"]],
        ["Blind SQLi/XSS/SSRF need careful confirmation.", "Use only your own collaborator-style endpoint.", "Timing differences can also confirm, gently."],
        ["Read a blind lab example.", "See OOB callback confirm the bug.", "Note minimum proof needed.", "Write impact without excess data."],
        "You confirm blind bugs with minimum proof.",
        { q: "OOB confirmation uses?", options: ["Victim's server", "A server you control", "Public posts", "Other users"], answer: 1, why: "Your own endpoint receives the callback." }),
      L(7, 3, "CORS misconfiguration",
        "CORS decides which sites may read API responses in a browser. Reflecting any origin with credentials is dangerous.",
        "A bank that shares your statement with any website that asks.",
        [["Origin", "The site making the request"], ["Credentials", "Cookies sent with the request"]],
        ["Access-Control-Allow-Origin must be a strict allowlist.", "Wildcard with credentials is invalid/dangerous.", "Null origin trust is a classic mistake."],
        ["In a lab API, check CORS headers.", "Send a fake Origin in Repeater.", "See if it reflects back.", "Write the safe header set."],
        "You can audit CORS headers confidently.",
        { q: "Dangerous CORS is?", options: ["Allowlist of own domains", "Reflect any origin with credentials", "No CORS header", "HTTPS only"], answer: 1, why: "Any site could read private responses." }),
      L(7, 4, "Web cache poisoning ideas",
        "Caches store pages for many users. Poisoning tricks the cache into storing a harmful response for others.",
        "One wrong label on a shared water tank affects everyone.",
        [["Cache", "Stored copy served to many users"], ["Cache key", "What decides which copy you get"]],
        ["Unkeyed headers can poison caches.", "Impact is wide, so proof must be careful and lab-only.", "Fix: key correctly, do not cache private pages."],
        ["Read a cache lab walkthrough.", "Identify keyed vs unkeyed input.", "See poisoned copy served.", "List two defences."],
        "You understand cache keys and poisoning risk.",
        { q: "Cache poisoning is serious because?", options: ["One user affected", "Stored response reaches many users", "It is slow", "It needs admin"], answer: 1, why: "Shared cache, shared impact." }),
      L(7, 5, "GraphQL and modern APIs",
        "GraphQL lets clients ask for exact fields. Authorization must check every field and object, not only the endpoint.",
        "A buffet where each dish still needs its own permission slip.",
        [["GraphQL", "Query language for APIs"], ["Introspection", "Asking the API its full schema"]],
        ["Introspection in production aids recon.", "Batching can bypass rate limits.", "Field-level checks stop IDOR in GraphQL."],
        ["In a lab GraphQL API, run a simple query.", "Try another object's ID with your accounts.", "Check introspection status.", "Note batching behaviour."],
        "You test GraphQL authorization per object.",
        { q: "GraphQL authorization must check?", options: ["Only login", "Every field and object", "Only the homepage", "Nothing"], answer: 1, why: "Clients choose fields freely." }),
    ],
  },
  {
    week: 8, level: "Expert", title: "Reports, severity & pro path",
    focus: "Turn bugs into accepted reports and a career skill.",
    lessons: [
      L(8, 1, "Severity and CVSS basics",
        "Severity mixes impact and exploitability. Clear impact statements help triage agree with your rating.",
        "A broken main gate matters more than a scratched garden fence.",
        [["CVSS", "Standard score for vulnerability severity"], ["Impact", "Harm if the bug is abused"]],
        ["Confidentiality, integrity, availability drive impact.", "Auth required lowers severity; no-auth raises it.", "Explain real harm, not only theory."],
        ["Take a lab IDOR finding.", "Score impact in simple words.", "Note auth needed or not.", "Write a one-line impact."],
        "You justify severity with impact.",
        { q: "Severity mainly depends on?", options: ["Report length", "Impact and exploitability", "Tool used", "Time of day"], answer: 1, why: "Harm plus ease of abuse." }),
      L(8, 2, "Writing a great report",
        "Title, summary, steps, proof, impact, fix suggestion. A triager should reproduce in minutes with your test accounts.",
        "A recipe anyone can follow to get the same dish.",
        [["Reproduce", "Repeat steps to see the bug again"], ["Triage", "First review of your report"]],
        ["Steps numbered, exact URLs and accounts (yours).", "Screenshots/video help; blur secrets.", "Suggest a fix; be polite and patient."],
        ["Write a lab report title.", "Number your steps.", "Add impact in two lines.", "Add a fix suggestion."],
        "Your reports are clear, kind and reproducible.",
        { q: "A great report lets triage?", options: ["Guess the bug", "Reproduce it in minutes", "Pay instantly", "Skip reading"], answer: 1, why: "Clear steps win acceptance." }),
      L(8, 3, "Duplicates and triage reality",
        "Duplicates happen; someone reported first. Learn from them, improve uniqueness, and keep hunting deeper logic.",
        "Two fishermen, same fish. The next catch needs a better spot.",
        [["Duplicate", "Same bug already reported"], ["N/A", "Not applicable — out of scope or not a bug"]],
        ["Check program disclosed reports for patterns.", "Chain small issues into real impact.", "Polite replies keep doors open."],
        ["Read two disclosed reports.", "Note what made them unique.", "List one chaining idea.", "Write a polite triage reply sample."],
        "You handle duplicates professionally.",
        { q: "Duplicate means?", options: ["You are banned", "Same bug was reported earlier", "Reward doubled", "Bug is fake"], answer: 1, why: "First reporter gets credit." }),
      L(8, 4, "Responsible disclosure",
        "Report privately, wait for fix, publish only with permission or after agreed time. Never sell or leak bugs.",
        "Tell the shop owner about the broken lock. Do not announce it to thieves.",
        [["Disclosure timeline", "Agreed wait before public details"], ["Embargo", "Keeping details private until fix"]],
        ["Programs set disclosure rules; follow them.", "Public posts need permission.", "Your reputation is your long-term reward."],
        ["Read a sample disclosure policy.", "Note the waiting period.", "Draft a safe public summary.", "Remove all exploit detail."],
        "You disclose responsibly every time.",
        { q: "Before public disclosure you must?", options: ["Post fast", "Follow program rules and get permission", "Sell the bug", "Name users"], answer: 1, why: "Permission and timeline first." }),
      L(8, 5, "Pro path: Apprentice to Expert",
        "PortSwigger Apprentice, then Practitioner, then Expert labs. Depth, notes and reports compound into skill and income chances — no guarantees.",
        "Belts in martial arts: practice, test, repeat. No shortcut belt.",
        [["Apprentice", "First level labs"], ["Practitioner", "Middle level, deeper techniques"]],
        ["Finish Apprentice labs before Practitioner.", "Burp Community stays enough for long.", "SOC job first; bug bounty grows beside it."],
        ["List your completed lab topics.", "Pick next Practitioner topic.", "Plan 45 minutes daily for 4 weeks.", "Review notes every Sunday."],
        "You have a pro roadmap with honest expectations.",
        { q: "The pro path order is?", options: ["Expert first", "Apprentice → Practitioner → Expert", "Only videos", "Buy Burp Pro first"], answer: 1, why: "Step by step, free tools first." }),
    ],
  },
];

export const BB_ALL_LESSONS: BbLesson[] = BB_WEEKS.flatMap((w) => w.lessons);
export const BB_WEEK_OF = new Map(BB_ALL_LESSONS.map((l) => [l.id, Number(l.id.match(/bb-w(\d+)t/)?.[1] ?? 0)]));

export const BB_LABS: BbLab[] = [
  { id: "bb-lab-scope", week: 1, title: "Scope Check simulator", glyph: "🧭",
    scenario: "Program scope: app.example.com and *.shop.example.com. Sort each address. Fake names only.",
    steps: [
      { prompt: "Is admin.example.com in scope?", options: ["Yes, same company", "No — not listed", "Yes, small site"], correct: 1, why: "Only listed assets are allowed." },
      { prompt: "Is pay.shop.example.com in scope?", options: ["No", "Yes — wildcard *.shop.example.com covers it", "Only with password"], correct: 1, why: "Wildcard covers subdomains of shop.example.com." },
      { prompt: "You find example.com (main site) interesting. Test it?", options: ["Yes", "No — not listed in scope", "A little"], correct: 1, why: "Main domain is not listed; do not test." },
    ], success: "Scope sorted safely. Permission first, always." },
  { id: "bb-lab-http", week: 2, title: "HTTP & IDOR simulator", glyph: "🔁",
    scenario: "Fake lab app. You own accounts A (id=101) and B (id=102). A's invoice is /invoice?id=101.",
    steps: [
      { prompt: "As B, you request /invoice?id=101 and see A's invoice. This is?", options: ["Normal", "IDOR — broken access control", "XSS"], correct: 1, why: "B reached A's object without ownership check." },
      { prompt: "Best proof?", options: ["Download all invoices", "One screenshot with your two test accounts", "Post it public"], correct: 1, why: "Minimum safe proof with your accounts." },
      { prompt: "Correct fix?", options: ["Hide the link", "Server checks invoice belongs to logged-in user", "Use bigger IDs only"], correct: 1, why: "Ownership check on the server." },
    ], success: "IDOR proven safely with your own accounts." },
  { id: "bb-lab-xss-sqli", week: 3, title: "XSS / SQLi concept simulator", glyph: "🧪",
    scenario: "Simulator only. A comment box shows input back. A login uses a database query.",
    steps: [
      { prompt: "Comment text runs as script in others' browsers. Bug?", options: ["Stored XSS", "IDOR", "CSRF only"], correct: 0, why: "Saved script shown to others = stored XSS." },
      { prompt: "Fix for that comment box?", options: ["Encode output as text", "Longer comments", "Hide comments"], correct: 0, why: "Encoding keeps text as text." },
      { prompt: "Login query built by joining input text. Safe fix?", options: ["Prepared statements", "Secret table name", "More errors"], correct: 0, why: "Prepared statements keep input as data." },
    ], success: "Injection concepts clear, simulator only." },
  { id: "bb-lab-auth", week: 4, title: "Auth flow simulator", glyph: "🔐",
    scenario: "Fake lab login with MFA and password reset. Your test account only.",
    steps: [
      { prompt: "Reset link works 5 times and never expires. Verdict?", options: ["Safe", "Weak — must expire, one-time", "Faster is better"], correct: 1, why: "Reset tokens: random, expiring, one use." },
      { prompt: "After password step, protected page opens without MFA code. Bug?", options: ["MFA not enforced on server", "Good UX", "Cookie flavour"], correct: 0, why: "Server must require the second step." },
      { prompt: "OTP allows unlimited tries. Fix?", options: ["Rate limit + expiry", "Longer username", "Hide OTP box"], correct: 0, why: "Limit tries and expire codes." },
    ], success: "Auth weaknesses spotted in the simulator." },
  { id: "bb-lab-logic", week: 5, title: "Business logic simulator", glyph: "🛒",
    scenario: "Fake lab shop. Coupon SAVE10, quantity box, checkout steps.",
    steps: [
      { prompt: "Quantity -1 makes total negative and shop pays you. Bug type?", options: ["Business logic flaw", "XSS", "DNS bug"], correct: 0, why: "App rule broken by boundary value." },
      { prompt: "Same coupon works 10 times. Check next?", options: ["One-time rule enforcement", "Logo colour", "Font size"], correct: 0, why: "One-time things must be enforced server-side." },
      { prompt: "Skipping payment step still confirms order. Fix?", options: ["Server verifies each workflow step", "Hide button", "Slower checkout"], correct: 0, why: "Workflow state checked on server." },
    ], success: "Logic rules bent and understood, lab only." },
  { id: "bb-lab-recon", week: 6, title: "Recon mapping simulator", glyph: "🗺️",
    scenario: "In-scope fake app. JS file lists /api/v1/orders and /api/v2/orders.",
    steps: [
      { prompt: "Which API version do you check carefully?", options: ["Only v2", "Both — old v1 may miss new checks", "Neither"], correct: 1, why: "Old versions often lack new authorization." },
      { prompt: "JS contains a public analytics key. Finding?", options: ["Critical always", "Usually not a bug if truly public", "Report as RCE"], correct: 1, why: "Public keys are not secrets." },
      { prompt: "Discovery scanning speed?", options: ["Maximum", "Gentle, within program rules", "DDoS level"], correct: 1, why: "Care and rules first." },
    ], success: "Recon map built within scope." },
  { id: "bb-lab-burp", week: 7, title: "Burp experiment simulator", glyph: "🔬",
    scenario: "Fake lab request in Repeater. You change one parameter at a time.",
    steps: [
      { prompt: "Best experiment style?", options: ["Change 5 things", "One change, compare response", "No notes"], correct: 1, why: "Controlled change shows cause." },
      { prompt: "CORS reflects any Origin with credentials. Risk?", options: ["None", "Any site may read private API responses", "Faster site"], correct: 1, why: "Credentialed CORS reflection is dangerous." },
      { prompt: "Blind bug, no visible result. Confirm with?", options: ["Other users' data", "Your own OOB endpoint, minimum proof", "Public post"], correct: 1, why: "Your endpoint, minimum harm." },
    ], success: "Controlled Burp experiments mastered." },
  { id: "bb-lab-report", week: 8, title: "Report writing simulator", glyph: "📝",
    scenario: "You found lab IDOR with accounts A and B. Write the report triage loves.",
    steps: [
      { prompt: "Best title?", options: ["Bug found!!!", "IDOR in /invoice allows viewing other users' invoices", "Please pay"], correct: 1, why: "Clear bug, place and impact." },
      { prompt: "Steps should include?", options: ["Vague story", "Numbered steps with your test accounts", "Real user data"], correct: 1, why: "Reproducible with test accounts." },
      { prompt: "After reporting, public post?", options: ["Immediately", "Only per program disclosure rules", "Sell details"], correct: 1, why: "Responsible disclosure always." },
    ], success: "Report ready for triage." },
];

export interface BbBadge { id: string; title: string; glyph: string; desc: string }
export const BB_BADGES: BbBadge[] = [
  { id: "bb-first-lesson", title: "First Bug Lesson", glyph: "🐞", desc: "Complete your first Bug Bounty lesson" },
  { id: "bb-scope-safe", title: "Scope Safe", glyph: "🧭", desc: "Pass the Scope Check simulator lab" },
  { id: "bb-week-1", title: "Apprentice Week 1", glyph: "🌱", desc: "Pass Bug Bounty Week 1 Knowledge Check" },
  { id: "bb-lab-4", title: "Lab Hunter x4", glyph: "🧪", desc: "Complete 4 Bug Bounty simulator labs" },
  { id: "bb-week-4", title: "Auth Hunter", glyph: "🔐", desc: "Pass Bug Bounty Week 4 Knowledge Check" },
  { id: "bb-week-8", title: "Bug Bounty Graduate", glyph: "🎓", desc: "Pass Bug Bounty Week 8 Knowledge Check" },
  { id: "bb-all-labs", title: "All Labs Done", glyph: "🏆", desc: "Complete all 8 Bug Bounty simulator labs" },
  { id: "bb-adv-start", title: "Advanced Real-Time Start", glyph: "🔥", desc: "Pass Advanced Real-Time Module 1 lab" },
  { id: "bb-adv-3", title: "Advanced Hunter x3", glyph: "🎯", desc: "Pass 3 Advanced Real-Time labs" },
  { id: "bb-adv-all", title: "Advanced Real-Time Graduate", glyph: "👑", desc: "Pass all 6 Advanced Real-Time labs" },
];

/** Badge IDs earned from Bug Bounty progress (shared client/server logic). */
export function bbEarnedBadgeIds(done: Set<string>, kcPassed: Set<number>, labsDone: Set<string>): string[] {
  const out: string[] = [];
  if (BB_ALL_LESSONS.some((l) => done.has(l.id))) out.push("bb-first-lesson");
  if (labsDone.has("bb-lab-scope")) out.push("bb-scope-safe");
  if (kcPassed.has(1)) out.push("bb-week-1");
  if (BB_LABS.filter((l) => labsDone.has(l.id)).length >= 4) out.push("bb-lab-4");
  if (kcPassed.has(4)) out.push("bb-week-4");
  if (kcPassed.has(8)) out.push("bb-week-8");
  if (BB_LABS.every((l) => labsDone.has(l.id))) out.push("bb-all-labs");
  const advDone = [1, 2, 3, 4, 5, 6].filter((n) => labsDone.has(`bb-lab-adv-${n}`)).length;
  if (labsDone.has("bb-lab-adv-1")) out.push("bb-adv-start");
  if (advDone >= 3) out.push("bb-adv-3");
  if (advDone === 6) out.push("bb-adv-all");
  return out;
}

/* ---------- Knowledge Check bank (generated from lessons, like SOC) ---------- */
export interface BbQuestion {
  id: string;
  part: "theory" | "practical";
  topicIndex: number;
  q: string;
  options: string[];
  answer: number;
  why: string;
  correctText: string;
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function shuffledOptions(correct: string, wrong: string[], seed: string): { options: string[]; answer: number } {
  const options = [correct, ...wrong.slice(0, 3)];
  const start = hashCode(seed) % 4;
  const rotated = options.map((_, i) => options[(i + start) % 4] ?? "");
  return { options: rotated, answer: rotated.indexOf(correct) };
}
function distractors(week: BbWeek, selfId: string, pick: (l: BbLesson) => string): string[] {
  const pool: string[] = [];
  for (const l of week.lessons) {
    if (l.id === selfId) continue;
    const v = pick(l);
    if (v && !pool.includes(v)) pool.push(v);
    if (pool.length >= 3) break;
  }
  while (pool.length < 3) pool.push("None of the other options");
  return pool;
}

export function bbQuestionBank(weekNum: number): BbQuestion[] {
  const week = BB_WEEKS.find((w) => w.week === weekNum);
  if (!week) return [];
  const out: BbQuestion[] = [];
  week.lessons.forEach((lesson, ti) => {
    const add = (part: "theory" | "practical", suffix: string, q: string, correct: string, wrong: string[], why: string) => {
      const id = `bb-w${weekNum}-${part === "theory" ? "t" : "p"}-${lesson.id}-${suffix}`;
      const { options, answer } = shuffledOptions(correct, wrong, id);
      out.push({ id, part, topicIndex: ti, q, options, answer, why, correctText: correct });
    };
    add("theory", "simple", `Theory: which simple meaning matches “${lesson.title}”?`, lesson.simple,
      distractors(week, lesson.id, (l) => l.simple), lesson.simple);
    lesson.points.slice(0, 2).forEach((point, pi) => {
      add("theory", `point${pi}`, `Theory: which statement is correct about “${lesson.title}”?`, point,
        distractors(week, lesson.id, (l) => l.points[pi] ?? l.simple), point);
    });
    const hw = lesson.hardWords[0];
    if (hw) add("theory", "word", `Theory: “${hw[0]}” means what?`, hw[1],
      distractors(week, lesson.id, (l) => l.hardWords[0]?.[1] ?? l.simple), `${hw[0]}: ${hw[1]}`);
    add("practical", "step", `Practical: in the lab for “${lesson.title}”, which step is correct?`, lesson.steps[1] ?? lesson.steps[0] ?? "",
      distractors(week, lesson.id, (l) => l.steps[1] ?? l.steps[0] ?? ""), lesson.expected);
    add("practical", "expected", `Practical: after the “${lesson.title}” lab, what should you see?`, lesson.expected,
      distractors(week, lesson.id, (l) => l.expected), lesson.expected);
    add("practical", "example", `Practical: which real-life example fits “${lesson.title}”?`, lesson.example,
      distractors(week, lesson.id, (l) => l.example), lesson.example);
    const c = lesson.check;
    const wrongOpts = c.options.filter((_, i) => i !== c.answer);
    add("practical", "check", `Practical: ${c.q}`, c.options[c.answer] ?? "", wrongOpts, c.why);
  });
  return out;
}

/** Draw 10 theory + 10 practical, fresh first (never attended), like SOC. */
export function bbDrawQuestions(weekNum: number, seenAt: Map<string, string>, seed: number): BbQuestion[] {
  const bank = bbQuestionBank(weekNum);
  const pick = (part: "theory" | "practical") => {
    const pool = bank.filter((q) => q.part === part);
    const fresh = pool.filter((q) => !seenAt.has(q.id));
    const seen = pool.filter((q) => seenAt.has(q.id))
      .sort((a, b) => (seenAt.get(a.id) ?? "").localeCompare(seenAt.get(b.id) ?? ""));
    const ordered = [...fresh, ...seen];
    const rotated = ordered.map((_, i) => ordered[(i + (seed % Math.max(1, ordered.length))) % ordered.length] as BbQuestion);
    // Fresh-first: rotation only within fresh block when enough fresh exist.
    if (fresh.length >= 10) {
      const r = seed % fresh.length;
      return fresh.map((_, i) => fresh[(i + r) % fresh.length] as BbQuestion).slice(0, 10);
    }
    return rotated.slice(0, 10);
  };
  return [...pick("theory"), ...pick("practical")];
}

export const BB_KC_PASS = 16;
export const BB_KC_TOTAL = 20;
/** Boss results for Bug Bounty are stored with week offset +100 so SOC
    week rows (1-14) and Bug Bounty week rows (101-108) never collide. */
export const BB_WEEK_OFFSET = 100;
