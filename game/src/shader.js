// WebGL volume pass: the 2D scene is a texture; a fragment shader derives a normal
// from the luminance gradient and lights every pixel (diffuse + specular + rim + bloom),
// so flat shapes read as glossy 3D glass. Text is drawn flat on a canvas above this.
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const FRAG = `
precision highp float; varying vec2 v; uniform sampler2D tex; uniform vec2 res; uniform float time;
float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
void main(){
  vec2 px = 1.0/res;
  vec3 c = texture2D(tex, v).rgb;
  float l = lum(c);
  float lx = lum(texture2D(tex, v+vec2(px.x*2.0,0.)).rgb) - lum(texture2D(tex, v-vec2(px.x*2.0,0.)).rgb);
  float ly = lum(texture2D(tex, v+vec2(0.,px.y*2.0)).rgb) - lum(texture2D(tex, v-vec2(0.,px.y*2.0)).rgb);
  vec3 n = normalize(vec3(-lx*3.2, ly*3.2, 1.0));
  vec3 lightDir = normalize(vec3(-0.45+0.08*sin(time*0.4), 0.65, 0.75));
  float diff = max(dot(n, lightDir), 0.0);
  vec3 viewDir = vec3(0.,0.,1.);
  vec3 halfDir = normalize(lightDir+viewDir);
  float spec = pow(max(dot(n, halfDir), 0.0), 42.0);
  float rim = pow(1.0 - max(n.z, 0.0), 2.0);
  vec3 bloom = vec3(0.0);
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){
    vec3 s = texture2D(tex, v + vec2(float(i),float(j))*px*3.0).rgb;
    bloom += max(s - 0.72, 0.0);
  }
  bloom /= 25.0;
  vec3 col = c * (0.82 + 0.42*diff) + spec*0.38*vec3(1.0,0.95,0.85)
           + rim*0.30*vec3(1.0,0.62,0.30) * step(0.06,l) + bloom*1.5;
  float vig = smoothstep(1.25, 0.45, length(v-0.5)*1.6);
  gl_FragColor = vec4(col*(0.88+0.12*vig), 1.0);
}`;

export function makeShader(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null;
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const uRes = gl.getUniformLocation(prog, 'res'), uTime = gl.getUniformLocation(prog, 'time');
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return {
    draw(scene, time) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
