const City=(()=>{
    const size=10000,blocks=16,per=size/blocks
    const jobs=['Grower','Cook','Courier','Carer']
    const actions=['Work','Rest','Visit','Help']
    const change=31,end=120
    const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
    const clip=(n,a,b)=>Math.max(a,Math.min(n,b))
    const areas=['Quarry','Mill','Birch','Highland',
        'Rivergate','Cedar','Central','Arcade',
        'Glass','Market','Grove','Station',
        'West Pier','Marina','Harbor','Beacon']
    function stream(seed){
        let s=seed>>>0
        return ()=>{
            s=(Math.imul(s,1664525)+1013904223)>>>0
            return s/4294967296
        }
    }
    function create(seed){
        const r=stream(seed)
        return list(size,id=>{
            const home=Math.floor(id/per)
            const x=r()
            const job=x<.32?0:x<.64?1:x<.82?2:3
            const work=r()<.66?home:Math.floor(r()*blocks)
            const local=home*per+(id+1+Math.floor(r()*(per-1)))%per
            const far=(home+1+Math.floor(r()*(blocks-1)))%blocks
            const friend=far*per+Math.floor(r()*per)
            const drive=.18+r()*.73
            return {id,home,work,job,local,friend,drive,
                food:1+Math.floor(r()*3),cash:2+Math.floor(r()*9),
                energy:4+r()*5,lonely:r()*3,memory:0,
                missed:0,action:1,to:home,target:-1}
        })
    }
    function district(id){
        return {id,raw:850,meals:380,staff:[0,0,0,0],
            cooked:0,sent:0,received:0,served:0,missed:0,help:0}
    }
    function decide(c,s,r){
        const a=s.people[c.local],b=s.people[c.friend]
        const other=a.food<=b.food?a:b
        const share=other.food===0&&c.food>=2
        const low=c.food===0
        const tired=(10-c.energy)*.114
        const paid=s.money?(c.cash<4?1.36:.77):0
        const news=s.board?s.towns[c.work].missed/per:0
        const duty=c.drive+.73*c.memory+1.9*news
        const scores=[
            duty+paid+.23*Number(low)-tired*.51+r()*.42,
            tired+.14+r()*.39,
            c.lonely*.16+r()*.37,
            share?1.02+c.drive+r()*.54:-1
        ]
        c.action=scores.indexOf(Math.max(...scores))
        c.target=c.action>=2?other.id:-1
        c.to=c.action===0?c.work:c.action===1?c.home:other.home
    }
    function morning(s,r){
        const totals=[0,0,0,0]
        for(const c of s.people)decide(c,s,r)
        s.towns=s.towns.map(d=>districtForDay(d))
        for(const c of s.people){
            totals[c.action]++
            if(!c.action)s.towns[c.work].staff[c.job]++
        }
        return totals
    }
    function districtForDay(old){
        const d=district(old.id)
        d.raw=old.raw
        d.meals=old.meals
        return d
    }
    function cook(d){
        const [growers,cooks]=d.staff
        d.raw+=growers*6
        d.cooked=Math.min(d.raw,cooks*6)
        d.raw-=d.cooked
        d.meals+=d.cooked
    }
    function deliver(towns){
        const order=towns.slice().sort((a,b)=>a.meals-b.meals)
        for(const from of order.slice().reverse()){
            let room=Math.min(from.staff[2]*9,from.meals-per)
            if(room<=0)continue
            for(const to of order){
                const n=Math.min(room,Math.max(0,per-to.meals))
                if(!n)continue
                from.meals-=n
                to.meals+=n
                from.sent+=n
                to.received+=n
                room-=n
            }
        }
    }
    function line(r){
        const ids=list(size,i=>i)
        for(let i=size-1;i>0;i--){
            const j=Math.floor(r()*(i+1))
            ;[ids[i],ids[j]]=[ids[j],ids[i]]
        }
        return ids
    }
    function gifts(s,ids){
        for(const i of ids){
            const c=s.people[i]
            if(c.action!==3)continue
            const friend=s.people[c.target]
            if(friend.food)continue
            c.food--
            friend.food++
            s.towns[friend.home].help++
        }
    }
    function serve(c,s){
        const d=s.towns[c.home]
        if(!s.money)c.cash=0
        else if(!c.action)c.cash+=4
        const budget=s.money?Math.floor(c.cash/2):3
        const n=c.food<2?Math.min(3-c.food,budget,d.meals):0
        d.meals-=n
        d.served+=n
        c.food+=n
        if(s.money)c.cash-=2*n
    }
    function dinner(c,s){
        const d=s.towns[c.home]
        const hungry=!c.food
        if(hungry){
            d.missed++
            c.missed++
        }else c.food--
        c.memory=.77*c.memory+.23*Number(hungry)
        const care=Math.min(.48,d.staff[3]*.008)
        const change=[-1.6,2.4,.46,-.41][c.action]
        c.energy=clip(c.energy+change+care-(hungry?.8:0),0,10)
        c.lonely=c.action>=2?0:Math.min(9,c.lonely+1)
    }
    function trim(d){
        d.waste=Math.max(0,d.meals-920)
        d.meals-=d.waste
        d.raw=Math.min(d.raw,1700)
    }
    const sum=(arr,key)=>arr.reduce((v,k)=>v+k[key],0)
    const stock=s=>sum(s.towns,'meals')+sum(s.people,'food')
    function save(s,counts,previous){
        const places=s.towns
        const missed=sum(places,'missed')
        const cooked=sum(places,'cooked')
        const waste=sum(places,'waste')
        const eaten=s.day?size-missed:0
        const left=stock(s)
        if(left!==previous+cooked-eaten-waste)
            throw Error('Food ledger on day '+s.day)
        const pack=(key,k=1)=>Uint8Array.from(s.people,c=>Math.round(c[key]*k))
        return {day:s.day,money:s.money,board:s.board,
            counts,places,missed,cooked,eaten,waste,left,previous,
            gifts:sum(places,'help'),sent:sum(places,'sent'),
            cash:Uint16Array.from(s.people,c=>c.cash),
            to:pack('to'),action:pack('action'),food:pack('food'),
            energy:pack('energy',10),lonely:pack('lonely'),
            memory:pack('memory',100),loss:pack('missed')}
    }
    function day(s,mode){
        s.day++
        const r=stream(s.seed*81+s.day*601)
        s.money=mode==='paid'||s.day<change
        s.board=mode==='notice'&&!s.money
        const previous=stock(s)
        const counts=morning(s,r)
        s.towns.forEach(cook)
        deliver(s.towns)
        const ids=line(r)
        gifts(s,ids)
        for(const i of ids)serve(s.people[i],s)
        for(const c of s.people)dinner(c,s)
        s.towns.forEach(trim)
        return save(s,counts,previous)
    }
    function run(seed=17,mode='free',until=end){
        const people=create(seed)
        const towns=list(blocks,i=>({...district(i),waste:0}))
        const s={people,towns,seed,day:0,money:true,board:false}
        const frames=[save(s,[0,0,0,0],stock(s))]
        while(s.day<until)frames.push(day(s,mode))
        const residents=people.map(({home,work,job,friend,local,drive})=>
            ({home,work,job,friend,local,drive}))
        return {seed,mode,residents,frames}
    }
    return {jobs,actions,areas,run,change,end,size,per,blocks,clip,stream}
})()
if(typeof module!=='undefined')module.exports=City
