// Low-poly opening shot. Model coordinates are in the plane of the table,
// with +z toward the player. The small range of head motion lets us paint
// back to front without a depth buffer. No animation touches gameplay RNG.
function createRaymondScene(canvas, atTable = false) {
  const ctx = canvas.getContext("2d");
  const backdrop = document.createElement("canvas");
  const sky = backdrop.getContext("2d");
  let width = 0,
    height = 0,
    scale = 1,
    horizon = 0;
  let time = 0,
    lastDraw = -1;
  const still =
    G.settings.reduceMotion ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const { sin, cos, PI } = Math;

  function polygon(c, color, points) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = c.strokeStyle = color;
    c.fill();
    c.stroke();
  }

  function paintLandscape() {
    const random = new SeededStream(7517);
    const r = () => random.random();
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const half = width / (2 * scale);
    const top = -horizon / scale;
    sky.setTransform(scale, 0, 0, scale, width / 2, horizon);
    sky.lineWidth = 0.55;
    const sunset = sky.createLinearGradient(0, top, 0, 140);
    sunset.addColorStop(0, "#14112c");
    sunset.addColorStop(0.34, "#67223b");
    sunset.addColorStop(0.7, "#ed5333");
    sunset.addColorStop(1, "#ffb447");
    sky.fillStyle = sunset;
    sky.fillRect(-half, top, 2 * half, height / scale);
    const sunX = -Math.min(half * 0.61, atTable ? 650 : 395);
    const sunY = Math.min(-105, top * 0.52);
    const glow = sky.createRadialGradient(sunX, sunY, 50, sunX, sunY, 320);
    glow.addColorStop(0, "#ffac56");
    glow.addColorStop(1, "#ff5d2800");
    sky.fillStyle = glow;
    sky.fillRect(-half, top, 2 * half, height / scale);
    sky.beginPath();
    sky.arc(sunX, sunY, 80, 0, 2 * PI);
    sky.fillStyle = "#ffdf85";
    sky.fill();
    for (let i = 0; i < 30; i++) {
      const x = (r() * 2 - 1) * half,
        y = top + r() * (100 - top),
        w = 30 + r() * 230;
      polygon(sky, "#ef645435", [
        [x - w, y],
        [x, y - 10 * r()],
        [x + w, y],
        [x + 20, y + 4],
      ]);
    }
    for (let layer = 0; layer < 3; layer++) {
      const color = ["#a34040", "#592337", "#281830"][layer];
      for (let x = -half - 150; x < half + 180; x += 70) {
        const y = 55 + layer * 55 - 125 * r();
        polygon(sky, color, [
          [x - 195, 215],
          [x, y],
          [x + 250, 215],
        ]);
      }
      for (let x = -half; x < half; x += 6 + r() * 17) {
        const h = 52 + r() * 95 + layer * 16;
        const y = 145 + layer * 28 + r() * 16;
        for (let j = 0; j < 4; j++) {
          const w = h * (0.06 + j * 0.029),
            tip = y - h + j * h * 0.19;
          polygon(sky, color, [
            [x, tip],
            [x - w, tip + h * 0.43],
            [x, tip + h * 0.35],
            [x + w, tip + h * 0.43],
          ]);
        }
      }
    }
    sky.fillStyle = "#180e1d";
    sky.fillRect(-half, 180, half * 2, 350);
    // Countertop, receding seams and uneven streaks of grain.
    polygon(sky, "#8b3b24", [
      [-half, 214],
      [half, 214],
      [half, 500],
      [-half, 500],
    ]);
    for (let i = 0; i < 170; i++) {
      const x = (2 * r() - 1) * half,
        y = 215 + r() * 255;
      polygon(sky, i % 2 ? "#622521" : "#ac4825", [
        [x, y],
        [x + r() * 200, y + 1],
        [x + 20, y + 3],
      ]);
    }
    for (const y of [214, 245, 300, 382]) {
      sky.fillStyle = "#401823";
      sky.fillRect(-half, y, 2 * half, 4);
      sky.fillStyle = "#ff9951";
      sky.fillRect(-half, y + 4, 2 * half, 1);
    }
    for (let i = 0; i < (atTable ? 58 : 25); i++) {
      const x = (r() * 2 - 1) * half,
        y = 230 + r() * (atTable ? 220 : 80);
      const stack = i % 4 ? 1 : 5;
      for (let j = 0; j < stack; j++) {
        for (const [dy, color] of [
          [4, "#4f1921"],
          [2, "#c05929"],
          [0, "#ffbf60"],
          [-1, "#ea8237"],
        ]) {
          sky.fillStyle = color;
          sky.beginPath();
          sky.ellipse(
            x,
            y + dy - j * 4,
            dy < 0 ? 10 : 14,
            dy < 0 ? 3 : 5,
            0,
            0,
            2 * PI,
          );
          sky.fill();
        }
      }
    }
  }

  // Each face is mirrored across the muzzle. A copper rim catches sunset
  // on the left cheek, with cooler fill on the far side.
  function drawBear(t, speaking) {
    const breath = sin(t * 1.8);
    const lean = still || atTable ? 1 : 1 - Math.exp(-t * 1.1);
    const yaw = 0.022 * sin(0.95 * t) + 0.19 * (1 - lean);
    const pitch = 0.023 * breath + 0.12 * (1 - lean);
    const blink = still
      ? 1
      : Math.min(1, Math.abs(((t + 1.4) % 5.3) - 4.9) * 11);
    const jaw = speaking && !still ? 8 + 7 * sin(t * 22) : 0;
    const cy = cos(yaw),
      sy = sin(yaw),
      cp = cos(pitch),
      sp = sin(pitch);
    const project = ([x, y, z = 0]) => {
      const depth = cy * z - sy * x;
      const perspective = 1000 / (1100 - 100 * lean - cp * depth - y * sp);
      return [
        (cy * x + sy * z) * perspective,
        (cp * y - sp * depth) * perspective + breath * 3,
      ];
    };
    ctx.lineWidth = 0.85;
    ctx.lineJoin = "round";
    for (const s of [-1, 1]) {
      const flank = (color, ...points) =>
        polygon(
          ctx,
          color,
          points.map(([x, y]) => [x * s, y]),
        );
      const shoulder = -42 + breath * 5;
      flank(
        "#1c101c",
        [0, -90],
        [228, shoulder],
        [324, 22],
        [385, 143],
        [390, 215],
        [0, 215],
      );
      flank(
        s < 0 ? "#e46931" : "#642734",
        [0, -90],
        [227, shoulder - 7],
        [328, 21],
        [384, 138],
        [265, 41],
      );
      flank(
        s < 0 ? "#773029" : "#422037",
        [0, -90],
        [227, shoulder],
        [323, 22],
        [212, 130],
      );
      flank("#381925", [323, 22], [376, 144], [229, 85], [163, 179], [211, 39]);
      flank("#241322", [225, 79], [327, 94], [308, 165], [153, 215]);
      flank("#100c18", [0, 115], [201, 63], [158, 215], [0, 215]);
      // Claws planted on the wood.
      flank("#451c20", [149, 227], [355, 212], [395, 240], [215, 247]);
      for (let i = 0; i < 4; i++) {
        const x = 315 - 43 * i,
          y = 204 + sin(i * 1.2) * 12;
        flank(
          "#1a0e1a",
          [x - 31, y + 19],
          [x - 38, y - 43],
          [x - 8, y - 86],
          [x + 31, y - 65],
          [x + 46, y - 7],
          [x + 30, y + 17],
        );
        flank(
          s < 0 ? "#823c2b" : "#522330",
          [x - 33, y - 44],
          [x - 8, y - 83],
          [x + 30, y - 64],
          [x + 11, y - 26],
        );
        flank("#47202a", [x - 33, y - 44], [x + 11, y - 26], [x - 20, y + 9]);
        flank(
          "#aa7251",
          [x - 20, y - 5],
          [x + 5, y - 20],
          [x + 19, y + 4],
          [x - 12, y + 36],
        );
        flank("#ffcf88", [x - 20, y - 5], [x + 5, y - 20], [x - 12, y + 36]);
      }
    }
    for (const s of [-1, 1]) {
      const face = (color, ...verts) =>
        polygon(
          ctx,
          color,
          verts.map(([x, y, z]) => project([x * s, y, z])),
        );
      const light = s < 0;
      const rim = light ? "#ff9d4d" : "#ad4440";
      const fur = light ? "#974029" : "#592333";
      const mid = light ? "#743128" : "#48202c";
      const shade = light ? "#401b20" : "#2f1627";
      // Round ears with recessed inner shells.
      const ear = [
        [95, -155],
        [114, -206],
        [158, -226],
        [196, -220],
        [224, -190],
        [230, -146],
        [209, -109],
        [159, -95],
      ];
      face(rim, ...ear);
      face(fur, ...ear.map(([x, y]) => [x - 3, y + 6, 4]));
      face(
        shade,
        [115, -147, 8],
        [139, -193, 10],
        [175, -204, 10],
        [203, -177, 9],
        [204, -145, 9],
        [180, -115, 9],
      );
      face(
        "#251422",
        [145, -189, 12],
        [183, -176, 14],
        [201, -141, 10],
        [170, -119, 10],
      );
      const crown = [0, -200, 12],
        temple = [102, -175, 22],
        brow = [126, -93, 77];
      const center = [0, -112, 93],
        bridge = [0, -21, 110],
        edge = [181, -110, 19],
        cheek = [203, 3, 17];
      const tuft = [226, 60, 10],
        chin = [0, 175, 50],
        jowl = [120, 128, 55],
        side = [175, 91, 37];
      face(
        shade,
        crown,
        temple,
        edge,
        cheek,
        tuft,
        side,
        [188, 126, 21],
        jowl,
        [113, 165, 37],
        chin,
        [0, 0, 50],
      );
      face(
        rim,
        [0, -208, 12],
        [104, -183, 22],
        [186, -114, 19],
        [213, 5, 17],
        cheek,
        edge,
        temple,
        crown,
      );
      face(fur, crown, temple, center);
      face(light ? "#ae512c" : "#73302b", center, temple, brow);
      face(mid, temple, edge, brow);
      face(fur, brow, edge, cheek);
      face(shade, center, brow, bridge);
      face(mid, [0, -136, 80], [43, -102, 95], bridge);
      face(light ? "#56211f" : "#341825", brow, cheek, [141, 23, 74]);
      face(fur, cheek, tuft, [141, 23, 74]);
      face(mid, [141, 23, 74], tuft, side);
      face(mid, side, [188, 126, 21], [110, 87, 66]);
      face(shade, [141, 23, 74], side, [110, 87, 66]);
      face("#20111c", [141, 23, 74], [110, 87, 66], jowl, chin, bridge);
      // Swept brow and unbroken eye contact.
      face(
        "#150e19",
        bridge,
        [16, -45, 102],
        [146, -69, 71],
        [141, 23, 74],
        [70, 66, 93],
      );
      face(
        mid,
        [0, -79, 100],
        [36, -62, 116],
        [143, -107, 80],
        [119, -60, 100],
        [29, -24, 119],
      );
      face(
        "#230f18",
        [0, -36, 117],
        [29, -39, 124],
        [134, -80, 95],
        [104, -43, 115],
        [35, -16, 116],
      );
      const eyeY = -25;
      ctx.shadowColor = "#ff4312";
      ctx.shadowBlur = 16 * scale;
      face(
        "#ffb132",
        [39, -23, 121],
        [102, -46, 115],
        [94, eyeY + 11 * blink - 8, 117],
        [65, eyeY + 14 * blink, 120],
      );
      ctx.shadowBlur = 0;
      if (blink > 0.4) {
        face(
          "#fff5b9",
          [48, -24, 124],
          [93, -40, 118],
          [85, -21, 121],
          [64, -15, 122],
        );
        face(
          "#210f18",
          [61, -31, 124],
          [76, -36, 124],
          [75, -19, 124],
          [67, -14, 124],
          [60, -21, 124],
        );
        face(
          "#fffde9",
          [65, -30, 125],
          [71, -31, 125],
          [71, -25, 125],
          [65, -24, 125],
        );
      }
      // Lower jaw swings independently of the upper canines.
      face(
        "#341624",
        [0, 100, 108],
        [93, 81, 100],
        [77, 134 + jaw, 90],
        [40, 161 + jaw, 77],
        [0, 172 + jaw, 75],
      );
      face(
        "#100a13",
        [0, 68, 144],
        [98, 95, 115],
        [72, 123 + jaw, 115],
        [0, 118 + jaw, 130],
      );
      face("#eed4a4", [54, 89, 135], [77, 91, 126], [63, 123, 134]);
      face("#b47752", [65, 89, 135], [77, 91, 126], [63, 123, 134]);
      face(
        "#995134",
        [0, 118 + jaw, 123],
        [59, 125 + jaw, 110],
        [38, 140 + jaw, 110],
        [0, 148 + jaw, 97],
      );
      // Tapered muzzle and the large wet nose.
      const nose = [0, 56, 181],
        lip = [0, 84, 149],
        whisker = [78, 36, 129],
        corner = [100, 99, 107];
      face(light ? "#dc8443" : "#ba623f", bridge, [42, -2, 130], whisker, nose);
      face(light ? "#ffb35c" : "#d68148", nose, whisker, [52, 73, 151], lip);
      face(light ? "#b46438" : "#9c4934", whisker, corner, [52, 73, 151]);
      face("#7e3a2d", lip, [52, 73, 151], corner, [28, 84, 146]);
      face(
        "#120e19",
        [0, 10, 184],
        [35, 12, 174],
        [47, 29, 173],
        [26, 55, 178],
        [0, 66, 181],
      );
      face("#513139", [0, 10, 184], [35, 12, 174], [44, 24, 174], [0, 21, 191]);
      face("#221621", [0, 21, 191], [44, 24, 174], [26, 55, 178], [0, 66, 181]);
      face(
        "#090913",
        [10, 44, 192],
        [24, 30, 185],
        [36, 32, 181],
        [26, 47, 184],
      );
      if (light)
        face(
          "#ea8752",
          [0, 11, 185],
          [34, 13, 176],
          [22, 17, 184],
          [0, 16, 189],
        );
    }
  }

  return (dt, speaking) => {
    time += dt / 1000;
    if (!still && time - lastDraw < (atTable ? 1 / 12 : 1 / 30)) return;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      2,
      2000 / Math.max(1, canvas.clientWidth),
    );
    const w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = canvas.width = w;
      height = canvas.height = h;
      scale = atTable ? h / 715 : Math.min(h / 550, w / 505);
      horizon = atTable ? 255 * scale : h - 296 * scale;
      paintLandscape();
    } else if (still) return;
    lastDraw = time;
    ctx.drawImage(backdrop, 0, 0);
    ctx.save();
    ctx.translate(width / 2, horizon);
    ctx.scale(scale, scale);
    drawBear(time, speaking);
    // Floating sparks at different depths.
    for (let i = 0; i < 58; i++) {
      const x = ((((i * 0.618) % 1) - 0.5) * width) / scale + sin(i + time) * 9;
      const y = 225 - ((i * 91 + time * (11 + (i % 18))) % (height / scale));
      ctx.fillStyle = i % 3 ? "#ffb45a95" : "#ffda82";
      ctx.fillRect(x, y, 1 + (i % 3), 2 + (i % 3));
    }
    ctx.restore();
  };
}
