type ProfilePoint = [radius: number, height: number];
type Color = readonly [number, number, number];

const roundShapes = {
  bowl: {
    profile: [[0.001,-.68],[.52,-.68],[.65,-.65],[.78,-.55],[.94,-.34],[1.07,-.08],[1.13,.18],[1.13,.36],[1.115,.39],[1.07,.39],[1.05,.36],[1.05,.18],[.99,-.08],[.85,-.33],[.71,-.48],[.52,-.57],[.001,-.57]],
    depth: 0.92,
  },
  cylinder: {
    profile: [[.001,-1],[.48,-1],[.58,-.98],[.63,-.89],[.66,-.57],[.69,-.15],[.72,.36],[.74,.88],[.735,.94],[.71,.96],[.67,.95],[.65,.91],[.655,.84],[.625,.36],[.59,-.15],[.55,-.57],[.5,-.79],[.44,-.84],[.001,-.84]],
    depth: 0.92,
  },
  urn: {
    profile: [[.001,-.93],[.45,-.93],[.54,-.89],[.64,-.73],[.77,-.49],[.85,-.19],[.87,.09],[.81,.37],[.7,.61],[.65,.78],[.67,.86],[.65,.89],[.59,.89],[.57,.86],[.58,.75],[.64,.56],[.75,.31],[.79,.05],[.77,-.22],[.70,-.47],[.57,-.68],[.44,-.81],[.001,-.81]],
    depth: 0.85,
  },
} satisfies Record<string, { profile: ProfilePoint[]; depth: number }>;

export type PlanterShape = keyof typeof roundShapes | "rectangle";

const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform vec2 uYaw;
uniform vec2 uPitch;
uniform vec2 uScale;
varying vec3 vNormal;
vec3 rotateView(vec3 p) {
  vec3 turned = vec3(uYaw.x * p.x + uYaw.y * p.z, p.y, -uYaw.y * p.x + uYaw.x * p.z);
  return vec3(turned.x, uPitch.x * turned.y - uPitch.y * turned.z, uPitch.y * turned.y + uPitch.x * turned.z);
}
void main() {
  vec3 p = rotateView(aPosition);
  vNormal = rotateView(aNormal);
  float perspective = 1.0 + p.z * 0.085;
  gl_Position = vec4(p.x * uScale.x * perspective, (p.y + 0.03) * uScale.y * perspective, -p.z * 0.3, 1.0);
}
`;

const fragmentSource = `
precision mediump float;
uniform vec3 uColor;
varying vec3 vNormal;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 key = normalize(vec3(-0.55, 0.8, 0.65));
  float diffuse = max(0.0, dot(normal, key));
  float bounce = max(0.0, dot(normal, normalize(vec3(0.85, -0.14, 0.34))));
  float specular = pow(max(0.0, dot(normal, normalize(key + vec3(0.0, 0.0, 1.0)))), 18.0);
  vec3 matte = uColor * (0.41 + 0.67 * diffuse + 0.13 * bounce);
  gl_FragColor = vec4(matte + vec3(0.19, 0.15, 0.11) * specular, 1.0);
}
`;

function makeRingMesh(vertices: number[], ringSize: number) {
  const indices: number[] = [];
  const vertexCount = vertices.length / 6;
  for (let start = 0; start < vertexCount - ringSize; start += ringSize) {
    for (let i = start; i < start + ringSize - 1; i++) {
      const j = i + ringSize;
      indices.push(i, j, i + 1, i + 1, j, j + 1);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

function makeRoundMesh(shape: keyof typeof roundShapes) {
  const { profile, depth } = roundShapes[shape];
  const segments = 192;
  const vertices: number[] = [];

  profile.forEach(([radius, height], row) => {
    const [previousRadius, previousHeight] = profile[Math.max(0, row - 1)];
    const [nextRadius, nextHeight] = profile[Math.min(profile.length - 1, row + 1)];
    const changeR = nextRadius - previousRadius;
    const changeY = nextHeight - previousHeight;
    for (let segment = 0; segment <= segments; segment++) {
      const angle = segment * Math.PI * 2 / segments;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const normalX = changeY * cos * depth;
      const normalY = -changeR * depth;
      const normalZ = changeY * sin;
      const length = Math.hypot(normalX, normalY, normalZ);
      vertices.push(radius * cos, height, radius * sin * depth,
        normalX / length, normalY / length, normalZ / length);
    }
  });
  return makeRingMesh(vertices, segments + 1);
}

function makeRectangleMesh() {
  const profile: [halfWidth: number, halfDepth: number, height: number, radius: number][] = [
    [0, 0, -0.46, 0],
    [1.00, 0.37, -0.46, 0.06],
    [1.03, 0.40, -0.43, 0.07],
    [1.15, 0.47, 0.39, 0.08],
    [1.15, 0.47, 0.45, 0.08],
    [1.13, 0.45, 0.47, 0.08],
    [1.07, 0.39, 0.47, 0.05],
    [1.05, 0.37, 0.45, 0.05],
    [0.95, 0.32, -0.35, 0.04],
    [0.93, 0.30, -0.37, 0.04],
    [0, 0, -0.37, 0],
  ];
  const cornerSigns = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const cornerSteps = 8;
  const perimeter = cornerSigns.flatMap(([signX, signZ], corner) =>
    Array.from({ length: cornerSteps + 1 }, (_, step) => {
      const angle = (corner + step / cornerSteps) * Math.PI / 2;
      return { signX, signZ, cos: Math.cos(angle), sin: Math.sin(angle) };
    }),
  );
  perimeter.push(perimeter[0]);

  const vertices: number[] = [];
  profile.forEach(([halfWidth, halfDepth, height, radius], row) => {
    const [prevWidth, prevDepth, prevHeight, prevRadius] = profile[Math.max(0, row - 1)];
    const [nextWidth, nextDepth, nextHeight, nextRadius] = profile[Math.min(profile.length - 1, row + 1)];
    const changeY = nextHeight - prevHeight;
    const changeR = nextRadius - prevRadius;
    for (const { signX, signZ, cos, sin } of perimeter) {
      const x = signX * (halfWidth - radius) + cos * radius;
      const z = signZ * (halfDepth - radius) + sin * radius;
      const changeX = signX * (nextWidth - prevWidth - changeR) + cos * changeR;
      const changeZ = signZ * (nextDepth - prevDepth - changeR) + sin * changeR;
      const normalX = changeY * cos;
      const normalY = -(changeX * cos + changeZ * sin);
      const normalZ = changeY * sin;
      const length = Math.hypot(normalX, normalY, normalZ);
      vertices.push(x, height, z, normalX / length, normalY / length, normalZ / length);
    }
  });
  return makeRingMesh(vertices, perimeter.length);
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
        const mesh = shape === "rectangle" ? makeRectangleMesh() : makeRoundMesh(shape);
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
