const $=id=>document.getElementById(id)
const show=(id,text)=>$(id).textContent=text
const fmt=n=>n.toLocaleString('en-US')
let runs,seed=17,mode='free',day=0,id=1688
let angle='wide',bars=false,playing=false,then,carry=0,speed=3
const frame=()=>runs[mode].frames[day]
const skyline=Skyline($('city'),i=>{
    play(false)
    id=i*City.per
    refresh()
})
const shots=document.querySelectorAll('[data-shot]')
function camera(name){
    angle=name
    skyline.view(name)
    for(const e of shots)e.setAttribute('aria-pressed',e.dataset.shot===name)
}
for(const e of shots)e.onclick=()=>camera(e.dataset.shot)
function resident(f,c){
    $('resident').value=id+1
    show('job',City.jobs[c.job]+' · '+City.areas[c.home])
    const action=day?City.actions[f.action[id]]:'At home'
    show('move',action+' → '+City.areas[f.to[id]])
    show('cash',f.cash[id])
    show('pantry',f.food[id])
    show('health',(f.energy[id]/10).toFixed(1))
    show('social',f.lonely[id])
    show('memory',f.memory[id]+'%')
    show('loss',f.loss[id])
    show('local','Neighbor '+(c.local+1))
    show('friend','Friend '+(c.friend+1))
}
function cityStats(f){
    show('working',fmt(f.counts[0]))
    show('missed',fmt(f.missed))
    show('stock',fmt(f.left))
    show('gifts',fmt(f.gifts))
    show('plans',fmt(f.counts[3]))
    show('cooked',fmt(f.cooked))
    show('sent',fmt(f.sent))
    let missed=0
    for(let i=1;i<=day;i++)missed+=runs[mode].frames[i].missed
    show('all',fmt(missed))
    show('status',f.money?'Money in use':f.board?'No money · Notices on':'Money removed')
    show('seed','City '+seed)
}
const modes=['paid','free','notice']
const colors=['#76e3ef','#ff9775','#dbc2ff']
function graph(){
    const g=$('history').getContext('2d')
    const X=d=>8+d*5
    g.clearRect(0,0,616,154)
    g.fillStyle='#7794ab'
    g.fillRect(X(31),4,2,146)
    for(const name of modes.filter(k=>k!==mode).concat(mode)){
        g.beginPath()
        g.strokeStyle=colors[modes.indexOf(name)]
        g.lineWidth=name===mode?5:3
        g.globalAlpha=name===mode?1:.5
        for(let i=0;i<=day;i++){
            const n=runs[name].frames[i].missed
            g.lineTo(X(i),146-n*.04)
        }
        g.stroke()
    }
    g.globalAlpha=1
}
function refresh(){
    const f=frame(),run=runs[mode],c=run.residents[id]
    $('day').value=$('number').value=day
    resident(f,c)
    cityStats(f)
    graph()
    skyline.set(run,f,id,bars)
    if(angle==='home'||angle==='goal')camera(angle)
    for(const name of modes)$(name).setAttribute('aria-pressed',mode===name)
    $('bars').setAttribute('aria-pressed',bars)
    show('district',City.areas[c.home]+' · '+f.places[c.home].missed+' missed')
}
function play(on){
    playing=on
    carry=0
    show('play',on?'Pause':'Play')
}
function go(t){
    play(false)
    day=City.clip(Math.round(t),0,City.end)
    refresh()
}
$('day').oninput=e=>go(+e.target.value)
$('number').onchange=e=>go(+e.target.value)
$('back').onclick=()=>go(day-1)
$('next').onclick=()=>go(day+1)
function choose(n){
    play(false)
    id=City.clip(Math.round(n),0,City.size-1)
    refresh()
}
$('resident').onchange=e=>choose(+e.target.value-1)
for(const field of ['number','resident'])$(field).onkeydown=e=>{
    if(e.key==='Enter')e.target.blur()
}
$('friend').onclick=()=>choose(runs[mode].residents[id].friend)
$('local').onclick=()=>choose(runs[mode].residents[id].local)
$('cook').onclick=()=>choose(1688)
$('prev').onclick=()=>choose(id-1)
$('more').onclick=()=>choose(id+1)
for(const name of modes)$(name).onclick=()=>{
    mode=name
    go(day)
}
$('bars').onclick=()=>{
    bars=!bars
    refresh()
}
$('change').onclick=()=>go(City.change)
$('finish').onclick=()=>go(City.end)
$('first').onclick=()=>{
    const f=runs[mode].frames.find(q=>q.missed)
    if(f)go(f.day)
    else{
        play(false)
        show('status','No missed dinners in this run')
    }
}
$('ledger').onclick=()=>{
    play(false)
    const f=frame()
    show('date','Food ledger · Day '+day)
    show('balance',fmt(f.previous)+' carried + '+fmt(f.cooked)+' cooked − '+
        fmt(f.eaten)+' eaten − '+fmt(f.waste)+' expired = '+fmt(f.left)+' left')
    const rows=$('rows')
    rows.replaceChildren()
    for(const d of f.places){
        const row=rows.insertRow()
        const entries=[City.areas[d.id],...d.staff,d.cooked,d.served,d.help,d.missed]
        for(const item of entries)row.insertCell().textContent=item
    }
    $('food').showModal()
}
function start(value){
    seed=value
    runs={}
    for(const name of modes)runs[name]=City.run(seed,name)
    id=1688
    mode='free'
    bars=false
    speed=3
    show('speed','3×')
    go(0)
    camera('wide')
}
$('new').onclick=()=>start(seed+1)
$('reset').onclick=()=>start(17)
$('play').onclick=()=>{
    if(!playing&&day===City.end)go(0)
    play(!playing)
}
$('speed').onclick=()=>{
    speed=speed===3?10:speed===10?1:3
    show('speed',speed+'×')
}
$('notes').onclick=()=>{
    play(false)
    $('about').showModal()
}
$('csv').onclick=()=>{
    const rows=['seed,mode,day,working,resting,visiting,helping,gifts,missed,cooked,sent,expired,food']
    for(const name of modes)for(const f of runs[name].frames){
        rows.push([seed,name,f.day,...f.counts,f.gifts,f.missed,
            f.cooked,f.sent,f.waste,f.left].join(','))
    }
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}))
    link.download='City-'+seed+'.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function loop(ms){
    const dt=Math.min(.25,(ms-(then??ms))/1000)
    then=ms
    if(playing){
        carry+=dt*speed
        if(carry>=1){
            day=Math.min(City.end,day+Math.floor(carry))
            carry%=1
            if(day===City.end)play(false)
            refresh()
        }
    }
    skyline.draw(ms)
    requestAnimationFrame(loop)
}
start(17)
requestAnimationFrame(loop)
