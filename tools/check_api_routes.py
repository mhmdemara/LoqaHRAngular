#!/usr/bin/env python3
"""
Checks that every API route a client calls exists in LoqaHRAPI.

    check_api_routes.py --api <LoqaHRAPI checkout> --web <LoqaHRAngular checkout>
    check_api_routes.py --api <LoqaHRAPI checkout> --mobile <LoqaHRMobile checkout>

API side: the constants of LoqaHR/Routes/APIRoutes.cs used by the controllers' [Http*]/[Route] attributes,
plus literal attribute templates combined with the controller's [Route] ([controller] / [action] expanded).
Client side: the `${BaseURL}/...` strings of src/base/APIs/*.ts (web) and the '$_v1/...' constants of
lib/core/network/api_routes.dart (mobile).

A client route matches when it equals an API route (case-insensitive) or when the API route only adds
{parameter} segments after it (the client appends ids at call time). Routes listed in
tools/api_routes_allowlist.txt (one per line, # comments) are ignored.
Exit code 1 when a client route has no API route.
"""
import argparse
import os
import re
import sys

LIT = re.compile(r'"((?:[^"\\]|\\.)*)"')


def lookup(ref, consts, scope):
    ref = ref.strip()
    for key in (f"{scope}.{ref}" if scope else None, ref, f"APIRoutes.{ref}"):
        if key and key in consts:
            return consts[key]
    # a bare name or Class.Name defined somewhere else: accept it when it is unambiguous
    hits = {v for k, v in consts.items() if k.endswith("." + ref)}
    return hits.pop() if len(hits) == 1 else None


def eval_expr(expr, consts, scope):
    out = ""
    for part in [p.strip() for p in expr.split("+")]:
        m = LIT.fullmatch(part)
        if m:
            out += m.group(1)
            continue
        value = lookup(part, consts, scope)
        if value is None:
            return None
        out += value
    return out


def parse_consts(paths):
    """Every `const string X = ...;` of the files -> {'Outer.Inner.X': value} (two passes for forward references)."""
    consts = {}
    for _ in range(2):
        for path in paths:
            text = open(path, encoding="utf-8-sig").read()
            stack, depth, pending = [], 0, None
            for raw in text.splitlines():
                line = raw.split("//")[0]
                m = re.search(r"\b(?:class|record)\s+(\w+)", line)
                if m:
                    pending = m.group(1)
                for ch in line:
                    if ch == "{":
                        depth += 1
                        if pending:
                            stack.append((pending, depth))
                            pending = None
                    elif ch == "}":
                        if stack and stack[-1][1] == depth:
                            stack.pop()
                        depth -= 1
                for m in re.finditer(r"const\s+string\s+(\w+)\s*=\s*(.+?);", line):
                    scope = ".".join(c for c, _ in stack)
                    value = eval_expr(m.group(2), consts, scope)
                    if value is not None:
                        consts[f"{scope}.{m.group(1)}" if scope else m.group(1)] = value
    return consts


ATTR = re.compile(r"[\[,]\s*(Http(?:Get|Post|Put|Delete|Patch)|Route)\s*(?:\(\s*((?:[^()]|\([^()]*\))*?)\s*\))?\s*(?=[,\]])")


def controller_routes(api_dir, consts):
    routes = set()
    ctrl_dir = os.path.join(api_dir, "LoqaHR", "Controllers")
    for root, _, files in os.walk(ctrl_dir):
        for f in files:
            if not f.endswith(".cs"):
                continue
            text = open(os.path.join(root, f), encoding="utf-8-sig").read()
            # comments out (a commented attribute between [Http*] and the method hides the method)
            text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
            text = re.sub(r"(?m)(^|\s)//.*$", r"\1", text)
            for cm in re.finditer(r"((?:\[(?:[^\[\]]|\[[^\[\]]*\])*\]\s*)*)public\s+(?:sealed\s+|abstract\s+)?(?:partial\s+)?class\s+(\w+)", text):
                cls = cm.group(2)
                ctrl = re.sub(r"Controller$", "", cls)
                class_route = None
                for am in ATTR.finditer(cm.group(1)):
                    if am.group(1) == "Route" and am.group(2):
                        class_route = resolve(am.group(2), consts, cls)
                # the class body: up to the next class declaration
                start = cm.end()
                nxt = re.search(r"\bpublic\s+(?:sealed\s+|abstract\s+)?(?:partial\s+)?class\s+\w+", text[start:])
                body = text[start: start + nxt.start()] if nxt else text[start:]
                for mm in re.finditer(r"((?:\[(?:[^\[\]]|\[[^\[\]]*\])*\]\s*)+)public\s+(?:async\s+)?[\w<>\[\],\s\?]+?\s(\w+)\s*\(", body):
                    action = mm.group(2)
                    templates = []
                    has_http = False
                    for am in ATTR.finditer(mm.group(1)):
                        has_http = True
                        arg = am.group(2)
                        templates.append(resolve(arg, consts, cls) if arg else "")
                    if not has_http:
                        continue
                    for t in templates:
                        if t is None:
                            continue
                        if t.startswith("/") or t.startswith("~/"):
                            full = t.lstrip("~/")
                        elif class_route is not None:
                            full = (class_route.rstrip("/") + "/" + t).rstrip("/") if t else class_route
                        else:
                            full = t
                        full = full.replace("[controller]", ctrl).replace("[action]", action)
                        routes.add(norm(full))
    return routes


