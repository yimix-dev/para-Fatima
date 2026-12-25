const VERTEX_SHADER = `
attribute vec3 aPos, aNormal, aColor, aOrigin;
attribute vec4 aInfo; // retardo, tipo, tamaño, semilla
uniform float uTime, uFocal, uDistance, uYaw, uLook, uAspect, uFov;
varying vec3 vColor; varying float vAlpha, vGlow;

float landing(float t){ float m=mod(t,24.); return smoothstep(12.,14.5,m)*(1.-smoothstep(19.,21.5,m)); }
vec3 flight(float t){
  vec3 orbit=vec3(.82*sin(t*.55+.6), 1.85+.3*sin(t*1.1), .85+.65*cos(t*.55+.6));
  vec3 p=mix(vec3(-3.2,-1.2,1.), orbit, smoothstep(0.,5.5,t));
  p+=vec3(0.,.06*sin(t*5.),0.);
  return mix(p, vec3(.35,2.15,.75), landing(t));
}
vec3 turnY(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }

void main(){
  float type=aInfo.y, seed=aInfo.w, size=aInfo.z, alpha=1., glow=0.;
  vec3 p=aPos, n=aNormal, color=aColor;
  if(type<.5){
    float k=clamp((uTime-aInfo.x)/1.9,0.,1.), e=1.-pow(1.-k,3.);
    vec3 cloud=flight(max(0.,uTime-1.2*seed))+vec3(sin(seed*91.),sin(seed*47.),cos(seed*73.))*.7;
    vec3 bud=mix(aOrigin,aPos,smoothstep(.35,1.,k));
    p=mix(cloud,bud,e);
    p+=(1.-e)*vec3(sin(uTime*3.+seed*30.),cos(uTime*2.+seed*20.),0.)*.15;
    p.x+=.018*sin(uTime*.9+p.y*1.4)*(p.y+1.3); // brisa
    alpha=step(aInfo.x,uTime);
    color=mix(vec3(.55,.8,1.),color,smoothstep(.5,1.,k));
    glow=1.-k;
  } else if(type<1.5){
    float rest=landing(uTime);
    float flap=mix(sin(uTime*11.)*.85+.2, sin(uTime*2.2)*.45+.7, rest);
    p=vec3(p.x*cos(flap), p.y+abs(p.x)*sin(flap), p.z);
    vec3 dir=flight(uTime+.08)-flight(uTime-.08);
    float yaw=mix(atan(dir.x,dir.z), -.5, rest);
    float c=cos(.75), s=sin(.75); // inclinación para lucir las alas
    p=vec3(p.x, c*p.y+s*p.z, c*p.z-s*p.y);
    p=turnY(p,yaw)*.95+flight(uTime);
    n=vec3(0.,.6,.8);
  } else if(type<2.5){
    float age=fract(aInfo.x+uTime*.55);
    p=flight(max(0.,uTime-age*1.8))+aPos*age*.3-vec3(0.,age*age*.35,0.);
    alpha=(1.-age)*(1.-.75*landing(uTime)); glow=1.;
  } else {
    p.y=mod(p.y+2.5+uTime*(.03+seed*.07),5.7)-2.5;
    p.x+=sin(uTime*.4+seed*40.)*.12;
    alpha=(.25+.75*pow(.5+.5*sin(uTime*(.8+seed*2.)+seed*60.),3.))*smoothstep(0.,4.,uTime)*smoothstep(3.2,2.2,p.y);
    glow=1.;
  }
  vec3 world=p;
  p=turnY(p,uYaw); n=turnY(n,uYaw);
  mat2 tilt=mat2(.966,.259,-.259,.966); p.yz=tilt*p.yz; n.yz=tilt*n.yz; // vista ligeramente cenital
  float depth=uDistance-p.z;
  if(type<1.5){
    n=normalize(n); if(n.z<0.) n=-n; // superficies de doble cara
    float light=.5+.62*max(dot(n,normalize(vec3(-.45,.65,.6))),0.);
    float rim=pow(1.-n.z,3.);
    float shade=type<.5 ? mix(.55,1.08,smoothstep(.3,1.55,length(world-vec3(0.,.72,0.)))) : 1.15;
    color=color*light*shade+vec3(.12,.28,.75)*rim*.45;
    color+=vec3(.5,.75,1.)*pow(max(0.,sin(uTime*1.7+seed*400.)),60.)*.7; // destellos
  }
  vec2 xy=vec2(p.x/uAspect, p.y-uLook)*uFov;
  gl_Position=vec4(xy.x, xy.y, depth*(depth-.5)/20., depth);
  gl_PointSize=clamp(size*uFocal/depth*(1.+glow*.4),1.,48.);
  vColor=color; vAlpha=alpha; vGlow=glow;
}`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform float uAdditive;
varying vec3 vColor; varying float vAlpha, vGlow;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  if(uAdditive<.5){
    if(d>1. || vAlpha<.5) discard;
    gl_FragColor=vec4(vColor*(1.08-.22*d*d),1.);
  } else {
    float halo=pow(max(0.,1.-d),2.);
    gl_FragColor=vec4(vColor, halo*vAlpha);
  }
}`;
