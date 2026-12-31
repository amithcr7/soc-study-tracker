/* Server-only answers for the Top-5 upgrade. This file is never imported
   by client code, so flag answers, Hint 2 texts and SOC Simulator correct
   answers never ship in the browser bundle. Flags are stored only as
   SHA-256 hashes of the lower-cased flag text. */

export const FLAG_HASHES: Record<string, string> = {
  "flag-soc-ports": "d73e705ebd15547fdaf164017f51932b6aacdf819310d552305b97c1aa051d0c",
  "flag-soc-dns": "00927a574436a4de94ec4c182b9ce3e15941fa8bc8b28bd79c66afb2d08b13fc",
  "flag-soc-scan": "91cf9f93da6e744c39bf98d1f847a8fa6f757313811a898da0146cfc40d505f2",
  "flag-soc-event": "ebebf9e681210cb8b6885078a06676ceb15b18dd2bec0adc03e37a163df1df36",
  "flag-soc-phish": "09d3728a850270f346d148c2dda137c0e1fafd467d56fefe52c12148e05edb4c",
  "flag-soc-siem": "aff0ee8131fed4698463140a3503a6b6d9fe1c661c236139021c13250a872519",
  "flag-bb-scope": "a8ac0341d27fb97277a8092906d0c247d0990c79e5e3d822e37ac52ec30260d0",
  "flag-bb-http": "342b953603e09cc5b2d6ed6220fe037fd66cd951efb1795acf1cae9bda1dec38",
  "flag-bb-idor": "976a47d2e5612e755ab0752d96fe1b61517053948070284e5f6e0e29cc83411c",
  "flag-bb-price": "e308eb47bdf9c7f5a7643443aad01c2e6a45c1ba1445e33a6d805335d8c886eb",
  "flag-bb-jwt": "ce766208e4f24e2ae1a47880260b84027231a14e0eb532bc57875c38781baffc",
  "flag-bb-report": "f1b15e7fa2135fb966439d696d9c047cd86b5e518a22b58043e6f3b5205391ab",
  "flag-ps-defense": "32395b46e3efe02a9609b2a3a1ccd8a581beac3b96d71239cc5573a3b41b3c34",
  "flag-ps-linux": "9a1d529dca3f72391f274d6a0f557b25030750123a871d4d08d3f28c424bc0cd",
  "flag-ps-encoding": "2d6609a1a0984c590e17f1a988e83e344f7719d42425f6671ba8893000a4e7c3",
  "flag-ps-osi": "88d80e8b7edd9ad641e05a91a6b21b46c020cb1fc1b2ac07b896eb375a0b732b",
  "flag-ps-dns": "93df42298da9a89ec9574cc5c557c2af58ec658c0377a2d1cff581a41fe20c0e",
  "flag-ps-cia": "f5bbdc9ee79f343eec933c5adfb4dbebbba85ef36a3f76040541695e9b80f930",
  "flag-cs101-phish": "8c3e308a1c84d1b7e3a47bba07c2518c297ed9914bc7b902e898078464a4ac84",
  "flag-cs101-capstone": "b03356ac0d4e2cb3f7ad3ef4023c17841f3bb7e34fc1c22965f62d5e7e8daf9b",
  "flag-adv-siem-capstone": "94e265888a555beac8124f1ef635f7e1710535877485bc14667dfa3ce07ce6e3",
  "flag-adv-detection-capstone": "26650a1ec441b19473cd04d0c525c6f3d8fc6605a42e3f1904f22d8f6430c665",
  "flag-adv-hunting-capstone": "bd95c061117929aab6d3c67e4be932a7a1cf0115e7488d4b335b27cc9d4657fa",
  "flag-adv-ir-capstone": "9214804d076d07531397995df39a3d20209acd76f55f6e0b64031c88ebfec6ba",
  "flag-adv-cloud-capstone": "74fd1c1b8427a69383fa4f9103c87db5f37175125ecc424ef6cbb6c3f00f138b",
  "flag-adv-phishing-capstone": "95863f85140cc07c0db4f856f39e162ef2a4e8cf124159ce0058d0b4ae7b03e9",
  "flag-adv-recon-capstone": "a599de782b1dc61bddc54e290bd1d1a8bd92430894606380404546ae36d0b0c7",
  "flag-adv-idor-capstone": "df07292da338fb26aeae4c666cda091e413e054d83410249f7e3bd62ce6c8fa9",
  "flag-adv-injection-capstone": "054034ad10d48a7c12defb9a919928ac0a59c30c340d96c06d1ee694d045c735",
  "flag-adv-api-capstone": "f316563db6b2508452cdd74e68f2823da43f6a85cb30a1f084ff2951f8cac49b",
  "flag-adv-logic-capstone": "6052de7743713084b155e26610c49ea134c9dc43b68013adca3b953ae1da1849",
  "flag-adv-report-capstone": "dcc7cff6a51a193b7066ff148b6715d2455c1d33d7fc409b2ba075d2754d5cd1",
};

