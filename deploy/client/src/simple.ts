// Beginner-friendly layer for every lesson: a plain-English summary, a
// real-life analogy, exact step-by-step lab instructions, and what the
// learner should see when the lab works. Keyed by topic id.

export interface SimpleGuide {
  simple: string;
  analogy: string;
  steps: string[];
  expect: string;
}

const g = (simple: string, analogy: string, steps: string[], expect: string): SimpleGuide => ({
  simple,
  analogy,
  steps,
  expect,
});

export const SIMPLE: Record<string, SimpleGuide> = {
  // Week 1 — Networking I
  w1t1: g(
    "Computers send data in steps, like floors in a building. Each floor (layer) has one job. OSI has 7 floors. TCP/IP has 4 floors. You only need to know: which floor does what, and where attacks happen.",
    "Think of sending a parcel. You write the letter (app), put it in a box (transport), write the address (IP), and the truck carries it (cable/Wi-Fi). Each step is one layer.",
    [
      "Take a paper or open Notes. Draw two columns: left side write 'OSI – 7 layers', right side write 'TCP/IP – 4 layers'.",
      "In the OSI column write top to bottom: Application, Presentation, Session, Transport, Network, Data Link, Physical. Say each name out loud once.",
      "In the TCP/IP column write: Application, Transport, Internet, Link. Draw a line from each TCP/IP layer to the OSI layers it covers.",
      "Now write 3 examples next to the correct layer: 'Phishing email → Application', 'IP address → Network', 'Port number → Transport'.",
      "Close the notes. Draw both columns again from memory. Check and fix mistakes in a different colour.",
    ],
    "You should have two neat columns. OSI = 7 layers, TCP/IP = 4 layers. You can point to where IP, ports, and email live without looking.",
  ),
  w1t2: g(
    "Every device needs an address, called an IP address, like a house address. Subnetting means cutting one big network into small groups. /24 is the most common size. It gives 254 usable addresses.",
    "A big apartment building is one network. Each floor is a subnet. /24 means one full floor with 254 flats you can use.",
    [
      "Take paper. Write: 192.168.10.0/24. This network has addresses from .0 to .255.",
      "Remember: .0 is the network name (not for a device), .255 is broadcast (message to everyone). Usable devices: .1 to .254 = 254 addresses.",
      "Now split it into 4 small groups (/26). Each group has 64 addresses. Write the 4 starting points: .0, .64, .128, .192.",
      "For the first group write: Network .0, usable .1–.62, broadcast .63. Do the same for the other 3 groups.",
      "Check one thing: is 172.20.5.4 private? Yes — 172.16 to 172.31 is private. Write 'private' next to it.",
    ],
    "Your paper shows 4 subnets, each with network, usable range, and broadcast. Example: .64 network, .65–.126 usable, .127 broadcast.",
  ),
  w1t3: g(
    "TCP is careful: it checks that every piece of data reached safely. UDP is fast: it sends and does not check. Before TCP sends data, both sides say hello in 3 steps. This is the 3-way handshake.",
    "TCP is like a phone call: 'Hello, can you hear me? Yes. OK, let us talk.' UDP is like shouting across the street: fast, but you do not know if they heard you.",
    [
      "Install Wireshark (free) if you do not have it. Open Wireshark and double-click your Wi-Fi or Ethernet to start capturing.",
      "Open any website in your browser, for example example.com. Wait 5 seconds.",
      "Go back to Wireshark. Click the red square (Stop) to stop the capture.",
      "In the filter box at the top, type: tcp.flags.syn == 1 and press Enter. You will see only the 'hello' packets.",
      "Click one packet. Look at the bottom part. Find 'Flags'. Write down the 3 steps you see: SYN, then SYN-ACK, then ACK.",
    ],
    "You should see SYN first, SYN-ACK second, ACK third, between your computer and the website. That is the handshake. No ACK after many SYNs can mean scanning.",
  ),
  w1t4: g(
    "An IP address finds the computer. A port number finds the app on that computer. Example: 443 = websites (HTTPS), 22 = SSH (remote login), 53 = DNS. Learn the main 10 ports by heart.",
    "IP address is the building address. Port number is the flat number inside. The parcel must reach the right flat, not just the building.",
    [
      "On paper, write these 8 ports with names: 22 SSH, 25 SMTP (email), 53 DNS, 80 HTTP, 443 HTTPS, 445 SMB (file share), 3389 RDP (remote desktop), 389 LDAP.",
      "Read the list out loud 3 times. Cover the names and test yourself. Cover the numbers and test again.",
      "On Windows press Win+R, type cmd, press Enter. Type: netstat -ano and press Enter. (On Linux type: ss -tulpn)",
      "Look at the list. Find 2–3 ports you know from your paper list. Write what app is probably using each one.",
    ],
    "You should see a list of connections with port numbers. You can name at least 8 ports without looking at the paper.",
  ),
  w1t5: g(
    "DNS is the phonebook of the internet. You type a name like google.com. DNS gives the IP address number. Attackers also hide stolen data inside DNS questions, so SOC analysts watch DNS closely.",
    "You know your friend's name, but not the phone number. You check the phonebook (DNS), get the number (IP), then you call.",
    [
      "On Windows press Win+R, type cmd, press Enter. Type: nslookup google.com and press Enter.",
      "Look at the answer. You will see one or more IP addresses. That is DNS giving the number for the name.",
      "Now type: nslookup -type=mx google.com and press Enter. MX means mail servers for that domain.",
      "Type: nslookup -type=txt google.com and press Enter. TXT is text info. Attackers sometimes hide data here.",
      "Write in your notes: A = address, MX = mail, TXT = text. One line each.",
    ],
    "Each command shows an answer section. A gives IP addresses, MX gives mail server names, TXT gives text lines. No error message means DNS worked.",
  ),
  w1t6: g(
    "DHCP automatically gives your device an IP address when you join Wi-Fi. ARP finds the hardware address (MAC) of a device on your local network. NAT lets all home devices share one public IP address.",
    "DHCP is the hotel reception giving you a room number. ARP is asking 'which room is Ravi in?' NAT is the hotel's one main phone number for all rooms.",
    [
      "On Windows press Win+R, type cmd, press Enter. Type: ipconfig and press Enter.",
      "Find 'IPv4 Address' (your address), 'Default Gateway' (your router), and note both numbers.",
      "Type: arp -a and press Enter. This shows IP addresses and MAC addresses your computer knows.",
      "Count how many devices you see. Try to guess which one is the router (usually .1 at the end).",
      "Write one line: 'My IP is ___, my gateway is ___, I saw ___ devices in ARP table.'",
    ],
    "ipconfig shows your IP and gateway. arp -a shows a small table of IP → MAC pairs. The gateway IP should be in that table.",
  ),
  w1t7: g(
    "HTTP is how browsers ask for web pages. HTTPS is the same, but locked with encryption (TLS), so nobody in the middle can read it. Status codes tell the result: 200 = OK, 404 = not found, 500 = server problem.",
    "HTTP is a postcard — anyone can read it. HTTPS is a sealed envelope — only the receiver can open it. The certificate is the ID card proving who sent it.",
    [
      "Open Chrome. Press F12 to open DevTools. Click the 'Network' tab at the top.",
      "Now open any website, for example example.com. Watch the list fill with requests.",
      "Click the first request (the page name). On the right, find 'Status Code'. It should say 200.",
      "Click a few other requests. Note one status code and what type it is (document, image, script).",
      "Now open a wrong page like example.com/xyz123. See the 404 status. Write: 200 OK, 404 not found.",
    ],
    "The Network tab shows every file the page loaded, each with a status code. The main page shows 200. The wrong page shows 404.",
  ),
  w1t8: g(
    "Wireshark records network traffic so you can see packets one by one. A filter shows only the packets you want, like only DNS. 'Follow TCP Stream' shows one full conversation in order.",
    "Wireshark is a CCTV camera for your network. Filters are like searching the recording for only one person or one time.",
    [
      "Open Wireshark. Double-click your Wi-Fi or Ethernet name to start capturing.",
      "Open 2–3 websites in your browser. Wait about 30 seconds. Then click the red square in Wireshark to stop.",
      "In the filter box type: dns and press Enter. Now you see only DNS packets (name lookups).",
      "Clear the filter. Type: http and press Enter. If you see nothing, that is normal — most sites use HTTPS now.",
      "Clear the filter. Right-click any TCP packet → Follow → TCP Stream. Read the conversation. Close that window.",
    ],
    "With dns filter you see only DNS questions and answers. Follow TCP Stream opens a window showing one conversation from start to end.",
  ),
  // Week 2 — Networking II
  w2t1: g(
    "A firewall is a guard: it allows or blocks traffic by rules. A proxy is a middleman for web traffic and logs every site visited. A VPN makes a private tunnel over the internet for remote workers.",
    "Firewall = security guard at the gate. Proxy = reception desk that notes every visitor. VPN = a private covered road from home to office.",
    [
      "Take paper. Make 3 columns: Firewall, Proxy, VPN.",
      "Under Firewall write: 'Blocks/allows by IP and port. Logs: who tried to connect where.'",
      "Under Proxy write: 'Logs every website URL and which user visited it.'",
      "Under VPN write: 'Logs who connected from home, from which IP, at what time.'",
      "Now imagine a user clicks a phishing link. Write under each column what that tool would record. Mark what it cannot see (example: firewall cannot see inside HTTPS).",
    ],
    "Your table clearly shows what each tool logs. Key point: proxy shows the URL and user; firewall shows IP/port only; VPN shows remote login details.",
  ),
  w2t2: g(
    "Wireshark statistics answer quick questions: Who talked the most? Which protocol is biggest? Were there errors? Filters help you find resets, errors, and strange traffic fast.",
    "Instead of reading every CCTV frame, statistics give you a summary: busiest person, busiest hour, any fights. Then you zoom in.",
    [
      "Open Wireshark and open your Week 1 capture, or make a new 1-minute capture while browsing.",
      "Click Statistics → Conversations. Look at the IPv4 tab. The top row is the computer that talked the most with you.",
      "Click Statistics → Protocol Hierarchy. See the percentage of TCP, UDP, DNS, TLS.",
      "In the filter box type: tcp.flags.reset == 1 and press Enter. These are reset (RST) packets. Count them.",
      "Write 3 answers: top talker IP, biggest protocol, number of resets.",
    ],
    "Conversations shows ranked talkers with byte counts. Protocol Hierarchy shows percentages. The reset filter shows only RST packets, or an empty list if there were none.",
  ),
  w2t3: g(
    "A port scan is an attacker knocking on many doors to see which are open. In logs it looks like one computer trying many ports quickly, and getting many 'closed' replies.",
    "A thief walks down a street trying every door handle. Most are locked. The 2–3 open doors are where he will enter.",
    [
      "If you have a Linux VM, open terminal and type: nmap -sS 127.0.0.1 — this scans your own machine only. Never scan systems you do not own.",
      "Read the output: each line shows PORT, STATE (open/closed), SERVICE. Note which ports are open.",
      "If you have no VM: open Wireshark, capture while you run any scan tool on your own PC, or search your notes for SYN/RST patterns from Week 1.",
      "In Wireshark filter: tcp.flags.syn == 1 — many SYNs to different ports from one source = scan pattern.",
      "Write: 'Scan sign = 1 source, many ports, short time, many RST replies.'",
    ],
    "nmap output lists open ports on your own machine. In Wireshark you can see many SYN packets going to different port numbers.",
  ),
  w2t4: g(
    "Four common attacks: MITM (attacker sits in the middle and reads traffic), DNS spoofing (fake answers send you to a fake site), DDoS (flood of traffic to crash a service), and C2 beaconing (infected PC quietly calling the attacker again and again).",
    "MITM = someone secretly listening between two friends. DDoS = 10,000 people blocking a shop door. Beaconing = a thief's phone ringing his boss every 60 seconds.",
    [
      "Take paper. Draw 3 boxes: Victim PC → Attacker → Router. Label it 'ARP spoofing MITM'. Write: 'Victim thinks attacker is the router.'",
      "Below, draw: Infected PC → Internet → Attacker server, with arrows every 60 seconds. Label: 'C2 beaconing — small, regular, same destination.'",
      "Write what the SOC sees for each: MITM = gateway MAC changed. Beaconing = same external IP, fixed time gap, small bytes.",
      "Add DDoS: 'Huge traffic volume, service slow or down.' And DNS spoofing: 'Name resolves to wrong IP.'",
    ],
    "Your page has 2 simple diagrams and one 'what SOC sees' line for each of the 4 attacks. You can explain each in one sentence.",
  ),
  w2t5: g(
    "Network logs are records of connections. Firewall logs show source, destination, port, allow/deny. Proxy logs add the website URL and user. NetFlow is a short summary: who talked to whom, when, and how much data.",
    "Firewall log = gate register (who came, who was stopped). Proxy log = visitor book with purpose. NetFlow = phone bill summary (number, time, duration — not the talk).",
    [
      "Take paper. Write 5 questions firewall logs CAN answer. Example: 'Which IP tried port 445?' 'Was it allowed or denied?'",
      "Write 5 questions they CANNOT answer. Example: 'What file was downloaded inside HTTPS?' 'Which user clicked?'",
      "Next to each 'cannot', write which log would help: proxy for URL/user, endpoint/EDR for file, DNS for domain.",
      "Read your list once. This 'which log answers what' skill is used in every SOC interview.",
    ],
    "You have 5 can-answer and 5 cannot-answer questions, each gap matched to the right extra log source.",
  ),
  w2t6: g(
    "Subnetting speed trick: block size = 256 minus the mask number. For /26, mask is 192, block is 64. Subnets start at 0, 64, 128, 192. Usable hosts = block size minus 2.",
    "Cutting a cake: /25 = 2 big pieces, /26 = 4 pieces, /27 = 8 pieces. Smaller pieces, fewer slices (hosts) in each.",
    [
      "Write this table from memory: /24=254 hosts, /25=126, /26=62, /27=30, /28=14, /30=2. Read it 3 times.",
      "Practice question 1: 192.168.1.70/26 — block 64, so subnets start .0, .64, .128. .70 is in .64 subnet. Usable .65–.126.",
      "Set a phone timer for 5 minutes. Answer 10 random questions like: 'Network and broadcast for 10.0.0.130/27?'",
      "Check answers slowly. Note which prefix size you got wrong. Do 10 more of only that size.",
      "Write your score and time in History notes. Repeat daily this week.",
    ],
    "You can answer /24–/30 questions in under 30 seconds each. Score improves each day — that is the goal, not perfection on day 1.",
  ),
  w2t7: g(
    "Revision week: explain everything out loud without notes. If you can teach it simply, you know it. Topics where you stop or get confused go back into tomorrow's study list.",
    "Like teaching a friend before an exam. Where you get stuck is exactly what you must revise.",
    [
      "Open your phone voice recorder. Set a timer for 10 minutes.",
      "Explain out loud, in order: OSI layers, IP/subnet, TCP handshake, 8 ports, DNS, DHCP/ARP/NAT, HTTP vs HTTPS, Wireshark filters.",
      "Stop the recording. Listen to it fully once. Note every place you paused, guessed, or said 'um' for long.",
      "Write those weak topics in History → Revision notes. Pick the weakest one for tomorrow's Learn block.",
    ],
    "You have a 10-minute recording and a short weak-topic list. That list is your personal revision plan.",
  ),
  // Week 3 — Linux
  w3t1: g(
    "Linux command line: you type commands to move around and work with files. ls shows files, cd changes folder, pwd shows where you are, cat shows file content. The pipe | sends output of one command into the next.",
    "It is like giving orders to a helper: 'show me this room' (ls), 'go to that room' (cd), 'read this paper' (cat). Pipe means 'take that result and do this next'.",
    [
      "Open Linux terminal (VM, WSL, or TryHackMe machine). Type: pwd and press Enter. It shows your current folder.",
      "Type: ls -la and press Enter. You see all files, including hidden ones, with details.",
      "Type: mkdir soc-practice then: cd soc-practice then: touch notes.txt — you made a folder, entered it, made a file.",
      "Type: echo hello soc > notes.txt then: cat notes.txt — you wrote text into the file and read it back.",
      "Type: ls /var/log | head — pipe sends the list to head, which shows only first 10 lines.",
    ],
    "pwd shows a path like /home/yourname. cat notes.txt prints 'hello soc'. The pipe command shows only 10 lines, not the full list.",
  ),
  w3t2: g(
    "Every Linux file has permissions: who can read (r), write (w), execute/run (x). There are 3 groups: owner, group, others. chmod changes permissions. sudo lets a normal user run one command as admin (root).",
    "Like keys to a room: owner has full key, team has a copy, visitors can only look through the window. sudo is borrowing the master key for one job.",
    [
      "Open terminal. Type: touch test.txt then: ls -l test.txt — look at the left side, like -rw-r--r--. That is permissions.",
      "Type: chmod 600 test.txt then: ls -l test.txt — now only owner can read/write: -rw-------.",
      "Type: chmod 755 test.txt then: ls -l test.txt — now -rwxr-xr-x. Owner full, others read+run.",
      "Type: id — see your user and groups. Type: sudo whoami — it prints 'root'. You borrowed admin power for one command.",
      "Write in notes: 7=rwx, 6=rw, 5=rx, 4=r, 0=none. Example 755 = owner 7, group 5, others 5.",
    ],
    "ls -l output changes after each chmod. sudo whoami prints root. You can read -rwxr-xr-x as owner/group/others permissions.",
  ),
  w3t3: g(
    "A process is a running program. Each process has an ID number (PID) and a parent that started it. Attackers run bad processes, so analysts check: what is running, from where, and who started it?",
    "Like workers in an office: each has an ID badge (PID) and a manager (parent). A stranger with no manager, working from the parking lot (/tmp), is suspicious.",
    [
      "Open terminal. Type: ps aux | head -20 — see running processes with user, PID, and command.",
      "Type: top — see live CPU/memory use. Press q to quit.",
      "Pick one PID from ps output. Type: ls -l /proc/PID/exe (replace PID with the number). It shows the real program file path.",
      "Type: systemctl status ssh (or cron) — see if the service is active/running.",
      "Type: crontab -l — see scheduled jobs for your user. 'No crontab' message is also a valid answer.",
    ],
    "ps shows a table of processes. /proc/PID/exe points to the program file. top updates live and q exits it.",
  ),
  w3t4: g(
    "Linux writes login records in log files. /var/log/auth.log (Ubuntu/Debian) records logins, failed passwords, and sudo use. journalctl is the tool to read system logs with filters.",
    "Like a security register at the gate: who entered, who failed, who used the master key (sudo), and at what time.",
    [
      "Open terminal. Type: ls -l /var/log/auth.log — confirm the file exists. (On some systems it is /var/log/secure.)",
      "Type: sudo tail -20 /var/log/auth.log — see the last 20 login-related lines.",
      "Now fail a login on purpose: type: ssh wronguser@localhost — type a wrong password once, then Ctrl+C.",
      "Type again: sudo tail -5 /var/log/auth.log — find the new 'Failed password' line with time and user.",
      "Type: journalctl --since today | tail -20 — see today's system log tail.",
    ],
    "After the failed login, a new line appears with 'Failed password for wronguser' and the time. That is exactly what a SOC analyst hunts for.",
  ),
  w3t5: g(
    "grep searches text. awk picks columns. sort and uniq count repeats. Together they turn a huge log file into a small answer, like 'which IP failed login most times?'",
    "grep is a highlighter that marks only matching lines. awk is scissors cutting one column. sort+uniq is counting how many times each name appears.",
    [
      "Open terminal. Type: grep -c Failed /var/log/auth.log — counts failed-login lines. (Use sudo if permission denied.)",
      "Type: grep Failed /var/log/auth.log | head — see the actual failed lines.",
      "Type: wc -l /var/log/auth.log — total lines in the file.",
      "Type: grep Failed /var/log/auth.log | awk '{print $1, $2, $3}' | head — awk prints only date/time columns.",
      "Write the pattern in notes: grep (find) → awk (pick column) → sort → uniq -c (count) → sort -nr (biggest first).",
    ],
    "grep -c prints one number. The awk command prints short lines with only the columns you asked for, not full log lines.",
  ),
  w3t6: g(
    "SSH is remote login to Linux. Password login can be guessed by attackers (brute force). Key login is safer: your computer holds a private key, the server holds the public key. No password to guess.",
    "Password is a code anyone can keep guessing. SSH key is a physical key only you have — the lock (public key) is on the server, the key never leaves your pocket.",
    [
      "Open terminal. Type: ssh-keygen -t ed25519 — press Enter for default file, set a passphrase or press Enter twice for practice.",
      "Type: ls -la ~/.ssh — see id_ed25519 (private, never share) and id_ed25519.pub (public, safe to share).",
      "Type: cat ~/.ssh/id_ed25519.pub — this one line is what goes on the server.",
      "Type: grep -i password /etc/ssh/sshd_config — see password-login settings. Do not change anything yet.",
      "Write in notes: 'Private key = secret, stays with me. Public key = goes on server.'",
    ],
    "~/.ssh folder has two key files. The .pub file content is one long line starting with ssh-ed25519.",
  ),
  w3t7: g(
    "Bash scripting means saving commands in a file so they run together. Variables store values, loops repeat work. SOC use: small scripts that read logs and print only important lines.",
    "Like a recipe card: instead of telling the helper 10 steps every day, you write the recipe once and say 'follow this'.",
    [
      "Open terminal. Type: name=soc then: echo $name — variable stores 'soc', echo prints it.",
      "Type: for i in 1 2 3; do echo \"Line $i\"; done — loop prints 3 lines.",
      "Create a script: type: nano check.sh — write 3 lines: #!/bin/bash / echo \"Failed logins:\" / grep -c Failed /var/log/auth.log — save with Ctrl+O, Enter, Ctrl+X.",
      "Type: chmod +x check.sh then: ./check.sh — your script runs and prints the count.",
    ],
    "echo $name prints soc. The loop prints Line 1, 2, 3. ./check.sh prints 'Failed logins:' and a number.",
  ),
  // Week 4 — Windows, Event Logs & AD
  w4t1: g(
    "In Windows, every running program (process) was started by another program (its parent). Normal: Explorer starts Chrome. Suspicious: Word starts PowerShell. The registry is Windows settings storage; attackers hide auto-start entries there.",
    "Family tree: parent → child. If a document (Word) suddenly becomes parent of a command tool (PowerShell), something is wrong — like a child driving a truck.",
    [
      "Press Ctrl+Shift+Esc to open Task Manager. Click 'Details' tab. See process names and PID numbers.",
      "Open Notepad. Find notepad.exe in the list. Note its PID. Close Notepad and see it disappear.",
      "Press Win+R, type regedit, press Enter. Go to: HKEY_CURRENT_USER → Software → Microsoft → Windows → CurrentVersion → Run.",
      "Look only — do not change anything. Programs listed here start automatically when you log in. Attackers abuse this.",
      "Close Registry Editor. Write: 'Normal parent: explorer.exe. Suspicious parent: WINWORD.EXE → powershell.exe.'",
    ],
    "Task Manager shows processes appearing/disappearing. The Run key shows auto-start programs (may be empty on a clean PC — that is fine).",
  ),
  w4t2: g(
    "Windows writes a diary called Event Log. Each event type has a number (Event ID). Most important: 4624 = login success, 4625 = login failed, 4688 = new program started, 4720 = new user created.",
    "Like CCTV with labels: instead of watching all video, you search 'show me only failed logins (4625)'. The number is the label.",
    [
      "Press Win+R, type eventvwr.msc, press Enter. This opens Event Viewer.",
      "On the left click: Windows Logs → Security. Wait for the list to load.",
      "On the right click 'Filter Current Log'. In the Event IDs box type: 4624 and click OK. You see successful logins.",
      "Change the filter to 4625. If empty, that means no failed logins recently — good. Try 4688 to see program starts (may need auditing on).",
      "Click one 4624 event. Read: account name, logon type, source IP if present. Write the 4 IDs with meanings in notes.",
    ],
    "Filtered list shows only the Event ID you typed. Clicking an event shows who, when, and how they logged in.",
  ),
  w4t3: g(
    "Logon type tells HOW someone logged in. Type 2 = sitting at the keyboard. Type 3 = over the network (file share). Type 10 = Remote Desktop (RDP). Same user, different type = very different risk.",
    "Entering a house: Type 2 = you used your key at the front door. Type 3 = someone passed a note through the window. Type 10 = someone controlled your house by remote.",
    [
      "Open Event Viewer (Win+R → eventvwr.msc) → Windows Logs → Security → Filter: 4624.",
      "Click a recent 4624 event. In the details find 'Logon Type'. Note the number.",
      "If you see Type 2, that was local keyboard login. Type 7 is unlock. Type 11 is cached login.",
      "Write the table: 2=keyboard, 3=network, 10=RDP remote, 7=unlock. Say each with its meaning out loud.",
      "Think: server login Type 10 at 3 AM from another country — write why that is suspicious in one line.",
    ],
    "You found the Logon Type field inside a real 4624 event and can explain 2, 3, and 10 in simple words.",
  ),
  w4t4: g(
    "Windows default logs miss many details. Sysmon is a free Microsoft tool that logs much more: every program start with full command, network connections, file creation. SOC teams love Sysmon data.",
    "Windows log is a basic diary: 'someone came'. Sysmon is a detailed diary: 'Ravi came at 9:02, wore a red shirt, opened drawer 3, called this number'.",
    [
      "Read only today — do not install on your main PC without a VM. Search memory: Sysmon Event 1 = process created, 3 = network connection, 11 = file created, 22 = DNS query.",
      "Write those 4 Sysmon IDs with meanings on paper. Say them out loud twice.",
      "If you have a Windows VM: download Sysmon from Microsoft Sysinternals, run: sysmon64.exe -accepteula -i in admin PowerShell.",
      "In the VM open Event Viewer → Applications and Services Logs → Microsoft → Windows → Sysmon → Operational. Open Notepad and find Event ID 1 for it.",
      "Click that event: see Image (program path), CommandLine, ParentImage. Those 3 fields answer most triage questions.",
    ],
    "In a VM, Sysmon Operational log fills with events. Event 1 for Notepad shows its path, command line, and parent (explorer.exe).",
  ),
  w4t5: g(
    "Active Directory (AD) is the central list of all users and computers in a company. The Domain Controller (DC) is the server holding this list. Groups like Domain Admins have full power — attackers target them.",
    "AD is the company staff register plus key cabinet. DC is the office holding it. Domain Admins hold the master key to every room.",
    [
      "On paper draw: Company → Domain → OUs (folders: Users, Computers, Servers) → inside Users write 2 names, one in 'Domain Admins' group.",
      "Write next to Domain Admins: 'Full power. Very few people. Watch closely.'",
      "Write what GPO means: 'Group Policy = rules pushed to all PCs, like password length and screen lock.'",
      "List 3 things to alert on: new Domain Admin added, new user created (4720), GPO changed.",
      "Explain out loud in 30 seconds: what AD is, what DC does, why Domain Admins matter.",
    ],
    "Your diagram shows domain, OUs, users, and the powerful group. You can explain AD without technical words.",
  ),
  w4t6: g(
    "Kerberos is how Windows proves who you are in a domain, using tickets instead of sending your password everywhere. You get a ticket once, then show tickets to each service. Attackers steal or fake these tickets.",
    "Like a cinema wristband: show ID once at entry, get a wristband, then just show the wristband for popcorn, seat, exit. Stealing the wristband = acting as you.",
    [
      "On paper write the flow in 4 steps: 1) Login → DC checks password. 2) DC gives TGT (main ticket). 3) Ask DC for service ticket. 4) Show ticket to file server.",
      "Write: 'NTLM = older method, uses password hash. Still used, attackers abuse it (pass-the-hash).'",
      "Write attack names with one-line meaning: Kerberoasting = steal service ticket, crack password offline. Pass-the-hash = use stolen hash, no password needed.",
      "Note the logs: 4768 = TGT requested, 4769 = service ticket requested. Many 4769 quickly = possible Kerberoasting.",
    ],
    "Your 4-step flow fits on half a page. You can say what TGT and service ticket mean in simple words.",
  ),
  w4t7: g(
    "PowerShell is Windows command tool for admins — and attackers. Defenders use it to search logs fast. Danger sign: long scrambled text after -EncodedCommand, because attackers hide their real command.",
    "A powerful multi-tool: good in a mechanic's hands, dangerous in a thief's. Scrambled text is like a letter written in secret code — ask why it is hidden.",
    [
      "Press Win+R, type powershell, press Enter. Type: Get-Process | Select-Object -First 5 — see 5 running programs.",
      "Type: Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624} -MaxEvents 3 — see last 3 successful logins. (Run PowerShell as admin if it errors.)",
      "Type: Get-Service | Where-Object Status -eq 'Running' | Select-Object -First 5 — see running services.",
      "Write danger signs: -EncodedCommand, -WindowStyle Hidden, download from internet (Invoke-WebRequest / IEX).",
    ],
    "Each command prints a small table. Get-WinEvent shows login events with time and message — same data as Event Viewer, faster.",
  ),
  // Week 5 — Security fundamentals
  w5t1: g(
    "CIA triad = 3 goals of security. Confidentiality: only right people see data. Integrity: data is not changed secretly. Availability: systems work when needed. Controls protect these: preventive stops, detective finds, corrective fixes.",
    "A bank locker: only you open it (confidentiality), money inside is untouched (integrity), bank is open when you need it (availability).",
    [
      "Take paper, 3 columns: Confidentiality, Integrity, Availability.",
      "Write one attack example in each: data leak, changed bank balance, ransomware locking files (availability).",
      "Below write controls: Preventive = MFA, firewall. Detective = SIEM alert, CCTV. Corrective = restore backup, reset password.",
      "Pick one real thing (your email) and write how each CIA goal applies to it.",
    ],
    "Your table has attack + control examples for all 3 goals. You can explain CIA with the bank example in an interview.",
  ),
  w5t2: g(
    "IAM means managing who can access what. Authentication = proving who you are (password, MFA). Authorization = what you are allowed to do after login. Least privilege = give only the access needed for the job, nothing extra.",
    "Hotel: reception checks your ID (authentication), then your key card opens only your room, not all rooms (authorization + least privilege).",
    [
      "Write two columns: Authentication (who are you?) and Authorization (what can you do?). Give 2 examples each.",
      "List MFA types: password + phone code, authenticator app, fingerprint. Note: app/fingerprint is stronger than SMS.",
      "Write the attack: 'MFA fatigue = attacker sends many approve requests until user taps Approve by mistake.'",
      "Write your rule: 'Never approve an MFA request you did not start. Report it.'",
    ],
    "You can clearly separate authentication vs authorization with the hotel example, and explain MFA fatigue in one line.",
  ),
  w5t3: g(
    "Malware is bad software. Ransomware locks files for money. RAT gives attacker remote control. Stealer copies passwords. Loader brings more malware. Focus on behaviour: what it does, not only its name.",
    "Different thieves: ransomware = kidnapper demanding money, stealer = pickpocket, RAT = thief living secretly in your house, loader = delivery boy bringing more thieves.",
    [
      "Make a table: Type | What it does | One sign SOC sees. Fill 4 rows: ransomware, RAT, stealer, loader.",
      "Example sign for ransomware: many files renamed/encrypted quickly, ransom note file appears.",
      "Stealer sign: browser password files accessed, then data sent out. RAT sign: regular beaconing to attacker server.",
      "Read the table aloud once. Behaviour words (encrypts, steals, beacons) matter more than malware names.",
    ],
    "Your 4-row table links each malware type to behaviour and a detectable sign.",
  ),
  w5t4: g(
    "Phishing is a fake message tricking you to click, open, or type your password. Signs: urgent words, sender address slightly wrong, link goes to lookalike site, unexpected attachment.",
    "A stranger wearing a bank uniform, asking for your PIN 'urgently'. Uniform looks real, but check the ID card (sender domain) carefully.",
    [
      "Open your email spam/junk folder. Pick one suspicious email. Do NOT click any link or attachment.",
      "Check sender address letter by letter. Is the domain exactly right? Example: paypa1.com vs paypal.com.",
      "Hover (or long-press carefully without opening) the link to see real destination if your mail app shows it. Compare with the text shown.",
      "Write 4 checks: sender domain, urgency language, link destination, attachment type. Mark pass/fail for this email.",
      "Delete the email after the exercise.",
    ],
    "You found at least one red flag in a real spam email, or confirmed why it looked suspicious, without clicking anything.",
  ),
  w5t5: g(
    "Hashing makes a fingerprint of data: same input always gives same fingerprint, and you cannot reverse it. Encryption locks data with a key and can be unlocked. Passwords are stored as hashes. Messages use encryption.",
    "Hash = fingerprint: identifies you, cannot rebuild you from it. Encryption = locked box: with the key, you open and get the original letter back.",
    [
      "Open PowerShell. Type: Get-FileHash C:\\Windows\\notepad.exe — see the SHA-256 hash (long hex text).",
      "Create a text file with 'hello'. Hash it: Get-FileHash .\\hello.txt (adjust path). Note the hash.",
      "Change one letter in the file to 'hellp'. Hash again. See: completely different hash. Small change = new fingerprint.",
      "Write: 'Hash = one-way fingerprint (passwords, file checks). Encryption = two-way lock (HTTPS, disk).'",
    ],
    "Two hashes of slightly different files look totally different. Same file always gives the same hash — that is how SOC identifies malware files.",
  ),
  w5t6: g(
    "A certificate is a website's ID card. It says: this site is really bank.com, signed by a trusted authority (CA). Your browser checks the ID before trusting the site. Expired or self-signed certificates are warning signs.",
    "Like a passport: government (CA) stamps it, photo and name must match the person (domain). A handwritten ID card (self-signed) proves nothing.",
    [
      "Open any HTTPS site in Chrome. Click the lock/tune icon left of the address bar → 'Connection is secure' → 'Certificate is valid'.",
      "Read: Issued to (domain name), Issued by (CA name), Valid from/to dates.",
      "Close it. Write the 3 checks browser does: correct domain, trusted CA, not expired.",
      "Write red flags: expired certificate, name mismatch, self-signed on a public site, user clicked through warning.",
    ],
    "You saw a real certificate with domain, issuer, and expiry dates, and can name the 3 browser checks.",
  ),
  w5t7: g(
    "Vulnerability = a weakness (unpatched software). Threat = who/what may attack it. Risk = how bad it would be. CVSS scores vulnerability severity from 0 to 10. 9–10 means fix urgently.",
    "Weak lock on your door = vulnerability. Thief in the area = threat. Gold inside + weak lock + thief nearby = high risk. CVSS is the danger score.",
    [
      "Write definitions in your own words: vulnerability, threat, risk. One line each, no copying.",
      "Write CVSS bands: 0 none, 0.1–3.9 low, 4–6.9 medium, 7–8.9 high, 9–10 critical.",
      "Example: unpatched internet-facing server, CVSS 9.8, exploit public. Write your action: patch first, watch logs for exploitation.",
      "Contrast: same bug on an isolated test PC with no data = lower real risk. Write why context matters.",
    ],
    "You can explain vulnerability vs threat vs risk with the door example and read a CVSS score correctly.",
  ),
  // Week 6 — SOC operations & MITRE
  w6t1: g(
    "TryHackMe SOC Level 1 is a hands-on practice path in the browser. You learn by doing small tasks in safe virtual machines. Do a little every day in your lab block; do not rush to finish.",
    "Like a driving practice ground: safe place to make mistakes before driving on real roads (real SOC alerts).",
    [
      "Open tryhackme.com and log in (free account is fine). Open the SOC Level 1 path from the Course resources link.",
      "Start the first room. Read slowly. When it asks to start a machine, click Start Machine and wait 1–2 minutes.",
      "Answer questions one by one. If stuck, re-read the task text — the answer is usually in the room text or machine.",
      "Stop after 60–90 minutes. Write 3 lines in History notes: what you did, one command learned, one doubt.",
      "Terminate the machine when done so it does not keep running.",
    ],
    "You completed at least the first tasks of the path and wrote 3 note lines. Machine shows as terminated when you finish.",
  ),
  w6t2: g(
    "MITRE ATT&CK is a big map of attacker methods. Tactics are the attacker's goals (why), like 'get in', 'stay hidden', 'steal data'. Techniques are how they do it. Analysts name the tactic/technique in tickets.",
    "Like a cricket playbook: tactic = match goal (score runs), technique = the shot used (cover drive). Same goal, many shots.",
    [
      "Open attack.mitre.org in browser. Look at the matrix columns: Reconnaissance → ... → Impact. These columns are tactics (goals).",
      "Click 'Initial Access'. Read 3 technique names, example Phishing. That is 'how they get in'.",
      "Click 'Persistence'. Note 2 techniques. This goal means 'stay in the system after reboot'.",
      "On paper write the tactic order in short form and one technique example under 4 tactics.",
      "Practice: phishing email = Initial Access. New admin user = Persistence. Say both out loud.",
    ],
    "You can point to tactics as columns and techniques inside them, and map phishing to Initial Access without looking.",
  ),
  w6t3: g(
    "Cyber Kill Chain shows attack steps in order: recon, weaponize, deliver, exploit, install, command & control, actions. Stopping the attack at an early step prevents all later damage.",
    "Like stopping a thief at the gate instead of after he empties the house. Earlier stop = less damage.",
    [
      "Write the 7 steps in order on paper, numbered. Say them once.",
      "Next to each step write one defence: recon→limit public info, deliver→email filter, exploit→patching, install→EDR, C2→firewall/proxy block, actions→backups.",
      "Mark the earliest step your SOC can realistically detect: usually delivery (phishing) or exploitation.",
      "Write one line: 'Break the chain early = attacker must start again, damage stays small.'",
    ],
    "Your page lists 7 steps with a defence for each. You can explain why early detection matters.",
  ),
  w6t4: g(
    "Triage means checking an alert step by step: Is it real? How big is it? How serious? Then close it with evidence or escalate to L2. Never close an alert just because it 'looks normal' — check and write proof.",
    "Like a doctor in emergency: check patient, find how serious, treat or send to specialist, write the report. Same flow for alerts.",
    [
      "Take any practice alert (LetsDefend/TryHackMe or invent from notes): 'Many failed logins for user Ravi'.",
      "Step 1 Validate: check source IP, time, count. Is the IP internal or external? Write findings.",
      "Step 2 Scope: did any login succeed after failures? Any other users targeted? Search and write yes/no with evidence.",
      "Step 3 Severity: external + success = high. Internal + no success = low. Write your rating and reason.",
      "Step 4 Decide: close as false positive/benign with proof, or escalate with all evidence attached.",
    ],
    "You have a written triage with validate, scope, severity, decision — each with evidence, not just opinion.",
  ),
  w6t5: g(
    "True positive = alert is real bad activity. False positive = alert fired but activity was normal (example: admin doing planned work). Good analysts prove which one it is; tuning reduces repeated false alerts.",
    "Fire alarm: real fire = true positive. Steam from cooking triggering alarm = false positive. You still check every time before saying 'false'.",
    [
      "Write 3 examples of false positives: vulnerability scanner scanning, admin installing software, user travelling and logging in from new city.",
      "For each, write how you would prove it is benign: check change ticket, scanner IP list, confirm travel with user/manager.",
      "Write 2 true positive examples and the evidence that proves them.",
      "Write the rule: 'False positive is a conclusion after checking, not a guess to close fast.'",
    ],
    "Your examples each include the proof you would collect. You can explain true vs false positive with the fire alarm example.",
  ),
  w6t6: g(
    "Escalation means passing a serious case to L2 with complete information so they can act immediately. SLA is the time limit to respond. A good ticket answers: who, what, when, evidence, what you already did.",
    "Like passing a patient to a senior doctor with the full report — not just saying 'patient is sick, please see'.",
    [
      "Write a sample escalation ticket on paper with 6 headings: Alert, User/Host, Time, Evidence, Impact, Action taken.",
      "Fill it with a made-up but realistic case: brute force + one success, external IP, user Ravi, 02:14 AM.",
      "Add: 'Requested action: disable account + isolate host, need L2 approval.' Clear ask = faster help.",
      "Write SLA meaning in one line and why timestamps must include timezone.",
    ],
    "Your sample ticket can be understood by someone with zero context in under 1 minute. That is the quality bar.",
  ),
  w6t7: g(
    "An incident note is a short clear record: who, what, when, evidence, action, result. Five tight lines beat one long confusing paragraph. Write facts, not feelings or guesses.",
    "Like a news headline plus 4 lines: reader understands the full story quickly, and can verify every fact.",
    [
      "Use this template and fill it: 'At [time], [user/host] showed [activity]. Evidence: [log/alert]. Impact: [none/suspected]. Action: [done]. Next: [owner/step].'",
      "Write one note for a phishing click and one for failed-login spike. Keep each under 6 lines.",
      "Remove vague words: replace 'suspicious activity seen' with exact facts like '12 failed logins, then success, source IP x.x.x.x'.",
      "Save the template in History → Revision notes for daily use.",
    ],
    "Both notes answer who/what/when/evidence/action. Template is saved in your revision notes.",
  ),
  // Week 7 — Splunk & SPL
  w7t1: g(
    "Splunk collects logs from many systems into one searchable place. Index = storage bucket. Sourcetype = log format type. Fields = labelled pieces like user, src_ip. Time range decides how much history you search.",
    "Like a big library: indexes are sections, sourcetype is book type, fields are index cards (author, date), time range is which years to search.",
    [
      "Open Splunk (free trial/lab from TryHackMe or Splunk free training). Go to Search & Reporting app.",
      "Set time range to 'Last 24 hours'. Type: index=* | head 10 — see 10 sample events if data exists. In a lab, use the index name the lab gives.",
      "Click one event. Expand it. Find fields like _time, host, source, sourcetype on the left panel.",
      "Type a search with a field filter, example: index=main user=admin | head 10 (adjust to your lab data).",
      "Write: index=where stored, sourcetype=format, field=labelled value, _time=event time.",
    ],
    "Search returns events with fields on the left. Changing time range changes result count. You can name index/sourcetype/field simply.",
  ),
  w7t2: g(
    "SPL is Splunk's search language. You start with search terms, then pipe | to commands: stats counts/groups, table shows columns, sort orders, dedup removes repeats, where filters after calculation.",
    "Like giving instructions step by step: 'find failed logins | count per user | sort biggest first | show top 10'. Each pipe is next step.",
    [
      "In Splunk search (lab data), type: index=* | stats count by sourcetype — see count per log type.",
      "Add sorting: index=* | stats count by sourcetype | sort -count — biggest first.",
      "Try table: index=* | table _time host sourcetype | head 10 — clean columns only.",
      "Try dedup idea: index=* | dedup host | table host — one row per host.",
      "Write each command with one-line meaning in notes. These 5 commands cover most daily SOC searches.",
    ],
    "stats output shows grouped counts. sort -count puts the largest on top. table shows only chosen columns.",
  ),
  w7t3: g(
    "Each log source answers different questions. Windows logs: who logged in, what ran. Firewall: network connections allowed/denied. Proxy: websites visited. DNS: names looked up. EDR: deep endpoint behaviour. Combine sources for full story.",
    "Like witnesses: each saw one part. Gate guard saw entry, CCTV saw movement, reception saw purpose. Together = full truth.",
    [
      "Make a table: Source | Answers which question | Example field. Rows: Windows, Firewall, Proxy, DNS, EDR, Email gateway.",
      "Example: Proxy | Which sites did user visit? | url, user, bytes_out.",
      "Scenario: user clicked phishing link. Write which 3 sources you check first and what each proves.",
      "Keep this table in revision notes — interviewers ask 'which logs will you check?' very often.",
    ],
    "Your table maps 6 sources to questions. For phishing you picked email + proxy/DNS + endpoint with reasons.",
  ),
  w7t4: g(
    "A dashboard is a screen of charts you watch on shift: alerts by severity, failed logins trend, top talkers. Build panels that answer a question in 5 seconds, not decoration.",
    "Like a car dashboard: speed, fuel, warning lights. Only what the driver must see quickly — nothing extra.",
    [
      "In Splunk, run: index=* | timechart count by sourcetype (lab data). See trend lines over time.",
      "Click 'Save As' → Dashboard Panel. Name it clearly, example: 'Events by sourcetype — last 24h'.",
      "Add a second panel: stats count by host | sort -count | head 10 as a bar chart.",
      "Open the dashboard. Check: can you understand both panels in 5 seconds each? Rename anything unclear.",
    ],
    "Dashboard shows 2 working panels with clear titles. Data refreshes when you reload the dashboard.",
  ),
  w7t5: g(
    "Detection rules watch logs and create alerts when a pattern matches. Threshold rule: 'more than 10 failed logins in 5 minutes'. Correlation: 'failed logins then success from same IP'. Too many noisy rules cause alert fatigue — analysts stop trusting alerts.",
    "Like a smoke alarm: set too sensitive, it rings for cooking daily and people ignore it. Set right, it rings only for real fire.",
    [
      "Write one threshold rule in plain English: condition, time window, severity, what analyst should check first.",
      "Write one correlation rule: Event A then Event B within time, same user/IP.",
      "List 3 tuning ideas: whitelist scanner IPs, raise threshold, require success after failures.",
      "Write the balance line: 'Catch real attacks, keep false alerts low enough that analysts trust every alert.'",
    ],
    "You have 2 written rules with tuning ideas. You can explain threshold vs correlation simply.",
  ),
  w7t6: g(
    "Brute-force investigation: many failed logins (4625), find source IP and target users, check if any login finally succeeded (4624), then decide: blocked attack, or possible compromise needing escalation.",
    "Someone tried 200 keys on your door. Key question: did any key finally open it? That one answer changes everything.",
    [
      "In Splunk lab data search failed logins, example: index=* EventCode=4625 | stats count by src_ip, user | sort -count (adjust field names to your lab).",
      "Note top source IP, target users, total count, and time window.",
      "Now search success from same IP/user: EventCode=4624 with same src_ip after the failures.",
      "Write verdict: 'No success = attack failed, block IP, monitor.' or 'Success found = possible compromise, escalate, reset password, isolate.'",
      "Save your searches in notes with field names used.",
    ],
    "You produced top attacker IP/user counts and a clear success-or-not answer with a verdict line.",
  ),
  w7t7: g(
    "Splunk offers free training courses. 'Intro to Splunk' and 'Using Fields' build the base you need for SOC interviews and daily searches. Finish them slowly with practice, not just video watching.",
    "Like free driving lessons from the car company itself — learn the controls properly before the road test (interview).",
    [
      "Open Splunk free courses link from Course resources. Log in / create free account.",
      "Start 'Intro to Splunk'. Watch one section, then pause and repeat the search in your lab.",
      "Write 3 new things learned today in revision notes, in your own simple words.",
      "Note where you stopped (course + module) so tomorrow you continue from same place.",
    ],
    "You completed at least one module section and wrote 3 takeaways. Progress is saved in your Splunk account.",
  ),
  // Week 8 — Sentinel, KQL & phishing
  w8t1: g(
    "Microsoft Sentinel is Microsoft's SIEM, running in Azure. Workspace stores the log tables. Analytics rules create alerts/incidents. Incident = grouped alerts about one case that analyst investigates.",
    "Same library idea as Splunk, different building: workspace = library, tables = shelves, incident = case file given to analyst.",
    [
      "If you have Azure access, open Microsoft Sentinel → your workspace → Logs. If not, read the Sentinel KQL overview link from resources and note table names.",
      "Note key tables: SecurityEvent (Windows), SigninLogs (Entra ID logins), OfficeActivity, AzureActivity.",
      "Write flow: Logs come in → analytics rule matches pattern → alert → incident → analyst triages.",
      "Compare with Splunk in 2 lines: same job (collect, search, alert), different language (KQL vs SPL).",
    ],
    "You can name 3 Sentinel tables and explain workspace/rule/incident in simple words.",
  ),
  w8t2: g(
    "KQL is Sentinel's query language. Table name first, then pipe | operators: where filters rows, project picks columns, summarize groups/counts, ago() means time back like ago(1d) = last 1 day.",
    "Like SPL but reading top to bottom: 'SecurityEvent | only failed logins | count per user | sort biggest'. Each line is one step.",
    [
      "In Sentinel Logs (or write on paper if no access), type: SecurityEvent | where TimeGenerated > ago(1d) | take 10 — run it.",
      "Add filter: | where EventID == 4625 — only failed logins.",
      "Add grouping: | summarize Count = count() by Account | sort by Count desc — failures per user, biggest first.",
      "Add columns control before summarize in a separate query: | project TimeGenerated, Account, IpAddress.",
      "Write each operator with one-line meaning: where=filter, project=columns, summarize=group/count, ago=time back.",
    ],
    "Query returns failed logins grouped by account, sorted descending. Removing a line changes results predictably — you understand each step.",
  ),
  w8t3: g(
    "Hunting queries search for bad patterns before alerts exist: failed-login spikes, impossible travel (login from India then USA in 1 hour), rare programs running first time. Hunt = asking smart questions to data.",
    "Like a guard checking CCTV for 'anyone who entered twice in 2 cities' — pattern is impossible for honest person, so investigate.",
    [
      "Write/write-run a failed-login spike query: SecurityEvent | where EventID == 4625 | summarize Count=count() by Account, bin(TimeGenerated, 1h) | where Count > 20.",
      "Write impossible-travel idea: SigninLogs grouped by user, compare locations and time gap under 2 hours.",
      "Write rare-process idea: count process starts by name; rare = seen on 1 host only, first time this week.",
      "For each query write: what bad thing it finds, and one normal reason it may fire (false positive).",
    ],
    "You have 3 hunt ideas in KQL shape, each with purpose and false-positive reason.",
  ),
  w8t4: g(
    "Email headers are the hidden travel record of an email: which servers handled it, real sender, message ID. Analysts read headers to prove spoofing (fake sender) in phishing cases.",
    "Like courier tracking history: sender claims 'from bank', but tracking shows it started in another country from a strange office.",
    [
      "Open a harmless email in Gmail/Outlook. Find 'Show original' (Gmail: three dots → Show original) or message headers option.",
      "Find these lines: From, Return-Path, Message-ID, and the Received lines (read bottom Received = first server).",
      "Check: does Return-Path domain match From domain? Does Message-ID domain look normal?",
      "Write 3 header checks in notes. Never open attachments from suspicious mail for this exercise — headers only.",
    ],
    "You located From, Return-Path, Message-ID, and Received chain in a real email and know what mismatch means.",
  ),
  w8t5: g(
    "SPF, DKIM, DMARC are email ID checks. SPF: is sending server allowed for this domain? DKIM: digital signature proving mail not changed. DMARC: domain owner's rule for what to do if checks fail. Pass does not guarantee mail is safe — attacker can register lookalike domain with perfect checks.",
    "SPF = guest list at gate. DKIM = wax seal on letter. DMARC = instruction: 'if seal/list fails, reject the letter'. A fake company can still have its own valid seal.",
    [
      "Open 'Show original' for a normal email (like previous lesson). Find Authentication-Results line.",
      "Read spf=, dkim=, dmarc= values. Note pass/fail for each.",
      "Write one-line meaning for SPF, DKIM, DMARC in your own words.",
      "Write the trap: 'All pass + lookalike domain (paypa1.com) = still phishing. Always check domain spelling.'",
    ],
    "You read real spf/dkim/dmarc results and can explain each check plus the lookalike-domain trap.",
  ),
  w8t6: g(
    "VirusTotal checks a file hash, URL, or domain against many antivirus engines and reports. Many detections = likely bad. Zero detections does not prove safe — new malware may be unknown yet.",
    "Like asking 70 doctors: if 40 say 'sick', trust it. If all say 'fine' but patient looks very ill, still investigate — tests can miss new disease.",
    [
      "Open virustotal.com. Search a known domain like google.com in URL/domain search. See clean result and details.",
      "Search a hash from your earlier Get-FileHash practice (notepad.exe). See detection count, likely 0.",
      "Look at tabs: Detection, Details, Relations/Community if present. Note first-seen date meaning.",
      "Write rules: never upload company/private files to public VirusTotal; hash search is safer. 0 detections ≠ guaranteed safe.",
    ],
    "You saw detection counts for a clean domain/hash and know how to read the result without over-trusting zero.",
  ),
  w8t7: g(
    "Daily phishing practice: take one reported/suspicious email, check sender, headers, SPF/DKIM/DMARC, links, attachment type — then write verdict, evidence, and action like a real SOC ticket.",
    "Like daily batting practice: same checks every day until they become automatic under pressure.",
    [
      "Pick one spam/phishing email from junk folder. Do not click links or open attachments.",
      "Check in order: sender domain spelling → headers/Return-Path → SPF/DKIM/DMARC → link destination (hover only) → attachment name/type.",
      "Check domain/URL reputation on VirusTotal by searching the domain text (do not visit the phishing site).",
      "Write ticket: Verdict (phishing/benign), Evidence (3 facts), Action (delete, block domain, warn user, reset password if clicked).",
      "Save write-up in revision notes with date. Repeat daily this week; compare speed.",
    ],
    "One complete phishing write-up with verdict, 3 evidence points, and action — done without clicking anything dangerous.",
  ),
  // Week 9 — Wazuh home lab
  w9t1: g(
    "Wazuh is a free SIEM/XDR you can install yourself. All-in-one means server + indexer (storage/search) + dashboard (web screen) on one machine. This home lab proves practical skills to employers.",
    "Building your own small SOC room at home: cameras (agents), recording storage (indexer), monitor screen (dashboard), guard brain (server rules).",
    [
      "Prepare a VM (VirtualBox/VMware) with Ubuntu, at least 4 GB RAM and 30 GB disk if possible. Snapshot before installing.",
      "Open Wazuh documentation link from resources → Quickstart / all-in-one installation. Follow official steps exactly; copy commands one by one.",
      "After install, open the dashboard URL it gives (https://VM-IP) in browser. Accept the lab certificate warning only for your own VM.",
      "Log in with credentials shown by installer. Screenshot the dashboard home for your portfolio.",
      "Write versions, VM IP, and admin username in notes (store password safely, not in plain notes shared publicly).",
    ],
    "Dashboard opens and you can log in. You see Agents, Security events, and modules menu. Screenshot saved.",
  ),
  w9t2: g(
    "Agents are small programs on Windows/Linux machines that send logs to Wazuh server. Enrolling means registering agent with server so dashboard shows it as Active and events start flowing.",
    "Agents are CCTV cameras. Enrolling is connecting each camera to the monitor room and naming it, so you know which room each feed shows.",
    [
      "In Wazuh dashboard go to Agents → Deploy new agent. Choose your OS (Windows or Linux).",
      "Copy the install command it generates. Run it on the target VM/PC as admin/root. It includes server IP — check it matches your Wazuh VM IP.",
      "Start the agent service as the instructions say. Wait 1–2 minutes.",
      "Refresh Agents page. Status should change to Active. Click the agent and view recent events.",
      "Repeat for second OS if you have both VMs. Name agents clearly, example win10-lab, ubuntu-lab.",
    ],
    "Agent shows Active (green) in dashboard and events from that machine appear under Security events.",
  ),
  w9t3: g(
    "Decoders read raw log text and pull fields like user and IP. Rules decide: if fields match pattern, create alert with level. Writing one custom rule teaches how all SIEM detections really work.",
    "Decoder = translator turning messy handwriting into form fields. Rule = instruction: 'if failed logins > 5, ring the bell at level 10'.",
    [
      "In dashboard open an existing alert. Note rule ID, level, description, and fields extracted.",
      "Read Wazuh docs section on custom rules (local_rules.xml). Back up the file before editing in your lab.",
      "Write a simple rule: match a test string you will generate, set level 7, clear description like 'Lab test: suspicious string detected'.",
      "Restart Wazuh manager service as docs say. Generate the test log line on agent machine.",
      "Search dashboard for your rule description. Screenshot the alert firing.",
    ],
    "Your custom rule creates an alert with your description and level when the test event happens.",
  ),
  w9t4: g(
    "Safe attack simulation in your own lab: fail logins, create a test user, run harmless suspicious-looking PowerShell. Watch which alerts fire, how fast, and what fields they contain. Never simulate on systems you do not own.",
    "Fire drill in your own building: you create controlled smoke to test alarms, nobody is harmed, you learn response.",
    [
      "On Windows lab VM, lock screen and type wrong password 5 times for a test account. Then log in correctly.",
      "In Wazuh dashboard search that agent + authentication failure alerts. Note rule, level, time delay.",
      "Create a test user in the VM (net user labtest /add in admin CMD), then delete it after noting the alert.",
      "Run harmless PowerShell: powershell -Command \"Write-Host hello\" — check process/alert visibility if Sysmon/Wazuh captures it.",
      "Write table: action → alert seen? → rule/level → fields useful for triage.",
    ],
    "Failed logons and user creation appear as alerts. Your table shows detection coverage and any blind spots honestly.",
  ),
  w9t5: g(
    "File Integrity Monitoring (FIM) watches important files/folders and alerts when they change. Attackers modify system files for persistence; FIM catches the change even if malware itself is unknown.",
    "Like a seal on a locker: you may not see who opened it, but broken seal tells you to investigate immediately.",
    [
      "In Wazuh agent config (ossec.conf) add a syscheck directory entry for a lab folder, example C:\\LabWatch or /home/user/labwatch, following docs format.",
      "Restart agent. Create the folder and put a test file inside. Wait for baseline scan.",
      "Modify the file (add a line) and create a second file. Wait a few minutes.",
      "In dashboard search FIM / syscheck events for that agent. Open the alert: see file path, action (added/modified), hashes if shown.",
      "Screenshot before/after evidence for portfolio write-up.",
    ],
    "Dashboard shows file added/modified alerts for your watched folder with path and action.",
  ),
  w9t6: g(
    "Documenting the lab turns practice into proof: diagram, screenshots, and detection write-ups show employers what you built and learned. Write simply, with evidence, like real SOC documentation.",
    "Like a project report with photos: anyone can claim skills; documented proof with screenshots is believed.",
    [
      "Draw simple architecture: Windows agent + Linux agent → Wazuh server/indexer → dashboard. Boxes and arrows are enough.",
      "Collect 3 screenshots: dashboard home, active agents, one alert detail.",
      "Write 3 detection write-ups using template: Goal, Steps I did, Alert seen, Fields I checked, What I learned.",
      "Store in one folder/doc. Keep passwords and private IPs out of anything you share publicly.",
    ],
    "One document with diagram, 3 screenshots, and 3 write-ups that a hiring manager can understand in 5 minutes.",
  ),
  w9t7: g(
    "Resume bullets must show tool + action + result. 'Built Wazuh SIEM lab, enrolled Windows/Linux agents, created custom rule, detected brute-force simulation' is strong. Vague 'knowledge of SIEM' is weak.",
    "Like a cricket scorecard: runs and wickets prove performance; saying 'good player' proves nothing.",
    [
      "Write bullet 1: tools + build. Example: 'Built Wazuh all-in-one SIEM lab; enrolled Windows and Linux agents; monitored authentication and FIM alerts.'",
      "Write bullet 2: detection + outcome. Example: 'Wrote custom detection rule and validated alerts for failed-logon and new-user simulations.'",
      "Add numbers where true: agents count, rules written, simulations done. Never invent numbers.",
      "Read bullets aloud. Remove any word you cannot explain in an interview.",
    ],
    "Two honest, specific bullets ready for resume, each word explainable by you.",
  ),
  // Week 10 — IR, EDR, intel, cases
  w10t1: g(
    "Incident Response lifecycle: Prepare → Detect → Analyse → Contain (stop spread) → Eradicate (remove attacker) → Recover (restore normal) → Lessons learned. L1 mainly detects, analyses, contains with approval, and documents.",
    "Like hospital emergency flow: prepare, detect problem, diagnose, stop bleeding (contain), remove cause, recover, then review to prevent repeat.",
    [
      "Write 7 phases in order with one action each. Example Contain = isolate host from network.",
      "Scenario: ransomware on one PC. Write your first 3 actions in order: isolate host, inform L2/manager, preserve evidence/logs. Note: do not just switch off and wipe.",
      "Write what NOT to do: delete logs, pay ransom yourself, reconnect infected PC to network.",
      "Add lessons-learned example: 'Add alert for mass file rename; block macro attachments.'",
    ],
    "You can list phases in order and give correct first actions for ransomware without destroying evidence.",
  ),
  w10t2: g(
    "EDR watches endpoints deeply: processes, files, network, registry. It can isolate a PC from network, kill bad process, quarantine file. L1 uses EDR to investigate alerts and contain with approval.",
    "Antivirus is a guard checking ID at door. EDR is guard + CCTV + ability to lock a room instantly when trouble starts.",
    [
      "List EDR telemetry: process tree, command line, network connections, file changes, registry changes, user.",
      "Write L1 actions in order for infected host: check process tree → identify parent → isolate host (with approval) → kill/quarantine → hunt same hash on other hosts.",
      "Note difference: isolate = cut network but keep EDR connection for investigation; shutdown loses memory evidence.",
      "If you have Defender/EDR lab access, open a device page and find process/network timeline. Screenshot for notes.",
    ],
    "You can explain EDR vs antivirus and the isolate-kill-quarantine-hunt order simply.",
  ),
  w10t3: g(
    "IDS watches network traffic and alerts on bad patterns. IPS can also block. Signature = known bad pattern match. Anomaly = behaviour very different from normal. Suricata/Snort are common open-source tools.",
    "IDS is a guard who shouts 'thief!'. IPS is guard who also locks the door. Signature = recognising known thief's face. Anomaly = noticing someone behaving strangely.",
    [
      "Write IDS vs IPS in one line each. Write signature vs anomaly with one example each.",
      "Read a sample Suricata alert format from notes/docs: timestamp, signature name, src/dst IP and port, severity.",
      "Practice triage: alert 'ET MALWARE Trojan CnC' from workstation to external IP. Write checks: host user, process/EDR, proxy/DNS, other hosts same destination.",
      "Note false positive cause: security research, scanner, mislabelled legitimate software update.",
    ],
    "You can read an IDS alert's key fields and list triage checks without panic.",
  ),
  w10t4: g(
    "Threat intel is information about attackers: bad IPs, domains, hashes (IOCs), and their methods. Intel helps verdicts, but an IP on a list is a clue, not automatic proof — check context and date.",
    "Like police wanted posters: helpful to spot suspects, but you still verify identity before arrest. Old posters may be wrong.",
    [
      "Pick one IOC type each: IP, domain, hash. Write where you would search it: firewall/proxy logs, DNS logs, EDR/SIEM.",
      "Write 3 checks before trusting intel: source quality, how recent, does our traffic match malicious pattern or just one visit?",
      "Scenario: user visited domain flagged 2 years ago, now parked/legit. Write why verdict needs fresh checks (VirusTotal, DNS, proxy).",
      "Note: TTP intel (attacker method) lasts longer than IOCs (IPs change quickly).",
    ],
    "You can explain IOC vs TTP and why intel alone does not close a case.",
  ),
  w10t5: g(
    "Case write-ups prove investigation skill: alert, evidence timeline, analysis, verdict, action, lessons. Write two full cases from your labs (phishing + brute force) like real SOC tickets.",
    "Like match report: score, key moments in order, result, what to improve. Reader trusts you because evidence is shown.",
    [
      "Choose case 1: phishing. Write sections: Summary, Timeline, Evidence, Analysis, Verdict, Action, MITRE technique.",
      "Choose case 2: brute-force simulation from Wazuh/Splunk lab. Same sections, include query/search used.",
      "Add screenshots with captions. Remove passwords/private data.",
      "Read both aloud. Fix any sentence a fresher friend would not understand — simple English is professional.",
    ],
    "Two complete case documents ready for portfolio, each with timeline, evidence, verdict, and MITRE mapping.",
  ),
  w10t6: g(
    "LetsDefend gives simulated SOC alerts to triage against the clock, like real shift work. Focus on correct process: investigate evidence, decide true/false, take action, write note. Speed comes after accuracy.",
    "Like flight simulator for pilots: realistic pressure, safe mistakes, builds real skill before real passengers (real incidents).",
    [
      "Open LetsDefend link from resources. Start one alert investigation (free tier if available).",
      "Before deciding, collect: user, host, source IP, process/file, related logs. Use the platform tools given.",
      "Choose verdict only after evidence. Take recommended action in simulation (isolate/block/close as appropriate).",
      "Write 5-line note in your own words after finishing. Note one mistake or new learning.",
    ],
    "One simulated alert completed with evidence-based verdict and a written note.",
  ),
  w10t7: g(
    "MITRE mapping drill: for each case, name tactic (goal) and technique (method) without looking. This language is expected in SOC tickets and interviews.",
    "Like naming cricket shots correctly: cover drive, pull, sweep. Correct names help team communicate fast.",
    [
      "List your cases: phishing, brute force, new admin user, beaconing, ransomware.",
      "Map each: Phishing = Initial Access / T1566. Brute Force = Credential Access / T1110. New account = Persistence / T1136.",
      "Check answers on attack.mitre.org. Correct mistakes and note technique IDs.",
      "Repeat from memory after 30 minutes. Aim: tactic correct even if ID forgotten — meaning first, number second.",
    ],
    "You mapped 5 cases to tactic + technique, checked, and can repeat from memory.",
  ),
  // Week 11 — Security+ & sweep
  w11t1: g(
    "Security+ exam has domains (topic groups): general security concepts, threats/vulnerabilities, architecture, operations, program management. Map your SOC study to domains to find gaps before exam.",
    "Like exam syllabus chapters: know weightage and your weak chapters before deciding study time.",
    [
      "Open CompTIA Security+ link from resources. Note current exam version and domain names/percentages shown there.",
      "Make table: Domain | My strength 1–5 | Topics to revise. Be honest.",
      "Mark overlap with your course: networking, IAM, phishing, SIEM/IR are already covered — note exam-only gaps like governance/risk terms.",
      "Pick weakest domain for tomorrow's Learn block.",
    ],
    "Domain table with honest ratings and a clear weakest-area plan.",
  ),
  w11t2: g(
    "First practice test is for finding gaps, not judging yourself. Rank wrong topics, study only gaps, retest. Random re-reading everything wastes time.",
    "Like blood test report: treat the deficient values, do not take every medicine in the shop.",
    [
      "Take a timed practice test (free sample or course test). No notes, exam conditions.",
      "Score it. List every wrong question topic in a table with count per topic.",
      "Sort topics by wrong count, biggest first. Top 3 = this week's revision list.",
      "For each top topic, write source to revise: lesson number in this course + one external resource.",
    ],
    "Ranked weak-area list from real test data, with revision sources assigned.",
  ),
  w11t3: g(
    "Practice test 1 under exam conditions, then deep review of every wrong answer: why correct answer is right, why yours was wrong, what clue you missed.",
    "Match practice plus video review: playing alone is not enough; reviewing mistakes improves next match.",
    [
      "Set timer per exam limit. Phone away. Complete full test in one sitting.",
      "Score and record: date, score %, time taken, weakest domain.",
      "Review each wrong answer slowly. Write one-line lesson per mistake in revision notes.",
      "Redo only wrong questions next day from memory of concepts, not memorised letters.",
    ],
    "Recorded score with mistake lessons written. You know exactly what to study next.",
  ),
  w11t4: g(
    "Practice test 2 shows trend: improving, flat, or falling. One score can be luck; trend across tests shows real readiness. Keep reviewing mistakes the same way.",
    "Like weight tracking: daily number jumps around, weekly trend tells truth.",
    [
      "Take second full timed test, different questions if possible.",
      "Record score next to test 1. Compare domain-wise, not only total.",
      "Review wrong answers. Mark repeat mistakes — those topics need hands-on lab, not just reading.",
      "Decide: ready to book exam, or one more week on named weak domains. Write decision with reason.",
    ],
    "Two scores compared with domain trend and a clear next-step decision.",
  ),
  w11t5: g(
    "Performance-based questions (PBQs) are practical tasks in exam: read logs, match controls, configure settings in simulation. SOC log-reading practice directly helps here. Read question goal first, then data.",
    "Not just theory viva — they hand you the machine and say 'show me'. Calm step-by-step wins.",
    [
      "Find sample PBQ-style questions from your course/resources. Attempt one slowly, untimed first.",
      "Method: underline goal, list given data, eliminate wrong options, choose action with evidence.",
      "Practice log PBQ: given failed/success logins, identify attacker IP and compromised user.",
      "Time yourself on second attempt. Note where you rushed.",
    ],
    "You completed PBQ practice with a repeatable method: goal → data → eliminate → answer.",
  ),
  w11t6: g(
    "Cloud and scripting sweep: AWS IAM (who can do what), CloudTrail (AWS activity log), Entra ID sign-in logs, Defender alerts. Python/regex basics help parse logs and automate small checks.",
    "Same SOC ideas, new building: cloud logs instead of server logs, scripts instead of manual counting.",
    [
      "Write AWS trio: IAM = permissions, CloudTrail = who did what log, GuardDuty = threat detection service.",
      "Write Azure trio: Entra ID = identity/sign-ins, Defender = endpoint/cloud alerts, Sentinel = SIEM.",
      "Python practice: open terminal/python, run: print('soc') and a small loop counting failed lines in a sample text you type.",
      "Regex practice: pattern \\d+\\.\\d+\\.\\d+\\.\\d+ matches IP-like text. Test mentally on 192.168.1.5 and write what \\d means (digit).",
    ],
    "You can name AWS/Azure security services simply and ran basic Python/regex examples.",
  ),
  w11t7: g(
    "Final revision: flashcards from your own notes and weak list, explain aloud, focus on high-frequency interview topics: ports, Event IDs, triage, phishing, DNS, Kerberos, SIEM queries.",
    "Before match day: practice your best shots and weak shots, sleep well, do not learn a new sport overnight.",
    [
      "Make flashcards (paper or app) from revision notes: front question, back simple answer. At least 30 cards.",
      "Shuffle and test. Separate into Know / Weak piles. Repeat Weak pile twice.",
      "Explain 5 hardest topics aloud in simple English, 1 minute each, as if teaching a friend.",
      "Write final weak list (max 5) for last-day light revision. Stop heavy study early evening before exam/interview.",
    ],
    "Flashcard piles show progress; weak list is short and specific.",
  ),
  // Week 12 — Resume, portfolio, interviews, applying
  w12t1: g(
    "SOC resume: highlight lab, SIEM, triage, and your IT-support base with numbers and tools. Recruiters scan in seconds — clear headings, honest skills, no word you cannot explain.",
    "Like shop display window: best items front, clearly labelled. Hidden or exaggerated items do not sell.",
    [
      "Open your resume. Add/adjust sections: Summary (2 lines), Skills (grouped), Lab/Projects, Experience/Support base, Education/Certifications.",
      "Insert Wazuh bullets from Week 9. Add Splunk/KQL/phishing practice bullets with tools named.",
      "Remove or downgrade any skill you cannot explain simply in interview. Honesty protects you.",
      "Save PDF with clear filename: YourName_SOC_Analyst_Resume.pdf. Check spelling and phone/email twice.",
    ],
    "Updated one-to-two-page resume PDF with lab proof and explainable skills only.",
  ),
  w12t2: g(
    "Portfolio page collects lab write-ups and case studies in one link from resume. Simple page with 3–4 strong pieces beats many weak posts. No private data, no company secrets.",
    "Like artist portfolio: few best works, neatly presented, easy to open.",
    [
      "Choose 3 pieces: Wazuh lab doc, phishing case, brute-force case.",
      "Publish on a simple page (GitHub README, Notion public page, or blog) with title, summary, screenshots, skills used.",
      "Add portfolio link to resume and LinkedIn if you use it. Test link in private/incognito window.",
      "Check every screenshot for passwords, personal email, private IPs you do not want public. Blur/remove if needed.",
    ],
    "Public portfolio link opens correctly and shows 3 evidence-based pieces.",
  ),
  w12t3: g(
    "Interview core drills: rapid answers in simple English first, then technical detail. Ports, Event IDs, triage steps, phishing checks, DNS, handshake, Kerberos, SIEM query logic.",
    "Like rapid-fire quiz practice: short correct answer first, explanation after. Confidence comes from repetition.",
    [
      "Set timer 10 minutes. Answer aloud, 30 seconds each: 8 ports, 4624/4625/4688, logon types 2/3/10, triage steps.",
      "Next round: phishing checks, SPF/DKIM/DMARC, TCP vs UDP, DNS tunneling signs, Kerberos ticket flow.",
      "Mark any answer where you stopped. Revise only those from lessons, then repeat round.",
      "Record one round on phone. Listen for clarity: simple first sentence, then detail.",
    ],
    "You answered core topics aloud within time and identified remaining weak answers precisely.",
  ),
  w12t4: g(
    "Mock interview: simulate real questions, record answers, fix two weakest. Include 'Tell me about yourself', lab explanation, scenario triage, and why SOC.",
    "Like rehearsal before stage performance: mistakes in rehearsal are free; on stage they cost.",
    [
      "Prepare 8 questions list. Record video/audio answering each without reading notes.",
      "Watch/listen. Score each: clear start? evidence/example? simple English? too long?",
      "Pick 2 weakest answers. Rewrite in 4–5 lines: simple answer, example from lab, result.",
      "Re-record those 2. Compare. Save best version notes for real interview morning revision.",
    ],
    "Recorded mock with 2 improved answers ready to reuse.",
  ),
  w12t5: g(
    "Apply daily to SOC L1 / security analyst roles, Bengaluru and remote. Track applications: company, role, date, status, follow-up. Tailor resume keywords honestly per job description.",
    "Like sowing seeds daily and tracking which sprout. One application and waiting is not a strategy.",
    [
      "Create tracker table: Date | Company | Role | Location | Link | Status | Follow-up date.",
      "Find 5 suitable roles today (Naukri/LinkedIn/company pages). Check must-have skills against your real skills.",
      "Apply with tailored resume summary line matching role (SIEM, triage, Wazuh) without inventing experience.",
      "Log all 5 in tracker. Set tomorrow's application time block in your study plan.",
    ],
    "5 applications submitted and tracked, with follow-up dates.",
  ),
  w12t6: g(
    "Scenario practice means answering 'what will you do?' questions out loud, step by step. Interviewers check your thinking order: validate, scope, check success, decide, escalate or close with evidence.",
    "Like a pilot practising emergency steps aloud in simulator, so real emergency actions come automatically and in correct order.",
    [
      "Read scenario aloud: '4625 spike from one IP — walk me through it.' Set timer for 2 minutes.",
      "Answer in order: 1) Validate source IP, users, count, time. 2) Scope: other users/hosts? 3) Any 4624 success after failures?",
      "Decide: no success = block/monitor, close with evidence. Success = possible compromise, isolate/reset/escalate.",
      "Record yourself. Listen once. Note missing step or unclear sentence. Repeat once more, cleaner.",
      "Repeat with second scenario: 'User clicked phishing link 10 minutes ago.' Same structure.",
    ],
    "Two recorded scenario answers, each under 2 minutes, in validate → scope → success-check → decision order.",
  ),
  w12t7: g(
    "Keep studying while applying: daily lab, one revision topic, interview drills. Rejections are data, not verdict on worth. Consistency compounds.",
    "Like fitness after joining a gym competition list: keep training while results come.",
    [
      "Plan tomorrow: 90m lab (TryHackMe/LetsDefend/Wazuh), 30m revision flashcards, application block.",
      "Review application tracker: any follow-ups due? Send polite follow-up where appropriate.",
      "Log today's study session in tracker to keep streak honest.",
      "Write one improvement from this week and one target for next week in notes.",
    ],
    "Tomorrow planned, tracker updated, streak logged.",
  ),
  // Week 13 — Advanced: hunting & detection engineering
  w13t1: g(
    "Threat hunting means searching for hidden attackers before an alert fires. Start with a hypothesis (smart guess): 'Attacker may beacon every hour'. Then search data, check rare values, and turn findings into a new detection rule.",
    "Alert = alarm ringing. Hunting = guard patrolling quietly looking for trouble before alarm. Hypothesis is where he decides to patrol and why.",
    [
      "Write one hypothesis: actor + technique + data source. Example: 'Infected host beacons to rare external IP; check proxy/firewall logs.'",
      "Baseline normal: count connections per destination; note common domains/IPs everyone uses.",
      "Stack count: group by destination, sort ascending — rarest destinations first. Rare + regular timing = investigate.",
      "Check top 5 rare destinations: reputation, user/host, process if available, bytes and interval pattern.",
      "Write result: found bad / found benign with reason / need more data. If pattern is repeatable, draft detection rule idea.",
    ],
    "One hunt completed with hypothesis, rare-value results, and written conclusion — even if conclusion is 'benign, because...'.",
  ),
  w13t2: g(
    "Detection engineering builds alerts like software: pick attacker technique, find log data, write rule, test with simulation, tune false positives, document runbook for analyst response.",
    "Like building a smoke alarm properly: decide fire type, place sensor, test with smoke, adjust sensitivity, write instructions for when it rings.",
    [
      "Pick one technique, example brute force (T1110). Write data needed: 4625/4624, user, source IP, time.",
      "Write rule logic in plain English first: threshold, window, grouping, severity.",
      "Test in lab (Wazuh/Splunk/Sentinel): simulate failures, confirm alert fires, note delay.",
      "Tune: whitelist scanner/admin jump host if justified, adjust threshold based on normal baseline.",
      "Write runbook: alert meaning, first 4 checks, escalation condition, closure criteria.",
    ],
    "One detection with logic, test proof, tuning note, and runbook an L1 could follow.",
  ),
  w13t3: g(
    "Sigma is a common language to write detection rules once and convert to Splunk SPL, Sentinel KQL, etc. Rule has title, logsource (which logs), detection selections (field matches), condition, level.",
    "Like writing recipe in one language that any kitchen can translate. Sigma rule → converter → SPL/KQL for your SIEM.",
    [
      "Open SigmaHQ GitHub link from resources. Open one simple rule YAML. Identify: title, logsource, detection, condition, level.",
      "Copy structure on paper. Change selection to your lab idea, example Image endswith powershell.exe + CommandLine contains -EncodedCommand.",
      "Write condition: selection (or selection and not filter for known admin tool). Set level medium/high with reason.",
      "If tools available, convert with sigma CLI/pySigma to SPL or KQL. If not, hand-write equivalent query and compare logic.",
      "Test logic against lab/sample logs or simulation. Note false positives expected.",
    ],
    "One Sigma-style rule written correctly with logsource, selection, condition, level, and equivalent SIEM query.",
  ),
  w13t4: g(
    "YARA finds files matching patterns: text strings, hex bytes, file properties. SOC use: scan endpoints/files for malware family traits. Rule = name, strings to look for, condition for match.",
    "Like describing a suspect: red cap + tattoo + specific shoe. YARA checks files: if enough matching traits, flag it.",
    [
      "Open YARA GitHub/docs link from resources. Read basic rule structure example.",
      "Write a safe practice rule matching harmless string in your own test file, example strings: $a = \"SOC-LAB-TEST\" condition: $a.",
      "Create test.txt containing SOC-LAB-TEST and clean.txt without it. If YARA installed, run: yara rule.yar test.txt and yara rule.yar clean.txt.",
      "Observe: match prints rule name for test.txt, nothing for clean.txt.",
      "Write safety rule: never download real malware for practice; use harmless test strings/EICAR only where policy allows.",
    ],
    "YARA matches your test file and ignores clean file. You can explain strings + condition simply.",
  ),
  w13t5: g(
    "Malware analysis basics for SOC: static = examine file without running (hash, strings, imports). Dynamic = run in isolated sandbox and watch behaviour. Goal for L1/L2 is triage and IOCs, not full reverse engineering.",
    "Static = inspect suspicious parcel from outside, X-ray, label. Dynamic = open it in a bomb-proof room and watch safely. Never open at your desk.",
    [
      "Use only harmless sample/EICAR or lab-provided file in VM. Compute hash (Get-FileHash / sha256sum) and search hash on VirusTotal.",
      "Static checks: file type, size, strings command on Linux (strings file | head) in VM, look for URLs/IPs/commands.",
      "Note imports/sections if tools available (PEStudio/Capa in lab). Record suspicious capabilities in simple words.",
      "Dynamic only in isolated sandbox/VM with no shared folders/network as lab instructs. Observe process, network, file changes.",
      "Write triage report: hash, verdict, IOCs (domains/IPs/files), affected host actions: isolate, block IOC, hunt fleet.",
    ],
    "Triage report with hash, static clues, behaviour if sandboxed, IOC list, and containment actions.",
  ),
  w13t6: g(
    "Deep MITRE mapping: technique is general method, sub-technique is specific variant, procedure is exact way a group does it. Navigator shows coverage heatmap: where you can detect, where gaps are.",
    "Technique = 'bowling', sub-technique = 'yorker', procedure = 'this bowler's yorker at death overs'. Coverage map shows which shots you can handle.",
    [
      "Pick Phishing T1566. Open MITRE page. Note sub-techniques: spearphishing attachment/link/service differences.",
      "Map your detections: email gateway, proxy click, EDR execution — which sub-technique does each catch?",
      "Open MITRE Navigator (or paper grid). Colour 5 techniques: green detect well, yellow partial, red gap.",
      "Pick one red gap. Write data source + rule idea to close it. That is detection roadmap thinking.",
    ],
    "Coverage view for at least 5 techniques with one gap converted into a detection plan.",
  ),
  w13t7: g(
    "Capstone I combines hunting + detection: pick one technique, hunt in lab/SIEM, write Sigma rule, test, document. This is portfolio-grade advanced work.",
    "Full project: find problem, build alarm, test alarm, write report. Like final-year project but focused and practical.",
    [
      "Choose technique you have data for: brute force, encoded PowerShell, rare DNS, new admin user.",
      "Hunt first: query historical/lab data, baseline normal, find rare/suspicious examples, record counts.",
      "Write Sigma rule + SIEM query version. Simulate safely in lab, confirm alert.",
      "Tune one false positive source and document why tuning is safe.",
      "Write capstone report: hypothesis, hunt queries, findings, rule, test proof, runbook, MITRE mapping. Add screenshots.",
    ],
    "Complete capstone document with hunt evidence, working rule, test proof, and runbook.",
  ),
  // Week 14 — Advanced: DFIR, AD attacks, EDR, cloud IR
  w14t1: g(
    "DFIR = Digital Forensics + Incident Response. Order of volatility: collect most fragile evidence first (memory, network connections) before disk, because reboot destroys memory. Chain of custody records who handled evidence.",
    "Like crime scene: photograph footprints before rain washes them, bag evidence with labels, record every hand that touched it.",
    [
      "Write volatility order: CPU/cache → RAM → network connections/processes → disk → backups/logs archive. Note reboot loses RAM.",
      "Triage collection list for infected host: hostname, user, IP, process tree, network connections, autoruns, recent files, event logs export.",
      "Practice on lab VM: list processes (ps/Get-Process), connections (ss/netstat), save outputs to dated folder.",
      "Write chain-of-custody mini log: item, collected by, date/time+timezone, hash if file, stored where.",
      "Rule: work on copies, preserve originals, document every action you take on evidence host.",
    ],
    "Triage folder from lab VM plus custody log. You can explain why memory comes before disk.",
  ),
  w14t2: g(
    "Kerberoasting: attacker requests service tickets (4769) for accounts with SPNs, then cracks weak service passwords offline. AS-REP roasting targets accounts without Kerberos pre-authentication. Detection: many ticket requests, RC4 encryption downgrade, honey accounts.",
    "Attacker asks office for many sealed envelopes (tickets) then tries opening them at home slowly. Weak password = envelope opens. Strong long service password = stays sealed.",
    [
      "Revise flow: user → TGT (4768) → service ticket (4769) → service. Write where roasting happens: after stealing ticket, cracking offline, no more network noise.",
      "Write detection query idea: many 4769 from one user/host in short time, RC4 (0x17) encryption, varied SPNs.",
      "List defences: long random service account passwords (25+ chars), gMSA, disable RC4 where possible, honey SPN account that alerts on any ticket request.",
      "AS-REP: find accounts with 'Do not require Kerberos preauthentication' — write why that setting is dangerous and should be removed.",
      "Never run roasting tools outside your own lab AD. Detection knowledge is the SOC skill.",
    ],
    "You can explain both roasting attacks, 4769 detection pattern, and password/gMSA defence simply.",
  ),
  w14t3: g(
    "Pass-the-Hash: use stolen password hash to log in without knowing password. DCSync: attacker pretends to be domain controller and asks for password hashes (4662 replication). Golden Ticket: forged main ticket giving long-term domain access; defence includes resetting krbtgt twice.",
    "Hash = photocopy of key that still opens lock. DCSync = fake manager asking vault for all keys. Golden Ticket = forged master pass; changing master lock (krbtgt reset twice) invalidates copies.",
    [
      "Write each attack in 2 lines: what attacker needs, what log/behaviour SOC sees.",
      "PtH clues: 4624 Type 3 NTLM logon, unusual source, admin share access, hash use patterns in EDR/identity logs.",
      "DCSync clues: 4662 with replication GUIDs from non-DC machine — a workstation should never replicate AD data.",
      "Golden Ticket clues: TGT lifetime too long, encryption anomalies, ticket for non-existent/disabled user, krbtgt reset needed twice with gap.",
      "Write containment order: isolate host, disable/reset affected accounts, hunt same technique elsewhere, escalate to IR/AD team.",
    ],
    "Three attacks separated clearly with detection logs and containment steps.",
  ),
  w14t4: g(
    "EDR deep investigation: follow process tree from first bad process, check command line, network, files, registry, memory clues. Then isolate host, kill process, quarantine file, hunt same indicators across all hosts.",
    "Like tracing fire source: which spark, what it touched, where smoke spread, then lock room, remove source, check other rooms for same spark.",
    [
      "Take a lab/practice EDR alert. Identify: host, user, process, parent, command line, hash, first seen time.",
      "Build timeline: initial access (phish/download) → execution → persistence → network C2 → other hosts if any.",
      "Decide actions in order: isolate host, kill process tree, quarantine file, reset user password if credential theft suspected.",
      "Hunt fleet-wide: same hash, same domain/IP, same command line pattern. Record hosts found or 'none found' with query used.",
      "Write investigation note with timeline and evidence links/screenshots.",
    ],
    "Timeline-based EDR investigation with containment and fleet hunt documented.",
  ),
  w14t5: g(
    "AWS cloud IR: CloudTrail logs API actions (who did what), VPC Flow shows network traffic, GuardDuty alerts threats. Common case: leaked access key used from strange country to create users or expose S3 storage.",
    "CloudTrail is CCTV + register for cloud control room. Leaked key is copied master key; logs show which doors it opened and from where.",
    [
      "Write data sources: CloudTrail (API actions), VPC Flow (network), GuardDuty (threat findings), S3 access logs.",
      "Scenario steps: find first use of leaked key (source IP, user agent), list actions after (CreateUser, PutBucketPolicy, etc.).",
      "Containment order: disable/delete leaked key, revoke sessions, remove attacker users/policies, make S3 private again, rotate secrets.",
      "Scope: other regions? other accounts? data downloaded (GetObject volume)? Write checks for each.",
      "Prevention: MFA, least-privilege IAM, no long-lived keys, alert on root login and policy changes.",
    ],
    "AWS IR playbook in simple steps: identify key use, contain, scope, eradicate, prevent repeat.",
  ),
  w14t6: g(
    "Azure/Entra ID IR: sign-in logs show risky logins, token theft lets attacker reuse session without password/MFA, mailbox rules hide attacker mail. Defender XDR connects identity, email, endpoint incidents.",
    "Token is like a stamped entry pass: stealing pass lets thief enter without showing ID again. Mailbox rule is thief instructing reception to hide warning letters.",
    [
      "Write sources: Entra sign-in logs (risk, location, device), audit logs (role/rule changes), Defender XDR incident graph, mailbox rules.",
      "Scenario: impossible travel + new mailbox forwarding rule. List checks: sign-in IP/device, MFA result, rules created, mail accessed/sent.",
      "Containment: revoke sessions/tokens, reset password, require MFA re-register if needed, remove malicious rules, block attacker IP/indicator.",
      "Scope: other users same IP, app consents granted, SharePoint/OneDrive downloads.",
      "Prevention: Conditional Access (MFA, compliant device, location), phishing-resistant MFA for admins, alert on inbox rule creation.",
    ],
    "Azure IR steps covering token revocation and mailbox-rule removal, not just password reset.",
  ),
  w14t7: g(
    "Full incident capstone: one end-to-end case from phishing to execution, persistence, AD attack, containment, recovery, lessons. Write like real IR report with timeline, evidence, MITRE mapping, and clear recommendations.",
    "Full match report plus coaching plan: what happened minute by minute, how team responded, how to prevent next loss.",
    [
      "Build timeline table: time, event, source log, MITRE tactic/technique. Start phish delivery → click → PowerShell → persistence → credential access → lateral movement.",
      "For each stage write detection that fired or should fire, and analyst action taken.",
      "Containment/eradication/recovery sections: isolate, disable accounts, remove persistence, reset krbtgt if Golden Ticket suspected, restore clean.",
      "Impact assessment: hosts, users, data possibly accessed — separate confirmed facts from unknowns honestly.",
      "Lessons + recommendations: email controls, MFA, EDR rules, AD hardening, user training. Add executive summary in 5 simple lines at top.",
    ],
    "Complete IR capstone report readable by manager (summary) and analyst (timeline/evidence). Portfolio ready.",
  ),
};

