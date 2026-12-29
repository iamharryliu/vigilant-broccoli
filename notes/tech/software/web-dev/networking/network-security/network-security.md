# Network Security

## Table of Contents

- [Lingo](./network-security-lingo.md)
- [Application Security Layers](./application-security-layers.md)
- [Access Methods](#access-methods)
- [Security Classification Mapping](#security-classification-mapping)
- [General Guidelines](#general-guidelines)
- [Types of Authentication](#types-of-authentication)
- [MFA Methods (Strongest to Weakest)](#mfa-methods-strongest-to-weakest)
- [Recommended MFA by Audience](#recommended-mfa-by-audience)
- [Account Recovery](#account-recovery)
- [Account Hardening Checklist](#account-hardening-checklist)
- [Wi-Fi Security Protocols](#wi-fi-security-protocols)
- [Password Hashing and Encryption](#password-hashing-and-encryption)
  - [Password Hashing](#password-hashing)
  - [Encryption and General-Purpose Hashes](#encryption-and-general-purpose-hashes)
- [Types of Vulnerabilities](#types-of-vulnerabilities)
- [Types of Attacks](#types-of-attacks)
- [Network Tools](#network-tools)
  - [Network Analysis](#network-analysis)
  - [Network Scanning](#network-scanning)
  - [OSINT](#osint)
  - [Password Cracking](#password-cracking)
  - [Penetration Testing](#penetration-testing)
  - [Secret Scanning](#secret-scanning)
  - [Wireless Security](#wireless-security)
- [Security Hardening](./security-hardening.md)
- [References](#references)

## Access Methods

| Access Method | Description | More |
| --- | --- | --- |
| SSH Tunneling | Secure remote access and port forwarding over an encrypted SSH connection. | [ssh](../ssh.md) |
| VPN Access | Encrypted tunnel into a private network. | [WireGuard](../wireguard.md), [Tailscale](../tailscale.md) |
| Dynamic Whitelisting IP/Port Access | Grant time-boxed IP/port access on demand instead of static firewall rules. | — |
| Token Authentication (JWT) | Bearer-token format for authn/authz. | [jwt](./jwt.md) |

## Security Classification Mapping

| Sensitivity Level | Business Term | Example Use Case |
| --- | --- | --- |
| Lowest | **Public** | Public websites, press releases |
| Low | **Internal / Restricted** | Internal policies, internal emails |
| Medium | **Confidential** | Employee records, customer data (PII) |
| High | **Secret** | Trade secrets, defense logistics |
| Highest | **Highly Confidential / Top Secret** | Encryption keys, national security plans |

## General Guidelines

- Never trust user input.
- Never store secrets on a client-side application.

## Types of Authentication

| Type | Description |
| --- | --- |
| API Key | Generated key used to pass through requests to access an API. |
| OAuth | Client-side application redirects to a third-party authorization (Google, Facebook, Apple, etc.) and is granted an OAuth token. |
| SSO | On successful sign-in the user is granted an authentication token used to remember they are verified. |
| OTP | One-time password passed to the user, usually via email or SMS. |

## MFA Methods (Strongest to Weakest)

| Method | How it works | Phishing-resistant | Main weaknesses |
| --- | --- | --- | --- |
| Passkey (WebAuthn/FIDO2) | Device-held private key signs a challenge bound to the site's origin; unlocked by biometric or PIN. Synced passkeys live in the password manager or cloud account. | Yes: a fake domain gets no valid signature. | Account recovery path becomes the weak link; synced passkeys are only as safe as the cloud account; needs site support. |
| Hardware security key | Passkey stored on a physical key (YubiKey, etc.) and used via USB/NFC. | Yes | Loss without a backup key; cost. |
| TOTP (authenticator app) | Shared secret plus time yields a 6-digit code every 30s. | No: a phishing proxy can relay the code in real time. | Secret stolen from a backup or QR code; seed sits on the server so a breach leaks it; no server-side verification of the device. |
| Push approval | App prompts "Approve sign-in?" on a trusted device. | No | MFA fatigue (prompt bombing); users approve blindly unless number matching is enforced. |
| Email OTP | Code or magic link sent to the inbox. | No | Security equals the email account's; delivery delay; inbox compromise gives full access. |
| SMS OTP | Code sent as a text message. | No | SIM swap, SS7 interception, number recycling, malware reading messages; NIST classes it as "restricted". |

## Recommended MFA by Audience

| Audience | Recommendation | Why | Setup notes |
| --- | --- | --- | --- |
| Everyday user | TOTP authenticator app (passkey where a site offers it); never SMS unless it is the only option. | Free, works offline, no SIM-swap exposure, easy to set up and move between phones. | Use an app with encrypted backup (Aegis, 2FAS, or the password manager's built-in TOTP); save the recovery codes offline; secure the email account first since it resets everything else. |
| Security expert | Hardware security keys (YubiKey) as the primary factor, passkeys on the key, TOTP only as a fallback for sites without WebAuthn. | Phishing-resistant: the key refuses to sign for a lookalike domain, and the secret never leaves the hardware. | Register at least two keys (one kept in a safe place); disable SMS and email recovery where the site allows; keep the key PIN set; use a key on the email and password-manager accounts first. |

## Account Recovery

| Method | How it works | Risk | Practice |
| --- | --- | --- | --- |
| Backup second factor | A second hardware key or second TOTP device enrolled in advance. | Same exposure as the primary factor; a key stored with the first one fails together. | Keep the spare in a different physical location. |
| Identity verification | Support reviews an ID or selfie after lockout. | Slow; social-engineering target; often unavailable for small services. | Treat as a last resort, not a plan. |
| Legacy / emergency contact | Trusted person or password-manager emergency access can unlock the account after a delay. | Contact compromise; delay window an attacker can exploit. | Pick one contact, confirm the waiting period, and review yearly. |
| Recovery codes | Single-use codes issued at MFA setup that bypass the second factor. | Whoever holds them bypasses MFA; they are shown once. | Print or store offline or in the password manager; regenerate after use; never keep them in the same place as the TOTP seed. |
| Recovery email | Secondary address that receives reset links or codes. | Inherits the weaknesses of email OTP; an unprotected recovery inbox is a back door to the main account. | Use a separate address with its own strong MFA; check it is current. |
| Recovery phone | Number that receives SMS reset codes. | SIM swap and number recycling. | Remove it where an alternative exists; add a carrier SIM PIN or port-out lock if kept. |
| Security questions | Knowledge-based answers (mother's maiden name, first pet). | Answers are guessable or public. | Avoid; if forced, answer with random strings stored in the password manager. |

## Account Hardening Checklist

| Item | Why |
| --- | --- |
| App passwords and API tokens | Bypass MFA; revoke unused ones and scope the rest. |
| Authenticator seed backup | Losing the phone otherwise locks out every TOTP account; use an encrypted backup or export. |
| Breach monitoring | Alerts (Have I Been Pwned, password-manager reports) that a credential leaked so it can be rotated. |
| Email as root of trust | Every reset flows through the email account, so it gets the strongest MFA and a hardware key first. |
| Login and new-device alerts | Early notice of a takeover attempt. |
| Password manager with a strong master password | Unique password per site defeats credential stuffing; protect it with a hardware key. |
| Session and device review | Sign out unknown devices and revoke stale OAuth grants periodically. |
| SIM PIN and port-out lock | Blocks SIM swap against SMS-dependent accounts. |
| Updated OS and browser | Patches against malware that steals session cookies or reads codes. |

## Wi-Fi Security Protocols

| Protocol | Authentication | Encryption | Main weaknesses |
| --- | --- | --- | --- |
| WPA3-Personal | SAE (Dragonfly) handshake with a shared password; Protected Management Frames required. | AES-CCMP; forward secrecy per session. | Early implementations leaked via side channels and downgrade attacks (Dragonblood); transition mode lets WPA2 clients connect, so the network is only as strong as WPA2. |
| WPA3-Enterprise | 802.1X/EAP against a RADIUS server with per-user credentials; optional 192-bit mode. | AES-GCMP-256 in 192-bit mode, otherwise AES-CCMP. | Needs RADIUS and certificate infrastructure; clients that skip server-certificate validation are open to evil twins. |
| WPA2-Enterprise | 802.1X/EAP against a RADIUS server with per-user credentials. | AES-CCMP | Same certificate-validation risk; weak inner methods (MS-CHAPv2 without a validated certificate) are crackable. |
| WPA2-Personal (PSK) | Shared password; 4-way handshake derives the keys. | AES-CCMP | A captured handshake or PMKID allows offline dictionary attacks, so a short password is the weak point; no forward secrecy; KRACK (2017) key reinstallation until patched; everyone shares one password. |
| WPA | Shared password (PSK) or 802.1X. | TKIP (RC4-based) | Deprecated; TKIP is breakable and was only a stopgap for WEP hardware. |
| WEP | Shared static key. | RC4 with a 24-bit IV | Broken: the key is recoverable in minutes from captured traffic. |
| Open | None. | None (WPA3 OWE "Enhanced Open" encrypts without a password). | Anyone nearby can read unencrypted traffic and impersonate the network; captive-portal login does not encrypt anything. |

- Disable WPS: its PIN can be brute-forced regardless of the protocol.
- Use a long random passphrase for any PSK network; length matters more than complexity against offline attacks.
- Disable TKIP and WPA2/WPA3 transition mode when every client supports WPA3.

## Password Hashing and Encryption

### Password Hashing

| Algorithm | Type | How it works | Use for passwords? |
| --- | --- | --- | --- |
| Argon2id | Memory-hard KDF | Tunable memory, time and parallelism; winner of the 2015 Password Hashing Competition; resists GPU and ASIC cracking. | Yes: first choice. |
| bcrypt | Adaptive hash (Blowfish) | Cost factor slows each guess; truncates input at 72 bytes. | Yes, when Argon2id is unavailable. |
| MD5 | Fast hash | 128-bit digest; collisions are cheap to produce and billions of guesses per second run on a GPU. | No |
| PBKDF2 | Key derivation function | Iterates HMAC many times; not memory-hard, so GPUs still scale well. | Only where FIPS compliance requires it, with a high iteration count. |
| scrypt | Memory-hard KDF | Needs a large amount of RAM per guess, which limits parallel cracking. | Yes |
| SHA-1 | Fast hash | 160-bit digest; practical collisions (SHAttered, 2017). | No |
| SHA-2 (SHA-256, SHA-512) | Fast hash | Built for speed, so attackers test guesses at GPU rates. | No on its own; fine inside HMAC or PBKDF2. |

- Salt every password with a unique random value so identical passwords hash differently and precomputed rainbow tables are useless.
- A pepper is a secret key kept outside the database (HSM or secrets manager), so a stolen database alone is not enough to crack hashes.
- Hashing is one-way; encryption is reversible. Never encrypt passwords you only need to verify.

### Encryption and General-Purpose Hashes

| Algorithm | Type | Used for | Notes |
| --- | --- | --- | --- |
| AES | Symmetric block cipher (128, 192 or 256-bit keys) | Disk, file, database and TLS encryption | Use an authenticated mode (GCM); ECB leaks patterns and CBC without a MAC allows padding-oracle attacks. |
| ChaCha20-Poly1305 | Symmetric stream cipher with authentication | TLS and VPNs (WireGuard) | Fast in software on devices without AES hardware acceleration. |
| DES / 3DES | Symmetric block cipher | Legacy systems | Deprecated: DES has a 56-bit key; NIST retired 3DES in 2023. |
| ECC (ECDSA, Ed25519, X25519) | Asymmetric | Signatures and key exchange | Much smaller keys than RSA for the same strength; Ed25519 and X25519 avoid many implementation pitfalls. |
| HMAC | Keyed hash | Message integrity and API request signing | Proves the sender knew the secret; prevents the length-extension attacks of a plain `hash(key + message)`. |
| RSA | Asymmetric | Signatures, key exchange and certificates | Use 2048-bit keys or larger with OAEP or PSS padding; slow, and broken by a large quantum computer. |
| SHA-2 | Cryptographic hash | Integrity checks, signatures, certificates | SHA-256 and SHA-512 are secure; susceptible to length extension unless wrapped in HMAC. |
| SHA-3 | Cryptographic hash (Keccak sponge) | Integrity checks, alternative to SHA-2 | Not vulnerable to length extension; less hardware support than SHA-2. |

## Types of Vulnerabilities

| Vulnerability | Description |
| --- | --- |
| Permissions | Over-broad or misconfigured access rights that let users or services do more than they should. |
| Logs | Sensitive data leaked into logs, or missing/tampered logs that hide malicious activity. |
| Request Endpoints | Unauthenticated, unvalidated, or over-exposed API/HTTP endpoints that widen the attack surface. |
| People | Human factors — weak passwords, social engineering, insider mistakes — the hardest to patch. |

## Types of Attacks

| Type of Attack | Category | Description | Methods to Prevent |
| --- | --- | --- | --- |
| ARP Spoofing | Network | Forges ARP replies on a local network so traffic meant for another host is routed through the attacker. | Static ARP entries, dynamic ARP inspection, port security, encrypted transport |
| Brute Force / Password Cracking | Credential | Systematically guesses credentials; effective on short or low-entropy passwords. | Strong password policy, rate limiting, account lockout, MFA, slow hashing (bcrypt/argon2) |
| Buffer Overflow | Memory Safety | Writes past the bounds of a buffer to corrupt adjacent memory and redirect execution. | Memory-safe languages, bounds checking, ASLR, stack canaries, compiler hardening flags |
| Clickjacking | Browser | Layers an invisible frame over a page so a user's clicks land on attacker-chosen controls. | `X-Frame-Options`, CSP `frame-ancestors`, confirmation steps on destructive actions |
| Command Injection | Injection | Passes attacker input into a shell command so arbitrary commands run on the host. | Avoid shelling out, pass arguments as arrays instead of strings, allowlist input, least-privilege processes |
| Credential Stuffing | Credential | Replays username/password pairs leaked from other breaches against your login. | MFA, breached-password checks, device fingerprinting, rate limiting, CAPTCHA |
| Cross-Site Request Forgery (CSRF) | Browser | Tricks a logged-in user's browser into sending an unwanted request to a site they're authenticated on — works because cookies are sent automatically with every request to that site. | Anti-CSRF tokens, `SameSite` cookies, verify `Origin`/`Referer` headers |
| Cross-Site Scripting (XSS) | Injection | Injects malicious scripts into pages viewed by other users to steal data or hijack sessions. | Output encoding/escaping, Content Security Policy (CSP), sanitize input, `HttpOnly` cookies |
| Directory Traversal | Web | Uses `../` sequences in a path parameter to read files outside the intended directory. | Resolve and verify canonical paths, allowlist filenames, serve files by id instead of path |
| Distributed Denial of Service | Availability | Floods a service with traffic from many sources to exhaust resources and cause downtime. | Firewall, rate limiting, CDN, traffic monitoring, blacklist/whitelist, autoscaling |
| DNS Spoofing / Cache Poisoning | Network | Feeds forged DNS responses to a resolver so a hostname resolves to the attacker's server. | DNSSEC, DNS over HTTPS/TLS, trusted resolvers, short TTLs, certificate validation |
| Insecure Deserialization | Injection | Feeds crafted serialized objects to a parser that instantiates them, leading to code execution. | Avoid deserializing untrusted data, use data-only formats (JSON), schema validation, signed payloads |
| Malware | Malicious Software | Runs attacker-controlled code on a host to steal data, persist, or spread — trojans, worms, spyware, keyloggers. | Endpoint protection, patch management, least privilege, application allowlisting, restricted macros/downloads |
| Man-in-the-Middle (MITM) | Network | Intercepts or alters traffic between two parties who believe they are communicating directly. | TLS/HTTPS everywhere, certificate pinning, HSTS, avoid untrusted networks |
| Phishing / Social Engineering | Social Engineering | Manipulates people into revealing credentials or secrets via deceptive messages or sites. | Security awareness training, MFA, email filtering, domain verification (SPF/DKIM/DMARC) |
| Privilege Escalation | Post-Exploitation | Exploits flaws to gain higher access than granted. | Least privilege, patch management, input validation, audit logging |
| Prompt Injection | Injection | Hides instructions in content an LLM reads so the model ignores its own rules or leaks data through its tools. | Treat model output as untrusted, scope tool permissions, confirm side effects, separate instructions from retrieved content |
| Ransomware | Malicious Software | Encrypts data and withholds the key until a ransom is paid, often exfiltrating first for extra leverage. | Offline/immutable backups, restore drills, network segmentation, least privilege, patch management |
| Replay Attack | Protocol | Captures and re-sends valid requests/tokens to gain unauthorized access. | Nonces, timestamps, short-lived tokens, idempotency keys |
| Server-Side Request Forgery (SSRF) | Web | Tricks a server into making a request on the attacker's behalf to somewhere it shouldn't reach, like an internal-only service or a cloud metadata endpoint. | Block/allowlist outbound destinations, reject private/internal IP ranges (re-check after DNS resolution), network segmentation |
| Session Hijacking | Browser | Steals or fixates a session identifier to act as an already-authenticated user. | `HttpOnly`/`Secure` cookies, rotate session ids on login, short expiry, bind sessions to device signals |
| SQL Injection | Injection | Injects malicious SQL through unsanitized input to read or modify the database. | Parameterized queries / prepared statements, ORM, input validation, least-privilege DB accounts |
| Supply Chain Attack | Supply Chain | Compromises a dependency, build step, or vendor so malicious code ships inside trusted software. | Pinned dependencies with lockfiles, provenance/signature verification, vulnerability scanning, minimal build permissions |
| Timing Attack | Side Channel | Infers secrets by measuring how long an operation takes (e.g. char-by-char string comparison). | Constant-time comparison functions, avoid early-exit on secret comparisons, add uniform response time |
| Watering Hole | Social Engineering | Compromises a site the target group already visits and waits for them to come to it. | Patch management, browser isolation, endpoint protection, CSP and subresource integrity |
| XML External Entity (XXE) | Injection | Abuses an XML parser's external entity support to read local files or reach internal services. | Disable external entities and DTDs, prefer JSON, use hardened parser configurations |
| Zero-Day Exploit | Exploitation | Exploits a vulnerability before a patch exists, so signatures and advisories offer no cover. | Defense in depth, network segmentation, behavioural detection, rapid patch pipeline, minimal attack surface |

## Network Tools

### Network Analysis

| Tool | Description | More |
| --- | --- | --- |
| Netcat | Often referred to as the “Swiss army knife” of networking, Netcat can be used for port scanning, transferring files, and network communication. | — |
| Wireshark | Wireshark captures and analyzes network traffic, allowing security professionals to see what is happening on a network at a packet level. | [wireshark.org](https://www.wireshark.org/) |

### Network Scanning

| Tool | Description | More |
| --- | --- | --- |
| nmap | Port and host scanner for network discovery and security auditing. | [nmap](./nmap.md) |

### OSINT

| Tool | Description | More |
| --- | --- | --- |
| Sherlock | Hunts social media accounts by username across many sites. | [sherlock](./sherlock.md) |

### Password Cracking

| Tool | Description | More |
| --- | --- | --- |
| Hydra | Hydra is used to perform brute-force attacks on various protocols (SSH, FTP, HTTP, etc.) to crack login credentials. | — |
| John the Ripper | A powerful tool for cracking passwords, often used in conjunction with password dumps or hash files from compromised systems. | — |

### Penetration Testing

| Tool | Description | More |
| --- | --- | --- |
| Burp Suite | Burp Suite is used to test the security of web applications by analyzing and attacking them, including cross-site scripting (XSS) and SQL injection vulnerabilities. | — |
| Metasploit Framework | Used to develop, test, and execute exploit code. It helps security teams find and verify vulnerabilities. | — |

### Secret Scanning

| Tool | Description | More |
| --- | --- | --- |
| GitLeaks | Scans git repositories for hardcoded secrets and credentials. | [git](../../devops/git/git.md#commands) |

### Wireless Security

| Tool | Description | More |
| --- | --- | --- |
| Aircrack-ng | Aircrack-ng is a suite of tools to assess Wi-Fi network security. It includes tools for monitoring, attacking, testing, and cracking Wi-Fi networks. | — |

## References

- [Have I Been Pwned?](https://haveibeenpwned.com/)
- [Password Generator](https://passwordsgenerator.net/)
- [How to Choose a Password - Computerphile](https://www.youtube.com/watch?v=3NjQ9b3pgIg)