/** Hint 2 (costs XP) per flag task — exact step, still not the flag. */
export const FLAG_HINT2: Record<string, string> = {
  "flag-soc-ports": "Use the RDP line: port number, underscore, rdp, underscore, open.",
  "flag-soc-dns": "Attack = dns_tunneling. Record = txt. Join with underscores inside the braces.",
  "flag-soc-scan": "20 listed ports + 5 more = 25. Format: port_scan, then the count, then ports.",
  "flag-soc-event": "Event 4625, and the word is 'failed'. event_4625_failed_logon shape.",
  "flag-soc-phish": "The trick is a spoofed domain. Past tense of spoof + domain.",
  "flag-soc-siem": "Attacker IP ends with .9. brute_force plus that last number.",
  "flag-bb-scope": "Decision: out. Full shape: out_of_scope.",
  "flag-bb-http": "Code 403, meaning forbidden. Number first, then the word.",
  "flag-bb-idor": "Bug name idor, then invoice 5001, then 5002.",
  "flag-bb-price": "Never trust the browser. never_trust plus who sent it.",
  "flag-bb-jwt": "jwt_alg plus the header value 'none'.",
  "flag-bb-report": "report plus impact — the why-it-matters part.",
  "flag-ps-defense": "Third step is respond. detect_investigate_respond shape.",
  "flag-ps-linux": "Owner 7, group 0, others 0. chmod plus that 3-digit number.",
  "flag-ps-encoding": "Method is base64. base64_is_not_encryption shape.",
  "flag-ps-osi": "Layer 3, Network. layer3_network shape (no space).",
  "flag-ps-dns": "Mail record is MX. dns_mx_record shape.",
  "flag-ps-cia": "cia plus availability.",
  "flag-cs101-phish": "Pressure word urgency, wrong domain. urgency_wrong_domain shape.",
  "flag-cs101-capstone": "brute_force, then access, then persistence — three parts joined by underscores.",
  "flag-adv-siem-capstone": "The backup service account, underscore, then ws-214 in lower-case.",
  "flag-adv-detection-capstone": "sigma, then kql, then spl — three parts joined by underscores.",
  "flag-adv-hunting-capstone": "t1547, then t1021, then t1071 — main technique IDs joined by underscores.",
  "flag-adv-ir-capstone": "ws-118 first, then ws-204.",
  "flag-adv-cloud-capstone": "impossible_travel, then token_theft.",
  "flag-adv-phishing-capstone": "spf, then dkim, then dmarc.",
  "flag-adv-recon-capstone": "in_scope_only, three parts.",
  "flag-adv-idor-capstone": "two_accounts, then idor.",
  "flag-adv-injection-capstone": "parameterise, and, encode.",
  "flag-adv-api-capstone": "allowlist, then egress_control.",
  "flag-adv-logic-capstone": "server_side, then state_checks.",
  "flag-adv-report-capstone": "clear_steps, then business_impact.",
};

/** SOC Simulator correct answers: verdict index, severity index, next-step index.
    Verdicts: 0 true positive, 1 false positive.
    Severities: 0 Low, 1 Medium, 2 High, 3 Critical.
    Next steps: 0 close safe, 1 watch/gather, 2 escalate L2, 3 isolate+reset. */
export const SIM_ANSWERS: Record<string, { verdict: number; severity: number; nextStep: number; why: string }> = {
  "sim-1": { verdict: 0, severity: 3, nextStep: 3, why: "Brute force succeeded on admin from outside — isolate, reset, escalate." },
  "sim-2": { verdict: 1, severity: 0, nextStep: 0, why: "Standard antivirus test file in training — safe, close with note." },
  "sim-3": { verdict: 0, severity: 2, nextStep: 3, why: "Password entered on fake page — reset password and revoke sessions now." },
  "sim-4": { verdict: 1, severity: 0, nextStep: 0, why: "Known nightly warning, backup 98% done — close as safe, note it." },
  "sim-5": { verdict: 0, severity: 3, nextStep: 2, why: "New Domain Admin at 2 AM, no ticket — escalate to incident team now." },
  "sim-6": { verdict: 1, severity: 0, nextStep: 0, why: "Approved scanner, scheduled window, approved ticket — safe." },
  "sim-7": { verdict: 0, severity: 2, nextStep: 2, why: "800 MB upload, rare country, user on leave — escalate and investigate." },
  "sim-8": { verdict: 1, severity: 0, nextStep: 0, why: "Normal monthly expiry reminders to the real portal — safe." },
  "sim-9": { verdict: 0, severity: 3, nextStep: 3, why: "Ransomware encrypting now — isolate the server immediately." },
  "sim-10": { verdict: 0, severity: 2, nextStep: 2, why: "Fake CEO domain, gift cards, secrecy — BEC attempt, escalate." },
};