// ---- Glossary: hard word -> simple meaning -------------------------------
export const GLOSSARY: Record<string, string> = {
  "alert": "a warning message from a security tool",
  "analyst": "the person who checks alerts and investigates",
  "arp": "protocol that finds a device's hardware (MAC) address from its IP",
  "authentication": "proving who you are, e.g. password or MFA",
  "authorization": "what you are allowed to do after logging in",
  "beaconing": "infected computer quietly contacting attacker again and again",
  "brute force": "trying many passwords until one works",
  "c2": "command and control — attacker's server controlling infected PCs",
  "certificate": "a website's digital ID card",
  "cidr": "way to write network size, like /24",
  "containment": "stopping the attack from spreading",
  "credential": "login proof like password or key",
  "dcsync": "attacker pretending to be domain controller to steal password hashes",
  "detection": "finding bad activity, often with a rule",
  "dhcp": "service that automatically gives IP addresses",
  "dns": "phonebook that converts names like google.com to IP numbers",
  "domain controller": "main server holding company user accounts (AD)",
  "edr": "endpoint tool that watches PCs deeply and can isolate them",
  "encryption": "locking data with a key so others cannot read it",
  "endpoint": "a user device like laptop, PC, or server",
  "escalate": "pass a serious case to senior analyst (L2) with evidence",
  "event id": "number label for a Windows log event type",
  "exfiltration": "stealing data out of the network",
  "false positive": "alert fired but activity was actually normal",
  "firewall": "guard that allows or blocks network traffic by rules",
  "forensics": "careful collection and study of digital evidence",
  "hash": "one-way fingerprint of data or a file",
  "incident": "a confirmed or suspected security problem to handle",
  "ioc": "indicator of compromise — clue like bad IP, domain, or hash",
  "kerberos": "Windows domain login system using tickets",
  "kql": "query language used in Microsoft Sentinel",
  "lateral movement": "attacker moving from one computer to another inside network",
  "ldap": "protocol to query Active Directory information",
  "log": "record of events written by a system",
  "malware": "bad software like virus, ransomware, stealer",
  "mfa": "multi-factor authentication — password plus extra proof",
  "mitm": "man-in-the-middle — attacker secretly between two sides",
  "mitre att&ck": "map of attacker goals and methods",
  "nat": "sharing one public IP among many private devices",
  "ntlm": "older Windows authentication method using password hash",
  "payload": "the harmful part delivered by an attack",
  "persistence": "attacker method to stay in system after reboot",
  "phishing": "fake message tricking user to click or give password",
  "port": "number identifying an app/service on a computer",
  "powershell": "powerful Windows command tool used by admins and attackers",
  "privilege escalation": "gaining higher power, e.g. normal user to admin",
  "protocol": "agreed rules for communication, like HTTP or DNS",
  "proxy": "middleman server for web traffic that logs visits",
  "ransomware": "malware that locks files and demands money",
  "registry": "Windows settings database",
  "remediation": "fixing and cleaning up after an incident",
  "replication": "copying directory data between domain controllers",
  "runbook": "step-by-step instructions for handling an alert",
  "severity": "how serious something is",
  "siem": "system collecting logs from everywhere for search and alerts",
  "sigma": "common format to write detection rules for many SIEMs",
  "spl": "Splunk's search language",
  "spoofing": "faking identity, like fake sender or fake ARP reply",
  "subnet": "small group cut from a bigger network",
  "sysmon": "Microsoft tool logging detailed Windows activity",
  "telemetry": "detailed activity data collected from systems",
  "threat hunting": "searching for hidden attackers before alerts fire",
  "tls": "encryption that makes HTTPS private",
  "triage": "checking an alert step by step to decide seriousness",
  "true positive": "alert is real bad activity",
  "tunneling": "hiding data inside another protocol, like DNS",
  "vulnerability": "a weakness attackers can exploit",
  "yara": "tool to find files matching patterns",
};

