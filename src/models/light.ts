// Common lens for the shadow pass and the photographic pass.
const lens=`
  uniform vec3 sun;
  uniform vec3 eye;
  uniform vec3 board;
  uniform float clock;
  vec3 lightView(vec3 p){
    vec3 w=-sun, u=normalize(cross(vec3(0,1,0),w)), v=cross(w,u);
    p-=vec3(600.,300.,380.);
    return vec3(dot(p,u)/1110.,dot(p,v)/1070.,dot(p,w)/2050.);
  }
`
export const cameraVertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 point;
  layout(location=1) in vec4 paint;
  layout(location=2) in vec2 printUV;
  layout(location=3) in vec3 wheel;
  out vec3 pos;
  out vec4 dye;
  out vec2 label;
  uniform float roll;
  uniform vec4 pose;
  uniform mat3 view;
  uniform float focal;
  uniform bool shadowPass;
  ${lens}
  void main(){
    pos=point;
    if(wheel.z!=0.){
      float a=wheel.z<0.?roll/(-wheel.z):clock*wheel.z;
      pos.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(point.xy-wheel.xy)+wheel.xy;
    }
    if(pose.w!=0.){
      float c=cos(pose.z), s=sin(pose.z);
      pos.xy=pose.xy+mat2(c,s,-s,c)*(pos.xy*vec2(pose.w,1.));
    }
    pos.x+=roll;
    dye=paint; label=printUV;
    if(shadowPass){
      gl_Position=vec4(lightView(pos),1.);
    }else{
      vec3 ray=pos-eye;
      if(focal>0.){
        vec3 v=ray*view;
        gl_Position=vec4(v.xy*vec2(focal/600.,-focal/300.),1.016*v.z-80.64,v.z);
      }else{
        float d=ray.z;
        vec2 xy=(eye.xy+ray.xy*(-eye.z/d))*board.z+board.xy;
        gl_Position=vec4((xy/vec2(600.,300.)-1.)*vec2(d,-d),1.016*d-80.64,d);
      }
    }
  }
