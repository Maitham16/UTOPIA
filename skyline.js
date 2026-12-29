function Skyline(canvas,pick){
    const T=THREE,city=new T.Scene()
    const cam=new T.PerspectiveCamera(36,1,.04,165)
    const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
    gl.setPixelRatio(Math.min(2,devicePixelRatio))
    city.background=new T.Color(0x6888ba)
    city.fog=new T.Fog(0x6888ba,42,90)
    city.add(new T.HemisphereLight(0xffe6f4,0x829ed8,1.52))
    const sun=new T.DirectionalLight(0xffd0ac,2.18)
    sun.position.set(-20,25,14)
    city.add(sun)
    gl.shadowMap.enabled=true
    gl.shadowMap.type=T.PCFShadowMap
    gl.shadowMap.autoUpdate=false
    sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-23,right:23,top:21,bottom:-21,near:1,far:80})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.0002
    sun.shadow.normalBias=.018
    const box=new T.BoxGeometry()
    const ball=new T.IcosahedronGeometry(1,1)
    const matte=new T.MeshLambertMaterial()
    const glow=new T.MeshBasicMaterial()
    const obj=new T.Object3D(),color=new T.Color()
    function pool(shape,size,fixed=false,material=matte){
        const m=new T.InstancedMesh(shape,material,size)
        m.castShadow=m.receiveShadow=fixed
        m.count=0
        m.frustumCulled=false
        city.add(m)
        return m
    }
    function put(m,c,x,y,z,w,h,d){
        obj.position.set(x,y,z)
        obj.scale.set(w,h,d)
        obj.updateMatrix()
        m.setMatrixAt(m.count,obj.matrix)
        m.setColorAt(m.count++,color.set(c))
    }
    function ready(m){
        m.instanceMatrix.needsUpdate=true
        if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
    const blocks=pool(box,2600,true),lights=pool(box,9800,false,glow)
    const trees=pool(ball,460,true)
    function center(i){
        const x=i%4,z=Math.floor(i/4)
        return [(x-1.5)*7+(x<2?-1:1),(z-1.5)*7]
    }
    function tower(x,z,r,i){
        const h=.38+r()**1.65*(4.43-.13*Math.hypot(x,z))
        const col=[0x42618b,0x59648d,0x435078,0x7890a6][i%4]
        put(blocks,col,x,h*.5+.08,z,.973,h,.95)
        put(blocks,0x8397b3,x,h+.126,z,1.015,.09,1)
        put(blocks,0x536583,x+.124,h+.22,z,.44,.17,.48)
        for(let y=.31;y<h;y+=.254){
            const c=r()<.27?0xffcc89:r()<.25?0x98d6fa:0x303f65
            put(lights,c,x,y,z,.99,.065,.966)
            if(r()<.3)put(lights,0x273c62,x+.06,y,z,.276,.066,.974)
        }
    }
    function neighborhood(i){
        const [x,z]=center(i)
        const r=City.stream(17123+i*7147)
        put(blocks,0x475476,x,-.36,z,6.6,.69,6.6)
        put(blocks,0x283951,x,.012,z,6.47,.055,6.47)
        put(blocks,0x8994a1,x,.048,z,4.91,.068,4.91)
        put(lights,0x81d0ed,x,-.111,z,6.619,.031,6.619)
        for(let j=0;j<16;j++){
            const a=x+(j%4-1.5)*1.17,b=z+(Math.floor(j/4)-1.5)*1.17
            if(j!==i) tower(a,b,r,i+j)
            else{
                put(blocks,0x4e996f,a,.093,b,1.1,.033,1.1)
                for(let k=0;k<8;k++)put(trees,0x44a68c,
                    a+r()-.5,.25,b+r()-.5,.124,.18+r()*.29,.128)
            }
        }
        for(const n of [i+1,i+4]){
            if(n>=16||n===i+1&&n%4===0)continue
            const [a,b]=center(n),dx=a-x,dz=b-z
            const w=dx?dx-6.1:.66,d=dz?dz-6.1:.66
            put(blocks,0x5c7190,x+dx/2,.016,z+dz/2,w,.047,d)
            for(const s of [-1,1])put(lights,0xffcb77,
                x+dx/2+(dz?s*.28:0),.092,z+dz/2+(dx?s*.28:0),
                dx?w:.038,.064,dz?d:.038)
        }
    }
    put(blocks,0x164264,0,-.66,0,108,.18,108)
    for(let i=0;i<16;i++)neighborhood(i)
    gl.shadowMap.needsUpdate=true
    const crowd=pool(box,City.size,false,glow)
    const hues=[0x5ffedd,0xaec5ec,0xc098ff,0xffbf4b]
    function people(f){
        crowd.count=0
        for(let i=0;i<City.size;i++){
            const [x,z]=center(f.to[i])
            const action=f.action[i]
            const side=i%4,k=side<2?1:-1
            const along=((i*2377)%997)/166-3
            const lane=(2.51+((i*913)%71)/113)*k
            put(crowd,hues[action],x+(side%2?along:lane),.11,
                z+(side%2?lane:along),.048,.137,.048)
        }
        ready(crowd)
    }
    const bars=pool(box,32,false,glow)
    function hunger(f,show){
        bars.count=0
        if(show)for(const d of f.places){
            const [x,z]=center(d.id)
            const h=.14+19*d.missed/City.per
            const c=d.missed>100?0xff644c:d.missed?0xffce73:0x64ffcb
            put(bars,c,x,4.42+h/2,z,1.11,h,1.11)
        }
        ready(bars)
    }
    const outline=pool(box,5,false,glow)
    const route=pool(ball,110,false,glow)
    let home,goal,focus,frame
    function track(){
        outline.count=0
        route.count=0
        const [x,z]=home,[a,b]=goal
        for(const s of [-1,1]){
            put(outline,0xffd56b,x+s*3.22,.202,z,.085,.08,6.48)
            put(outline,0xffd56b,x,.202,z+s*3.22,6.48,.08,.085)
        }
        if(x!==a||z!==b)for(let j=1;j<84;j++){
            const u=j/84,y=2.1+4.49*Math.sin(u*Math.PI)
            put(route,0xffc457,x+(a-x)*u,y,z+(b-z)*u,.054,.054,.054)
        }
        put(route,0xffcf62,a,4.85,b,.244,.244,.244)
        ready(outline)
        ready(route)
    }
    function set(run,f,id,show){
        frame=f
        focus=id
        home=center(run.residents[id].home)
        goal=center(f.to[id])
        people(frame)
        hunger(frame,show)
        track()
    }
    const waves=pool(box,900,false,glow)
    function surface(t){
        const r=City.stream(23)
        waves.count=0
        for(let j=0;j<800;j++){
            const a=t*.0018+j*.963
            put(waves,0x4981a3,r()*48-24,-.56,r()*43-21,
                .206+.183*Math.sin(a),.007,.028)
        }
        ready(waves)
    }
    let pose
    function view(name){
        const [x,z]=name==='goal'?goal:home
        pose=[0,1.1,0,53,.28,.826]
        if(name==='map')pose=[0,.18,0,54,.01,1.557]
        if(name==='home'||name==='goal')pose=[x,1.61,z,13,.58,.64]
        if(name==='street')pose=[0,1.55,5,12,.037,.168]
    }
    function draw(ms){
        const w=canvas.clientWidth,h=canvas.clientHeight
        if(!w||!h)return
        const ratio=gl.getPixelRatio()
        if(Math.abs(canvas.width-w*ratio)>1||Math.abs(canvas.height-h*ratio)>1)
            gl.setSize(w,h,false)
        cam.aspect=w/h
        cam.updateProjectionMatrix()
        const [x,y,z,d,a,b]=pose
        const r=d*Math.max(1,(d>30?1.32:1)/cam.aspect)
        const k=r*Math.cos(b)
        cam.position.set(x+k*Math.sin(a),y+r*Math.sin(b),z+k*Math.cos(a))
        cam.lookAt(x,y,z)
        surface(ms)
        gl.render(city,cam)
    }
    let drag
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId)
        drag={x:e.clientX,y:e.clientY,a:pose[4],b:pose[5]}
    }
    canvas.onpointermove=e=>{
        if(!drag)return
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y
        if(Math.hypot(dx,dy)>4)drag.moved=true
        pose[4]=drag.a-dx*.006
        pose[5]=City.clip(drag.b+dy*.004,.088,1.565)
    }
    canvas.onpointerup=e=>{
        const moved=drag?.moved
        drag=null
        if(moved)return
        const ray=new T.Raycaster()
        ray.setFromCamera({x:e.offsetX/canvas.clientWidth*2-1,
            y:1-2*e.offsetY/canvas.clientHeight},cam)
        const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
        if(!p)return
        for(let i=0;i<16;i++){
            const [x,z]=center(i)
            if(Math.abs(x-p.x)<3.3&&Math.abs(z-p.z)<3.3){
                pick(i)
                break
            }
        }
    }
    canvas.onpointercancel=()=>drag=null
    canvas.onwheel=e=>{
        e.preventDefault()
        pose[3]=City.clip(pose[3]*Math.exp(e.deltaY*.001),4.8,94)
    }
    return {set,view,draw}
}
