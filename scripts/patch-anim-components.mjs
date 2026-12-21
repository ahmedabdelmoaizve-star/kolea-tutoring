import fs from 'fs';
for (const [p, finds] of [
  ['src/components/AuthPanel.tsx', [
    ['<div id="auth" className="card p-6 sm:p-8">', '<div id="auth" className="card p-6 sm:p-8 fade-in">']
  ]],
  ['src/components/DashboardShell.tsx', [
    ['<div className="page-bg min-h-screen">', '<div className="page-bg min-h-screen fade-in">'],
    ['<main className="container-shell py-8">', '<main className="container-shell py-8 reveal">']
  ]],
  ['src/app/dashboard/student/page.tsx', [
    ['<aside className="card p-5 lg:col-span-1 h-fit">', '<aside className="card p-5 lg:col-span-1 h-fit reveal">'],
    ['<section className="lg:col-span-3 space-y-4">', '<section className="lg:col-span-3 space-y-4 reveal reveal-delay-1">']
  ]],
  ['src/app/teachers/[id]/page.tsx', [
    ['<aside className="card p-6 h-fit lg:col-span-1">', '<aside className="card p-6 h-fit lg:col-span-1 reveal">'],
    ['<section className="lg:col-span-2 space-y-4">', '<section className="lg:col-span-2 space-y-4 reveal reveal-delay-1">']
  ]],
]) {
  let s = fs.readFileSync(p,'utf8');
  for (const [a,b] of finds) s = s.replace(a,b);
  fs.writeFileSync(p,s);
  console.log('ok', p);
}
