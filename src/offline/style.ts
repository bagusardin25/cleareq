// Styles for the offline file: same tokens as the website (contrast ≥ 7:1 in light and dark), system font
// so the file stays small and makes no network request.
export const OFFLINE_CSS = `
:root{--paper:#faf9f6;--surface:#fff;--sunken:#f2f0ea;--ink:#15171c;--ink2:#454a53;--line:#d9d6cf;--strong:#5c626b;--accent:#1e40af;--on-accent:#fff;--hl:#ffe45c;--on-hl:#15171c;--ok:#0f5c2e;--okbg:#e9f5ec;--bad:#9b1c1c;--badbg:#fbecec;--warnbg:#fff6d6;--tbg:#15171c;--tfg:#f5f4ef;--tmuted:#d7d5cd}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--paper:#111317;--surface:#1a1d23;--sunken:#23272e;--ink:#f3f1ea;--ink2:#c9c6bd;--line:#343944;--strong:#8b919c;--accent:#9db8ff;--on-accent:#0b1020;--ok:#86e0a2;--okbg:#13281b;--bad:#ffa3a3;--badbg:#2d1616;--warnbg:#2b2611;--tbg:#000;--tfg:#f3f1ea;--tmuted:#c9c6bd}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.55 system-ui,-apple-system,'Segoe UI',sans-serif}
#app{max-width:52rem;margin:0 auto;padding:1rem 1rem 3rem}
h1{font-size:1.8rem;line-height:1.2;margin:.25rem 0 .5rem}h2{font-size:1.3rem;margin:1rem 0 .75rem}h3{font-size:1.05rem;margin:1.25rem 0 .5rem}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}[tabindex="-1"]:focus{outline:none}
.sr-only{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.skip{position:absolute;left:1rem;top:-100px;background:var(--accent);color:var(--on-accent);padding:.75rem 1rem;border-radius:10px;font-weight:700}.skip:focus{top:1rem}
.brand{font-weight:700;margin:0}.brand span{background:var(--hl);color:var(--on-hl);padding:0 .15em;border-radius:4px}
.sub,.note{color:var(--ink2);font-size:.92rem}
.settings{display:flex;flex-wrap:wrap;gap:.75rem 1.25rem;align-items:end;padding:.75rem 0;border-bottom:1px solid var(--line)}
fieldset{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.25rem 1rem}legend{font-size:.9rem;color:var(--ink2);padding:0}
label{display:inline-flex;align-items:center;gap:.4rem;min-height:44px}
input[type=radio]{width:20px;height:20px;accent-color:var(--accent)}
select,input[type=text]{min-height:48px;padding:0 .75rem;border:2px solid var(--strong);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit}
input[type=text]{font-family:ui-monospace,Consolas,monospace;font-size:1.15rem;flex:1 1 12rem}
button{min-height:48px;padding:0 1rem;border:2px solid var(--ink);border-radius:10px;background:var(--surface);color:var(--ink);font:700 1rem/1 inherit;cursor:pointer}
button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.tasks{list-style:none;padding:0;margin:1rem 0;display:flex;flex-wrap:wrap;gap:.5rem}
.tasks button{font-weight:600;font-size:.9rem;border-color:var(--strong)}.tasks button[aria-pressed=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.tasks code{font-size:.85rem}
.slate{background:var(--surface);border:2px solid var(--ink);border-radius:14px;padding:1.5rem 1rem;text-align:center;overflow-x:auto;overflow-y:hidden}
.slate math{font-size:2rem}.slate [data-node-id]{border-radius:4px}.slate.interactive [data-node-id]{cursor:pointer}.slate .on{background:var(--hl);color:var(--on-hl);box-shadow:0 0 0 2px var(--on-hl)}
.transcript{margin-top:.75rem;border-left:6px solid var(--hl);background:var(--tbg);color:var(--tfg);border-radius:10px;padding:.75rem 1rem}
.transcript .where{display:block;font-size:.9rem;color:var(--tmuted)}.transcript .said{font-size:1.2rem}
.navpad{display:grid;grid-template-columns:repeat(auto-fill,minmax(8rem,1fr));gap:.5rem;margin-top:.75rem}
.navpad button{border-color:var(--strong);font-size:.92rem}
[role=tree],[role=group]{list-style:none;margin:0;padding:0}[role=group]{padding-left:1.25rem;border-left:2px solid var(--line);margin-left:.5rem}
[role=treeitem]:focus{outline:none}[role=treeitem].row{padding:6px 8px;border-radius:6px;cursor:pointer}
[role=treeitem].row.on,[role=treeitem].row:focus-visible{background:var(--hl);color:var(--on-hl);box-shadow:0 0 0 2px var(--on-hl)}
[role=treeitem].row:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.lines{padding-left:0;list-style:none;display:grid;gap:.4rem}.lines li{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;padding:.5rem .75rem;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.lines .name{font-size:.9rem;font-weight:700;color:var(--ink2);min-width:4rem}.lines math{font-size:1.3em}.ok{color:var(--ok)}.bad{color:var(--bad)}
form label{font-weight:700}.row-in{display:flex;flex-wrap:wrap;gap:.5rem;width:100%}
.fb{margin-top:.75rem;padding:.75rem 1rem;border:2px solid var(--strong);border-radius:10px;background:var(--warnbg)}
.fb.hint{border-color:var(--accent);background:var(--sunken);color:var(--ink)}
.fb.ok{border-color:var(--ok);background:var(--okbg);color:var(--ink)}.fb.bad{border-color:var(--bad);background:var(--badbg);color:var(--ink)}
footer{margin-top:2rem;padding-top:1rem;border-top:1px solid var(--line);color:var(--ink2);font-size:.9rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`
