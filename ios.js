// Färgkodar Cisco IOS- och Arista EOS-konfiguration i kodrutorna, i samma mörka tema som Visual Studio
{
  const KOMMENTAR = "#6a9955", NYCKEL = "#569cd6", PERMIT = "#4ec9b0", DENY = "#f48771", ORD = "#d8a0df", TAL = "#b5cea8", GRANSSNITT = "#dcdcaa", PROMPT = "#9aa3b2";
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const farg = (c, t) => `<span style="color:${c}">${esc(t)}</span>`;
  const nyckel = new Set(["access-list", "ip", "interface", "access-group", "access-lists", "standard", "extended", "show", "clear", "counters", "nat", "source", "list", "inside", "vlan", "name", "switchport", "routing", "address", "configure", "enable", "brief", "ping", "write"]);
  const ord = new Set(["host", "any", "eq", "gt", "lt", "range", "in", "out", "tcp", "udp", "icmp", "log", "echo", "echo-reply", "wildcard", "bits", "terminal", "established", "neq", "ospf", "unreachable", "time-exceeded", "log-input", "include", "resequence", "no", "remark"]);
  const monster = /(\(\d+ matches\))|(\d+\.\d+\.\d+\.\d+(?:\/\d+)?)|((?:GigabitEthernet|FastEthernet|Ethernet|Vlan)\d+(?:\/\d+)*)|([A-Za-z][\w-]*(?:\([\w-]+\))?#)|(<[^>]+>)|([A-Za-z][\w-]*)|(\d+)/g;
  const rad = line => {
    const t = line.trimStart();
    if (t.startsWith("!")) return farg(KOMMENTAR, line);
    const r = /^(\s*)(remark)(.*)$/.exec(line);
    if (r) return esc(r[1]) + farg(NYCKEL, r[2]) + farg(KOMMENTAR, r[3]);
    let html = "", sist = 0;
    for (const m of line.matchAll(monster)) {
      const [tok, traff, ipadr, gs, prompt, plats, word, tal] = m;
      html += esc(line.slice(sist, m.index));
      sist = m.index + tok.length;
      if (traff) html += farg(KOMMENTAR, tok);
      else if (ipadr) html += farg(TAL, tok);
      else if (gs) html += farg(GRANSSNITT, tok);
      else if (prompt) html += farg(PROMPT, tok);
      else if (plats) html += farg(ORD, tok);
      else if (word === "permit") html += farg(PERMIT, tok);
      else if (word === "deny") html += farg(DENY, tok);
      else if (word && nyckel.has(word)) html += farg(NYCKEL, tok);
      else if (word && ord.has(word)) html += farg(ORD, tok);
      else if (tal) html += farg(TAL, tok);
      else html += esc(tok);
    }
    return html + esc(line.slice(sist));
  };
  document.querySelectorAll("pre > code").forEach(b => {
    b.innerHTML = b.textContent.split("\n").map(rad).join("\n");
  });

}