export function glossaryFor(text: string, limit = 8): { term: string; meaning: string }[] {
  const lower = ` ${text.toLowerCase()} `;
  const found: { term: string; meaning: string }[] = [];
  for (const [term, meaning] of Object.entries(GLOSSARY)) {
    if (lower.includes(term)) found.push({ term, meaning });
    if (found.length >= limit) break;
  }
  return found;
}

// ---- Question helpers: simple meaning, hint, simple answer ---------------
const SIMPLE_WORDS: [RegExp, string][] = [
  [/\bindicate(s|d)?\b/gi, "show"],
  [/\bsuggest(s)?\b/gi, "mean"],
  [/\bverdict\b/gi, "your decision"],
  [/\bdistinguish\b/gi, "tell the difference between"],
  [/\bmitigat\w+\b/gi, "stopped or reduced"],
  [/\bexfiltrat\w+\b/gi, "stealing data out"],
  [/\benumerat\w+\b/gi, "listing/collecting details"],
  [/\bsuspect(ed)?\b/gi, "think is bad"],
  [/\bobserved\b/gi, "seen"],
  [/\bapproximately\b/gi, "about"],
  [/\butilis\w+\b/gi, "use"],
  [/\bprior to\b/gi, "before"],
  [/\bin order to\b/gi, "to"],
];

