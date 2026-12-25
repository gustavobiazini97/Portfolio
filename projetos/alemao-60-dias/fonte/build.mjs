// Junta conteúdo + estilos + código num único index.html e valida os dados.
import fs from 'fs';
const problems=[]; const lessons=[];
const MODS=['Primeiras palavras','Coisas e pessoas','A frase e o dia','Comer e comprar','Pela cidade','Casa, viagem e saúde','Contar o passado','Razões e opiniões','Pessoas e trabalho','Rumo ao A2'];
for(let m=1;m<=10;m++){
  const L=fs.readFileSync(`content/m${String(m).padStart(2,'0')}.txt`,'utf8').split('\n'); let c=null,mode='';
  for(const raw of L){ const l=raw.trimEnd(); if(!l) continue;
    if(l.startsWith('%% ')){const p=l.slice(3).split(' | ');c={d:+p[0],m,t:p[1],k:p[2],r:p[3]==='R'?1:0,obj:[],th:[],v:[],e:[],dia:null,x:[],q:[],o:[],read:null,s:[]};lessons.push(c);mode='';continue}
    if(l.startsWith('> ')){c.obj.push(l.slice(2));continue}
    if(l.startsWith('== ')){c.th.push([l.slice(3),[]]);mode='T';continue}
    if(/^@[A-Z]/.test(l)){mode=l[1];const rest=l.slice(3);
      if(mode==='D')c.dia={t:rest,l:[],n:''}; if(mode==='N')c.dia.n=rest; if(mode==='R')c.read={t:rest,x:'',q:[]}; continue}
    const bad=w=>problems.push(`${c.d} [${mode}] ${w}: ${l}`);
    if(mode==='T'){c.th.at(-1)[1].push(l)}
    else if(mode==='V'){const p=l.split(' | ');if(p.length!==3){bad('vocab');continue}const [de,pl]=p[0].split('; ');c.v.push([de,p[1],p[2],pl||''])}
    else if(mode==='E'){const p=l.split(' | ');if(p.length!==2)bad('exemplo');c.e.push(p)}
    else if(mode==='D'){const p=l.split(' | '),i=p[0].indexOf(': ');if(p.length!==2||i<0)bad('diálogo');c.dia.l.push([p[0].slice(0,i),p[0].slice(i+2),p[1]])}
    else if(mode==='X'){const [a,why]=l.split(' | '),[w,r]=a.split(' => ');if(!why||!r)bad('erro comum');c.x.push([w,r,why])}
    else if(mode==='Q'){const p=l.split('|');if(p.length!==5){bad('nº campos '+p.length);continue}
      if(p[0]==='g'&&(p[2].match(/___/g)||[]).length!==1)bad('lacuna'); if(!'VGACFOPK'.includes(p[1]))bad('categoria');
      const a=p[0]==='m'?p[3].split(';').map(s=>s.trim()):[...new Set(p[3].split(' / ').map(s=>s.trim()))];
      if(p[0]==='m'&&(a.length<3||new Set(a).size!==a.length))bad('opções'); c.q.push([p[0],p[1],p[2],a,p[4]])}
    else if(mode==='O'){const p=l.split(' | ');if(p.length!==4)bad('oral');c.o.push([p[0],p[1],p[2].split(' / '),p[3]])}
    else if(mode==='R'){if(l.startsWith('? ')){const p=l.slice(2).split(' | ');const a=p[1].split(';').map(s=>s.trim());if(p.length!==3||a.length<3)bad('leitura');c.read.q.push([p[0],a,p[2]])}else c.read.x+=l}
    else if(mode==='S'){c.s.push(l.replace(/^- /,''))} else bad('?');
  }}
// Nível CEFR de cada aula e matéria acima de A2, só para reconhecer
const LV=d=>[31,34].includes(d)||(d>=39&&d<=54&&d!==42)?'A2':d>=55&&d!==60?'A2 final':d===60?'A1 e A2':d===38?'A1 e A2':'A1';
const B1={45:'as frases com *bevor*, *nachdem* e *während*.',51:'as condições irreais (*Wenn ich Zeit hätte…*).',52:'o passado simples dos verbos fortes (*kam, ging, sah*).',57:'o *Futur I* e a passiva no passado (*wurde*).',58:'*um … zu*, *ohne … zu* e *statt … zu*. Para dizer «para que», usa *damit*.',59:'o genitivo e as preposições *wegen*, *trotz* e *während*.',60:'as frases com *obwohl*.'};
for(const l of fs.readFileSync('src/tasks.txt','utf8').trim().split('\n')){const p=l.split('|'),c=lessons[p[0]-1];c.n=LV(c.d);if(B1[c.d])c.b1=B1[c.d];c.tk={t:p[1],p:p[2].split(';'),d:p[3],e:p[4]};c.rec=p.slice(5).map(x=>{const i=x.indexOf('=');return[x.slice(0,i),x.slice(i+1)]})}
const seen={};for(const c of lessons){for(const k of['obj','th','v','e','q','o','s','x'])if(!c[k].length)problems.push(`${c.d} sem ${k}`);if(!c.dia)problems.push(c.d+' sem diálogo');
  for(const s of c.th.flatMap(x=>x[1]).concat(c.s,c.q.map(q=>q[4]),c.dia.n)){if((s.match(/\*/g)||[]).length%2)problems.push(`${c.d} asteriscos: ${s}`)}
  for(const v of c.v){if(seen[v[0]])problems.push(`${c.d} vocabulário repetido (${seen[v[0]]}): ${v[0]}`);seen[v[0]]=c.d}}
const verbs=fs.readFileSync('src/verbs.txt','utf8').trim().split('\n').map(l=>{const p=l.split('|');let f=p[3]&&p[3].split(' ');if(!f){const r=p[0].replace(/en$/,'');f=[r+'e',r+'st',r+'t',p[0],r+'t',p[0]]}return{i:p[0],p:p[1],l:+p[2],f,pp:p[4],aux:p[5]}});
const b64=w=>fs.readFileSync(`fontes/overpass-latin-${w}-normal.woff2`).toString('base64');
const fonts=[400,600,800].map(w=>`@font-face{font-family:Overpass;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64(w)}) format("woff2")}`).join('\n');
const J=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const data=`const MODS=${J(MODS)};\n/* Uma aula por linha. d=dia m=módulo t=título k=matéria th=teoria v=vocabulário e=exemplos dia=diálogo x=erros comuns q=exercícios o=oral read=leitura s=resumo n=nível b1=matéria só para reconhecer tk=escrita livre rec=perguntas de memória */\nconst LESSONS=[\n${lessons.map(J).join(',\n')}\n];\nconst VERBS=[\n${verbs.map(J).join(',\n')}\n];`;
let h=fs.readFileSync('src/template.html','utf8');
const put=(k,v)=>{h=h.replace(k,()=>v)};
put('/*FONTS*/',fonts);put('/*CSS*/',fs.readFileSync('src/style.css','utf8'));put('/*DATA*/',data);put('/*APP*/',fs.readFileSync('src/app.js','utf8'));
fs.writeFileSync('../index.html',h);
console.log('aulas',lessons.length,'vocab',lessons.reduce((a,c)=>a+c.v.length,0),'exemplos',lessons.reduce((a,c)=>a+c.e.length,0),'exercícios',lessons.reduce((a,c)=>a+c.q.length,0),'oral',lessons.reduce((a,c)=>a+c.o.length,0),'leitura',lessons.filter(c=>c.read).length,'KB',Math.round(h.length/1024));
console.log(problems.join('\n')||'sem problemas');
