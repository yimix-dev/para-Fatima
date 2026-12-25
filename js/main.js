(() => {
  const canvas = document.getElementById("scene");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    document.getElementById("replay").textContent =
      "Tu navegador no admite WebGL";
    return;
  }

  // Calidad según el dispositivo.
  const cores = navigator.hardwareConcurrency || 4,
    memory = navigator.deviceMemory || 4;
  const small = Math.min(screen.width, screen.height) < 600;
  const quality = cores <= 4 || memory <= 3 ? 0.55 : small ? 0.75 : 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let maxRatio = small ? 2 : 1.6;

  const STRIDE = 16,
    FOV = 2.9;
  let vertices, staticCount, total, uniforms;
  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    vertices = vertices || buildScene(quality);
    total = vertices.length / STRIDE;
    staticCount = 0;
    while (vertices[staticCount * STRIDE + 13] < 2) staticCount++;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    let offset = 0;
    for (const [name, length] of [
      ["aPos", 3],
      ["aNormal", 3],
      ["aColor", 3],
      ["aOrigin", 3],
      ["aInfo", 4],
    ]) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(
        location,
        length,
        gl.FLOAT,
        false,
        STRIDE * 4,
        offset * 4
      );
      offset += length;
    }
    uniforms = Object.fromEntries(
      [
        "Time",
        "Focal",
        "Distance",
        "Yaw",
        "Look",
        "Aspect",
        "Fov",
        "Additive",
      ].map((n) => [n, gl.getUniformLocation(program, "u" + n)])
    );
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, maxRatio);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  let time = reduced ? 11 : 0,
    last = 0,
    slow = 0,
    dragYaw = 0,
    pointerX = null;
  canvas.addEventListener("pointerdown", (e) => {
    pointerX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointerX !== null) {
      dragYaw += (e.clientX - pointerX) * 0.008;
      pointerX = e.clientX;
    }
  });
  for (const name of ["pointerup", "pointercancel"])
    canvas.addEventListener(name, () => (pointerX = null));
  document.getElementById("replay").addEventListener("click", () => {
    time = 0;
    dragYaw = 0;
  });
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => {
    setup();
    resize();
  });
  addEventListener("resize", resize);

  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function draw(now) {
    const delta = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    time += delta * (reduced ? 0.25 : 1);
    // Si el dispositivo no llega a ~35 fps, se reduce la resolución.
    slow = delta > 0.028 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 60 && maxRatio > 1) {
      maxRatio = Math.max(1, maxRatio - 0.35);
      slow = 0;
      resize();
    }

    const moment = time % 24,
      zoom = smooth(12, 15, moment) * (1 - smooth(19, 22.5, moment));
    const aspect = canvas.width / canvas.height;
    const distance =
      Math.max((4.6 * FOV) / 2, (3.45 * FOV) / (2 * aspect)) *
      (1 - 0.32 * zoom);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.Time, time);
    gl.uniform1f(uniforms.Aspect, aspect);
    gl.uniform1f(uniforms.Fov, FOV);
    gl.uniform1f(uniforms.Distance, distance);
    gl.uniform1f(uniforms.Focal, canvas.height * 0.5 * FOV);
    gl.uniform1f(uniforms.Look, 0.05 + 0.95 * zoom);
    gl.uniform1f(uniforms.Yaw, 0.42 * Math.sin(time * 0.2) + dragYaw);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.uniform1f(uniforms.Additive, 0);
    gl.drawArrays(gl.POINTS, 0, staticCount);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform1f(uniforms.Additive, 1);
    gl.drawArrays(gl.POINTS, staticCount, total - staticCount);
    gl.depthMask(true);
    requestAnimationFrame(draw);
  }
  gl.clearColor(0, 0, 0, 0);
  setup();
  resize();
  requestAnimationFrame(draw);
})();
