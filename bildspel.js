// Bildspel: ritar diagrammen medan alla bilder syns, visar sedan en bild i taget
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.esm.min.mjs";
mermaid.initialize({ startOnLoad: false, theme: "neutral", flowchart: { htmlLabels: true, curve: "linear" } });
try { await mermaid.run(); } catch (e) { }

document.querySelector(".slides").classList.add("ready");

const slides = [...document.querySelectorAll(".slide")];
const prev = document.getElementById("prev"), next = document.getElementById("next");
let current = 0;

function show(i) {
  current = Math.max(0, Math.min(slides.length - 1, i));
  slides.forEach((s, n) => s.classList.toggle("active", n === current));
  document.getElementById("counter").textContent = `${current + 1} / ${slides.length}`;
  prev.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  try { history.replaceState(null, "", "#" + (current + 1)); } catch (e) { }
}

function fullscreen() {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.getElementById("show").requestFullscreen();
    if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}

window.gaTillBild = el => { const n = slides.indexOf(el.closest(".slide")); if (n >= 0) { show(n); window.scrollTo(0, 0); } };

prev.onclick = () => show(current - 1);
next.onclick = () => show(current + 1);
document.getElementById("fs").onclick = fullscreen;
document.addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("summary, input, textarea, select")) return;   // skriv och klicka utan att byta bild
  if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); show(current + 1); }
  if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); show(current - 1); }
  if (e.key === "f" || e.key === "F") fullscreen();
});

show((parseInt(location.hash.slice(1)) || 1) - 1);