export function simplify(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SIMPLE_WORDS) out = out.replace(pattern, replacement);
  return out;
}

export function simpleMeaning(question: string): string {
  const q = simplify(question.trim());
  const lower = q.toLowerCase();
  let guide = "Answer in short, simple sentences. First say the main point, then give one example or evidence.";
  if (lower.startsWith("why")) guide = "They want the reason. Start your answer with 'Because...'.";
  else if (lower.startsWith("how many") || lower.startsWith("how much"))
    guide = "They want a number. Calculate slowly, then say how you got it.";
  else if (lower.startsWith("how do") || lower.startsWith("how would") || lower.startsWith("how can"))
    guide = "They want your steps, in order. Say step 1, step 2, step 3.";
  else if (lower.startsWith("which")) guide = "They want you to choose/name the correct one, then say why.";
  else if (lower.includes("difference")) guide = "They want both sides compared. Say: 'X is..., but Y is...'.";
  else if (lower.startsWith("what")) guide = "They want a clear definition or identification, with one example.";
  else if (lower.startsWith("name") || lower.startsWith("list"))
    guide = "They want a short list. Name each item and add one line on why it matters.";
  else if (lower.startsWith("can you") || lower.startsWith("explain"))
    guide = "They want you to teach it simply, like explaining to a new friend.";
  return `In simple words, they are asking: “${q}” ${guide}`;
}

