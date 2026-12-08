var F=Object.defineProperty;var G=(s,t,n)=>t in s?F(s,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):s[t]=n;var y=(s,t,n)=>G(s,typeof t!="symbol"?t+"":t,n);import{j as e,C as V,b as o,u as I,c as M,B as P,L as U,d as A,e as _,T as b,V as H}from"./three-DEaCGQWH.js";import{A as v,w}from"./index-DgBoh0vP.js";const O=`
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,W=`
  uniform sampler2D earthMap;
  varying vec2 vUv;
  varying vec3 vNormal;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main() {
    vec3 map = texture2D(earthMap, vUv).rgb;
    float luminance = dot(map,vec3(.299,.587,.114));
    float land = smoothstep(.015,.095,map.r-map.b*.62);
    float light = .28+.72*max(0.,dot(normalize(vNormal),normalize(vec3(-.6,.8,1.))));
    vec2 p = gl_FragCoord.xy;
    float grain = hash(floor(p*.85));
    float hatch = smoothstep(.34,.62,fract((p.x+p.y*.83)*.22+grain*.25));
    float crosshatch = smoothstep(.55,.7,fract((p.x-p.y*.66)*.19));
    float paper = .64 + luminance*.24;
    float shade = (1.-light)*.55+land*.13;
    float pencil = paper-shade-(hatch*.11+crosshatch*.055)*(.4+land);
    vec3 ivory = vec3(.91,.892,.85);
    float rim = pow(1.-max(0.,vNormal.z),3.);
    gl_FragColor = vec4(ivory*(pencil+grain*.045)+rim*.055,1.);
  }
`,S=10,D=40,X=2*S*Math.tan(D/2*(Math.PI/180)),u=2.95/2.35;function Y(){const s=o.useRef(null),t=o.useRef(null),n=o.useRef(null),m=o.useRef(null),{size:i,invalidate:g,gl:x}=I(),j=M(b,v.earthDay),R=M(b,v.satellite),C=o.useMemo(()=>({earthMap:{value:j}}),[j]),E=o.useMemo(()=>{const l=[];for(let r=0;r<=160;r++){const c=r/160*Math.PI*2;l.push(new H(Math.cos(c)*u,Math.sin(c)*u,0))}const a=new P().setFromPoints(l);return[.4,.18,.18].map((r,c)=>{const h=new U(a,new A({color:"#b8c5b5",transparent:!0,opacity:r,dashSize:.05,gapSize:.05}));return h.computeLineDistances(),h.rotation.set(.7+c*.3,.65+c*.55,-.5),h})},[]);return o.useEffect(()=>{x.setClearColor(0,0);const l=()=>{const a=w.get(),r=s.current;if(!r)return;const c=Math.max(i.width/1920,i.height/1080),h=1920*c,d=1080*c,N=(i.width-h)/2,z=(i.height-d)/2,f=X/i.height,L=N+a.earthX*h,T=z+a.earthY*d;if(r.position.set((L-i.width/2)*f,-(T-i.height/2)*f,0),r.scale.setScalar(a.earthR*d*f),r.visible=a.earth>.01,n.current&&n.current.children.forEach((p,k)=>{const B=p.material;B.opacity=[.4,.18,.18][k]*a.orbit}),t.current){const p=-.45+a.satAngle*2.2;t.current.position.set(Math.cos(p)*u,Math.sin(p)*u,0),t.current.material.opacity=a.sat*a.earth}m.current&&(m.current.material.opacity=.25*a.earth),g()};return l(),w.subscribe(l)},[i,g,x]),e.jsx("group",{ref:s,children:e.jsxs("group",{rotation:[.16,0,-.2],children:[e.jsxs("mesh",{rotation:[0,2.4,0],children:[e.jsx("sphereGeometry",{args:[1,96,96]}),e.jsx("shaderMaterial",{uniforms:C,vertexShader:O,fragmentShader:W})]}),e.jsxs("mesh",{ref:m,scale:1.003,children:[e.jsx("sphereGeometry",{args:[1,64,64]}),e.jsx("meshBasicMaterial",{color:"#d7d2c4",side:_,transparent:!0,opacity:.25})]}),e.jsx("group",{ref:n,children:E.map((l,a)=>e.jsx("primitive",{object:l},a))}),e.jsx("group",{rotation:[.7,.65,-.5],children:e.jsx("sprite",{ref:t,scale:[.42,.3,1],children:e.jsx("spriteMaterial",{map:R,transparent:!0,opacity:0,depthTest:!1})})})]})})}class q extends o.Component{constructor(){super(...arguments);y(this,"state",{failed:!1})}static getDerivedStateFromError(){return{failed:!0}}render(){return this.state.failed?e.jsxs("div",{className:"earth-fallback",role:"status",children:[e.jsx("img",{src:v.earthSketch,alt:""}),e.jsx("span",{children:"3D rendering unavailable. Displaying the original Earth sketch."})]}):this.props.children}}function Z(){return e.jsx(q,{children:e.jsx(V,{className:"earth-canvas",camera:{position:[0,0,S],fov:D},dpr:[1,1.5],frameloop:"demand",gl:{antialias:!0,alpha:!0},"aria-label":"Graphite Earth with orbit guides and a satellite",children:e.jsx(o.Suspense,{fallback:null,children:e.jsx(Y,{})})})})}export{Z as default};
