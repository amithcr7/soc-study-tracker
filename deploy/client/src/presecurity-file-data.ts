/* Pre Security merged file content (Amith uploaded
   Pre_Security_lessons_for_all_7_modules.txt, 2026-12-31:
   "Ee file content Pre Security ge add maadi").
   7 sections, 31 modules, each idea + task + answer + quiz,
   mapped by module number/title to existing lessons
   (31 lessons + 6 recaps = 37). Answers stay hidden in the UI
   until the learner writes a response. Safety: run practical
   tasks only on your own computer or a built-in practice lab. */

export interface PsFileTask {
  idea: string;
  task: string;
  answer: string;
  quizQ: string;
  quizA: string;
}

export const PS_FILE_TASKS: Record<string, PsFileTask> = {
  "ps-m1t1": { idea: "Defenders prevent, detect and respond to attacks. A Security Operations Center (SOC) watches logs and alerts.", task: "An account has 20 failed logins at 2 am, then one success. What happened?", answer: "Likely password guessing. Disable or reset the account, end its sessions, check its activity and enable multi-factor authentication (MFA).", quizQ: "What is a log?", quizA: "A record of events." },
  "ps-m1t2": { idea: "Ethical hackers find weaknesses before criminals do, with written permission and a defined scope.", task: "A practice site opens /admin without a login. What is wrong?", answer: "Missing access control. The server must check who is asking.", quizQ: "What do you need before testing?", quizA: "Permission." },
  "ps-m1t3": { idea: "SOC analysts investigate alerts, penetration testers test systems, incident responders contain attacks and bug bounty hunters report flaws.", task: "Pick a role and list two skills to practise.", answer: "Example: SOC analyst, networking and log reading.", quizQ: "Who usually checks alerts first?", quizA: "A SOC analyst." },
  "ps-m2t1": { idea: "The CPU runs instructions, RAM holds data in use, storage keeps files and the network card connects to other devices.", task: "Find your CPU, RAM and storage size in system settings.", answer: "Answers depend on the device.", quizQ: "Which memory is cleared at power off?", quizA: "RAM." },
  "ps-m2t2": { idea: "Desktops, laptops, phones, servers and embedded devices are built for different jobs.", task: "Classify a router, a smart TV and a web host machine.", answer: "Router and TV are embedded devices; the web host is a server.", quizQ: "What provides services to other computers?", quizA: "A server." },
  "ps-m2t3": { idea: "A client sends a request and a server sends a response.", task: "In a browser, open developer tools, choose Network and reload a page of your own site.", answer: "The browser is the client; the listed entries are its requests and the responses.", quizQ: "Who starts the request?", quizA: "The client." },
  "ps-m2t4": { idea: "A hypervisor lets one physical computer run several virtual machines, each with its own operating system.", task: "Name a reason to practise in a virtual machine.", answer: "It separates experiments from your main system, and snapshots let you roll back.", quizQ: "What manages virtual machines?", quizA: "A hypervisor." },
  "ps-m2t5": { idea: "Cloud means renting computing over the internet. IaaS gives machines, PaaS a platform and SaaS a ready application. Security is shared between provider and customer.", task: "Classify web email and a rented virtual server.", answer: "SaaS and IaaS.", quizQ: "Who must protect your account password?", quizA: "You." },
  "ps-m3t1": { idea: "The operating system manages hardware, files, programs and users.", task: "Name three operating systems.", answer: "For example Windows, Linux and Android.", quizQ: "What is the core of an operating system called?", quizA: "The kernel." },
  "ps-m3t2": { idea: "Windows uses drives, folders, user accounts and services. Task Manager shows running processes and Event Viewer shows logs.", task: "Open Task Manager and find the process using the most memory.", answer: "Answers vary.", quizQ: "Where are security logs read?", quizA: "Event Viewer." },
  "ps-m3t3": { idea: "The terminal runs typed commands: pwd shows where you are, ls lists files, cd moves and cat reads a file.", task: "List all files, including hidden ones.", answer: "ls -a", quizQ: "Which command shows the current folder?", quizA: "pwd" },
  "ps-m3t4": { idea: "In Command Prompt, cd shows or changes folder, dir lists files, type reads a file and ipconfig shows network settings.", task: "Find your computer\u2019s IPv4 address.", answer: "Run ipconfig and read the IPv4 Address line.", quizQ: "Which command lists files?", quizA: "dir" },
  "ps-m3t5": { idea: "Install updates, use strong unique passwords, give users only the access they need and keep a firewall on.", task: "Should daily browsing use an administrator account?", answer: "No. A standard account limits the damage.", quizQ: "What is giving minimum access called?", quizA: "Least privilege." },
  "ps-m4t1": { idea: "Computers store data as bits, 0 or 1. Eight bits make a byte. Hexadecimal is a shorter way to write binary.", task: "Convert binary 1010 to decimal.", answer: "10, which is A in hexadecimal.", quizQ: "How many bits are in a byte?", quizA: "8" },
  "ps-m4t2": { idea: "Encoding changes the format of data, for example ASCII, UTF-8 and Base64. It is not encryption, because no secret key is needed.", task: "Decode the Base64 text aGVsbG8=.", answer: "hello", quizQ: "Does Base64 hide secrets safely?", quizA: "No." },
  "ps-m4t3": { idea: "Python is a readable language often used to automate security work.", task: "What does this print?  logs = ['ok', 'fail', 'fail'] print(logs.count('fail'))", answer: "2", quizQ: "Which function shows output?", quizA: "print" },
  "ps-m4t4": { idea: "JavaScript makes web pages interactive. Checks in the browser can be bypassed, so the server must check too.", task: "What does console.log(2 + '2') show?", answer: "22, because the number is joined to the text.", quizQ: "Is browser validation enough?", quizA: "No." },
  "ps-m4t5": { idea: "Databases store data in tables, and SQL reads and changes it. Parameterised queries help stop SQL injection.", task: "Get all usernames from a table called users.", answer: "SELECT username FROM users;", quizQ: "Which keyword filters rows?", quizA: "WHERE" },
  "ps-m5t1": { idea: "A network connects devices to share data. An IP address identifies a device on a network and a MAC address identifies a network interface.", task: "Is 192.168.1.10 public or private?", answer: "Private.", quizQ: "What is the largest network of networks?", quizA: "The internet." },
  "ps-m5t2": { idea: "A LAN covers a small area. Switches connect its devices, routers link it to other networks and DHCP hands out IP addresses.", task: "Which device connects your home network to the internet?", answer: "The router.", quizQ: "What assigns IP addresses automatically?", quizA: "DHCP." },
  "ps-m5t3": { idea: "Seven layers from bottom to top: Physical, Data Link, Network, Transport, Session, Presentation, Application.", task: "Which layers handle IP and TCP?", answer: "IP is layer 3, TCP is layer 4.", quizQ: "What is layer 7?", quizA: "Application." },
  "ps-m5t4": { idea: "Data is split into packets, which travel inside frames on each local link. TCP checks delivery; UDP does not, so it has less overhead.", task: "Order the TCP handshake: ACK, SYN, SYN-ACK.", answer: "SYN, SYN-ACK, ACK.", quizQ: "Which uses MAC addresses, a frame or a packet?", quizA: "A frame." },
  "ps-m5t5": { idea: "Firewalls filter traffic, VPNs create encrypted tunnels, port forwarding exposes an internal service and VLANs separate networks.", task: "What is the risk of forwarding remote desktop to the internet?", answer: "Attackers can reach and attack the login. Use a VPN instead.", quizQ: "What filters traffic by rules?", quizA: "A firewall." },
  "ps-m6t1": { idea: "DNS turns names into records. A gives IPv4, AAAA gives IPv6, CNAME an alias and MX mail servers. Answers are cached for a time called TTL.", task: "Run nslookup example.com and find an address.", answer: "The addresses listed under the name.", quizQ: "Which record is for email?", quizA: "MX." },
  "ps-m6t2": { idea: "HTTP uses requests and responses. GET reads, POST sends data. Status 200 is success, 404 not found and 500 a server error. HTTPS encrypts the traffic.", task: "What does status 403 mean?", answer: "Forbidden: the server refuses access.", quizQ: "Which keeps a user logged in, often?", quizA: "A session cookie." },
  "ps-m6t3": { idea: "HTML gives structure, CSS style and JavaScript behaviour in the browser. A back end runs logic and uses a database.", task: "Should a secret key be placed in front-end JavaScript?", answer: "No. Visitors can read it.", quizQ: "What gives a page its structure?", quizA: "HTML." },
  "ps-m6t4": { idea: "The browser looks up the name with DNS, connects, sets up encryption for HTTPS, sends a request and shows the response.", task: "Order these: page shown, DNS lookup, HTTP request, connection.", answer: "DNS lookup, connection, HTTP request, page shown.", quizQ: "What can spread traffic across servers?", quizA: "A load balancer." },
  "ps-m7t1": { idea: "Confidentiality keeps data private, Integrity keeps it correct and Availability keeps it usable.", task: "Which is broken when a site is flooded and goes down?", answer: "Availability.", quizQ: "Changing exam marks breaks what?", quizA: "Integrity." },
  "ps-m7t2": { idea: "Symmetric encryption uses one key; asymmetric uses a public and private pair. Hashing is one way. Passwords need salted, slow hashes such as Argon2 or bcrypt.", task: "Should a website store passwords as plain text?", answer: "No. Store salted password hashes.", quizQ: "Can a hash be decrypted?", quizA: "No, though weak passwords can be guessed." },
  "ps-m7t3": { idea: "A permitted test follows steps: agree the scope, gather information, find weaknesses, prove them safely and report.", task: "You find a flaw on a site outside your scope. What do you do?", answer: "Stop testing it. Report it through its official disclosure channel if there is one.", quizQ: "What comes first?", quizA: "Permission and scope." },
  "ps-m7t4": { idea: "Incident response: prepare, detect, contain, remove, recover and learn.", task: "A laptop is running unknown software that sends data out. What first?", answer: "Isolate it from the network, keep it powered if possible and tell the security team.", quizQ: "Why review after an incident?", quizA: "To stop it happening again." },
};

export const PS_FILE_TASK_COUNT = Object.keys(PS_FILE_TASKS).length;
export const PS_SAFETY_LINE =
  "Run practical tasks only on your own computer or a built-in practice lab.";