export function hintFrom(point: string | undefined, fallback: string): string {
  const base = point ? simplify(point) : fallback;
  const first = base.split(/(?<=[.!?])\s+/)[0] ?? base;
  return `Think about this from the lesson: ${first}`;
}

export function simpleAnswer(answer: string): string {
  const sentences = simplify(answer.trim()).split(/(?<=[.!?])\s+/).filter(Boolean);
  const picked = sentences.slice(0, 2).join(" ");
  return picked || simplify(answer);
}

// ---- "If you get stuck" help, matched to the lab type --------------------
export function stuckHelp(labText: string): string[] {
  const t = labText.toLowerCase();
  const help: string[] = [];
  if (t.includes("wireshark")) {
    help.push(
      "Wireshark shows no packets? Check you selected the correct interface (Wi-Fi or Ethernet you actually use), then browse a website while capturing.",
      "Filter shows red/error? Filters are case-sensitive in places — copy the filter exactly, including spaces around ==.",
      "Too many packets? Stop capture first (red square), then apply the filter. Analysing a running capture is confusing.",
    );
  }
  if (/\b(linux|terminal|grep|ssh|bash|chmod|sudo|\/var\/log)\b/.test(t)) {
    help.push(
      "“Permission denied”? The file needs admin rights — add sudo before the command, or check file permissions with ls -l.",
      "“Command not found”? Check spelling, and whether the tool is installed. Press Tab to auto-complete command/file names.",
      "Stuck in a pager (less/top)? Press q to quit. Stuck in nano? Ctrl+O saves, Ctrl+X exits.",
    );
  }
  if (/\b(windows|event viewer|powershell|registry|task manager|regedit)\b/.test(t)) {
    help.push(
      "Event Viewer list empty? Clear the filter, check the time range, and confirm you opened Windows Logs → Security (not Application).",
      "PowerShell says access denied? Right-click PowerShell → Run as administrator, then run the command again.",
      "Cannot find a setting? Use Win+R and type the exact tool name (eventvwr.msc, regedit, powershell) instead of searching menus.",
    );
  }
  if (/\b(splunk|spl|sentinel|kql|wazuh|siem|dashboard)\b/.test(t)) {
    help.push(
      "No results? First widen the time range (Last 24 hours / Last 7 days), then remove filters one by one until results appear.",
      "Field name not working? Field names differ per lab — click an event and copy the exact field name shown there.",
      "Query error? Check pipes | and brackets. Build the query one line at a time and run after each line.",
    );
  }
  if (/\b(tryhackme|letsdefend|browser|website|virustotal|email)\b/.test(t)) {
    help.push(
      "Page/machine not loading? Wait 2 minutes for lab machines, refresh once, and check your internet connection.",
      "Answer not accepted? Re-read the question for exact format (case, spaces, file path). The room text usually contains the clue.",
      "Never click real phishing links or open suspicious attachments for practice — headers and reputation checks only.",
    );
  }
  if (help.length === 0) {
    help.push(
      "Stuck on a word? Check the “Hard words in this lesson” box at the top of this lesson.",
      "Do one step at a time and tick it off. If a step fails, note the exact error message — that message is your best clue.",
      "Still stuck after 15 minutes? Write the doubt in History → Revision notes and move to the next step. Return with fresh eyes.",
    );
  }
  return help.slice(0, 4);
}

