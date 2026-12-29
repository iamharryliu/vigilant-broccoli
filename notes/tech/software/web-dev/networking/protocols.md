# Network Protocols

How data moves between machines, from the layered model down to TCP and up through HTTP and HTTPS.

## Table of Contents

- [Layers](#layers)
- [TCP vs UDP](#tcp-vs-udp)
- [TCP](#tcp)
  - [Connection Lifecycle](#connection-lifecycle)
  - [Reliability Mechanisms](#reliability-mechanisms)
- [HTTP](#http)
  - [Request and Response](#request-and-response)
  - [Methods](#methods)
  - [Status Codes](#status-codes)
  - [Versions](#versions)
- [TLS and HTTPS](#tls-and-https)
- [Other Common Protocols](#other-common-protocols)

## Layers

Each layer wraps the data from the layer above with its own header (encapsulation) and relies on the layer below to deliver it.

| Layer | Job | Examples | Addressed By |
| --- | --- | --- | --- |
| Application | What the software says to its peer. | HTTP, DNS, SSH, SMTP, TLS | URL, hostname |
| Transport | Delivers data between processes, optionally reliably. | TCP, UDP, QUIC | Port |
| Internet | Routes packets across networks, hop by hop, best effort. | IP, ICMP | [IP address](./ip-address.md) |
| Link | Moves frames across one local network segment. | Ethernet, Wi-Fi, ARP | MAC address |

The OSI model splits the same stack into seven layers (application, presentation, session, transport, network, data link, physical); the four-layer TCP/IP model above is what real protocols follow.

## TCP vs UDP

| Property | TCP | UDP |
| --- | --- | --- |
| Connection | Handshake before data; state kept on both ends. | None; each datagram stands alone. |
| Delivery | Acknowledged, retransmitted, in order, no duplicates. | Best effort; may be lost, reordered or duplicated. |
| Flow control | Yes (receive window) and congestion control. | None built in. |
| Overhead | Higher: 20-byte header minimum, extra round trips. | Lower: 8-byte header. |
| Message shape | Byte stream with no message boundaries. | Discrete datagrams with boundaries preserved. |
| Typical Use | Web, email, SSH, databases, file transfer. | DNS lookups, video calls, games, QUIC/HTTP/3. |

## TCP

### Connection Lifecycle

A connection is identified by the 4-tuple of source IP, source port, destination IP and destination port.

| Phase | Packets |
| --- | --- |
| Open | Three-way handshake: client `SYN`, server `SYN-ACK`, client `ACK`. Costs one round trip before data flows. |
| Transfer | Data segments flow both ways, each acknowledged. |
| Close | Each side sends `FIN` and the other acknowledges it (four packets), or either side sends `RST` to abort immediately. |

After closing, the side that closed first holds the connection in `TIME_WAIT` for a short period so stray late packets cannot be mistaken for a new connection on the same 4-tuple.

### Reliability Mechanisms

| Mechanism | Description |
| --- | --- |
| Congestion control | Sender slows down when loss or delay signals a crowded network, then ramps up again. |
| Flow control | Receiver advertises a window of how many bytes it can buffer; the sender never exceeds it. |
| Retransmission | Unacknowledged segments are resent after a timeout, or sooner after repeated duplicate ACKs. |
| Sequence numbers | Every byte is numbered so the receiver can reorder segments and discard duplicates. |

## HTTP

HyperText Transfer Protocol: a stateless, text-oriented request/response protocol where a client asks for a resource and a server answers. It runs over a reliable transport (TCP, or QUIC for HTTP/3), on port 80 by default. Statelessness means the server keeps nothing between requests, so state travels in cookies, tokens or URLs.

### Request and Response

```
GET /search?q=ferret HTTP/1.1        HTTP/1.1 200 OK
Host: example.com                    Content-Type: application/json
Accept: application/json             Content-Length: 27
Cookie: session=abc123
                                     {"results":["ferret","stoat"]}
```

| Part | Request | Response |
| --- | --- | --- |
| Start line | Method, path with query, protocol version. | Protocol version, status code, reason. |
| Headers | Metadata: `Host`, `Accept`, `Authorization`, `Cookie`. | Metadata: `Content-Type`, `Set-Cookie`, `Cache-Control`. |
| Body | Optional payload (forms, JSON, uploads). | Optional payload (HTML, JSON, files). |

### Methods

| Method | Purpose | Safe | Idempotent |
| --- | --- | --- | --- |
| DELETE | Remove a resource. | No | Yes |
| GET | Read a resource. | Yes | Yes |
| HEAD | Same as GET but headers only. | Yes | Yes |
| OPTIONS | Ask what is allowed; used by CORS preflight. | Yes | Yes |
| PATCH | Partially modify a resource. | No | No |
| POST | Create or trigger processing. | No | No |
| PUT | Replace a resource entirely. | No | Yes |

Safe means read-only; idempotent means repeating the request has the same effect as sending it once, which is what makes retries safe.

### Status Codes

| Range | Meaning | Common Codes |
| --- | --- | --- |
| 1xx | Informational | `101` Switching Protocols (WebSocket upgrade). |
| 2xx | Success | `200` OK, `201` Created, `204` No Content. |
| 3xx | Redirection | `301` Moved Permanently, `302` Found, `304` Not Modified. |
| 4xx | Client error | `400` Bad Request (missing or invalid data), `401` Unauthorized (no or invalid credentials, i.e. unauthenticated), `403` Forbidden (authenticated but without permission), `404` Not Found (no such endpoint or resource), `429` Too Many Requests. |
| 5xx | Server error | `500` Internal Server Error, `502` Bad Gateway, `503` Service Unavailable, `504` Gateway Timeout. |

### Versions

| Version | Transport | Key Change |
| --- | --- | --- |
| HTTP/1.0 | TCP | One connection per request. |
| HTTP/1.1 | TCP | Persistent connections and the required `Host` header; requests on one connection still queue behind each other (head-of-line blocking). |
| HTTP/2 | TCP + TLS | Binary framing, many multiplexed streams on one connection, header compression. TCP packet loss still stalls every stream. |
| HTTP/3 | QUIC over UDP | Streams are independent so a lost packet stalls only its own stream; TLS 1.3 is built in and connections survive network changes. |

## TLS and HTTPS

HTTPS is HTTP carried inside a TLS (Transport Layer Security) session, on port 443 by default. TLS gives three guarantees: confidentiality (encryption), integrity (tampering is detected) and authentication (the server proves its identity via a certificate).

| Step | What happens |
| --- | --- |
| 1. TCP handshake | Normal `SYN`, `SYN-ACK`, `ACK`. |
| 2. ClientHello | Client sends supported TLS versions, cipher suites, a key share and the hostname it wants (SNI). |
| 3. ServerHello | Server picks the parameters, sends its key share and its certificate chain. |
| 4. Verification | Client checks the chain leads to a trusted certificate authority (CA), is unexpired and matches the hostname. |
| 5. Key derivation | Both sides derive the same symmetric session keys from the key exchange; TLS 1.3 completes this in one round trip. |
| 6. Encrypted HTTP | Requests and responses are encrypted with the fast symmetric keys. |

Asymmetric cryptography (certificates, key exchange) only authenticates the server and agrees on keys; bulk data uses symmetric encryption because it is far faster.

## Other Common Protocols

| Protocol | Transport | Purpose |
| --- | --- | --- |
| DHCP | UDP | Automatically assigns an IP address and network settings to a device. |
| DNS | UDP, TCP | Resolves hostnames to IP addresses; falls back to TCP for large answers. See [DNS](./networking.md#dns). |
| ICMP | IP | Error and diagnostic messages, such as `ping` and `traceroute`. |
| SMTP | TCP | Sends email between servers. |
| SSH | TCP | Encrypted remote shell and tunnels; see [SSH](./ssh.md). |
| WebSocket | TCP | Full-duplex messages over a connection upgraded from HTTP. |
