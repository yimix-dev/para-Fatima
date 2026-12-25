// Genera la nube de puntos: cada flor, hoja y ala es una superficie paramétrica.
function buildScene(quality) {
  const data = [], TAU = Math.PI * 2, GOLDEN = 2.39996;
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
  const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const point = (p, n, c, origin, delay, type, size) =>
    data.push(...p, ...n, ...c, ...origin, delay, type, size, Math.random());

  // Muestreo uniforme (secuencia R2) de una superficie f(u,v), con normal numérica.
  function surface(count, f, color, origin, delay, size, type = 0) {
    const total = Math.round(count * quality), grow = 1 / Math.sqrt(quality);
    for (let i = 0; i < total; i++) {
      const u = (i * 0.754878) % 1, v = (i * 0.569840) % 1, p = f(u, v);
      const du = add(f(u + .004, v), p, -1), dv = add(f(u, v + .004), p, -1);
      point(p, norm(cross(du, dv)), color(u, v), origin, delay + rnd(.5), type, size * grow);
    }
  }

  // Papel plisado cónico.
  const paper = [[0,-1.25,.14],[.25,-.9,.34],[.65,-.2,.86],[1,.55,1.38]];
  const radiusAt = t => { let i = 1; while (i < 3 && paper[i][0] < t) i++;
    const a = paper[i-1], b = paper[i], k = (t-a[0])/(b[0]-a[0]); return [a[1]+(b[1]-a[1])*k, a[2]+(b[2]-a[2])*k]; };
  for (const [layer, turn] of [[1, 0], [.92, .4]]) {
    surface(layer === 1 ? 23000 : 11000, (u, v) => {
      const a = u * TAU + turn, [y, r] = radiusAt(v);
      const fold = 1 + v * (.09 * Math.abs(Math.sin(a * 4)) - .03);
      return [Math.sin(a)*r*fold*layer, y + Math.pow(v,5) * .24 * Math.pow(Math.abs(Math.sin(a*3.5)),2), Math.cos(a)*r*fold*layer];
    }, (u, v) => v > .975 ? hex('#e6edff') : mix(hex('#1b2560'), hex('#8793cf'), v*v + .12*Math.sin(u*TAU*8)), [0,-1.2,0], .4 + (1-layer)*3, .044);
  }
  // Falda inferior, tallos y lazo de seda.
  surface(3500, (u, v) => { const a = u*TAU, r = .15 + v*.3 + v*.04*Math.sin(a*11); return [Math.sin(a)*r, -1.27 - v*.42, Math.cos(a)*r]; },
    (u, v) => mix(hex('#34428a'), hex('#8491cc'), v), [0,-1.25,0], .2, .03);
  for (let s = 0; s < 9; s++) {
    const a = s*GOLDEN, r = .03*s;
    surface(220, (u, v) => { const q = u*TAU, x = Math.sin(a)*r*(1+v*1.6), z = Math.cos(a)*r*(1+v*1.6);
      return [x + .018*Math.cos(q), -1.45 - v*.65, z + .018*Math.sin(q)]; }, (u, v) => mix(hex('#2f6658'), hex('#153a3c'), v), [0,-1.3,0], .2, .022);
  }
  const silk = (u, v) => mix(hex('#aebbe8'), hex('#ffffff'), Math.sin(v*9)**2);
  surface(1500, (u, v) => { const a = u*TAU; return [Math.sin(a)*(.2+.015*v), -1.2 - v*.11, Math.cos(a)*(.2+.015*v)]; }, silk, [0,-1.25,0], 2.2, .024);
  for (const side of [-1, 1]) {
    surface(1100, (u, v) => { const a = u*Math.PI, w = (v-.5)*.13*Math.sin(a);
      return [side*Math.sin(a)*.5, -1.25 + side*0 + Math.sin(u*TAU)*.13 + w, .23 + Math.sin(a)*.08]; }, silk, [0,-1.25,.2], 2.4, .022);
    surface(800, (u, v) => [side*(.04 + u*.3 + .04*Math.sin(u*7)) + (v-.5)*.09, -1.27 - u*.62, .24 + u*.22], silk, [0,-1.25,.2], 2.6, .022);
  }

  // Marco local orientado hacia fuera de la cúpula.
  function frame(center, axis) {
    const x = norm(cross([0,0,1], axis[1] > .99 ? [1,0,0] : axis)), side = Math.abs(axis[2]) > .95 ? [1,0,0] : x;
    const z = norm(cross(axis, side));
    return (r, angle, h, w = 0) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return add(add(add(center, side, c*r - s*w), z, s*r + c*w), axis, h);
    };
  }
  const petal = (at, angle, len, wid, lift, curl, cup) => (u, v) => {
    const s = v*2 - 1, w = wid * Math.pow(Math.sin(Math.PI*Math.min(.96, u*.9+.04)), .8) * s;
    return at(u*len, angle, u*lift - curl*u*u*u + cup*s*s*u + .012*Math.sin(s*9)*u*(Math.abs(s)>.7), w);
  };

  function lily(at, origin, delay, size) {
    for (let k = 0; k < 6; k++) {
      const inner = k % 2, angle = k*TAU/6 + inner*.05;
      surface(850, petal(at, angle, size*(inner ? .9 : 1), size*(inner ? .25 : .18), size*(.65+inner*.1), size*.5, size*.12), (u, v) => {
        const s = Math.abs(v*2-1);
        let c = mix(hex('#0d1f86'), hex('#2f6dff'), u*2.2);
        c = mix(c, hex('#d9ecff'), (s - .55)*2.2 + (u - .8)*2);
        if (s < .07 && u < .75) c = hex('#a8dcff');
        if (u > .15 && u < .6 && s < .6 && Math.sin(u*97)*Math.sin(v*71) > .72) c = hex('#07104f');
        return c;
      }, origin, delay + inner*.25, .021);
    }
    for (let k = 0; k < 6; k++) {
      const a = k*TAU/6 + .5, tip = t => at(size*.38*t, a, size*(.75*t - .12*t*t));
      surface(45, (u, v) => add(tip(u), [Math.cos(v*TAU), Math.sin(v*TAU), 0], .006), u => mix(hex('#5f8fe0'), hex('#e8f6ff'), u), origin, delay+1, .016);
      surface(55, (u, v) => add(tip(1), [Math.cos(u*TAU)*Math.sin(v*3.1), Math.sin(u*TAU)*Math.sin(v*3.1), Math.cos(v*3.1)], .027), () => hex('#ffd98a'), origin, delay+1.2, .018);
    }
  }
  function rose(at, origin, delay, size, deep, light) {
    for (let k = 0; k < 19; k++) {
      const q = k/18, start = k*GOLDEN, span = 1.5 + q*.7;
      surface(250, (u, v) => {
        const a = start + (v-.5)*span*(1-u*u*.25), r = size*(.04 + q*.5)*Math.pow(u,.6) + size*.1*q*u**4;
        const h = size*((.62 - q*.3)*u - q*.16 - .1*q*u**5 - .12*u*Math.pow(2*v-1, 4));
        return at(r, a, h);
      }, u => mix(mix(hex(deep), hex(light), u*u*(.55+q*.5)), hex('#eef5ff'), (u-.93)*9), origin, delay + q*.9, .022);
    }
  }
  function blossom(at, origin, delay) {
    for (let f = 0; f < 11; f++) {
      const r = .19*Math.sqrt(f/11), a = f*GOLDEN, local = (d, ang, h, w) => at(r*Math.cos(a) + d*Math.cos(ang) - (w||0)*Math.sin(ang), 0, h + .08 - r*r);
      const spot = at(r, a, .12 - r*r*1.5);
      const mini = frame(spot, norm(add(spot, origin, -1)));
      for (let k = 0; k < 4; k++)
        surface(55, petal(mini, k*TAU/4 + f, .095, .045, .03, .012, .008), u => mix(hex('#3d63d8'), hex('#c4deff'), u), origin, delay + f*.06, .017);
    }
  }

  // Cúpula de flores (distribución de Fibonacci) con hojas entre ellas.
  const dome = [0,.84,0], total = 27;
  for (let i = 0; i < total; i++) {
    const h = 1 - (i + .5)/total*.82, a = i*GOLDEN, r = Math.sqrt(1-h*h);
    const axis = norm([Math.sin(a)*r, h, Math.cos(a)*r]);
    const center = [axis[0]*1.12, dome[1] + axis[1]*1.02, axis[2]*1.12];
    const at = frame(center, axis), delay = 3.6 + (1-h)*1.2 + rnd(1.2);
    const kind = i % 4;
    if (kind === 1) lily(at, center, delay, rnd(.55,.47));
    else if (kind === 3) blossom(at, center, delay);
    else rose(at, center, delay, rnd(.55,.45), kind ? '#101a6b' : '#142f9e', kind ? '#6f8dff' : '#62c2ff');
    // Tallo curvo desde el lazo hasta la base de cada flor.
    const neck = [Math.sin(a)*.07, -1.22, Math.cos(a)*.07], tip = add(center, axis, -.04);
    const bend = [tip[0]*.34, .12, tip[2]*.34];
    surface(520, (u, v) => {
      const p = mix(mix(neck, bend, v), mix(bend, tip, v), v), q = u*TAU;
      return [p[0] + .027*Math.cos(q), p[1], p[2] + .027*Math.sin(q)];
    }, (u, v) => mix(mix(hex('#2c7a4b'), hex('#63bd72'), v), hex('#a9e29a'), (Math.cos(u*TAU - 1) - .7)*2.2), neck, 2.2, .028);
    const leafAt = frame(add(center, axis, -.2), axis);
    surface(330, petal(leafAt, a*3, .58, .14, .12, .18, .05), (u, v) => Math.abs(v-.5) < .025 ? hex('#78b9a4') : mix(hex('#0a2931'), hex('#2d7568'), u + .15*Math.sin((u*9 - Math.abs(v-.5)*7)*3)), dome, delay - .6, .027);
    for (let j = 0; j < 45*quality; j++) {
      const p = add(center, norm([rnd(1,-1), rnd(1,-1), rnd(1,-1)]), rnd(.45,.2));
      if (j % 3 === 0 && p[1] > .5) point(add(p, axis, .22), axis, hex('#e4f0ff'), center, delay+1.5, 0, .025);
    }
  }
  surface(5000, (u, v) => { const a = u*TAU, b = v*1.2; return [Math.sin(a)*Math.sin(b)*.95, .75 + Math.cos(b)*.7, Math.cos(a)*Math.sin(b)*.95]; },
    () => hex('#09182e'), dome, 3, .06);

  // Mariposa morpho: silueta polar de ala anterior y posterior.
  for (const side of [-1, 1]) for (const [start, span, len, zoff] of [[-.05, 1.2, .62, .04], [-1.35, 1.25, .45, -.04]]) {
    surface(2600, (u, v) => {
      const a = start + v*span, edge = len*(.55 + .45*Math.pow(Math.sin(Math.PI*v), .45)) * (1 + .025*Math.sin(v*40));
      const r = Math.sqrt(u)*edge;
      return [side*(.02 + Math.cos(a)*r), 0, zoff + Math.sin(a)*r];
    }, (u, v) => {
      const e = Math.sqrt(u);
      if (e > .84) return (e > .9 && e < .95 && Math.sin(v*55) > .6) ? hex('#f4faff') : hex('#030a2c');
      if (Math.abs(Math.sin(v*17)) < .09 && e > .3) return hex('#09257a');
      return mix(mix(hex('#06208f'), hex('#0a8cff'), e*1.7), hex('#8ff0ff'), (e - .55)*2.4);
    }, [0,0,0], 0, .018, 1);
  }
  surface(700, (u, v) => { const r = .032*Math.sin(Math.PI*Math.min(.97,v*.94+.03)); return [Math.cos(u*TAU)*r, Math.sin(u*TAU)*r, v*.52 - .26]; }, () => hex('#1b2866'), [0,0,0], 0, .022, 1);
  for (const side of [-1, 1]) surface(90, u => [side*(.015 + u*.16), u*u*.09, .25 + u*.24], u => mix(hex('#31449a'), hex('#bfe6ff'), u**4), [0,0,0], 0, .014, 1);

  // Estela de la mariposa y polvo de estrellas ambiental.
  for (let i = 0; i < 1400*quality; i++)
    point([rnd(1,-1), rnd(1,-1), rnd(1,-1)], [0,1,0], mix(hex('#3b8dff'), hex('#e0f6ff'), Math.random()**2), [0,0,0], i/(1400*quality), 2, rnd(.035,.012));
  for (let i = 0; i < 2600*quality; i++) {
    const a = rnd(TAU), r = i % 2 ? rnd(2.1,1.2) : rnd(5,1.5);
    point([Math.sin(a)*r, rnd(3.2,-2.5), Math.cos(a)*r], [0,1,0], mix(hex('#4a6dff'), hex('#eaf4ff'), Math.random()**3), [0,0,0], rnd(5), 3, Math.random() > .97 ? rnd(.1,.06) : rnd(.028,.008));
  }
  return new Float32Array(data);
}