// ---- Every question rewritten in short, simple English -------------------
// [simple quiz question, simple interview question]. The original technical
// wording is still shown under it, so the learner recognises it in interviews.
export const SIMPLE_QUESTIONS: Record<string, [string, string]> = {
  w1t1: ["An attacker sends fake ARP replies. Which layer is this? Which log or capture will show it?", "Attack 1: too many SYN packets flood a server. Attack 2: a phishing email steals a password. For each attack, tell the layer, the protection, and the log to check."],
  w1t2: ["How many usable host addresses are in a /27 network? Is 172.20.5.4 a private IP or a public IP?", "A computer has IP 192.168.10.130/26. What is the network address? What is the broadcast address? What is the usable range? Is .190 in the same subnet?"],
  w1t3: ["Why does DNS mostly use UDP? Many SYN packets come, but no ACK comes back. What does that mean?", "In a packet capture, how do you know if it is a SYN scan or a SYN flood? What is the difference?"],
  w1t4: ["A normal user computer connects out to port 3389 (RDP). Why should you check this?", "Name 5 ports a normal user computer should not connect out to. For each port, say why it is risky."],
  w1t5: ["One computer sends hundreds of DNS questions. The names are very long and look random. What is probably happening?", "How do you know if DNS is being used to steal data? How is it different from normal busy DNS use?"],
  w1t6: ["In the ARP table, two different IPs suddenly have the same MAC address. What may be happening?", "Two users say: 'That bad traffic was not me.' They share one public NAT IP. How do you find who really did it?"],
  w1t7: ["A user saw a certificate warning. The user clicked 'continue' anyway. Which attack becomes possible now?", "All traffic is encrypted, so you cannot read it. Name 6 other things you can still check to find attacks."],
  w1t8: ["Write a Wireshark filter. It must show only DNS questions from one IP address.", "Write a filter for SYN packets with no ACK. Then explain: what does the result tell you?"],
  w2t1: ["Web traffic is HTTPS and goes through a proxy. What can the SOC still see? What is hidden?", "A user clicked a phishing link. What does the firewall log prove? What does the proxy log prove? What does the VPN log prove?"],
  w2t2: ["At 3 AM, one internal computer suddenly sends a lot of data out. What are your first 3 checks?", "A printer is the number 2 computer sending data out. That is strange. What are possible reasons? What will you check?"],
  w2t3: ["In logs, how do you know if a scan is from your own vulnerability scanner or from an attacker?", "A UDP scan shows most ports as 'open|filtered'. Why is the answer not clear? How do you get a sure answer?"],
  w2t4: ["A computer contacts the same external IP every 60 seconds. Each time it sends only 200 bytes. Is this bad? What will you do next?", "Attackers add random delays (jitter) to beaconing. How does this make detection hard? What method still works?"],
  w2t5: ["One computer tried to connect to 50 different IPs on port 445. All were denied. What is it probably doing?", "What can NetFlow prove that a packet capture cannot? What can a packet capture prove that NetFlow cannot?"],
  w2t6: ["Is 192.168.1.70 in the same /26 subnet as 192.168.1.100? Show your calculation.", "How many /27 subnets fit inside one /24? What is the address range of the third /27 subnet?"],
  w2t7: ["Explain step by step: you type a website name and press Enter. What happens until the page opens?", "Explain DHCP DORA in simple steps. Then give one DHCP attack and how you will detect it."],
  w3t1: ["What is the difference between > and >> in Linux? Why is this important for log files?", "You reach a Linux server that may be hacked. Which 6 commands will you run first? Why in that order?"],
  w3t2: ["A script in /tmp is owned by root and has SUID set. Why is this a danger sign?", "Someone set chmod 777 on a website folder. Explain the risk step by step. What can an attacker do?"],
  w3t3: ["The web server (Apache) started a bash shell. What probably happened?", "A process is running, but its program file was deleted. How do you prove which program it came from?"],
  w3t4: ["Which log file shows sudo commands? Which message shows who ran sudo?", "In an SSH successful login log line, which fields are most important? What will you check next?"],
  w3t5: ["Write one command: count failed logins for each user from auth.log.", "Write commands to count failed logins for each source IP from auth.log. Show the top 5 IPs. Explain each pipe step."],
  w3t6: ["A new SSH key appears in authorized_keys. Nobody knows who added it. Why do we treat this as attacker persistence?", "An SSH server is open to the internet. Give 6 settings to make it safe. For each setting, say which attack it stops."],
  w3t7: ["How do you make a Linux script run automatically every hour?", "Explain the logic of a script: if failed logins are more than 50 in one hour, send an alert. Perfect syntax is not needed."],
  w4t1: ["Word (WINWORD.EXE) started PowerShell with a hidden encoded command. Is this bad? Give your decision and reason.", "Explorer started cmd.exe. Then cmd.exe started PowerShell with -enc. Is this bad? List the evidence you will collect."],
  w4t2: ["Which Event ID shows a user was added to Domain Admins? Where will you look for it?", "Name 5 Event IDs that should create a high-severity alert in any SOC. For each one, say why."],
  w4t3: ["First many 4625 events with Logon Type 10. Then one 4624 with Logon Type 10. Explain what happened, step by step.", "Many failed Type 3 logins hit a file server. Then one Type 3 login succeeds. Which attack is this? What will you do next?"],
  w4t4: ["Which Sysmon event catches Mimikatz touching LSASS memory?", "Windows Security log and Sysmon: what does each one miss that the other one catches?"],
  w4t5: ["A new member was added to Domain Admins at 3 AM. Why do we wake up the team immediately?", "An admin logs into a normal user computer with Domain Admin password. MFA is on. Why is this still dangerous?"],
  w4t6: ["Why does stopping NTLM help security? Why do long service-account passwords help? Which attacks do they stop?", "Golden Ticket vs Silver Ticket: how much power does each give? How do you detect each? How do you remove each?"],
  w4t7: ["You see powershell -enc with long base64 text. How do you decode it? What will you look for inside?", "Decode a PowerShell -enc command. List what information you will write in the ticket."],
  w5t1: ["Ransomware locks shared files. Which parts of CIA are hurt: confidentiality, integrity, or availability? In what order?", "Classify each control: MFA, SIEM, backups, security training. Is it preventive, detective, or corrective? Why?"],
  w5t2: ["A user approved an MFA request on the phone. But the user did not start that login. What will you do immediately?", "Password plus SMS code vs passkey: which attacks does each one stop? Which attacks can still succeed?"],
  w5t3: ["A stealer and a RAT are different. How does your SOC response change for each one?", "RAT, stealer, loader, ransomware: for each type, what is your first response priority?"],
  w5t4: ["An email from ceo@yourcompany-secure.com asks Finance to send money urgently. What are your steps?", "SPF, DKIM, and DMARC all pass. Still, the user clicked and entered password and MFA. What probably happened? What are your steps?"],
  w5t5: ["A website stores your password as a hash. Why can the website not decrypt it and email your password to you?", "Why do we add salt and use a slow hash for passwords? Why is plain SHA-256 not enough?"],
  w5t6: ["Malware often uses self-signed certificates for C2. How does this help the SOC detect it?", "A self-signed certificate is on an internal tool. Another is on external C2 traffic. How does context change your decision?"],
  w5t7: ["A vulnerability has CVSS 9.8. But the system is isolated with no network. How does the real risk change?", "System A: CVSS 9.8, no exploit, isolated. System B: CVSS 7.5, known exploited, open to internet. Which do you patch first? Why?"],
  w6t1: ["Which TryHackMe room are you doing now? What did the last room teach you to detect?", "What did the SOC Level 1 path teach you that only reading theory cannot teach?"],
  w6t2: ["An attacker dumps LSASS memory to steal credentials. What is the MITRE tactic? What is the technique?", "Map each step to MITRE: phishing document, then PowerShell, then LSASS dump, then RDP to server, then ransomware. Give tactic and technique for each step."],
  w6t3: ["In the Cyber Kill Chain, where does MFA stop the attack? Where does MFA not help?", "MFA, EDR, email filtering, and backups: at which Kill Chain step does each one break the attack?"],
  w6t4: ["An alert fires on a domain controller at 2 AM. Before escalating, what information will you collect?", "An alert fires on a domain controller at 2 AM. There is no change ticket. What will you do in the first 15 minutes?"],
  w6t5: ["A rule fires 500 times a day. All alerts are benign. Apart from disabling the rule, what options do you have?", "A rule makes 500 alerts a day. 99% are benign, but it catches real brute force. What is your tuning plan?"],
  w6t6: ["What 5 things does L2 need in your escalation, so they do not need to ask you again?", "What does a perfect L1 to L2 escalation contain? List all parts."],
  w6t7: ["Rewrite this sentence like a SOC analyst: 'Hacker attacked the server badly.' Use facts: who, what, when, evidence.", "Rewrite in 2 lines like a SOC analyst: 'Server hacked badly last night, fixed now.'"],
  w7t1: ["In Splunk, what is the difference between source and sourcetype?", "Define index, source, sourcetype, and host in Splunk. Give one example for each."],
  w7t2: ["Write SPL: find users with more than 20 failed logons in one hour.", "Write SPL: users with more than 20 failed logons and at least one success in the last hour. Group by source IP."],
  w7t3: ["Which two log sources together prove a user received a phishing email and also clicked the link?", "Prove a user received a phish, clicked it, and ran the file. Which log source proves each step?"],
  w7t4: ["On a night shift, which 4 dashboard panels will you watch? Why each one?", "Design a 4-panel SOC shift dashboard. Explain why each panel is needed."],
  w7t5: ["Why is 'many 4625, then one 4624, same user and IP' a stronger alert than only failures or only success?", "Design a detection for password spraying. Give logic, threshold, false positive reasons, and tuning ideas."],
  w7t6: ["A brute-force attack succeeded one time. After that, nothing happened. Will you still escalate? Why?", "Brute force succeeded once, then silence. Escalate or close? Defend your decision with reasons."],
  w7t7: ["In Splunk, what does the fields command do? When do you use it?", "In Splunk, when do you use fields, when table, and when stats? Give one example for each."],
  w8t1: ["In Microsoft Sentinel, which table holds Windows Security events? How do you query them?", "In Sentinel, where do Windows logons land? Where do Entra sign-ins land? Where do firewall logs land?"],
  w8t2: ["Write KQL: count failed logons for each account in the last 24 hours.", "Write KQL: failed logons for each account and source IP, last 24 hours, top 10 only."],
  w8t3: ["Password spraying tries few passwords on many users. How does it avoid account lockout?", "Design a password-spray hunt using KQL logic. Also name false positive reasons."],
  w8t4: ["The From address says bank.com. But Return-Path says random-domain.ru. What do you conclude?", "From is ceo@company.com. Reply-To is ceo@company-secure.com. DMARC fails. Give your verdict and your steps."],
  w8t5: ["An email passes SPF, DKIM, and DMARC. Still, it is phishing. How is this possible?", "Explain SPF, DKIM, and DMARC in one simple line each. Then explain how phishing can still pass all three."],
  w8t6: ["Only 2 of 72 antivirus engines flag a file on VirusTotal. Is the file bad? What else will you check?", "A file hash is unknown to VirusTotal. The file is unsigned, sits in AppData, and beacons out. Explain your verdict process step by step."],
  w8t7: ["A user clicked a link and entered credentials on a fake login page. What are your first 4 actions, in order?", "A user entered credentials on a fake login page 20 minutes ago. Give your actions in correct order."],
  w9t1: ["What are the three Wazuh components? What does each component do?", "Explain your Wazuh lab design. For each component, say one job it does."],
  w9t2: ["A Wazuh agent shows 'never connected'. What are your troubleshooting steps, in order?", "A Wazuh agent shows active. But no Windows Security events are coming. What will you check, in order?"],
  w9t3: ["In Wazuh, what is the difference between a decoder and a rule?", "In Wazuh, explain decoder, rule, and active response. How are they different?"],
  w9t4: ["In your simulations, which action produced no alert? What rule will you add to catch it?", "How do you know your detections actually work? How do you test them?"],
  w9t5: ["Why is file integrity monitoring on a web server upload folder a high-value detection?", "For file integrity monitoring on a web server: which folders will you watch? Which changes matter? How will you set severity?"],
  w9t6: ["Explain your home lab design in 60 seconds, out loud, in simple words.", "Walk me through your home lab in 60 seconds. What did you build and what does it detect?"],
  w9t7: ["An interviewer asks: 'Tell me about your home lab.' What will you say?", "What will you build next in your lab? Why that, and what will it teach you?"],
  w10t1: ["Why do we isolate an infected computer from the network instead of switching it off immediately?", "A ransomware report comes in. What will you do in the first 10 minutes, in order? Give reasons."],
  w10t2: ["An EDR alert shows a document started a script. The script beacons to the internet. What are your actions, in order?", "In one investigation, what is the role of EDR, antivirus, and SIEM? How are they different?"],
  w10t3: ["IPS can block attacks, IDS only alerts. Still, when will you choose IDS instead of IPS?", "Read a Suricata rule out loud. Explain each field in simple words. Use the example from this lesson."],
  w10t4: ["Why is blocking one file hash weaker than detecting the attacker technique behind it?", "Why is detection based on attacker method (TTP) stronger than blocking IOCs? Explain using the Pyramid of Pain."],
  w10t5: ["What is the difference between a full case write-up and a short ticket note?", "What separates a strong case write-up from a normal ticket note?"],
  w10t6: ["In LetsDefend practice, which alert type took the longest time? What knowledge gap caused the delay?", "You get an alert type you have never seen before. How will you handle it step by step?"],
  w10t7: ["Name 5 attacker techniques you can detect in your Wazuh lab today.", "Name 5 techniques you can detect today. For each one, say which log or telemetry you need."],
  w11t1: ["Which Security+ domain is your weakest? What is your study plan for it?", "How does Security+ study help in daily SOC L1 work? Give examples."],
  w11t2: ["What are your top 3 weak areas? Which ones can cost you the most marks?", "How do you know you are ready to book the Security+ exam? What evidence will you check?"],
  w11t3: ["In your practice test, which question types took the most time? Why?", "A performance question shows many 4625 events, then one 4624. What skill is being tested? In what order will you act?"],
  w11t4: ["Is your weakest domain improving? What evidence shows it: scores, topics, or time?", "Your weakest domain score is not improving. What will you change in your study method?"],
  w11t5: ["A performance question shows many 4625 events, then one 4624. What is it testing? What is the correct answer pattern?", "Put these actions in correct order and justify: isolate host, reset password, preserve logs, notify management, reimage."],
  w11t6: ["CloudTrail and VPC Flow Logs: what does each one prove in an AWS investigation?", "CloudTrail, VPC Flow Logs, and GuardDuty: what does each one prove in an investigation?"],
  w11t7: ["Explain your 3 weakest topics out loud, without notes, in simple words.", "Explain your three weakest topics out loud, no notes. Do it now, with a timer."],
  w12t1: ["A recruiter reads your resume for 10 seconds. Can they see proof of hands-on skill? Where?", "Sell your IT-support background as SOC preparation. You have 30 seconds."],
  w12t2: ["An interviewer opens your portfolio. What do they see first? Is it your strongest work?", "What will an interviewer see first in your portfolio? What question should it make them ask you?"],
  w12t3: ["Many 4625 failed logins come from one IP. Walk me through your investigation. Say it out loud now.", "Many 4625 failed logins come from one IP. Walk me through it out loud in 60 seconds."],
  w12t4: ["Give your 60-second answer: 'Tell me about yourself' for a SOC role.", "Tell me about yourself for a SOC L1 role. 60 seconds, with clear structure: past, skills, lab, goal."],
  w12t5: ["Which 5 companies did you apply to this week? What is your follow-up plan for each?", "How are you organising your job search like an analyst: tracking, evidence, follow-up?"],
  w12t6: ["A user says: 'My files are renamed and there is a ransom note.' What will you do in the first 10 minutes?", "Files are renamed with a ransom note on a user computer. What will you do in the first 10 minutes, in order?"],
  w12t7: ["While applications are running, what does your study week look like?", "After finishing this course, what are you learning right now? How do you keep improving?"],
  w13t1: ["Your threat hunt found zero hits. Before saying 'we are clean', what must you check?", "Design a hunt for credential dumping. There is no alert to start from. Where will you look and what pattern will you search?"],
  w13t2: ["A rule has 98% false positives, but it catches a critical technique. Keep it, tune it, or retire it? How do you decide?", "Walk a detection from idea to production. What quality checks will you do at each stage?"],
  w13t3: ["Your SOC uses Splunk today. Why write Sigma rules instead of only SPL?", "Write Sigma logic: rundll32 runs a DLL from AppData. Which fields will you match? What is the condition?"],
  w13t4: ["Your YARA rule matches 4,000 files across the company. What went wrong? How will you fix the rule?", "Sigma, YARA, and Suricata: what does each one match? Where is each one deployed?"],
  w13t5: ["A file has high entropy, no imports, and a random name. What does this suggest? What is your next step?", "You have 30 minutes for SOC malware triage. What are your steps? What will you deliver at the end?"],
  w13t6: ["Management asks: 'Are we covered for ransomware?' Answer properly using MITRE ATT&CK.", "How do you measure ATT&CK coverage honestly, without exaggerating?"],
  w13t7: ["Walk me through a detection you built: from idea to tested rule. Practise out loud for 3 minutes.", "Present your capstone detection: technique, telemetry, logic, testing, and tuning."],
  w14t1: ["A manager wants the infected laptop wiped and reimaged immediately. What will you do first? How will you explain it simply?", "Explain order of volatility. On a live compromised computer, what evidence will you collect first, and why?"],
  w14t2: ["Why does Kerberoasting not need admin rights? Why is it hard to see without 4769 logging?", "Kerberoasting vs AS-REP roasting: what does the attacker need, what logs show it, and how do you defend?"],
  w14t3: ["You confirm DCSync from a workstation. What is compromised? What will you reset, and in what order?", "Pass-the-Hash, Pass-the-Ticket, and Golden Ticket: what artefact is abused in each? How do you detect and fix each?"],
  w14t4: ["EDR shows certutil downloading a file from a paste site. Word started it. Give verdict, MITRE mapping, and first 4 actions.", "EDR alert: certutil download started by Word. Give your full investigation and actions, step by step."],
  w14t5: ["GuardDuty reports credential exfiltration from an EC2 instance. What will you do in the first hour, step by step?", "An AWS access key leaked on GitHub. What will you do in the first hour, step by step?"],
  w14t6: ["MFA was completed, yet the account was taken over. Explain how. What telemetry proves it?", "MFA was satisfied, but the account was still taken over. Explain the mechanism, the telemetry, and containment."],
  w14t7: ["Present your capstone in 5 minutes: what happened, how you found it, what you did, and what changed after.", "Present your capstone incident in 5 minutes, like a real IR report summary."],
};