`
export const litFragment=`#version 300 es
  precision highp float;
  precision highp sampler2DShadow;
  in vec3 pos;
  in vec4 dye;
  in vec2 label;
  out vec4 colour;
  uniform sampler2DShadow shadows;
  uniform sampler2D letters;
  uniform bool shadowPass;
  uniform float roof;
  ${lens}
  float hash(vec2 p){
    vec3 h=fract(p.xyx*.1031);
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float fibre(vec2 p){
    vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float lightAt(vec3 p,float angle){
    vec3 a=lightView(p)*.5+.5;
    if(max(abs(a.x-.5),abs(a.y-.5))>.497)return 1.;
    a.z-=(.94+2.4*(1.-angle))/4100.;
    vec2 delta=vec2(.65/2048.,0.);
    return .25*(texture(shadows,a+delta.xyy)+texture(shadows,a-delta.xyy)
              + texture(shadows,a+delta.yxy)+texture(shadows,a-delta.yxy));
  }
  void main(){
    if(shadowPass){colour=vec4(1.);return;}
    vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 V=normalize(eye-pos);
    if(dot(V,N)<0.)N=-N;
    float angle=max(0.,dot(N,sun)), lit=lightAt(pos+N*1.14,angle);
    vec3 c=label.x<0.?dye.rgb:texture(letters,label).rgb;
    vec2 p=pos.xy+pos.z*vec2(.529,.851);
    float mottling=fibre(p*.068)*.55+fibre(p*.023)*.45;
    float tooth=hash(floor(p*1.6))-.5;
    float grain=.87+.23*mottling+.083*tooth;
    int kind=int(dye.w+.5);
    if(kind==1){
      float line=p.y+4.6*sin(p.x*.026)+5.2*mottling;
      grain*=.66+.41*fibre(vec2(p.x*.073,line*.75))+.19*fibre(p*vec2(.017,.27));
    }else if(kind==5){
      grain*=.966+.06*sin(p.x*2.)*sin(p.y*2.5);
    }else if(kind==7){
      float row=floor(p.y/9.);
      vec2 f=fract(vec2(p.x/21.+row*.5,p.y/9.));
      grain+=.12*(hash(vec2(row,floor(p.x/21.+row*.5)))-.5)+.105*step(min(f.x,f.y),.058);
    }
    if(kind==9){
      // Chipped limewash over porous brick. The scale differs from the
      // corrugation on the clay roofs and the rubbed grain in the teak.
      float wear=fibre(p*.043)*.56+fibre(p*.23)*.29+tooth*.17;
      float lime=smoothstep(.40,.55,wear);
      c=mix(c*vec3(.79,.76,.82),c+vec3(.11,.083,.074),lime);
      grain*=1.+tooth*.16+.14*(fibre(p*vec2(.32,.083))-.5);
    }else if(kind==10){
      vec2 tileUV=abs(N.y)>.36?pos.xz:p;
      float row=floor(tileUV.y/15.);
      vec2 t=tileUV/vec2(12.,15.)+vec2(mod(row,2.)*.47,0.);
      float a=fract(t.x),b=fract(t.y);
      float shine=pow(max(0.,sin(3.1416*a)),2.);
      grain*=.73+.21*shine+.236*hash(floor(t))+.123*smoothstep(.79,.94,b);
      grain*=.73+.27*smoothstep(.005,.17,b);
    }
    vec3 spec=vec3(0.);
    float rim=pow(max(0.,1.-dot(V,N)),3.);
    float gloss=max(dot(normalize(V+sun),N),0.);
    vec3 R=reflect(-V,N);
    float up=clamp(.53-.47*N.y,0.,1.);
    if(kind==8){
      // Tinted light through stretched latex and two softbox reflections.
      float sky=pow(max(dot(R,normalize(vec3(-.6,-.55,-.5))),0.),13.);
      float soft=pow(max(dot(R,normalize(vec3(.38,-.63,-.78))),0.),24.);
      spec=vec3(.96,.89,.79)*(.56*sky+.24*soft+.48*lit*pow(gloss,43.));
      spec+=vec3(1.,.37,.086)*(.75*rim+.12*max(N.y,0.));
    }else if(kind>=2&&kind<=4){
      float metal=kind==4?.36:1.;
      vec3 shine=kind==3?vec3(1.,.75,.36):vec3(.84,.94,1.);
      float bulb=smoothstep(.95,.993,dot(R,normalize(vec3(.56,-.38,-1.))));
      float window=(1.-smoothstep(.15,.29,abs(R.y+.43)))*(.62+.38*cos(R.x*6.));
      float stripe=pow(max(0.,1.-abs(R.y+.26)),35.);
      float brush=.77+.32*fibre(p*vec2(.08,1.56));
      spec=shine*((.14+.42*lit)*metal*(window+.16-R.y*.34+stripe*.84)+pow(gloss,32.)*lit*.8+bulb*.56+rim*.28)*brush;
      grain*=.90;
    }else{
      spec=vec3(.98,.8,.56)*lit*(.043*pow(gloss,7.)+.08*rim);
    }
    vec3 ambient=mix(vec3(.56,.363,.306),vec3(.52,.705,.82),up);
    ambient+=.095*N.x*vec3(.37,.79,.92);
    ambient=mix(ambient,ambient*vec3(1.04,.84,.98),roof*.95);
    vec3 direct=mix(vec3(.78,.626,.415),vec3(.99,.638,.317),roof);
    float bounce=.125*lit;
    // Warm fill from the front of the model catches the near actors in shade.
    float fill=1.-smoothstep(30.,110.,abs(pos.z));
    ambient+=vec3(.137,.109,.076)*fill*(1.-.85*lit);
    float occlusion=1.-.27*exp(-abs(548.-pos.y)*.113)*(1.-abs(N.y));
    vec3 surface=c*grain*(ambient*occlusion+direct*(lit*angle+bounce))+spec;
    if(kind==6)surface=c*1.28+.17;
    if(kind==8)surface+=vec3(.112,.01,.01);
    float air=1.-exp(-max(0.,pos.z-114.)*mix(.00031,.000415,roof));
    vec3 haze=mix(vec3(1.,.878,.674),vec3(.97,.624,.525),roof);
    colour=vec4(mix(surface,haze,air),1.);
  }
`
export const screenVertex=`#version 300 es
  out vec2 uv;
  void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
  }
`
export const photograph=`#version 300 es
  precision highp float;
  uniform sampler2D picture;
  uniform highp sampler2D range;
  uniform vec2 pixel;
  uniform vec2 sunSpot;
  uniform float focus;
  uniform float roof;
  uniform float lens;
  uniform float aperture;
  uniform bool cutout;
  in vec2 uv;
  out vec4 outColor;
  float depth(vec2 u){return 40.32/(1.008-texture(range,u).r);}
  vec3 sky(vec2 u){
    vec3 zenith=mix(vec3(.235,.623,.721),vec3(.35,.446,.61),roof);
    vec3 horizon=mix(vec3(1.,.94,.763),vec3(1.,.67,.424),roof);
    float glow=length((u-sunSpot)*vec2(2,1));
    return mix(horizon,zenith,smoothstep(.39,1.07,u.y))+
      vec3(1.,.722,.411)*(.67*exp(-glow*5.5)+.66*(1.-smoothstep(.046,.049,glow)));
  }
  vec3 sampleAt(vec2 u,float d){
    return d>4980.?sky(u):texture(picture,u).rgb;
  }
  void main(){
    float d=depth(uv);
    if(cutout&&d>4980.){outColor=vec4(0.);return;}
    float blur=clamp(abs(1.-focus/d)*aperture,.0,6.4);
    vec3 base=sampleAt(uv,d);
    float weight=1., ao=0.;
    vec2 r=vec2(.845,.535);
    float dia=clamp(lens/d,.62,2.);
    for(int i=0;i<12;i++){
      float f=(float(i)+.5)/12.;
      vec2 dir=r*pixel;
      vec2 s=uv+dir*sqrt(f)*max(.54,blur);
      float sd=depth(s);
      float w=cutout&&sd>4980.?0.:1.-.86*smoothstep(20.,100.,d-sd);
      base+=sampleAt(s,sd)*w;
      weight+=w;
      float delta=d-depth(uv+dir*(1.35+f*f*15.)*dia);
      ao+=smoothstep(.93,4.6,delta)*(1.-smoothstep(6.,46.,delta));
      r=mat2(-.73737,.67549,-.67549,-.73737)*r;
    }
    vec3 c=base/weight*(1.-.079*ao);
    // A fine highlight on the worn lip that faces the window.
    float edge=depth(uv+vec2(-.9,.85)*pixel)-d;
    c+=vec3(1.,.82,.55)*(.13*smoothstep(6.,78.,edge))*(1.-smoothstep(.6,2.5,blur));
    float sun=length((uv-sunSpot)*vec2(2,1));
    c+=vec3(1.,.63,.276)*exp(-sun*5.)*(.165+.185*roof);
    c*=1.095;
    c-=vec3(.035,.032,.024);
    c*=1.-.61*dot(uv-.5,uv-.5);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    outColor=vec4(clamp(c,0.,1.)+grain*.033,1.);
  }
`
