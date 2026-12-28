export const vertex = `
varying vec3 N;
varying vec2 v;
void main(){
 v=uv; N=normalize(normalMatrix*normal);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const planet = `
varying vec3 N;
varying vec2 v;
uniform sampler2D dayMap,nightMap,cloudMap;
uniform int id;
uniform float clouds;
uniform vec3 lightDirection;
void main(){
 vec3 n=normalize(N);
 vec3 l=normalize(lightDirection);
 float d=dot(n,l);
 float rim=1.-max(0.,n.z);
 vec3 color=texture2D(dayMap,v).rgb;
 if(id==10){
  float albedo=texture2D(dayMap,vec2(.045,.087)+v*vec2(.91,.817)).r;
  color=vec3(.94,.62,.25)*(.46+.58*albedo);
 }
 if(id==0){gl_FragColor=vec4(color*vec3(1.42,1.14,.79),1.);return;}
 float lit=smoothstep(-.15,.38,d);
 float k=.042+pow(max(d,0.),.57)*1.08+.14*lit;
 if(id==3){
   float water=smoothstep(.04,.19,color.b-color.r);
   color=mix(color*vec3(1.01,1.,1.05),color*vec3(.19,.49,.79),water);
   float cloud=smoothstep(.055,.93,texture2D(cloudMap,v).r)*clouds;
   color*=1.-.38*texture2D(cloudMap,v+vec2(-.001,.001)).r*clouds;
   color=mix(color,vec3(.99,1.,1.),min(1.,cloud*1.32));
   vec3 h=normalize(l+vec3(0,0,1));
   color+=vec3(.63,.76,.86)*pow(max(dot(n,h),0.),28.)*water*(1.-cloud)*.53;
   color*=k;
   vec3 night=texture2D(nightMap,v).rgb;
   color+=pow(night,vec3(1.45))*vec3(2.,1.43,.87)*(1.-smoothstep(-.34,.1,d));
   color+=vec3(.10,.35,.68)*pow(rim,2.6)*(.19+lit*1.14);
   color+=vec3(.55,.85,1.)*pow(rim,12.)*lit;
   color+=vec3(.01,.032,.068)*(1.-lit);
 }else{
   color*=k;
   if(id!=9 && id!=1)color+=vec3(.35,.43,.55)*pow(rim,4.)*lit;
 }
 gl_FragColor=vec4(color,1.);
}`;
export const glow = `
varying vec2 v;
uniform bool sun;
uniform vec3 lightDirection;
void main(){
 vec2 p=(v-.5)*3.;
 float r=length(p);
 float light=smoothstep(-.65,.8,dot(p,lightDirection.xy));
 float a=max(0.,r-1.);
 vec3 c=sun?vec3(1.,.39,.06)*exp(-a*8.):(vec3(.05,.29,.96)*exp(-a*14.)*.6+vec3(.23,.64,1.)*exp(-a*63.))*(.17+light);
 float opacity=max(max(c.r,c.g),c.b);gl_FragColor=vec4(c/max(opacity,.001),min(1.,opacity));
}`;
export const lens = `
varying vec2 v;
uniform float t;
uniform sampler2D sky;
uniform vec2 size;
uniform float scale;
void main(){
 vec2 p=(v-.5)*size/min(size.x,size.y)*scale;
 p=mat2(.97,-.24,.24,.97)*p;
 float r=length(p);
 vec2 q=p*(1.-1.35/max(.001,r*r));
 vec3 c=texture2D(sky,.5+q*.092).rgb*2.2;
 float phi=atan(p.y,p.x);
 float disk=length(p*vec2(1.,6.));
 float arch=length(p*vec2(1.,p.y>0.?1.22:2.2));
 float ring=mix(arch,disk,smoothstep(1.,2.4,abs(p.x)));
 float g=exp(-abs(ring-1.64)*3.)+.8*exp(-abs(disk-2.45)*1.6);
 float waves=sin(ring*130.+sin(phi*5.+t)*2.+t)*.1+sin(ring*42.-t)*.13;
 c+=vec3(1.,.48,.21)*g*(1.+waves)*(.94-.37*p.x);
 c+=vec3(1.,.8,.5)*(exp(-abs(r-1.)*42.)+pow(g,3.)*.75);
 gl_FragColor=vec4(c*smoothstep(.964,1.,r),1.);
}`;
