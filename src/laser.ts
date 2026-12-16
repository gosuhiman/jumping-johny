import * as T from 'three'

const vertexShader=`
  varying vec2 vUv;
  void main() {
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

const shared=`
  varying vec2 vUv;
  uniform float clock;
  const float tau=6.2831853;
  float line(float d,float w) {
    float aa=max(.002,fwidth(d)*.62);
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  float glow(float d,float falloff) {
    return exp(-abs(d)*falloff);
  }
  vec3 heat(float e) {
    return mix(vec3(1.,.055,.16),vec3(1.,.62,.08),min(1.,e))
        + vec3(0.,.42,.88)*smoothstep(.88,1.55,e);
  }
`

// Coordinates are in hit radii. The outer red boundary stays fixed during lock-on.
const reticle=`
  vec2 p=(vUv-.5)*5.;
  float r=length(p);
  float a=atan(p.y,p.x)/tau+.5;
  float t=clamp(clock/3.,0.,1.);
  float beat=.5+.5*cos(tau*(clock+clock*clock*.42));
  float since=max(clock-3.,0.);
  float locked=1.-smoothstep(0.,.15,since);
  float edge=line(r-.97,.03);
  float outline=line(r-.97,.072);
  float sweep=fract(a+clock*.33);
  float ticks=step(.73,fract(a*36.))*line(r-.84,.05);
  float progress=line(r-.735,.042)*step(1.-t,a)*step(.035,fract(a*3.));
  float spokes=step(.22,fract((a+t*.34)*6.))*line(r-.57,.012);
  float crosshair=line(r-.19,.021)+line(min(abs(p.x),abs(p.y)),.014)*line(r-.29,.12);
  float theta=abs(fract(a*4.+.5)-.5)*tau/4.;
  vec2 q=r*vec2(cos(theta),sin(theta));
  float arrow=line(q.x-1.11-.13*(1.-t)-.07*beat-q.y,.042)*(1.-smoothstep(.12,.17,q.y));
  float inside=1.-smoothstep(.965,1.,r);
  float fill=inside*(.18+.14*t+.12*beat+.36*pow(sweep,5.));
  float marks=clamp(edge+ticks*.83+progress+spokes*.72+crosshair+arrow,0.,1.);
  float haze=glow(r-.94,9.)*(.46+.33*beat);
  vec3 ink=mix(vec3(.26,.018,.13),vec3(1.,.016,.12),1.-outline);
  ink=mix(ink,heat(.65+.57*t+.56*progress+.3*beat),marks);
  float alpha=max(max(fill,haze),max(outline*.94,marks))*locked*smoothstep(0.,.14,clock);
  float wave=1.-pow(1.-min(1.,since/.56),2.);
  float d=r-.21-2.*wave;
  float shock=(1.-wave)*(line(d,.052)+glow(d,9.)+.52*line(d+.21,.022));
  float spokesOut=pow(abs(cos(a*tau*7.+since*3.)),14.);
  float pool=(1.-smoothstep(.15,.45,since))*(1.-smoothstep(.26,.86,r));
  float impact=step(3.,clock)*(shock+pool*1.6+glow(r,1.7)*(1.-wave)*(1.+spokesOut));
  gl_FragColor=vec4(mix(ink,heat(impact+.38),min(1.,impact*2.)),min(1.,max(alpha,impact)));
`

// A vertical camera-facing ribbon keeps the halo round at every camera heading.
const beam=`
  float x=(vUv.x-.5)*4.;
  float y=vUv.y*24.;
  float t=clamp(clock/3.,0.,1.);
  float age=max(0.,clock-3.);
  float pulse=.5+.5*sin(y*8.+clock*45.);
  float power=step(3.,clock)*(1.-smoothstep(.16,.45,age));
  float radius=power*(.165+.044*pulse+.13*exp(-age*18.));
  float u=abs(x);
  float d=max(0.,u-radius);
  float center=1.-smoothstep(radius*.64,radius+.025,u);
  float flare=glow(y-.14,4.)*glow(x,1.6);
  float light=power*(center*1.26+glow(d,7.)+.34*glow(d,2.4)+flare);
  float wind=y*3.9+clock*24.;
  float spiral=sin(wind)*(.73-.41*t+.15*sin(y*1.5+clock*6.));
  float strands=glow(x-spiral,48.)+glow(x+spiral,48.);
  float pilot=(glow(x,55.)+.32*glow(x,8.))*t*t*.65;
  float charge=smoothstep(.04,.77,t)*(.25+.32*t)*strands+pilot;
  float sparks=step(.94,fract(y*.85+clock*2.2))*glow(u-.52,8.);
  float energy=light+(1.-step(3.,clock))*(charge+.34*t*sparks)
    +power*(strands+.6*glow(u-.61-.12*sin(wind),28.));
  vec3 color=mix(vec3(1.,.0,.13),heat(energy),smoothstep(.42,1.64,energy));
  float base=smoothstep(0.,.26,y);
  gl_FragColor=vec4(color,base*min(1.,energy*1.42));
`

const cage=`
  float t=clamp(clock/3.,0.,1.);
  float y=vUv.y;
  float band=fract(vUv.x*6.+clock*.88);
  float arc=step(.22,band)*line(y-.09,.021);
  float bars=step(.73,fract(vUv.x*36.))*line(y-.22,.115);
  float scan=glow(y-fract(clock*1.6),28.);
  float alpha=(.55*arc+.36*bars+.16*scan+.18*glow(y,4.))
    *smoothstep(0.,.55,clock)*(1.-smoothstep(3.,3.12,clock));
  gl_FragColor=vec4(heat(t),alpha);
`

export function makeLaser(radius:number) {
  const target=new T.Group()
  target.visible=false
  const uniforms={clock:{value:0}}
  function layer(geometry:T.BufferGeometry,source:string,order:number) {
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      vertexShader,fragmentShader:shared+'\nvoid main(){\n'+source+'\n}',
      uniforms,transparent:true,depthWrite:false,side:T.DoubleSide
    }))
    mesh.renderOrder=order
    target.add(mesh)
    return mesh
  }
  const floor=layer(new T.PlaneGeometry(radius*5,radius*5),reticle,1)
  floor.rotation.x=-Math.PI/2
  const grid=layer(new T.CylinderGeometry(radius,radius,1,64,1,true),cage,2)
  const shaft=layer(new T.PlaneGeometry(4,24),beam,3)
  shaft.position.y=12
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({depthWrite:false,transparent:true}),36)
  const pose=new T.Object3D()
  flecks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flecks.frustumCulled=false
  flecks.renderOrder=4
  target.add(flecks)
  for(let i=0;i<flecks.count;i++) {
    flecks.setColorAt(i,new T.Color([0xff3941,0xffac20,0xfffdd2][i%3]))
  }
  function animate(secondsLeft:number,camera:T.Camera) {
    const time=3-secondsLeft
    uniforms.clock.value=time
    shaft.rotation.y=Math.atan2(camera.position.x-target.position.x,camera.position.z-target.position.z)
    shaft.visible=secondsLeft>-.45
    grid.visible=secondsLeft>-.12
    grid.scale.y=.25+.65*T.MathUtils.smoothstep(time,0,3)
    grid.position.y=grid.scale.y/2
    for(let i=0;i<flecks.count;i++) {
      const spark=secondsLeft<=0
      const t=spark ? Math.min(1,-secondsLeft*(1.55+i%5*.18)) : (time*1.14+i*.618)%1
      const angle=i*2.4+(spark?0:t*1.6)
      const reach=spark ? (.96+i%7*.19)*t : radius*(1.1-.94*t)
      const height=spark ? (3+i%6)*t*(1-t) : .04+t*t*2.4
      const size=Math.sin(Math.PI*t)*(spark ? .042 : .017*Math.min(1,time))
      pose.position.set(Math.sin(angle)*reach,height,Math.cos(angle)*reach)
      pose.rotation.set(spark?Math.PI*t:-.35,angle,0,'YXZ')
      pose.scale.set(size,size*3.6,size)
      pose.updateMatrix()
      flecks.setMatrixAt(i,pose.matrix)
    }
    flecks.instanceMatrix.needsUpdate=true
  }
  return {target,animate}
}
