const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('./city.js')
const [paid,free,notice]=['paid','free','notice'].map(rule=>E.run(17,rule))
const all=[paid,free,notice]
const sum=(values,key)=>values.reduce((s,n)=>s+n[key],0)
test('ten thousand individual residents each have two distinct friends',()=>{
    assert.equal(free.residents.length,10000)
    free.residents.forEach((c,i)=>{
        assert.notEqual(c.local,i)
        assert.notEqual(c.friend,i)
        assert.equal(free.residents[c.local].home,c.home)
        assert.notEqual(free.residents[c.friend].home,c.home)
        assert.ok(E.jobs[c.job]&&E.areas[c.work])
    })
})
test('all histories agree through day 30 and notices have no effect before shortages',()=>{
    for(const run of [paid,notice]){
        assert.deepEqual(run.residents,free.residents)
        assert.deepEqual(run.frames.slice(0,31),free.frames.slice(0,31))
    }
    for(let d=31;d<=33;d++)assert.deepEqual(notice.frames[d].action,free.frames[d].action)
    assert.notDeepEqual(notice.frames[34].action,free.frames[34].action)
})
test('all workers, decisions and pantry totals are accounted for',()=>{
    for(const {frames} of all)for(const f of frames.slice(1)){
        assert.equal(f.counts.reduce((a,b)=>a+b),10000)
        assert.equal(f.places.reduce((s,d)=>s+d.staff.reduce((a,b)=>a+b),0),f.counts[0])
        assert.equal(f.food.reduce((s,k)=>s+k,0)+sum(f.places,'meals'),f.left)
        assert.equal(f.eaten+f.missed,10000)
        assert.equal(f.previous+f.cooked,f.eaten+f.left+f.waste)
        assert.equal(sum(f.places,'sent'),sum(f.places,'received'))
        assert.ok(f.gifts<=f.counts[3])
    }
})
test('each kitchen respects workforce, ingredients, delivery and storage limits',()=>{
    for(const {frames} of all)for(const f of frames.slice(1)){
        f.places.forEach((d,i)=>{
            const old=frames[f.day-1].places[i]
            assert.equal(d.cooked,Math.min(d.staff[1]*6,old.raw+d.staff[0]*6))
            assert.equal(d.meals+d.waste,old.meals+d.cooked+d.received-d.sent-d.served)
            assert.ok(d.meals>=0&&d.meals<=920&&d.raw>=0&&d.raw<=1700)
            assert.ok(d.sent<=d.staff[2]*9)
        })
    }
})
test('balances clear on day 31, dinner is still available for two evenings',()=>{
    assert.equal(free.frames[30].left,28032)
    assert.equal(paid.frames[31].counts[0],6499)
    assert.equal(free.frames[31].counts[0],134)
    assert.ok(free.frames.slice(31).every(f=>f.cash.every(n=>n===0)))
    assert.equal(free.frames.find(f=>f.missed).day,33)
    assert.equal(free.frames[33].missed,710)
})
test('the cook and the friend have different hunger histories',()=>{
    const i=1688,j=free.residents[i].friend
    assert.equal(j,7542)
    assert.equal(free.frames[30].cash[i],37)
    assert.equal(free.frames[33].memory[j],23)
    assert.equal(free.frames[33].memory[i],0)
    assert.equal(free.frames[34].action[i],3)
    assert.equal(free.frames[34].to[i],free.residents[j].home)
})
test('personal values and destinations stay in range',()=>{
    for(const f of free.frames)for(let i=0;i<10000;i++){
        assert.ok(f.to[i]<16&&f.action[i]<4&&f.memory[i]<=100)
        assert.ok(f.food[i]<=3&&f.energy[i]<=100&&f.lonely[i]<=9)
        assert.ok(f.loss[i]<=f.day)
    }
})
test('cumulative misses count dinners and the three outcomes differ',()=>{
    assert.deepEqual(all.map(s=>sum(s.frames,'missed')),[0,182816,128732])
})
test('a different seed changes the residents, rerunning the same one preserves them',()=>{
    assert.notDeepEqual(E.run(18,'free',1).residents,free.residents)
    assert.deepEqual(E.run(17,'free',2).frames,free.frames.slice(0,3))
})
