const E=require('./city.js')
const t=Number(process.argv[2]||1)
for(const mode of ['paid','free']){
    const f=E.run(17,mode,t).frames[t]
    const balance=f.previous+f.cooked-f.eaten-f.waste-f.left
    console.log(mode,'day',t,'working',f.counts[0])
    console.log('Missed',f.missed,'food',f.left,'error',balance)
}
