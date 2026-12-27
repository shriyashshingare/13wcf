"use strict";
// Shared by every page: the cash chart, the week-by-week list and the two calculators.
{
const $ = id => document.getElementById(id);
const lakh = (v, d = 0) => { const a = Math.abs(v); return (v < 0 ? "−" : "") + "Rs " + (a >= 100 ? (a / 100).toFixed(2).replace(/\.?0+$/, "") + " crore" : a.toFixed(d).replace(/\.0$/, "") + " lakh"); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const W = [...Array(13).keys()].map(i => i + 1);
// receipts: [label, amount, week on bill terms, week on real habits]; payments: [label, amount, week]
const balance = (c, pick) => { let b = c.open; return W.map(w => { for (const r of c.rec) if (pick(r) === w) b += r[1]; for (const o of c.out) if (o[2] === w) b -= o[1]; return Math.round(b * 10) / 10; }); };
const lowest = a => a.indexOf(Math.min(...a));
function chart(box, c, terms, real, sel, dark) {
  const w = Math.max(300, box.clientWidth), h = w < 560 ? 270 : 380, l = 44, r = 14, t = 14, b = 10;
  const top = Math.ceil(Math.max(...terms, ...real, c.floor) / 50) * 50, bot = Math.min(0, Math.floor(Math.min(...real) / 50) * 50);
  const x = i => l + (w - l - r) * (i + .5) / 13, y = v => t + (h - t - b) * (top - v) / (top - bot), step = top - bot > 200 ? 100 : 50;
  const pts = a => a.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  const ink = dark ? "#fff" : "#4a5cf0", mute = dark ? "#b9c1fa" : "#565d78", grid = dark ? "#29336f" : "#dfe3ef", bad = dark ? "#ff7a63" : "#e0523a";
  let g = "";
  for (let v = Math.ceil(bot / step) * step; v <= top; v += step) g += `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/><text x="${l - 10}" y="${y(v) + 5}" text-anchor="end" fill="${mute}">${v < 0 ? "−" + -v : v}</text>`;
  if (sel != null) g += `<line x1="${x(sel)}" x2="${x(sel)}" y1="${t}" y2="${h - b}" stroke="${mute}" stroke-width="1.5"/>`;
  g += `<polyline points="${pts(terms)}" fill="none" stroke="${dark ? "#8b96e0" : "#8a92ad"}" stroke-width="2.5" stroke-dasharray="7 6"/>`;
  g += `<line x1="${l}" x2="${w - r}" y1="${y(c.floor)}" y2="${y(c.floor)}" stroke="${bad}" stroke-width="2" stroke-dasharray="4 5"/>`;
  g += `<polyline points="${pts(real)}" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linejoin="round"/>`;
  const lo = lowest(real);
  real.forEach((v, i) => { const under = v < c.floor; g += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === lo ? 9 : i === sel ? 7 : 5}" fill="${under ? bad : ink}"/>`; });
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cash at the end of each week in Rs lakh. Lowest on real payment dates: ${lakh(real[lo])} in week ${lo + 1}.">${g}</svg>`;
}
const redraw = (box, fn) => { let last = 0; new ResizeObserver(() => { if (box.clientWidth !== last) { last = box.clientWidth; fn(); } }).observe(box); fn(); };

// Phones: the menu button opens the page links
const menu = $("menu");
if (menu) {
  const open = on => menu.setAttribute("aria-expanded", on);
  menu.hidden = !matchMedia("(max-width:980px)").matches;
  matchMedia("(max-width:980px)").addEventListener("change", e => { menu.hidden = !e.matches; open(false); });
  menu.addEventListener("click", () => open(menu.getAttribute("aria-expanded") !== "true"));
  $("nav").addEventListener("click", e => { if (e.target.closest("a")) open(false); });
  document.querySelector("header").addEventListener("keydown", e => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { open(false); menu.focus(); } });
}
// Industry page: 13 weeks, each opens to the bills behind it
const data = $("case-data");
if (data && $("chart")) {
  const c = JSON.parse(data.textContent), terms = balance(c, r => r[2]), real = balance(c, r => r[3]);
  let sel = lowest(real);
  const weeks = $("weeks");
  weeks.innerHTML = W.map(w => `<button type="button" data-w="${w - 1}" class="${real[w - 1] < c.floor ? "low" : ""}" aria-label="Week ${w}, ${lakh(real[w - 1])}">${w}</button>`).join("");
  const show = () => {
    chart($("chart"), c, terms, real, sel);
    for (const b of weeks.children) b.setAttribute("aria-pressed", +b.dataset.w === sel);
    const w = sel + 1, row = (n, v, k = "") => `<tr class="${k}"><td>${esc(n)}</td><td>${v}</td></tr>`;
    const late = c.rec.filter(r => r[2] <= w && r[3] > w && r[2] !== r[3]);
    $("week").innerHTML = `<h3>Week ${w}: ends at ${lakh(real[sel], 1)}${real[sel] < c.floor ? `, below the ${lakh(c.floor)} minimum` : ""}</h3><table>` +
      row("Opening cash", lakh(sel ? real[sel - 1] : c.open, 1)) + c.rec.filter(r => r[3] === w).map(r => row(r[0], "+ " + lakh(r[1], 1))).join("") + c.out.filter(o => o[2] === w).map(o => row(o[0], "− " + lakh(o[1], 1))).join("") + row("Closing cash", lakh(real[sel], 1), "t") + `</table>` +
      (late.length ? `<p class="sm" style="margin-top:12px">Due by now but not yet received: ${late.map(r => `${esc(r[0])} (${lakh(r[1])})`).join(", ")}.</p>` : "");
  };
  weeks.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { sel = +b.dataset.w; show(); } });
  redraw($("chart"), show);
}
// Home page: move the biggest customer's payment
if (data && $("slip")) {
  const c = JSON.parse(data.textContent), terms = balance(c, r => r[2]);
  const show = () => {
    const s = +$("slip").value, real = balance(c, r => r[0] === c.big ? r[2] + s : r[3]), lo = lowest(real), gap = c.floor - real[lo];
    $("slip-out").textContent = s === 0 ? "on time" : s + (s === 1 ? " week late" : " weeks late");
    $("slip").setAttribute("aria-valuetext", $("slip-out").textContent); $("slip-low").textContent = lakh(real[lo]);
    $("slip-low").className = "big" + (gap > 0 ? " hot" : "");
    $("slip-say").textContent = `in week ${lo + 1}. ` + (gap > 0 ? `That is ${lakh(gap)} under the safety line.` : "Cash stays above the safety line in every week.");
    chart($("slip-chart"), c, terms, real, null, true);
  };
  $("slip").addEventListener("input", show);
  redraw($("slip-chart"), show);
}
// What is one day worth
if ($("sales")) {
  const RATE = .1065;
  const show = () => {
    const cr = +$("sales").value, d = +$("days").value, cash = cr * 100 / 365 * d;
    $("sales-out").textContent = "Rs " + cr + " crore"; $("days-out").textContent = d + (d === 1 ? " day" : " days");
    for (const k of ["sales", "days"]) $(k).setAttribute("aria-valuetext", $(k + "-out").textContent);
    $("cash").textContent = lakh(cash, 1); $("save").textContent = lakh(cash * RATE, 1);
  };
  $("sales").addEventListener("input", show); $("days").addEventListener("input", show); show();
}
}
