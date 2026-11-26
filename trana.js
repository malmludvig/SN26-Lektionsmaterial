{
  // Tränaren: slumpar frågor på fyra nivåer och rättar svaret
  const $ = id => document.getElementById(id);
  const slump = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const valj = arr => arr[slump(0, arr.length - 1)];
  const ip = v => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join(".");
  const tolka = s => {
    const p = s.trim().split(".");
    if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x))) return null;
    const n = p.map(Number);
    return n.some(x => x > 255) ? null : ((n[0] * 16777216) + (n[1] << 16) + (n[2] << 8) + n[3]) >>> 0;
  };
  const wc = len => len === 0 ? 0xFFFFFFFF : (2 ** (32 - len)) - 1;
  const nat = len => (~wc(len)) >>> 0;
  const bas = len => {   // en slumpad nätadress som ligger rätt för prefixet
    const forsta = valj([10, 172, 192]);
    const andra = forsta === 192 ? 168 : forsta === 172 ? slump(16, 31) : slump(0, 255);
    const r = (forsta * 16777216 + andra * 65536 + slump(0, 255) * 256 + slump(0, 255)) >>> 0;
    return (r & nat(len)) >>> 0;
  };

  const TYPER = {
    hela() {
      const len = valj([8, 16, 24, 32]), a = len === 8 ? 10 * 16777216 : bas(len);
      if (len === 32) return { fraga: `Vilken wildcard-mask matchar <b>bara</b> adressen <code>${ip(a)}</code>?`, svar: "0.0.0.0",
        forklaring: `Alla fyra delarna måste stämma: <code>0.0.0.0</code>. Kortare skrivet: <code>host ${ip(a)}</code>.` };
      return { fraga: `Vilken wildcard-mask matchar hela nätet <code>${ip(a)}/${len}</code>?`, svar: ip(wc(len)),
        forklaring: `/${len} betyder att de första ${len / 8} delarna måste stämma (0) och resten är fria (255): <code>${ip(wc(len))}</code>.` };
    },
    prefix() {
      const len = slump(17, 30), a = bas(len), n = nat(len);
      return { fraga: `Nätmasken är <code>${ip(n)}</code> (/${len}). Vilken är wildcard-masken?`, svar: ip(wc(len)),
        forklaring: `255 minus varje del: 255.255.255.255 − ${ip(n)} = <code>${ip(wc(len))}</code>.` };
    },
    slut() {
      const len = slump(18, 29), a = bas(len), w = wc(len);
      return { fraga: `Listan säger <code>${ip(a)} ${ip(w)}</code>. Vilken är den <b>sista</b> adressen som matchar?`, svar: ip((a + w) >>> 0), placeholder: "t.ex. 192.168.1.127",
        forklaring: `Start + wildcard: ${ip(a)} + ${ip(w)} = <code>${ip((a + w) >>> 0)}</code>.` };
    },
    intervall() {
      const len = slump(18, 29), a = bas(len), w = wc(len);
      return { fraga: `Du vill matcha <code>${ip(a)}</code> – <code>${ip((a + w) >>> 0)}</code>. Vilken wildcard-mask skriver du efter ${ip(a)}?`, svar: ip(w),
        forklaring: `Räkna antalet värden i den del som ändras, och dra bort 1. Sista minus första ger direkt masken: ${ip((a + w) >>> 0)} − ${ip(a)} = <code>${ip(w)}</code>.` };
    },
  };

  let typ = "hela", aktuell = null, ratt = 0, totalt = 0;
  const svar = $("tr-svar"), resultat = $("tr-resultat");

  function ny() {
    aktuell = TYPER[typ]();
    $("tr-fraga").innerHTML = aktuell.fraga;
    svar.value = ""; svar.placeholder = aktuell.placeholder || "t.ex. 0.0.0.255";
    resultat.innerHTML = "";
  }

  $("tr-form").addEventListener("submit", e => {
    e.preventDefault();
    const v = tolka(svar.value);
    if (v === null) { resultat.innerHTML = `<p class="fel">Skriv svaret som fyra tal med punkter, t.ex. 0.0.0.63.</p>`; return; }
    totalt++;
    const ok = ip(v) === aktuell.svar;
    if (ok) ratt++;
    resultat.innerHTML = ok
      ? `<p><span class="ratt">Rätt!</span> ${aktuell.forklaring}</p>`
      : `<p><span class="fel">Inte riktigt.</span> Rätt svar är <code>${aktuell.svar}</code>. ${aktuell.forklaring}</p>`;
    $("tr-poang").textContent = `${ratt} av ${totalt} rätt`;
  });
  $("tr-ny").addEventListener("click", () => { ny(); svar.focus(); });
  $("tr-val").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    typ = b.dataset.typ;
    document.querySelectorAll("#tr-val button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    ny();
  });
  ny();
}
