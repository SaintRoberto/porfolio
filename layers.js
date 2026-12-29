/* An example app that opens up into its layers while you scroll. Markup lives in index.html (#behind). */
{
const root=document.getElementById('behind'), stage=root.querySelector('.ly-stage'), still=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=x=>{x=clamp(x);return x*x*(3-2*x)};

/* Example code written for this page. */
const CODE={
tsx:`type Props = { province: string };

function Report({ province }: Props) {
  const [text, setText] = useState("");

  async function generate() {
    const res = await api.post("/reports", {
      province,
    });
    setText(res.data.text);
  }

  return <Button onClick={generate} />;
}`,
api:`@app.post("/reports")
@login_required
def create_report():
    province = request.json["province"]

    events = last_24_hours(province)
    text = write_summary(events)

    return {
        "province": province,
        "events": len(events),
        "text": text,
    }`,
sql:`SELECT   kind,
         COUNT(*)      AS total,
         SUM(families) AS families
FROM     events
WHERE    province = :province
AND      reported_at > now()
                - interval '24 hours'
GROUP BY kind
ORDER BY total DESC;`,
ai:`def write_summary(events):
    context = "\\n".join(map(str, events))

    answer = llm.invoke([
        ("system", "Write a short report."),
        ("system", "Use only these events."),
        ("user", context),
    ])

    return answer.content`};
const RX=/("[^"]*"|'[^']*')|\b(type|function|const|async|await|return|def|SELECT|COUNT|SUM|AS|FROM|WHERE|AND|GROUP BY|ORDER BY|DESC|interval)\b|(@[\w.]+|\b\w+(?=\())|\b(\d+)\b/g;
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function paint(line){let out='',at=0;for(const m of line.matchAll(RX)){out+=esc(line.slice(at,m.index))+`<span class="${m[1]?'s':m[2]?'k':m[3]?'f':'n'}">${esc(m[0])}</span>`;at=m.index+m[0].length}return out+esc(line.slice(at))}

const planes=[...root.querySelectorAll('.ly-plane')].map((el,i)=>{
  const p={el,i,tag:root.querySelectorAll('.ly-tag')[i],lines:[],total:0,shown:-1}, box=el.querySelector('.ly-code');
  if(box)for(const line of CODE[box.dataset.code].split('\n')){const d=document.createElement('div');d.innerHTML=paint(line)||' ';box.append(d);p.lines.push({d,from:p.total,n:line.length});p.total+=line.length+2}
  p.rows=el.querySelector('.ly-rows');
  p.tag.addEventListener('click',()=>go(i+2));
  return p});
const N=planes.length, steps=[...root.querySelectorAll('.ly-step,.ly-gap')];
function type(p,k){ // reveals the code as if it were being typed
  const at=Math.round(p.total*k); if(at===p.shown)return; p.shown=at;
  for(const l of p.lines)l.d.style.clipPath=at>=l.from+l.n?'none':`inset(0 calc(100% - ${Math.max(0,at-l.from)}ch) 0 0)`;
  if(p.rows)p.rows.style.opacity=k>.99?1:0}

let W=1,H=1,w=1,h=1,tall=false,keys=[],now=0,seen=false;
function size(){
  W=stage.clientWidth;H=stage.clientHeight;tall=W/H<=1;
  w=tall?Math.min(W-32,560):Math.min(640,W*.47);h=tall?Math.min(w*.95,H*.47):Math.min(w*.74,H*.68);
  const font=Math.min(w/29,h/26.5,16);
  for(const p of planes){Object.assign(p.el.style,{width:w+'px',height:h+'px',margin:`${-h/2}px 0 0 ${-w/2}px`});for(const c of p.el.querySelectorAll('.ly-code,.ly-rows'))c.style.fontSize=font+'px';p.tw=p.tag.offsetWidth}
  keys=steps.map((e,i)=>{const t=e.getBoundingClientRect().top+scrollY,b=e.offsetHeight;
    return i==0?[0,t]:i==1?[t+(b-H)*.6,t+b-H]:i==N+2?[t-H*.05,t+H*.1]:tall?[t+b-H-H*.06,t+b-H+H*.14]:[t+b/2-H/2-H*.14,t+b/2-H/2+H*.14]})}
function where(y){for(let i=0;i<keys.length;i++)if(y<=keys[i][1]){if(!i||y>=keys[i][0])return i;return i-1+(y-keys[i-1][1])/(keys[i][0]-keys[i-1][1])}return keys.length-1}
function go(i){const b=steps[i].getBoundingClientRect();scrollTo({top:scrollY+(tall?b.bottom-H:b.top+b.height/2-H/2),behavior:still.matches?'auto':'smooth'})}
root.querySelector('.ly-go').addEventListener('click',()=>{if(now<.9)scrollTo({top:keys[1][0]+8,behavior:still.matches?'auto':'smooth'})});

const RX_=57,RZ_=-36;
function frame(){
  requestAnimationFrame(frame); if(!seen)return;
  const want=where(scrollY); now=still.matches||Math.abs(want-now)<.0005?want:mix(now,want,.14);
  const s=now, end=N+2, open=s<1?s:s>end-1?1-ease(s-end+1):1;
  const gap=H*(tall?.125:.115), k=Math.min((tall?W*.98:W*.6)/(w*.81+h*.59),(H*.8-4*gap)/((w*.59+h*.81)*.545),1);
  const flatX=tall?0:Math.min(W*.2,W/2-w/2-24), introY=tall?H*.17:H*.03, cardY=tall?68+h/2+10-H/2:H*.03;
  const last=ease(s-end+1), midX=tall?0:flatX*.95*(s<=1?1-ease(s):ease(s-1));
  planes.forEach((p,i)=>{
    const o=s>end-1?open:ease(open*1.7-(N-1-i)*.14), f=ease(1.3-Math.abs(s-i-2)*1.9), away=ease(s-1)*(1-last);
    const flat=Math.max(1-o,f);
    const baseX=mix(flatX,midX,o)-(1-o)*i*0, baseY=mix(s<1?introY:cardY,(i-2)*gap+(tall?20:26),o);
    const x=mix(baseX+(1-o)*i*7,flatX,f), y=mix(baseY-(1-o)*i*7,cardY,f), sc=mix(mix(1-i*.012,k,o),1,f);
    p.el.style.transform=`perspective(2600px) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotateX(${(RX_*(1-flat)).toFixed(2)}deg) rotateZ(${(RZ_*(1-flat)).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    p.el.style.opacity=mix(1,mix(.14,1,f),away).toFixed(3);
    p.el.style.zIndex=f>.5?20:10-i;
    if(p.total)type(p,s<1.2||s>end-.6?1:s<i+2?clamp((s-i-1.4)/.5):1);
  });
  const show=ease((s-.86)*8)*(1-ease((s-1.04)*7));
  for(const p of planes){p.tag.style.visibility=show>.02?'visible':'hidden';p.tag.style.opacity=show;
    if(show>.02){const half=(w*.81+h*.59)/2*k, ty=H/2+(p.i-2)*gap+(tall?20:26)-22;p.tag.style.transform=`translate(${Math.round(Math.min(W/2+half-(tall?p.tw*.55:20),W-p.tw-12))}px,${Math.round(ty)}px)`}}
  stage.classList.toggle('open',s>.95&&s<1.1);
  stage.classList.toggle('press',s>.02&&s<.22);
  stage.classList.toggle('done',s>end-.25);
}
root.classList.add('live');
const sizes=new ResizeObserver(size); [stage,document.body,...planes.map(p=>p.tag)].forEach(e=>sizes.observe(e));
const watch=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting}); watch.observe(root);
size(); requestAnimationFrame(frame);
}
