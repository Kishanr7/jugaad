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
    // Two inks per hue: shaded faces and sunlit faces, without reflections.
    float face=step(.36,angle)*step(.5,lit);
    vec3 shade=mix(vec3(.72,.80,.83),vec3(.79,.72,.80),roof);
    vec3 surface=c*mix(shade,vec3(1.07,1.01,.94),face);
    if(int(dye.w+.5)==6)surface=c;
    colour=vec4(surface,1.);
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
  uniform vec2 sunSpot;
  uniform float roof;
  uniform float dusk;
  uniform bool cutout;
  in vec2 uv;
  out vec4 outColor;
  float depth(vec2 u){return 40.32/(1.008-texture(range,u).r);}
  vec3 sky(vec2 u){
    vec3 zenith=mix(vec3(.235,.623,.721),vec3(.35,.446,.61),roof);
    vec3 horizon=mix(vec3(1.,.94,.763),vec3(1.,.67,.424),roof);
    // Late light: a flat warmer band, never a glow. dusk is 0 for the original sky.
    zenith=mix(zenith,vec3(.47,.43,.57),dusk*.6);
    horizon=mix(horizon,vec3(1.,.62,.38),dusk);
    float sun=1.-step(.048,length((u-sunSpot)*vec2(2,1)));
    return mix(mix(horizon,zenith,.62),vec3(1.,.91,.61),sun);
  }
  void main(){
    bool empty=depth(uv)>4980.;
    if(empty && cutout){outColor=vec4(0.);return;}
    outColor=vec4(empty?sky(uv):texture(picture,uv).rgb,1.);
  }
`
