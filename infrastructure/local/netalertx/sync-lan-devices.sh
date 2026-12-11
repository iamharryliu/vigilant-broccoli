#!/usr/bin/env bash
# Sweeps the Mac's LAN and writes leases/dnsmasq.leases for NetAlertX's DHCPLSS plugin.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INTERFACE="${LAN_INTERFACE:-en0}"
LEASE_TTL_SECONDS=3600

IP="$(ipconfig getifaddr "$INTERFACE")"
SUBNET="${IP%.*}.0/24"

# The sweep fills the ARP cache; arp -an then supplies the MACs, with no root needed.
nmap -sn -n "$SUBNET" >/dev/null
EXPIRY=$(($(date +%s) + LEASE_TTL_SECONDS))

mkdir -p "$DIR/leases"
# arp prints MAC octets unpadded (e8:9e:b4:1:82:3f); leases need two digits each.
arp -an -i "$INTERFACE" |
  awk -v expiry="$EXPIRY" '
    /incomplete/ || /ff:ff:ff:ff:ff:ff/ { next }
    {
      ip = substr($2, 2, length($2) - 2)
      split($4, o, ":")
      if (length(o) != 6 || ip ~ /^2(2[4-9]|3[0-9])\./) next
      mac = sprintf("%02s:%02s:%02s:%02s:%02s:%02s", o[1], o[2], o[3], o[4], o[5], o[6])
      gsub(/ /, "0", mac)
      print expiry, mac, ip, "*", "*"
    }' >"$DIR/leases/dnsmasq.leases.tmp"
mv "$DIR/leases/dnsmasq.leases.tmp" "$DIR/leases/dnsmasq.leases"

wc -l <"$DIR/leases/dnsmasq.leases" | xargs echo "devices written:"
