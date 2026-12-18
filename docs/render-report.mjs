import { readFile, writeFile } from "node:fs/promises";

// Dependency-free renderer for this report's Markdown subset.
// Rebuild from the repository root: node docs/render-report.mjs
const source = new URL("./proje-raporu.md", import.meta.url);
const target = new URL("./proje-raporu.html", import.meta.url);
const markdown = await readFile(source, "utf8");
const escape = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = value => value.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-");

function inline(value) {
  const tokens = [];
  const keep = html => `\u0000${tokens.push(html) - 1}\u0000`;
  let result = value.replace(/`([^`]+)`/g, (_, text) => keep(`<code>${escape(text)}</code>`));
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    if (!/^(https?:\/\/|\.\.\/|#|[\w-]+\.md(?:#.*)?$)/u.test(href)) {
      throw new Error(`Unsupported report link: ${href}`);
    }
    return keep(`<a href="${escape(href)}">${escape(label)}</a>`);
  });
  return escape(result).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
}

const headings = [...markdown.matchAll(/^## (\d+\. .+)$/gm)].map(match => ({
  text: match[1], id: slug(match[1]),
}));
const lines = markdown.split(/\r?\n/);
const start = lines.findIndex(line => line.startsWith("## 1. "));
const intro = lines.find(line => line.startsWith("Bu rapor,"));
const blocks = [];
const cells = line => line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());

for (let i = start; i < lines.length;) {
  const line = lines[i];
  if (!line.trim()) { i++; continue; }
  if (line.startsWith("```")) {
    const language = line.slice(3).trim();
    const code = [];
    for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
    blocks.push(`<div class="code-block"><span class="code-label">${escape(language || "text")}</span><pre><code>${escape(code.join("\n"))}</code></pre></div>`);
    i++;
    continue;
  }
  const heading = line.match(/^(#{2,3}) (.+)$/);
  if (heading) {
    const level = heading[1].length;
    blocks.push(`<h${level} id="${slug(heading[2])}">${inline(heading[2])}</h${level}>`);
    i++;
    continue;
  }
  if (line.startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? "")) {
    const header = cells(line);
    const align = cells(lines[i + 1]).map(cell => cell.endsWith(":") ? ' class="number"' : "");
    i += 2;
    const rows = [];
    while (i < lines.length && lines[i].startsWith("|")) {
      const row = cells(lines[i++]);
      if (row.length !== header.length) throw new Error(`Table column mismatch: ${row.join(" | ")}`);
      rows.push(`<tr>${row.map((cell, column) => `<td${align[column]}>${inline(cell)}</td>`).join("")}</tr>`);
    }
    const tableClass = header[0] === "Dosya" ? ' class="function-table"' : "";
    blocks.push(`<div class="table-wrap" tabindex="0" role="region" aria-label="${escape(header.join(", "))}"><table${tableClass}><thead><tr>${header.map((cell, column) => `<th scope="col"${align[column]}>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
    continue;
  }
  if (/^(- |\d+\. )/.test(line)) {
    const ordered = /^\d/.test(line);
    const pattern = ordered ? /^\d+\. / : /^- /;
    const items = [];
    while (i < lines.length && pattern.test(lines[i])) {
      items.push(`<li>${inline(lines[i++].replace(pattern, ""))}</li>`);
    }
    blocks.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`);
    continue;
  }
  const paragraph = [];
  while (i < lines.length && lines[i].trim() && !/^(#{2,3} |```|\||- |\d+\. )/.test(lines[i])) {
    paragraph.push(lines[i++]);
  }
  if (!paragraph.length) throw new Error(`Unsupported report syntax at line ${i + 1}`);
  blocks.push(`<p>${inline(paragraph.join(" "))}</p>`);
}

