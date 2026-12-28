# Networking

## Table of Contents

- [IP Addresses](./ip-address.md)
- [Network Protocols](./protocols.md)
- [URI Anatomy](#uri-anatomy)
- [DNS](#dns)
  - [Record Types](#record-types)
  - [TTL](#ttl)
- [Remote Access](#remote-access)
- [Network Security](./network-security/network-security.md)

## URI Anatomy

| Term | Description |
| --- | --- |
| Scheme | Protocol or namespace that defines how to interpret the rest (`foo`, `https`). |
| Authority | Host (`example.com`) plus optional userinfo and `:port` (`8042`); who serves the resource. |
| Path | Hierarchical location of the resource on the host (`/over/there`). |
| Query | Key-value parameters after `?` that refine the request (`name=ferret`). |
| Hash | Fragment after `#` that points at a secondary resource or section (`nose`); never sent to the server. |

```
foo://example.com:8042/over/there?name=ferret#nose
\_/   \______________/\_________/ \_________/ \__/
 |           |            |            |        |
scheme    authority      path        query     hash
```

## DNS

### Record Types

| Record | Name | Purpose |
| --- | --- | --- |
| A | Address | Maps a domain to an IPv4 address. |
| AAAA | IPv6 Address | Maps a domain to an IPv6 address. |
| CNAME | Canonical Name | Aliases one domain to another domain. |
| MX | Mail Exchange | Specifies the mail server that receives mail on behalf of the domain. |
| TXT | Text | Holds arbitrary text, such as SPF, DKIM and DMARC email-authentication policies and domain-ownership verification tokens. |

### TTL

- Every record has a TTL (time to live): the number of seconds resolvers may cache it before querying again.
- Lower the TTL (e.g. to 300) a day before changing a record so the change propagates quickly, then raise it again afterwards.

## Remote Access

| Method | Description | Best Used For |
| --- | --- | --- |
| [SSH](./ssh.md) | Encrypted remote shell, file transfer, and port forwarding. | Run commands on a remote machine or forward access to a specific service. |
| [VPN](./vpn.md) | Encrypted network connectivity between devices or networks; compares WireGuard, Tailscale, and Headscale. | Reach private services across devices or connect entire networks. |