def resolve(arg, consts, scope=""):
    arg = re.sub(r"^\s*template\s*:\s*", "", arg.strip())
    # drop named arguments (Name = "...", Order = 1)
    parts = [p for p in re.split(r",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)", arg) if not re.match(r"\s*\w+\s*=", p)]
    return eval_expr(parts[0], consts, scope) if parts else None


def norm(route):
    route = route.strip().strip("/").lower()
    route = route.split("?")[0]
    segs = []
    for s in route.split("/"):
        if (s.startswith("{") and s.endswith("}")) or "${" in s:
            segs.append("{}")
        else:
            segs.append(s)
    return "/".join(segs)


def matches(client, api_routes):
    c = client.split("/")
    if len(c) <= 3:  # api/v1/<base>: a base the client appends to
        return any(a.split("/")[: len(c)] == c for a in api_routes)
    for a in api_routes:
        p = a.split("/")
        if len(p) < len(c):
            continue
        if all(x == "{}" or x == y for x, y in zip(p, c)) and all(x == "{}" for x in p[len(c):]):
            return True
    return False


def web_routes(web_dir):
    out = []
    api_dir = os.path.join(web_dir, "src", "base", "APIs")
    for f in sorted(os.listdir(api_dir)):
        if not f.endswith(".ts"):
            continue
        for i, line in enumerate(open(os.path.join(api_dir, f), encoding="utf-8"), 1):
            if line.strip().startswith("//"):
                continue
            for m in re.finditer(r"\$\{BaseURL\}(/[^`'\"\s]*)`", line):
                out.append((f"{f}:{i}", "api/v1" + m.group(1)))
    return out


def mobile_routes(mobile_dir):
    out = []
    path = os.path.join(mobile_dir, "lib", "core", "network", "api_routes.dart")
    text = open(path, encoding="utf-8").read()
    for m in re.finditer(r"static const String (\w+)\s*=\s*'\$_v1(/[^'$]*)'", text):
        line = text[: m.start()].count("\n") + 1
        out.append((f"api_routes.dart:{line} {m.group(1)}", "api/v1" + m.group(2)))
    return out


def allowlist(client_dir):
    path = os.path.join(client_dir, "tools", "api_routes_allowlist.txt")
    if not os.path.exists(path):
        return set()
    return {norm(l.split("#")[0]) for l in open(path, encoding="utf-8") if l.split("#")[0].strip()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", required=True)
    ap.add_argument("--web")
    ap.add_argument("--mobile")
    args = ap.parse_args()

    sources = [os.path.join(r, f) for r, _, fs in os.walk(os.path.join(args.api, "LoqaHR")) for f in fs
               if f.endswith(".cs") and "/bin/" not in r and "/obj/" not in r]
    consts = parse_consts(sources)
    api = controller_routes(args.api, consts)
    if len(api) < 100:
        print(f"Only {len(api)} API routes found: the parser is out of date", file=sys.stderr)
        return 2

    client_dir = args.web or args.mobile
    routes = web_routes(args.web) if args.web else mobile_routes(args.mobile)
    allowed = allowlist(client_dir)
    missing = [(where, r) for where, r in routes if norm(r) not in allowed and not matches(norm(r), api)]
    print(f"{len(api)} API routes, {len(routes)} client routes, {len(missing)} without an API route")
    for where, r in missing:
        print(f"  MISSING  {r}    ({where})")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
