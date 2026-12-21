"""Fail when a Terraform firewall rule opens SSH (tcp/22) to the whole internet.

VMs reach SSH through their Cloudflare tunnel behind Access, GCP through IAP.
PENDING_TUNNEL_SSH lists the VMs not yet moved (TODO 17daeb); each migration
removes its entry, and a listed resource that no longer opens 22 fails too so
the list cannot go stale.
"""

import sys
from pathlib import Path

import hcl2

TERRAFORM_DIR = Path(__file__).resolve().parents[2] / "infrastructure" / "terraform"
SSH_PORT = 22
PUBLIC_SOURCES = {"0.0.0.0/0", "::/0"}
ALL_PROTOCOLS = {"-1", "all"}

PENDING_TUNNEL_SSH = {
    "aws_security_group.immich",
    "aws_security_group.seafile",
    "oci_core_security_list.code_server_sl",
    "oci_core_security_list.gitea_sl",
    "oci_core_security_list.rabbitmq_sl",
}


def in_range(low, high):
    # An expression (a "${...}" string) cannot be evaluated here; assume it may cover 22.
    if not isinstance(low, int) or not isinstance(high, int):
        return True
    return low <= SSH_PORT <= high


def blocks(body, name):
    """Static `name {}` blocks plus the `content` of `dynamic "name"` blocks."""
    found = list(body.get(name, []))
    for dynamic in body.get("dynamic", []):
        for content in dynamic.get(name, {}).get("content", []):
            found.append(content)
    return found


def aws_rule_opens_ssh(rule, cidr_keys):
    sources = {cidr for key in cidr_keys for cidr in rule.get(key) or []}
    if not sources & PUBLIC_SOURCES:
        return False
    protocol = str(rule.get("protocol", rule.get("ip_protocol", "")))
    return protocol in ALL_PROTOCOLS or in_range(
        rule.get("from_port"), rule.get("to_port")
    )


def oci_rule_opens_ssh(rule):
    if rule.get("source") not in PUBLIC_SOURCES:
        return False
    protocol = str(rule.get("protocol"))
    if protocol == "all":
        return True
    if protocol != "6":
        return False
    tcp_options = rule.get("tcp_options") or []
    if not tcp_options:
        return True
    options = tcp_options[0]
    destination = (options.get("destination_port_range") or [options])[0]
    return in_range(destination.get("min"), destination.get("max"))


def gcp_ports_cover_ssh(ports):
    if not ports:
        return True
    for port in ports:
        low, _, high = str(port).partition("-")
        if not low.isdigit():
            return True
        if int(low) <= SSH_PORT <= int(high or low):
            return True
    return False


def opens_public_ssh(resource_type, body):
    if resource_type == "aws_security_group":
        return any(
            aws_rule_opens_ssh(rule, ("cidr_blocks", "ipv6_cidr_blocks"))
            for rule in blocks(body, "ingress")
        )
    if resource_type == "aws_security_group_rule":
        return body.get("type") == "ingress" and aws_rule_opens_ssh(
            body, ("cidr_blocks", "ipv6_cidr_blocks")
        )
    if resource_type == "aws_vpc_security_group_ingress_rule":
        rule = {**body, "cidr": [body.get("cidr_ipv4"), body.get("cidr_ipv6")]}
        return aws_rule_opens_ssh(rule, ("cidr",))
    if resource_type == "oci_core_security_list":
        return any(
            oci_rule_opens_ssh(rule) for rule in blocks(body, "ingress_security_rules")
        )
    if resource_type == "oci_core_network_security_group_security_rule":
        return body.get("direction") == "INGRESS" and oci_rule_opens_ssh(body)
    if resource_type == "google_compute_firewall":
        if body.get("direction", "INGRESS") != "INGRESS":
            return False
        if not set(body.get("source_ranges") or []) & PUBLIC_SOURCES:
            return False
        return any(
            str(rule.get("protocol")) in {"all", "tcp"}
            and gcp_ports_cover_ssh(rule.get("ports"))
            for rule in blocks(body, "allow")
        )
    return False


def find_public_ssh():
    exposed = {}
    for path in sorted(TERRAFORM_DIR.rglob("*.tf")):
        if ".terraform" in path.parts:
            continue
        with path.open() as file:
            parsed = hcl2.load(file)
        for resource in parsed.get("resource", []):
            for resource_type, instances in resource.items():
                for name, body in instances.items():
                    if opens_public_ssh(resource_type, body):
                        exposed[f"{resource_type}.{name}"] = path.relative_to(
                            TERRAFORM_DIR.parents[1]
                        )
    return exposed


def main():
    exposed = find_public_ssh()
    failed = False
    for address, path in sorted(exposed.items()):
        if address not in PENDING_TUNNEL_SSH:
            print(
                f"✗ {address} ({path}) opens tcp/22 to the internet. "
                "Route SSH through the VM's Cloudflare tunnel instead (see TODO 17daeb)."
            )
            failed = True
    for address in sorted(PENDING_TUNNEL_SSH - exposed.keys()):
        print(
            f"✗ {address} no longer opens tcp/22 to the internet; "
            f"remove it from PENDING_TUNNEL_SSH in {Path(__file__).name}."
        )
        failed = True
    if failed:
        return 1
    print(
        f"✓ No new public SSH rules ({len(exposed)} pending tunnel migration: "
        f"{', '.join(sorted(exposed))})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
