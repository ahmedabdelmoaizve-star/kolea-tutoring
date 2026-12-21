import fs from 'fs';
let s = fs.readFileSync('src/app/globals.css','utf8');
const extra = `

/* --- Professional motion (subtle) --- */
@keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes floatY { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

.reveal { animation: fadeUp .65s cubic-bezier(.22,1,.36,1) both; }
.reveal-delay-1 { animation-delay: .08s; }
.reveal-delay-2 { animation-delay: .16s; }
.reveal-delay-3 { animation-delay: .24s; }
.reveal-delay-4 { animation-delay: .32s; }
.fade-in { animation: fadeIn .5s ease both; }
.float-soft { animation: floatY 6s ease-in-out infinite; }

.card { transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease; }
.card:hover { transform: translateY(-3px); box-shadow: 0 14px 36px rgba(31,95,74,0.10); border-color: #c9ddd4; }
.btn { transition: transform .15s ease, box-shadow .2s ease, background-color .18s ease, border-color .18s ease, color .18s ease; }
.btn:hover { transform: translateY(-1px); }
.btn:active { transform: translateY(0); }
.btn-primary:hover { box-shadow: 0 8px 20px rgba(31,95,74,0.22); }
.input { transition: border-color .18s ease, box-shadow .18s ease, transform .12s ease; }
.input:hover { border-color: #9fc3b3; }
.nav-link { transition: background-color .18s ease, color .18s ease, transform .15s ease; }
.nav-link:hover { transform: translateY(-1px); }
.chip { transition: border-color .18s ease, background-color .18s ease, transform .15s ease; }
.chip:hover { transform: translateY(-1px); border-color: #9fc3b3; }
.stat-card { transition: transform .22s ease, box-shadow .22s ease; }
.stat-card:hover { transform: translateY(-3px); }

.hero-glow { position: relative; }
.hero-glow::before {
  content: ""; position: absolute; width: 420px; height: 420px; right: -80px; top: -40px;
  background: radial-gradient(circle, rgba(31,95,74,0.10) 0%, rgba(31,95,74,0.0) 70%);
  pointer-events: none; filter: blur(2px);
}

@media (prefers-reduced-motion: reduce) {
  .reveal, .fade-in, .float-soft, .card, .btn, .input, .nav-link, .chip, .stat-card { animation: none !important; transition: none !important; transform: none !important; }
}
`;
if(!s.includes('Professional motion')) s += extra;
fs.writeFileSync('src/app/globals.css', s);
console.log('ok');