const nav = headings.map(heading => `<a href="#${heading.id}">${escape(heading.text)}</a>`).join("\n");
const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="WMPersonal: çalışma prensipleri, mimari, fonksiyonlar, özellikler ve hesaplama modelleri için kapsamlı proje raporu.">
<meta name="color-scheme" content="light">
<title>WMPersonal — Proje ve Çalışma Prensipleri Raporu</title>
<style>
:root{--ink:#182b39;--muted:#536774;--paper:#fff;--bg:#f3f5f3;--line:#dce4e2;--accent:#137c75;--navy:#102d3b;--gold:#e7c98a}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:24px}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.8 "Segoe UI",Arial,sans-serif}a{color:#086f69;text-decoration-thickness:1px;text-underline-offset:3px}a:hover{color:#044c48}a:focus-visible,[tabindex]:focus-visible{outline:3px solid #d09428;outline-offset:4px}
.skip{position:absolute;left:-9999px}.skip:focus{left:16px;top:16px;background:white;padding:8px;z-index:5}.masthead{max-width:1440px;margin:auto;padding:23px 44px;display:flex;align-items:center;justify-content:space-between;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:var(--muted)}.brand{font-weight:800;color:var(--navy);font-size:16px;letter-spacing:1px}.dot{display:inline-block;background:var(--accent);width:9px;height:9px;border-radius:50%;margin-right:9px}
.cover{max-width:1352px;margin:0 auto;background:var(--navy);color:#fff;padding:64px 66px 42px;border-radius:12px;position:relative;overflow:hidden}.cover:after{content:"";position:absolute;right:-80px;top:-150px;width:480px;height:480px;border:1px solid #ffffff14;border-radius:50%;pointer-events:none}.eyebrow{color:var(--gold);font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:700}.cover h1{margin:20px 0 12px;font-size:clamp(36px,4.5vw,60px);line-height:1.12;letter-spacing:-2px;font-weight:750;max-width:900px}.cover h1 span{display:block;font-size:.55em;font-weight:400;letter-spacing:-.6px;margin-top:16px;line-height:1.3}.lead{max-width:760px;color:#c9dcdf;font-size:18px;line-height:1.65;margin:25px 0}.meta{display:flex;gap:10px;flex-wrap:wrap;margin:28px 0}.meta span{font-size:12px;border:1px solid #ffffff35;border-radius:40px;padding:5px 13px;color:#d2e4e6}.metrics{border-top:1px solid #ffffff25;margin-top:36px;padding-top:24px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;max-width:760px}.metric b{display:block;font-size:30px;line-height:1.3;color:var(--gold)}.metric span{font-size:12px;color:#c5dadd}
.layout{display:grid;grid-template-columns:250px minmax(0,1fr);gap:42px;max-width:1352px;margin:38px auto 70px;align-items:start}.sidebar{position:sticky;top:20px;max-height:calc(100vh - 40px);overflow:auto;padding:0 14px 20px 3px}.sidebar h2{font-size:11px;letter-spacing:1.8px;color:var(--muted);text-transform:uppercase;margin:6px 0 16px}.sidebar nav a{display:block;padding:7px 10px;font-size:12px;line-height:1.5;text-decoration:none;color:#46606b;border-left:2px solid var(--line)}.sidebar nav a:hover{background:#e6efec;border-left-color:var(--accent);color:var(--accent)}.sidebar .downloads{font-size:12px;margin:25px 0 0;padding:15px 10px;background:#e7eeea;border-radius:6px}.downloads a{display:block}.print-hint{color:var(--muted);font-size:11px;padding:12px 10px;line-height:1.65}
main{min-width:0;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:44px 48px}.intro{font-size:14px;color:var(--muted);padding:20px 24px;border-left:3px solid var(--accent);background:#f1f7f4;margin-bottom:42px}article h2{font-size:26px;line-height:1.35;letter-spacing:-.5px;color:var(--navy);margin:64px 0 22px;padding:0 0 16px;border-bottom:2px solid var(--line);break-after:avoid}article h2:first-child{margin-top:0}article h3{font-size:18px;color:var(--accent);line-height:1.45;margin:32px 0 14px;break-after:avoid}p{margin:0 0 19px}strong{font-weight:650}ul,ol{padding-left:24px;margin:18px 0 26px}li{padding-left:3px;margin:9px 0}li::marker{color:var(--accent);font-weight:700}code{font:12.5px/1.6 Consolas,"Cascadia Code",monospace;background:#edf2f3;color:#234d5c;padding:2px 5px;border-radius:4px;overflow-wrap:anywhere}.table-wrap{max-width:100%;overflow:auto;margin:24px 0 30px;border:1px solid var(--line);border-radius:7px}table{border-collapse:collapse;width:100%;text-align:left;font-size:12.5px;line-height:1.65}th,td{padding:12px 14px;vertical-align:top;border-bottom:1px solid var(--line);overflow-wrap:anywhere}th{background:#edf4f1;font-size:11px;color:#35605f;font-weight:750}tr:last-child td{border-bottom:0}tbody tr:nth-child(even){background:#fafcfa}.number{text-align:right;font-variant-numeric:tabular-nums}td code{font-size:11.5px}.code-block{position:relative;margin:26px 0;background:#142d3a;color:#dcebf0;border-radius:7px;overflow:hidden}.code-label{display:block;padding:9px 18px;border-bottom:1px solid #ffffff17;text-transform:uppercase;letter-spacing:1.5px;color:#9cbec5;font-size:10px}pre{margin:0;padding:20px;overflow:auto;line-height:1.7;font-size:12px}pre code{background:none;color:inherit;padding:0;white-space:pre;overflow-wrap:normal;font-size:inherit}.footer{max-width:1352px;margin:0 auto;padding:0 0 35px;display:flex;justify-content:space-between;font-size:11px;color:var(--muted);gap:20px}
.function-table{table-layout:fixed}.function-table th:first-child{width:24%}.function-table th:nth-child(2){width:43%}
@media(min-width:1500px){.layout{gap:48px}}@media(max-width:1400px){.cover,.layout,.footer{margin-left:28px;margin-right:28px}.layout{grid-template-columns:215px minmax(0,1fr);gap:25px}main{padding:35px}}@media(max-width:950px){.masthead{padding:20px 28px}.layout{display:block}.sidebar{position:static;max-height:none;padding:0 0 24px}.sidebar nav{columns:2;column-gap:24px}.sidebar nav a{break-inside:avoid}.sidebar .downloads,.print-hint{display:none}.cover{padding:42px}.footer{flex-wrap:wrap}}@media(max-width:600px){body{font-size:15px}.masthead{padding:18px}.masthead .edition{font-size:9px;letter-spacing:.6px}.cover,.layout,.footer{margin-left:12px;margin-right:12px}.cover{padding:32px 23px;border-radius:8px}.cover h1{letter-spacing:-1px}.lead{font-size:16px}.metrics{gap:8px}.metric b{font-size:25px}.metric span{font-size:10px}.sidebar nav{columns:1}.layout{margin-top:24px}main{padding:24px 18px}article h2{font-size:23px;margin-top:46px}article h3{font-size:17px}.intro{padding:15px;font-size:13px}th,td{padding:10px;font-size:11px}pre{font-size:10.5px}.function-table{min-width:580px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}@page{size:A4;margin:18mm 15mm}@media print{html{scroll-behavior:auto}body{background:#fff;font-size:10pt;line-height:1.65;color:#172b39}.masthead{padding:0 0 15px;font-size:8pt}.cover{margin:0;padding:35px;color:#172b39;background:#eef4f2;border:1px solid #dae3df;break-inside:avoid}.cover:after{display:none}.eyebrow,.metric b{color:#116b66}.cover h1{font-size:35pt}.cover .lead,.meta span,.metric span{color:#435f6a}.meta span{border-color:#bdcecb}.metrics{border-color:#bdcecb}.layout{display:block;margin:25px 0 0}.sidebar{display:none}main{border:0;padding:0}.intro{margin-bottom:25px}article h2{font-size:18pt;margin:30px 0 16px}article h3{font-size:12pt}table,td code{font-size:8pt}th,td{padding:7px 9px}thead{display:table-header-group}tr{break-inside:avoid}.table-wrap{overflow:visible;border-radius:0}.code-block{background:#f2f5f6;color:#173443;break-inside:avoid;border:1px solid #dce4e2}.code-label{color:#426775;border-bottom-color:#dce4e2}pre{white-space:pre-wrap;overflow:visible;font-size:8pt}pre code{white-space:pre-wrap}.footer{margin:30px 0 0;padding:10px 0 0;border-top:1px solid #dce4e2;font-size:8pt}a{color:inherit;text-decoration:none}}
</style>
</head>
<body>
<a class="skip" href="#rapor">Rapor içeriğine geç</a>
<div class="masthead"><span class="brand"><span class="dot"></span>WMPersonal</span><span class="edition">Teknik proje raporu · Ekim 2026</span></div>
<header class="cover">
<div class="eyebrow">Warframe Market Monitor / Proje dokümantasyonu</div>
<h1>WMPersonal<span>Proje ve Çalışma Prensipleri Raporu</span></h1>
<p class="lead">Piyasa takibinden relic değerlemeye: uygulamanın mimarisi, özellikleri, temel fonksiyonları ve hesaplama modelleri.</p>
<div class="meta"><span>28 Ekim 2026</span><span>Proje sürümü 1.0.0</span><span>Türkçe</span><span>Kod ve test temelli inceleme</span></div>
<div class="metrics"><div class="metric"><b>10</b><span>Uygulama sekmesi</span></div><div class="metric"><b>74 / 74</b><span>Geçen mevcut test</span></div><div class="metric"><b>${headings.length}</b><span>Ana rapor bölümü</span></div></div>
</header>
<div class="layout">
<aside class="sidebar" aria-label="Rapor gezinmesi"><h2>İçindekiler</h2><nav aria-label="Bölümler">${nav}</nav><div class="downloads"><strong>Belge kaynakları</strong><a href="proje-raporu.md">Markdown raporu</a><a href="../README.md">Proje README</a></div><p class="print-hint">PDF için tarayıcının Yazdır menüsünden “PDF olarak kaydet” seçeneğini kullanabilirsiniz.</p></aside>
<main id="rapor"><div class="intro">${inline(intro)}</div><article>${blocks.join("\n")}</article></main>
</div>
<footer class="footer"><span>WMPersonal · Proje ve Çalışma Prensipleri Raporu</span><span>Mevcut uygulama / sınırlamalar / önerilen geliştirmeler</span></footer>
</body>
</html>\n`;

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const match of html.matchAll(/href="#([^"]+)"/g)) {
  if (!ids.has(match[1])) throw new Error(`Broken report anchor: ${match[1]}`);
}
await writeFile(target, html, "utf8");
console.log(`Generated ${target.pathname.split("/").at(-1)}: ${headings.length} sections, ${Buffer.byteLength(html)} bytes.`);
