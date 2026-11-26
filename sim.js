// Paketsimulatorn: tolkar en utökad ACL och prövar ett paket rad för rad
{
  // Paketsimulatorn: tolkar en utökad ACL och prövar ett paket rad för rad
  const $ = id => document.getElementById(id);
  const PORTNAMN = { www: 80, telnet: 23, domain: 53, smtp: 25, ftp: 21, "ftp-data": 20, bootps: 67, bootpc: 68, ntp: 123, snmp: 161, tftp: 69, pop3: 110 };
  const ICMPTYP = ["echo", "echo-reply", "unreachable", "time-exceeded"];
  const PROTO = ["ip", "tcp", "udp", "icmp"];
  const OPS = ["eq", "neq", "gt", "lt", "range"];
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const ipv = s => {
    if (!s || !/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return null;
    const n = s.split(".").map(Number);
    if (n.some(x => x > 255)) return null;
    return ((n[0] * 16777216) + (n[1] << 16) + (n[2] << 8) + n[3]) >>> 0;
  };
  const port = t => t == null ? null : /^\d+$/.test(t) && +t <= 65535 ? +t : (t in PORTNAMN ? PORTNAMN[t] : null);

  function tolkaRad(rad) {
    const tok = rad.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tok.length || tok[0].startsWith("!")) return null;
    if (tok[0] === "interface" || (tok[0] === "ip" && (tok[1] === "access-list" || tok[1] === "access-group"))) return null;
    let i = 0, nr = null;
    if (tok[0] === "access-list") i = 2;
    if (/^\d+$/.test(tok[i])) { nr = +tok[i]; i++; }
    if (tok[i] === "remark" || tok[i] === undefined) return null;
    const fel = m => { throw new Error(m); };
    const action = tok[i++];
    if (action !== "permit" && action !== "deny") fel("Raden ska börja med permit eller deny.");
    const proto = tok[i++];
    if (!PROTO.includes(proto)) fel(`"${proto ?? ""}" är inget protokoll som simulatorn känner till (ip, tcp, udp, icmp).`);
    const adr = vad => {
      const t = tok[i];
      if (!t) fel(`${vad} saknas.`);
      if (t === "any") { i++; return { a: 0, w: 0xFFFFFFFF }; }
      if (t === "host") { const a = ipv(tok[i + 1]); if (a === null) fel(`Adress saknas efter host.`); i += 2; return { a, w: 0 }; }
      const a = ipv(t), w = ipv(tok[i + 1]);
      if (a === null) fel(`"${t}" är ingen adress (${vad.toLowerCase()}).`);
      if (w === null) fel(`Wildcard-mask saknas efter ${t}. I en utökad lista måste den alltid stå med.`);
      i += 2; return { a, w };
    };
    const portspec = () => {
      const op = tok[i];
      if (!OPS.includes(op)) return null;
      if (proto !== "tcp" && proto !== "udp") fel(`Portar går bara att ange för tcp och udp, inte ${proto}.`);
      i++;
      const v = [];
      if (op === "range") { v.push(port(tok[i]), port(tok[i + 1])); if (v.includes(null)) fel("range behöver två portar."); i += 2; }
      else {
        while (port(tok[i]) !== null && (v.length === 0 || op === "eq" || op === "neq")) { v.push(port(tok[i])); i++; }
        if (!v.length) fel(`Portnummer saknas efter ${op}.`);
      }
      return { op, v };
    };
    const src = adr("Källa");
    const sport = portspec();
    const dst = adr("Destination");
    const dport = portspec();
    let est = false, icmp = null;
    while (i < tok.length) {
      const t = tok[i++];
      if (t === "log" || t === "log-input") continue;
      if (t === "established") { if (proto !== "tcp") fel("established fungerar bara med tcp."); est = true; continue; }
      if (ICMPTYP.includes(t)) { if (proto !== "icmp") fel(`${t} är en ICMP-typ och kräver protokollet icmp.`); icmp = t; continue; }
      fel(`Okänt ord: "${t}".`);
    }
    return { nr, action, proto, src, sport, dst, dport, est, icmp };
  }

  function tolkaLista(text) {
    const rader = [];
    let nasta = 10;
    for (const rad of text.split("\n")) {
      let r;
      try { r = tolkaRad(rad); } catch (e) { rader.push({ nr: null, text: rad.trim(), fel: e.message }); continue; }
      if (!r) continue;
      if (r.nr === null) r.nr = nasta;
      nasta = Math.floor(r.nr / 10) * 10 + 10;
      r.text = rad.trim().replace(/^access-list\s+\d+\s+/i, "").replace(/^\d+\s+/, "");
      rader.push(r);
    }
    const ok = rader.filter(r => !r.fel).sort((a, b) => a.nr - b.nr);
    return { ok, fel: rader.filter(r => r.fel) };
  }

  const adrOk = (s, ip) => (((ip ^ s.a) & ~s.w) >>> 0) === 0;
  const portOk = (s, p) => {
    if (!s) return true;
    if (p === null) return false;
    switch (s.op) {
      case "eq": return s.v.includes(p);
      case "neq": return !s.v.includes(p);
      case "gt": return p > s.v[0];
      case "lt": return p < s.v[0];
      case "range": return p >= s.v[0] && p <= s.v[1];
    }
  };
  function prova(r, p) {
    if (r.proto !== "ip" && r.proto !== p.proto) return `paketet är ${p.proto}, raden gäller ${r.proto}`;
    if (!adrOk(r.src, p.src)) return "källadressen stämmer inte";
    if (r.sport && !portOk(r.sport, p.sport)) return `källporten ${p.sport ?? "–"} stämmer inte`;
    if (!adrOk(r.dst, p.dst)) return "destinationsadressen stämmer inte";
    if (r.dport && !portOk(r.dport, p.dport)) return `destinationsporten ${p.dport ?? "–"} stämmer inte`;
    if (r.est && !p.ack) return "ACK är inte satt – det är inte svarstrafik";
    if (r.icmp && r.icmp !== p.icmp) return `ICMP-typen är ${p.icmp}, raden gäller ${r.icmp}`;
    return null;
  }

  const lista = $("sim-lista"), proto = $("sim-proto"), src = $("sim-src"), sport = $("sim-sport"), dst = $("sim-dst"), dport = $("sim-dport"), ack = $("sim-ack"), icmp = $("sim-icmp"), svar = $("sim-svar");

  const PAKET = {
    https: { namn: "HTTPS från LAN A till webbservern", proto: "tcp", src: "192.168.10.25", sport: "51000", dst: "10.0.0.10", dport: "443", ack: false },
    ssh: { namn: "SSH från LAN A till webbservern", proto: "tcp", src: "192.168.10.25", sport: "51001", dst: "10.0.0.10", dport: "22", ack: false },
    ping: { namn: "Ping från LAN A till webbservern", proto: "icmp", src: "192.168.10.25", dst: "10.0.0.10", icmp: "echo" },
    webb: { namn: "Webb från LAN A till internet", proto: "tcp", src: "192.168.10.25", sport: "51002", dst: "203.0.113.80", dport: "443", ack: false },
    dns: { namn: "DNS-fråga från en gäst", proto: "udp", src: "192.168.20.30", sport: "53111", dst: "10.0.0.53", dport: "53" },
    echo: { namn: "Servern pingar LAN A", proto: "icmp", src: "10.0.0.10", dst: "192.168.10.25", icmp: "echo" },
    svar: { namn: "Webbsvar från servern till LAN A", proto: "tcp", src: "10.0.0.10", sport: "443", dst: "192.168.10.25", dport: "51000", ack: true },
  };

  function visaFalt() {
    const p = proto.value;
    document.querySelectorAll("#sim .portfalt").forEach(e => e.classList.toggle("dold", p === "icmp"));
    document.querySelectorAll("#sim .tcpfalt").forEach(e => e.classList.toggle("dold", p !== "tcp"));
    document.querySelectorAll("#sim .icmpfalt").forEach(e => e.classList.toggle("dold", p !== "icmp"));
  }

  function satt(k) {
    const p = PAKET[k];
    proto.value = p.proto; src.value = p.src; dst.value = p.dst;
    sport.value = p.sport ?? ""; dport.value = p.dport ?? "";
    ack.checked = !!p.ack; if (p.icmp) icmp.value = p.icmp;
    visaFalt(); kor();
  }

  function kor() {
    const { ok, fel } = tolkaLista(lista.value);
    const pr = proto.value;
    const p = { proto: pr, src: ipv(src.value.trim()), dst: ipv(dst.value.trim()), sport: port(sport.value.trim()), dport: port(dport.value.trim()), ack: pr === "tcp" && ack.checked, icmp: pr === "icmp" ? icmp.value : null };
    let html = "";
    if (fel.length) html += `<p class="fel"><b>Rader som inte gick att tolka:</b></p><ul class="fel">${fel.map(f => `<li><code>${esc(f.text)}</code> – ${esc(f.fel)}</li>`).join("")}</ul>`;
    if (p.src === null || p.dst === null) { svar.innerHTML = html + `<p class="fel">Skriv käll- och destinationsadress som fyra tal, t.ex. <code>192.168.10.25</code>.</p>`; return; }
    if (pr !== "icmp" && (p.sport === null || p.dport === null)) { svar.innerHTML = html + `<p class="fel">Skriv käll- och destinationsport som tal mellan 0 och 65535.</p>`; return; }
    let traff = -1;
    const rader = ok.map((r, n) => {
      if (traff >= 0) return `<tr class="tyst"><td>${r.nr}</td><td><code>${esc(r.text)}</code></td><td>läses inte</td></tr>`;
      const varfor = prova(r, p);
      if (varfor) return `<tr><td>${r.nr}</td><td><code>${esc(r.text)}</code></td><td>Ingen träff: ${esc(varfor)}</td></tr>`;
      traff = n;
      return `<tr class="vald"><td>${r.nr}</td><td><code>${esc(r.text)}</code></td><td><b>Träff → ${r.action === "permit" ? '<span class="fungerar">permit</span>' : '<span class="fungerarinte">deny</span>'}</b></td></tr>`;
    });
    rader.push(traff >= 0
      ? `<tr class="tyst"><td></td><td><code>deny any</code> (osynlig)</td><td>läses inte</td></tr>`
      : `<tr class="vald"><td></td><td><code>deny any</code> (osynlig)</td><td><b>Träff → <span class="fungerarinte">deny</span></b></td></tr>`);
    html += `<div class="scroll"><table><tr><th>Nr</th><th>Rad</th><th>Resultat</th></tr>${rader.join("")}</table></div>`;
    const beslut = traff >= 0 ? ok[traff].action : "deny";
    const vem = traff >= 0 ? `rad ${ok[traff].nr}` : "den osynliga deny any sist i listan";
    html += `<p class="utfall">Paketet ${beslut === "permit" ? '<b class="fungerar">släpps igenom</b>' : '<b class="fungerarinte">kastas</b>'} – beslutet fattades av ${vem}.</p>`;
    if (!ok.length && !fel.length) html = `<p>Listan är tom. En tom lista som sitter på ett gränssnitt släpper igenom allt.</p>`;
    svar.innerHTML = html;
  }

  $("sim-snabb").innerHTML = Object.entries(PAKET).map(([k, p]) => `<button type="button" data-k="${k}">${esc(p.namn)}</button>`).join("");
  $("sim-snabb").addEventListener("click", e => { const b = e.target.closest("button"); if (b) satt(b.dataset.k); });
  [lista, src, sport, dst, dport, ack, icmp].forEach(el => el.addEventListener("input", kor));
  proto.addEventListener("change", () => { visaFalt(); kor(); });

  document.querySelectorAll(".ladda").forEach(b => b.addEventListener("click", () => {
    lista.value = $(b.dataset.lista).textContent;
    satt(b.dataset.paket);
    if (window.gaTillBild) window.gaTillBild($("sim"));
    else $("sim").scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  lista.value = `ip access-list extended LAN-A-IN
 remark HTTPS till webbservern
 permit tcp 192.168.10.0 0.0.0.255 host 10.0.0.10 eq 443
 remark Inget annat till webbservern
 deny ip 192.168.10.0 0.0.0.255 host 10.0.0.10
 remark Allt annat som förut
 permit ip 192.168.10.0 0.0.0.255 any`;
  satt("https");
}
