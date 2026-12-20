import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import * as icons from 'simple-icons'
import subset from 'subset-font'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>JSON.parse(fs.readFileSync(p))
const c=read('config.json')
const cached=fs.existsSync('data/github.json') && read('data/github.json')
const sample=cached?.username!==c.username
const range=n=>Array.from({length:n},(_,i)=>i)
const days=range(365).map(i=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),
  contributionCount:(i*37%97)%7<2?0:i*17%11}))
const d=sample?{commits:320,prs:42,issues:19,stars:26,repos:14,followers:36,
  languages:{TypeScript:41,Java:24,Kotlin:16,Python:11,PHP:8},
  calendar:{weeks:[{contributionDays:days}],totalContributions:days.reduce((s,a)=>s+a.contributionCount,0)}}:cached
const grid=64, step=360/grid
const photo=await sharp(c.photo).rotate().extract(c.crop).resize(grid,grid).greyscale().raw().toBuffer()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const hash=s=>createHash('sha1').update(s).digest('hex').slice(0,7)
const logos=new Map(Object.values(icons).map(i=>[i.title.toLowerCase(),i.path]))
const fonts=['latin','vietnamese','latin-ext'].map(k=>fs.readFileSync('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-'+k+'-600-normal.woff2'))
// A-Z, seven base-32 digits per letter, five pixels per digit.
const glyphs='ehhvhhh uhhuhhu fgggggf uhhhhhu vgguggv vgguggg fggnhhf hhhvhhh e44444e 7111hhe hikokih ggggggv hrllhhh hpljhhh ehhhhhe uhhuggg ehhhlid uhhukih fgge11u v444444 hhhhhhe hhhhha4 hhhllla hha4ahh hha4444 v1248gv'.split(' ')
const rows=[]
fs.mkdirSync('cards',{recursive:true})
for(const theme of ['light','dark']){
  const dark=theme==='dark'
  const [bg,border,ink,muted,...q]=(dark?'140A0B 2E1A1C FBF3EC A98F8B 24100F 5A0D12 9A1218 E1141A FF5A5E':'FBF3EC EAD3CC 1E0B0C 7A5E5A F1E2DD F7C6BF F08A80 E1141A 9A0B10').split(' ').map(s=>'#'+s)
  const red=q[4]
  let body='',chars=''
  const rect=(x,y,w,h,fill,r=3,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
  function t(x,y,s,size=23,color=ink,anchor='start'){
    chars+=s
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`
  }
  const pop=(s,i=0,k='pop')=>`<g class="${k}" style="--d:${Math.round(i)}ms">${s}</g>`
  const sq=(x,y,w,col,i,k)=>pop(rect(x,y,w,w,col,Math.max(1,w*.17)),i,k)
  function title(label,isData=false,w=1280){
    body+=range(3).map(i=>sq(34+i*15,35,11,q[i+2],i*75)).join('')+t(92,50,label,26)
    if(sample&&isData) body+=t(w-30,49,'Sample data',18,muted,'end')
  }
  function logo(name,x,y,size){
    const path=logos.get(({Email:'Gmail','React Native':'React'}[name]||name).toLowerCase())
    const line=name==='Java'?'M4 12h14v3q0 6-7 6t-7-6zM18 13h2q4 0 0 4h-2M9 10Q5 7 11 3M14 10Q10 7 16 2':'M8 5l-7 7 7 7m8-14 7 7-7 7'
    return `<g transform="translate(${x} ${y}) scale(${size/24})"><path fill="${path?ink:'none'}" stroke="${path?'none':ink}" stroke-width="1.6" d="${path||line}"/></g>`
  }
  async function card(id,w,h,alt,url){
    const sets=[...new Set(chars)].reduce((a,ch)=>{const n=ch.codePointAt(0);a[n<=255||n>=8192?0:n>=768?1:2]+=ch;return a},['','',''])
    const css=(await Promise.all(sets.map(async(s,i)=>s?`@font-face{font-family:JB${i};src:url(data:font/woff2;base64,${(await subset(fonts[i],s,{targetFormat:'woff2'})).toString('base64')}) format('woff2')}`:''))).join('')
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<title>${esc(alt)}</title><style>${css}
text{font-family:JB0,JB1,JB2,monospace;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
g[class]{transform-box:fill-box;transform-origin:center;animation:pop 12s infinite both;animation-delay:var(--d)}
g.flip{animation-name:flip}g.drop{animation-name:drop}g.glow{animation-name:glow}g.trace{animation-name:trace;transform-origin:top}
@keyframes pop{0%,81%,100%{opacity:0;transform:scale(.2)}3%,78%{opacity:1;transform:none}}
@keyframes flip{0%,81%,100%{opacity:0;transform:rotateY(90deg)}5%,78%{opacity:1;transform:none}}
@keyframes drop{0%,81%,100%{opacity:0;transform:translateY(-28px)}3%,78%{opacity:1;transform:none}}
@keyframes trace{0%,81%,100%{transform:scaleY(0)}4%,78%{transform:none}}
@keyframes glow{0%,81%,100%{opacity:0}3%,78%{opacity:1;filter:none}10%{filter:brightness(1.7) drop-shadow(0 0 5px ${q[2]})}14%{filter:none}}
}</style>${rect(1,1,w-2,h-2,bg,22,border)}${body}</svg>`
    fs.writeFileSync('cards/'+id+'-'+theme+'.svg',svg)
    if(!dark)rows.push({id,width:w===1280?100:w===630?49:23,alt,url})
    body=chars=''
  }
  // Map the original 0..39 silhouette and ripple timing onto the finer grid.
  const outline=[[0,16,21],[2,11,26],[6,6,32],[10,4,35],[15,5,35],[21,6,33],[24,6,32],[29,7,30],[34,9,26],[37,12,24],[39,15,21]]
  const shades=dark?['540f15','85151b','bd2229','f14b50','ff8883','ffb6aa','ffe1d4']:['77090e','9a0b10','c61117','e1141a','ed625c','f59489','f7c6bf']
  photo.forEach((v,i)=>{
    const col=i%grid, line=Math.floor(i/grid)
    const x=col*39/(grid-1),row=line*39/(grid-1)
    const j=outline.findIndex(a=>a[0]>=row),a=outline[Math.max(0,j-1)],b=outline[j]
    const edge=k=>a[k]+(b[k]-a[k])*(row-a[0])/(b[0]-a[0]||1)
    body+=sq(42+col*step,31+line*step,step-0.625,x<edge(1)||x>edge(2)?q[0]:'#'+shades[Math.min(6,Math.floor(v/34))],x*14+row*12)
  })
  let offset=0
  const topPadding=/\p{M}/u.test(c.name.normalize('NFD'))?0:1
  const lit=new Set()
  for(const ch of c.name){
    const [base,mark]=ch.normalize('NFD')
    if(ch===' '){offset+=2;continue}
    const bits=base==='6'?'egguhhe':glyphs[base.charCodeAt(0)-65]
    if(!bits) throw Error('Use Latin letters for the pixel name')
    ;[mark==='̀'?8:mark==='̃'?10:mark?4:0,mark==='̃'?5:mark?4:0,...[...bits].map(n=>parseInt(n,32))].forEach((mask,y)=>{
      for(let x=0;x<5;x++) if(mask&(16>>x))lit.add((offset+x)+','+(y-topPadding))
    })
    offset+=6
  }
  const pitch=Math.min(22,780/offset)
  for(let x=0;x<Math.floor(780/pitch);x++)for(let y=0;y<9;y++){
    const X=456+x*pitch,Y=249-(9-y)*pitch
    body+=rect(X,Y,pitch-3,pitch-3,q[(parseInt(hash(x+','+y),16)%10)<3?1:0])
    if(lit.has(x+','+y))body+=sq(X,Y,pitch-3,red,280+x*31+y*9,'glow')
  }
  body+=pop(t(456,307,c.role,31),800)+pop(t(456,359,c.location,24,muted),950)
  await card('header',1280,420,[c.name,c.role,c.location].join(' · '))
  title('git log --graph')
  c.about.forEach(([msg,date],i)=>{
    const y=104+i*55
    if(i<3)body+=pop(rect(54,y,4,55,q[2]),i*310,'trace')
    body+=sq(47,y-9,18,i?q[2]:red,i*310)+pop(t(92,y+7,hash(msg),22,red)+
      (i?'':t(209,y+7,'(HEAD -> main)',21,red))+t(i?209:404,y+7,msg,21)+t(1240,y+7,date,21,muted,'end'),i*310+120)
  })
  await card('about',1280,318,c.about.map(a=>a.join(' · ')).join(' / '))
  title('Stack')
  c.stack.forEach((name,i)=>{
    const x=34+i%8*153,y=78+Math.floor(i/8)*153
    body+=pop(rect(x,y,140,140,q[0],13,border)+logo(name,x+44,y+23,52)+t(x+70,y+113,name,Math.min(19,204/name.length),ink,'middle'),i*90,'flip')
  })
  await card('stack',1280,94+153*Math.ceil(c.stack.length/8),c.stack.join(', '))
  title('Activity',true,630)
  const stats={Commits:d.commits,PRs:d.prs,Issues:d.issues,Stars:d.stars,Repos:d.repos}
  Object.entries(stats).forEach(([label,n],i)=>{
    const count=Math.ceil(10*Math.log1p(n)/Math.log1p(Math.max(1,...Object.values(stats))))
    const x=81+i*117
    for(let j=0;j<count;j++)for(let k=0;k<4;k++)body+=sq(x-35+k*18,292-j*18,15,q[1+Math.floor(j*4/count)],i*90+j*90+k*14,'drop')
    body+=pop(t(x,296-count*18,n,24,ink,'middle'),count*90+i*90)+t(x,343,label,20,muted,'middle')
  })
  body+=t(315,386,'Past year  /  Stars & repos lifetime',17,muted,'middle')
  await card('stats',630,418,(sample?'Sample data · ':'')+JSON.stringify(stats))
  title('Languages',true,630)
  const langs=Object.entries(d.languages).sort((a,b)=>b[1]-a[1])
  const total=langs.reduce((sum,[,n])=>sum+n,0)
  if(langs.length>6)langs.push(['Other',langs.splice(5).reduce((sum,[,n])=>sum+n,0)])
  const palette=[red,q[3],q[2],muted,q[1],ink]
  let sum=0,index=0
  langs.forEach(([name,n],i)=>{
    const end=Math.round(100*(sum+=n)/total),y=119+i*47
    body+=sq(331,y-16,17,palette[i],i*150)+t(360,y,name,Math.min(19,285/name.length))+t(600,y,(end-index)+'%',19,muted,'end')
    while(index<end){
      body+=sq(35+index%10*27,94+Math.floor(index/10)*27,23,palette[i],index*16)
      index++
    }
  })
  if(!total)body+=t(36,200,'No language data',24,muted)
  await card('languages',630,418,(sample?'Sample data · ':'')+'Languages by bytes: '+langs.map(a=>a[0]).join(', '))
  title('Contribution calendar',true)
  const year=d.calendar.weeks.flatMap(w=>w.contributionDays)
  let best=[],run=[]
  year.forEach((day,i)=>{
    if(day.contributionCount)run=[...run,i]
    else if(i!==year.length-1)run=[]
    if(run.length>best.length)best=run
  })
  const start=new Date(year[0].date).getUTCDay()
  year.forEach(({date,contributionCount:n,contributionLevel},i)=>{
    const x=40+Math.floor((start+i)/7)*16,y=125+(start+i)%7*16
    const level=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(contributionLevel)
    body+=sq(x,y,13,q[level<0?Math.ceil(n/3):level],i*2)
    if(best.includes(i))body+=pop(rect(x-1,y-1,15,15,red,3,ink),1000+900*best.indexOf(i)/best.length,'glow')
    if(date.endsWith('-01')&&i<340)body+=t(x,106,new Date(date).toLocaleString('en',{month:'short',timeZone:'UTC'}),16,muted)
  })
  body+=t(40,275,year[0].date+' — '+year.at(-1).date,18,muted)+t(660,275,'Less',16,muted)+t(843,275,'More',16,muted)
  q.forEach((color,i)=>body+=sq(718+i*22,261,16,color,i*90))
  const span=a=>a.length?year[a[0]].date+' — '+year[a.at(-1)].date:'No active days'
  ;[[d.calendar.totalContributions,'contributions',span([0,year.length-1])],[run.length,'current streak',span(run)],[best.length,'longest streak',span(best)]].forEach(([n,label,date],i)=>{
    const y=99+i*78
    body+=pop(t(930,y,n,27,red)+t(1030,y,label,20)+t(930,y+29,date,18,muted),300+i*250)
  })
  await card('streak',1280,321,(sample?'Sample data · ':'')+d.calendar.totalContributions+' contributions, current streak '+run.length+', longest '+best.length)
  title('Selected projects')
  await card('projects',1280,84,'Selected projects')
  for(const [i,p] of c.projects.entries()){
    body+=pop(t(32,54,p.name,Math.min(28,845/p.name.length))+t(590,54,'↗',30,red,'end'))
    const lines=['']
    for(const word of p.description.split(' ')){
      if(lines.at(-1).length+word.length>43)lines.push('')
      lines[lines.length-1]+=word+' '
    }
    lines.forEach((line,j)=>body+=pop(t(32,103+j*30,line,21,muted),250+j*140))
    body+=pop(`<circle cx="42" cy="191" r="8" fill="${red}"/>`+t(63,198,p.language,19),480)
    let x=597
    for(const tag of [...p.tags].reverse()){
      const w=tag.length*11+28
      x-=w
      body+=pop(rect(x,172,w,37,q[0],6)+t(x+w/2,197,tag,17,ink,'middle'),1000-x)
      x-=10
    }
    await card('project-'+(i+1),630,238,p.name+' · '+p.description,p.url)
  }
  for(const [label,url] of Object.entries(c.links)){
    if(!url || (label==='Facebook' && c.links.LinkedIn))continue
    body+=pop(logo(label,36,32,34),120,'flip')+pop(t(94,58,label,24),320)
    for(let j=0;j<3;j++)body+=sq(251+j*12,44,9,q[j+2],500+j*120)
    await card('link-'+label.toLowerCase(),300,98,label,url)
  }
  body+=t(38,66,'git push origin main',23)
  for(let i=0;i<35;i++)body+=sq(353+i*17,50,14,q[2+Math.floor(i/13)],i*45)
  body+=pop(t(1240,66,'Everything up-to-date',21,red,'end'),1700)
  await card('footer',1280,116,'git push origin main · Everything up-to-date')
}
function layout(theme){
  let html='<div align="center">\n'
  rows.forEach(({id,width,alt,url},i)=>{
    const src='profile/cards/'+id
    const img=`<img width="${width}%" alt="${esc(alt)}" src="${src}-${theme||'light'}.svg">`
    const picture=theme?img:`<picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg">${img}</picture>`
    html+=(url?`<a href="${esc(url)}">${picture}</a>`:picture)
    html+=width===100||width===49&&rows[i+1]?.width!==49||id==='project-2'||width===23&&rows[i+1]?.width!==23?'<br>\n':' '
  })
  return html+'</div>\n'
}
fs.writeFileSync('../README.md',layout())
fs.writeFileSync('../preview.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title>
<style>body{margin:0;font:16px system-ui;background:#eee}section{padding:24px}div,h2{max-width:830px;margin:0 auto 16px}img{vertical-align:top;margin-bottom:10px}div{font-size:clamp(5px,1.5vw,16px)}section:last-child{background:#0d1117;color:white}section:first-child{background:white}</style>
<body><section><h2>Light · <a href="#dark">Dark ↓</a></h2>${layout('light')}</section><section id="dark"><h2>Dark</h2>${layout('dark')}</section></body>`)
