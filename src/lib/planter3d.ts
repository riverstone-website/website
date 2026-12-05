type ProfilePoint = [radius: number, height: number];
type Color = readonly [number, number, number];

const shapes = {
  bowl: {
    profile: [[0.001,-.68],[.52,-.68],[.65,-.65],[.78,-.55],[.94,-.34],[1.07,-.08],[1.13,.18],[1.13,.36],[1.115,.39],[1.07,.39],[1.05,.36],[1.05,.18],[.99,-.08],[.85,-.33],[.71,-.48],[.52,-.57],[.001,-.57]],
    ribs: 0.022, flutes: 30, depth: 0.92,
  },
  cylinder: {
    profile: [[.001,-1],[.48,-1],[.58,-.98],[.63,-.89],[.66,-.57],[.69,-.15],[.72,.36],[.74,.88],[.735,.94],[.71,.96],[.67,.95],[.65,.91],[.655,.84],[.625,.36],[.59,-.15],[.55,-.57],[.5,-.79],[.44,-.84],[.001,-.84]],
    ribs: 0.033, flutes: 37, depth: 0.92,
  },
  urn: {
    profile: [[.001,-.93],[.45,-.93],[.54,-.89],[.64,-.73],[.77,-.49],[.85,-.19],[.87,.09],[.81,.37],[.7,.61],[.65,.78],[.67,.86],[.65,.89],[.59,.89],[.57,.86],[.58,.75],[.64,.56],[.75,.31],[.79,.05],[.77,-.22],[.70,-.47],[.57,-.68],[.44,-.81],[.001,-.81]],
    ribs: 0.008, flutes: 22, depth: 0.85,
  },
} satisfies Record<string, { profile: ProfilePoint[]; ribs: number; flutes: number; depth: number }>;

export type PlanterShape = keyof typeof shapes;

const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform vec2 uYaw;
uniform vec2 uPitch;
uniform vec2 uScale;
varying vec3 vNormal;
varying vec3 vPosition;
vec3 rotateView(vec3 p) {
  vec3 turned = vec3(uYaw.x * p.x + uYaw.y * p.z, p.y, -uYaw.y * p.x + uYaw.x * p.z);
  return vec3(turned.x, uPitch.x * turned.y - uPitch.y * turned.z, uPitch.y * turned.y + uPitch.x * turned.z);
}
void main() {
  vec3 p = rotateView(aPosition);
  vPosition = aPosition;
  vNormal = rotateView(aNormal);
  float perspective = 1.0 + p.z * 0.085;
  gl_Position = vec4(p.x * uScale.x * perspective, (p.y + 0.03) * uScale.y * perspective, -p.z * 0.3, 1.0);
}
`;

const fragmentSource = `
precision mediump float;
uniform vec3 uColor;
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 key = normalize(vec3(-0.55, 0.8, 0.65));
  float diffuse = max(0.0, dot(normal, key));
  float bounce = max(0.0, dot(normal, normalize(vec3(0.85, -0.14, 0.34))));
  float specular = pow(max(0.0, dot(normal, normalize(key + vec3(0.0, 0.0, 1.0)))), 18.0);
  float grain = fract(sin(dot(vPosition * 101.7, vec3(17.12, 41.73, 7.37))) * 139.73);
  vec3 matte = uColor * (0.41 + 0.67 * diffuse + 0.13 * bounce + 0.09 * (grain - 0.5));
  gl_FragColor = vec4(matte + vec3(0.19, 0.15, 0.11) * specular, 1.0);
}
`;

function makeMesh(shape: PlanterShape) {
  const { profile, ribs, flutes, depth } = shapes[shape];
  const segments = 192;
  const vertices: number[] = [];
  const indices: number[] = [];

  profile.forEach(([radius, height], row) => {
    const [previousRadius, previousHeight] = profile[Math.max(0, row - 1)];
    const [nextRadius, nextHeight] = profile[Math.min(profile.length - 1, row + 1)];
    const changeR = nextRadius - previousRadius;
    const changeY = nextHeight - previousHeight;
    for (let segment = 0; segment <= segments; segment++) {
      const angle = segment * Math.PI * 2 / segments;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const wave = 1 + ribs * Math.cos(angle * flutes);
      const slope = -ribs * flutes * Math.sin(angle * flutes);
      const normalX = changeY * (cos * wave + sin * slope) * depth;
      const normalY = -changeR * wave * wave * depth;
      const normalZ = changeY * (sin * wave - cos * slope);
      const length = Math.hypot(normalX, normalY, normalZ);
      vertices.push(radius * wave * cos, height, radius * wave * sin * depth,
        normalX / length, normalY / length, normalZ / length);
      if (row === profile.length - 1 || segment === segments) continue;
      const i = row * (segments + 1) + segment;
      const j = i + segments + 1;
      indices.push(i, j, i + 1, i + 1, j, j + 1);
    }
  });
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export function createPlanterRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const vertices = gl.createBuffer();
  const indices = gl.createBuffer();
  if (!vertices || !indices) {
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  const position = gl.getAttribLocation(program, "aPosition");
  const normal = gl.getAttribLocation(program, "aNormal");
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(normal);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
  gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);

  const yawUniform = gl.getUniformLocation(program, "uYaw");
  const pitchUniform = gl.getUniformLocation(program, "uPitch");
  const scaleUniform = gl.getUniformLocation(program, "uScale");
  const colorUniform = gl.getUniformLocation(program, "uColor");
  let lastShape: PlanterShape | undefined;
  let count = 0;

  return {
    draw(shape: PlanterShape, color: Color, yaw: number, pitch: number) {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight || gl.isContextLost()) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(clientWidth * ratio);
      const height = Math.round(clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = 0.73 * Math.min(width, height);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      if (shape !== lastShape) {
        const mesh = makeMesh(shape);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
        count = mesh.indices.length;
        lastShape = shape;
      }
      gl.uniform2f(yawUniform, Math.cos(yaw), Math.sin(yaw));
      gl.uniform2f(pitchUniform, Math.cos(pitch), Math.sin(pitch));
      gl.uniform2f(scaleUniform, scale / width, scale / height);
      gl.uniform3f(colorUniform, ...color);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    },
  };
}
