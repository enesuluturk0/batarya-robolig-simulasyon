(function (root) {
  'use strict';

  // Authentic Üniversite Sahası (350×550 cm @ 10 cm = 1.0 scene unit)
  // Twin competition platforms: Platform 1 (X=0: [-18,+18]), 8m gap, Platform 2 (X=+44: [+26,+62])
  var PLATFORM_W = 36.0;
  var PLATFORM_D = 58.0;
  var ARM_OFFSET_X = 44.0;
  var CHIMNEY_REACH = 2.05;
  var LANE_A_X = -12.0;          // 76cm corridor A center (X: -15.8..-8.2)
  var LANE_B_X = 12.0;           // 76cm corridor B center (X: +8.2..+15.8, 164cm center island)
  var ZIPLINE_Y_Z = 16.2;        // Lower Y-portal (height 70cm = 7.0u, width 85cm = 8.5u)
  var ZIPLINE_X_Z = 6.2;         // Higher X-portal (height 90cm = 9.0u, span 100cm = 10.0u)
  var RAMP_WIDTH = 7.5;          // Kasis width 75cm = 7.5u
  var RAMP_HEIGHT = 1.55;        // Prominent 3D trapezoidal Kasis (~30.8° grade)
  var RAMP_Z_START = 2.2;        // 4.0u north of Zipline X portal (6.2)
  var RAMP_Z_CREST_S = -0.4;     // 2.6u climb
  var RAMP_Z_CREST_N = -1.2;     // 0.8u flat crest
  var RAMP_Z_END = -3.8;         // 2.6u descent (2.7u clear of BRIDGE_Z = -6.5)
  var RAMP_Z_CENTER = -0.8;
  var BRIDGE_Z = -6.5;           // T-bridge centerline between A/B regions and C neck
  var C_ZONE_Z = -14.2;          // Open free-movement boundary inside C Bölgesi
  var C_ENTRY_Z = -15.4;         // C Bölgesi entry row axis
  var C_MID_Z = -20.2;           // C Bölgesi mid row axis
  var START_POS = { x: LANE_A_X, z: 25.0 };
  var ARM_START_POS = { x: ARM_OFFSET_X + LANE_A_X, z: 25.0 };
  var ARM_VERSUS_START = { x: LANE_B_X, z: 25.0 };
  var CHIMNEY_FIXED_REACH = 1.54; // Fixed retracted elevator offset — ZERO forward thrust needed on pickup!
  // 5 Blue City Squares matching Üniversite Sahası (Resim 10: bottom-left, mid-left, top-center, mid-right, bottom-right)
  var CITY_STATIONS_DEF = [
    { x: -11.5, z: -18.2, stopX: -11.5, stopZ: -16.66, armStopZ: -16.15, signZ: -20.0 },
    { x: -7.2,  z: -23.6, stopX: -7.2,  stopZ: -22.06, armStopZ: -21.55, signZ: -25.4 },
    { x: 0.0,   z: -26.2, stopX: 0.0,   stopZ: -24.66, armStopZ: -24.15, signZ: -28.0 },
    { x: 7.2,   z: -23.6, stopX: 7.2,   stopZ: -22.06, armStopZ: -21.55, signZ: -25.4 },
    { x: 11.5,  z: -18.2, stopX: 11.5,  stopZ: -16.66, armStopZ: -16.15, signZ: -20.0 }
  ];
  var BAY_X = CITY_STATIONS_DEF.map(function (d) { return d.x; });
  var ROAD_Z = C_ENTRY_Z;
  var BAY_PAD_Z = -18.2;
  var BAY_STOP_Z = -16.66;
  var BAY_SIGN_Z = -20.0;
  var ARM_BASE_MASS = 28.0;    // kg (matched to elevator UGV base mass)
  var ARM_L1 = 1.15;           // upper arm link length (m)
  var ARM_L2 = 1.12;           // forearm link length (m)
  var ARM_SHOULDER_Y = 1.32;   // shoulder pivot height above robot floor
  var ARM_SHOULDER_Z = -0.58;  // shoulder pivot local forward offset (-Z)
  var ARM_CARRY_DROP_Y = 0.42; // vertical distance from wrist pivot to gripped cube center
  var ARM_POSES = {
    rest:  { z: 0.62, y: 0.35 },
    scan:  { z: 1.47, y: -0.26 },
    grab:  { z: 1.47, y: -0.56 },
    carry: { z: 0.76, y: 0.42 },
    place: { z: 1.47, y: -0.51 }
  };

  // Dağıtım Merkezi A & B: 7 flush cube pads strictly south of Zipline Y (Z >= 17.3 > 16.2)
  var CUBE_DOCK_X = -6.75;
  var ELEV_CUBE_STOP_X = CUBE_DOCK_X - CHIMNEY_FIXED_REACH; // -8.29 (fixed boom, zero forward thrust!)
  var ARM_CUBE_STOP_X_A = CUBE_DOCK_X - CHIMNEY_REACH;       // -8.80
  var ARM_CUBE_STOP_X_B = -CUBE_DOCK_X + CHIMNEY_REACH;      // +8.80 (Dağıtım Merkezi B in 1v1 versus!)
  var CUBE_STOP_X = ELEV_CUBE_STOP_X;
  var CUBE_SLOTS_Z = [24.2, 23.05, 21.9, 20.75, 19.6, 18.45, 17.3];
  var CUBE_DOCK_TOP_Y = 0.06;
  var CUBE_SIZE = 0.56;        // cube scale inside dual-DC-motor roller elevator (+0.035 chip = 0.595m)
  var CORNER_RADIUS = 1.15;
  var WHEEL_RADIUS = 0.42;

  // Real-world Earth gravity & rigid-body suspension physics constants (g = 9.8 m/s²)
  var GRAVITY = 9.8;
  var ROBOT_BASE_MASS = 28.0;  // kg (solid 4-wheel UGV + external boom chimney)
  var ROBOT_MAX_AUTO_SPEED = 6.4;    // m/s (equal max autonomous speed for both robots at 1x)
  var ROBOT_MAX_MANUAL_SPEED = 6.8;  // m/s (equal max manual speed for both robots at 1x)
  var ROBOT_ACCEL = 9.5;             // m/s² (equal linear acceleration for both robots)
  var ROBOT_DECEL = 11.0;            // m/s² (equal autonomous braking deceleration for both robots)
  var ROBOT_TURN_SPEED = 4.2;        // rad/s (equal autonomous turn rate for both robots)
  var CUBE_MASS = 1.8;         // kg per RFID cube
  var SUSP_K = 420.0;          // N/m effective 4-wheel spring stiffness
  var SUSP_C = 44.0;           // N·s/m damping ratio
  var CUBE_RESTITUTION = 0.24; // bounce coefficient on landing
  var PLATFORM_HALF_W = PLATFORM_W / 2;
  var PLATFORM_HALF_D = PLATFORM_D / 2;

  function getTotalRobotMass() {
    return ROBOT_BASE_MASS + (state.chimneyStack ? state.chimneyStack.length * CUBE_MASS : 0);
  }

  function getTerrainHeightAndSlope(x, z) {
    var lx = null;
    if (Math.abs(x) <= PLATFORM_HALF_W + 0.35 && Math.abs(z) <= PLATFORM_HALF_D + 0.35) {
      lx = x;
    } else if (Math.abs(x - ARM_OFFSET_X) <= PLATFORM_HALF_W + 0.35 && Math.abs(z) <= PLATFORM_HALF_D + 0.35) {
      lx = x - ARM_OFFSET_X;
    }
    if (lx === null) return null;

    var inRampLane = Math.abs(lx - LANE_A_X) <= RAMP_WIDTH / 2 || Math.abs(lx - LANE_B_X) <= RAMP_WIDTH / 2;
    if (inRampLane) {
      if (z <= RAMP_Z_START && z > RAMP_Z_CREST_S) {
        return {
          y: RAMP_HEIGHT * (RAMP_Z_START - z) / (RAMP_Z_START - RAMP_Z_CREST_S),
          slopeZ: -RAMP_HEIGHT / (RAMP_Z_START - RAMP_Z_CREST_S),
          onRamp: true
        };
      }
      if (z <= RAMP_Z_CREST_S && z >= RAMP_Z_CREST_N) {
        return { y: RAMP_HEIGHT, slopeZ: 0, onRamp: true };
      }
      if (z < RAMP_Z_CREST_N && z >= RAMP_Z_END) {
        return {
          y: RAMP_HEIGHT * (z - RAMP_Z_END) / (RAMP_Z_CREST_N - RAMP_Z_END),
          slopeZ: RAMP_HEIGHT / (RAMP_Z_CREST_N - RAMP_Z_END),
          onRamp: true
        };
      }
    }
    return { y: 0, slopeZ: 0, onRamp: false };
  }

  function getPlatformSupportY(x, z) {
    var t = getTerrainHeightAndSlope(x, z);
    return t ? t.y : null;
  }

  function sampleFourWheelTerrain(x, z, heading) {
    var sinH = Math.sin(heading || 0);
    var cosH = Math.cos(heading || 0);
    // Local wheel offsets: FL, FR, RL, RR (-Z is forward)
    var locals = [
      { lx: -1.04, lz: -0.78 },
      { lx: 1.04,  lz: -0.78 },
      { lx: -1.04, lz: 0.78 },
      { lx: 1.04,  lz: 0.78 }
    ];
    var ys = [0, 0, 0, 0];
    var onRamp = false;
    var sumY = 0;
    for (var i = 0; i < 4; i++) {
      var wx = x + locals[i].lx * cosH + locals[i].lz * sinH;
      var wz = z - locals[i].lx * sinH + locals[i].lz * cosH;
      var tr = getTerrainHeightAndSlope(wx, wz);
      var wy = tr ? tr.y : 0;
      ys[i] = wy;
      sumY += wy;
      if (tr && tr.onRamp) onRamp = true;
    }
    var centerT = getTerrainHeightAndSlope(x, z);
    var centerY = centerT ? centerT.y : 0;
    var meanY = Math.max(sumY / 4, centerY * 0.94);
    var frontY = (ys[0] + ys[1]) / 2;
    var rearY = (ys[2] + ys[3]) / 2;
    var leftY = (ys[0] + ys[2]) / 2;
    var rightY = (ys[1] + ys[3]) / 2;
    if (centerT && centerT.onRamp) onRamp = true;
    // Wheelbase = 1.56u, Track = 2.08u; pitch > 0 raises -Z nose!
    var terrainPitch = Math.atan2(frontY - rearY, 1.56);
    var terrainRoll = Math.atan2(leftY - rightY, 2.08);
    // Forward vector is (-sinH, -cosH); positive slope means climbing uphill
    var dyForward = centerT ? centerT.slopeZ * (-cosH) : 0;
    var forwardGradeSin = dyForward / Math.sqrt(1 + dyForward * dyForward);
    var localX = x >= ARM_OFFSET_X - PLATFORM_HALF_W - 2 ? x - ARM_OFFSET_X : x;
    var nearRamp = onRamp || (
      (Math.abs(localX - LANE_A_X) <= 4.3 || Math.abs(localX - LANE_B_X) <= 4.3) &&
      z <= RAMP_Z_START + 2.6 &&
      z >= RAMP_Z_END - 2.4
    );
    return {
      meanY: meanY,
      terrainPitch: terrainPitch,
      terrainRoll: terrainRoll,
      forwardGradeSin: forwardGradeSin,
      onRamp: onRamp,
      nearRamp: nearRamp
    };
  }

  // External Boom-Mounted Dual-DC-Motor Opposing Friction-Roller Pinch Elevator (open bottom!)
  var BOOM_MOUNT_Y = 1.32;     // world height of boomGroup on upper deck
  var CHIMNEY_MAX_CAPACITY = 5;
  var CHIMNEY_SLOT_STEP = 0.60;    // face-to-face vertical stacking step (clears 0.595m cube + chip!)
  var CHIMNEY_BASE_LOCAL_Y = 0.60; // open bottom intake 0.00..0.60 clears stationary 0.595m cube
  var CHIMNEY_HEIGHT = 3.92;       // top cube top = 0.60 + 4*0.60 + 0.595 = 3.595 < 3.92
  var ROLLER_STAGE_COUNT = 6;      // 6 opposing pairs of cream/white rubber friction rollers (y = 0.28..3.28)
  var ROLLER_RADIUS = 0.085;       // high-grip rubber roller radius
  var ROLLER_OPEN_OFFSET = 0;      // permanently clamped to exact cube walls (±0.280m), no extra pinch step
  var CHIMNEY_BOOM_RETRACT_Z = -1.54;
  var CHIMNEY_BOOM_EXTEND_Z = -CHIMNEY_REACH; // -2.05 exact alignment over cube/city pad
  var CHIMNEY_LIFTED_WORLD_Y = 0.78; // clears stationary cube top (0.06 + 0.595 = 0.655) by 0.125m
  var CHIMNEY_LIFTED_Y = CHIMNEY_LIFTED_WORLD_Y - BOOM_MOUNT_Y; // -0.54 local to boom
  var CHIMNEY_SEATED_Y = CUBE_DOCK_TOP_Y - BOOM_MOUNT_Y;        // -1.26 local to boom (exact world Y = 0.06!)
  var OLED_LOCAL_Z = 0.58;

  // World position of the external boom-mounted chimney center
  function getExternalChimneyWorldPos(yWorld) {
    var boomZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
    return {
      x: state.robotX + boomZ * Math.sin(state.upperHeading || 0),
      y: typeof yWorld === 'number' ? yWorld : 1.6,
      z: state.robotZ + boomZ * Math.cos(state.upperHeading || 0)
    };
  }

  // ===== STRICT ORTHOGONAL ROAD GRAPH FOR ÜNİVERSİTE SAHASI (20 NODES, 20 EDGES, ZERO DIAGONALS) =====
  var ROAD_NODES = {};
  var ROAD_ADJ = {};
  var ROAD_EDGES = [];

  (function buildRoadGraph() {
    function addNode(id, x, z) {
      ROAD_NODES[id] = { id: id, x: x, z: z };
      ROAD_ADJ[id] = [];
    }
    function addEdge(a, b) {
      if (!ROAD_NODES[a] || !ROAD_NODES[b]) return;
      ROAD_ADJ[a].push(b);
      ROAD_ADJ[b].push(a);
      ROAD_EDGES.push([a, b]);
    }

    // Start & Corridor A spine (strictly crosses Zipline Y -> Zipline X -> Kasis Ramp -> T-Bridge -> C Bölgesi!)
    addNode('start', LANE_A_X, START_POS.z);
    addNode('pickup_entry', LANE_A_X, CUBE_SLOTS_Z[0]);
    for (var j = 0; j < CUBE_SLOTS_Z.length; j++) {
      addNode('cube_stop_' + j, CUBE_STOP_X, CUBE_SLOTS_Z[j]);
    }
    addNode('pickup_exit', LANE_A_X, CUBE_SLOTS_Z[CUBE_SLOTS_Z.length - 1]);
    addNode('corridor_a_bridge', LANE_A_X, BRIDGE_Z);
    addNode('bridge_center', 0, BRIDGE_Z);
    addNode('c_entry', 0, C_ENTRY_Z);
    addNode('c_mid', 0, C_MID_Z);

    // 5 City Stations in exact Üniversite Sahası (Resim 10) layout
    addNode('bay_junc_0', CITY_STATIONS_DEF[0].stopX, C_ENTRY_Z);
    addNode('bay_stop_0', CITY_STATIONS_DEF[0].stopX, CITY_STATIONS_DEF[0].stopZ);
    addNode('bay_junc_1', CITY_STATIONS_DEF[1].stopX, C_MID_Z);
    addNode('bay_stop_1', CITY_STATIONS_DEF[1].stopX, CITY_STATIONS_DEF[1].stopZ);
    addNode('bay_stop_2', CITY_STATIONS_DEF[2].stopX, CITY_STATIONS_DEF[2].stopZ);
    addNode('bay_junc_3', CITY_STATIONS_DEF[3].stopX, C_MID_Z);
    addNode('bay_stop_3', CITY_STATIONS_DEF[3].stopX, CITY_STATIONS_DEF[3].stopZ);
    addNode('bay_junc_4', CITY_STATIONS_DEF[4].stopX, C_ENTRY_Z);
    addNode('bay_stop_4', CITY_STATIONS_DEF[4].stopX, CITY_STATIONS_DEF[4].stopZ);

    // Corridor A pickup spine & direct pass-through
    addEdge('start', 'pickup_entry');
    addEdge('pickup_entry', 'cube_stop_0');
    for (var c = 0; c < CUBE_SLOTS_Z.length - 1; c++) {
      addEdge('cube_stop_' + c, 'cube_stop_' + (c + 1));
    }
    addEdge('cube_stop_' + (CUBE_SLOTS_Z.length - 1), 'pickup_exit');
    addEdge('pickup_entry', 'pickup_exit');

    // Corridor A straight over Zipline & 3D Kasis Ramp into Bridge -> C Bölgesi Neck
    addEdge('pickup_exit', 'corridor_a_bridge');
    addEdge('corridor_a_bridge', 'bridge_center');
    addEdge('bridge_center', 'c_entry');

    // C Bölgesi orthogonal branches to all 5 blue city squares
    addEdge('c_entry', 'bay_junc_0');
    addEdge('bay_junc_0', 'bay_stop_0');
    addEdge('c_entry', 'bay_junc_4');
    addEdge('bay_junc_4', 'bay_stop_4');
    addEdge('c_entry', 'c_mid');
    addEdge('c_mid', 'bay_stop_2');
    addEdge('c_mid', 'bay_junc_1');
    addEdge('bay_junc_1', 'bay_stop_1');
    addEdge('c_mid', 'bay_junc_3');
    addEdge('bay_junc_3', 'bay_stop_3');
  })();

  function el(id) {
    return document.getElementById(id);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    var diff = normalizeAngle(b - a);
    return a + diff * t;
  }

  function shuffleCopy(arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function createRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function hashString(str) {
    var h = 2166136261;
    var s = String(str || 'RFID');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Convert polyline corners into smooth quadratic Bezier fillet curves
  function smoothCornerWaypoints(rawPts, radius) {
    if (!rawPts || rawPts.length < 2) return rawPts ? rawPts.slice() : [];
    // Deduplicate consecutive very-close points
    var clean = [rawPts[0]];
    for (var k = 1; k < rawPts.length; k++) {
      var prev = clean[clean.length - 1];
      if (Math.hypot(rawPts[k].x - prev.x, rawPts[k].z - prev.z) > 0.08) {
        clean.push({ x: rawPts[k].x, z: rawPts[k].z });
      }
    }
    if (clean.length < 3) return clean;

    var out = [clean[0]];
    var r = radius || CORNER_RADIUS;
    for (var i = 1; i < clean.length - 1; i++) {
      var pPrev = clean[i - 1];
      var pCurr = clean[i];
      var pNext = clean[i + 1];

      var v1x = pPrev.x - pCurr.x;
      var v1z = pPrev.z - pCurr.z;
      var v2x = pNext.x - pCurr.x;
      var v2z = pNext.z - pCurr.z;
      var len1 = Math.hypot(v1x, v1z);
      var len2 = Math.hypot(v2x, v2z);

      if (len1 < 0.05 || len2 < 0.05) {
        out.push(pCurr);
        continue;
      }

      var dot = (v1x * v2x + v1z * v2z) / (len1 * len2);
      if (dot < -0.985) {
        // Collinear segment, no corner rounding needed
        out.push(pCurr);
        continue;
      }

      var d = Math.min(r, len1 * 0.45, len2 * 0.45);
      var startX = pCurr.x + (v1x / len1) * d;
      var startZ = pCurr.z + (v1z / len1) * d;
      var endX = pCurr.x + (v2x / len2) * d;
      var endZ = pCurr.z + (v2z / len2) * d;

      var segs = 10;
      for (var s = 0; s <= segs; s++) {
        var t = s / segs;
        var it = 1 - t;
        out.push({
          x: it * it * startX + 2 * it * t * pCurr.x + t * t * endX,
          z: it * it * startZ + 2 * it * t * pCurr.z + t * t * endZ
        });
      }
    }
    out.push(clean[clean.length - 1]);
    return out;
  }

  function resamplePolyline(pts, spacing) {
    if (!pts || pts.length < 2) return pts ? pts.slice() : [];
    var out = [{ x: pts[0].x, z: pts[0].z, dist: 0 }];
    var totalDist = 0;
    var accum = 0;

    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1];
      var b = pts[i];
      var segLen = Math.hypot(b.x - a.x, b.z - a.z);
      if (segLen < 0.0001) continue;

      var d = spacing - accum;
      while (d <= segLen) {
        var t = d / segLen;
        totalDist += spacing;
        out.push({
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          dist: totalDist
        });
        d += spacing;
      }
      accum = segLen - (d - spacing);
    }

    var last = pts[pts.length - 1];
    var prevOut = out[out.length - 1];
    var rem = Math.hypot(last.x - prevOut.x, last.z - prevOut.z);
    if (rem > 0.02) {
      out.push({ x: last.x, z: last.z, dist: prevOut.dist + rem });
    }
    return out;
  }

  // Authentic Üniversite Sahası (Resim 6 & 10) floor texture (transparent grey outer/island areas so mood LEDs shine!)
  function createSmoothRoadTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 1440;
    canvas.height = 2320;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var sx = canvas.width / PLATFORM_W;
    var sz = canvas.height / PLATFORM_D;
    function wx(x) { return (x + PLATFORM_W / 2) * sx; }
    function wz(z) { return (z + PLATFORM_D / 2) * sz; }
    function rectW(x0, z0, x1, z1) {
      ctx.fillRect(wx(x0), wz(z0), (x1 - x0) * sx, (z1 - z0) * sz);
    }
    function strokeBox(x0, z0, x1, z1, col, lw) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw * sx;
      ctx.strokeRect(wx(x0), wz(z0), (x1 - x0) * sx, (z1 - z0) * sz);
    }

    // 1. White competition driving surfaces (A Bölgesi, B Bölgesi, T-Bridge, Central Neck, C Bölgesi)
    ctx.fillStyle = 'rgba(236, 244, 255, 0.94)';
    // Corridor A & B (76cm = 7.6u wide)
    rectW(-15.8, -6.5, -8.2, 22.0);
    rectW(8.2, -6.5, 15.8, 22.0);
    // Horizontal T-bridge connecting A & B with rounded outer shoulders
    ctx.beginPath();
    ctx.moveTo(wx(-15.8), wz(-6.5));
    ctx.quadraticCurveTo(wx(-15.8), wz(-10.5), wx(-11.8), wz(-10.5));
    ctx.lineTo(wx(11.8), wz(-10.5));
    ctx.quadraticCurveTo(wx(15.8), wz(-10.5), wx(15.8), wz(-6.5));
    ctx.lineTo(wx(15.8), wz(-2.5));
    ctx.lineTo(wx(-15.8), wz(-2.5));
    ctx.closePath();
    ctx.fill();
    // Central 80cm neck into C Bölgesi
    rectW(-4.0, -14.2, 4.0, -10.3);
    // Large C Bölgesi (336cm x 146cm)
    rectW(-16.8, -28.6, 16.8, -14.0);

    // 2. Crisp yellow inner border lines (matching Resim 6 & 10)
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.26 * sx;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Left outer border of A up to rounded shoulder, across to neck, around C, down to B
    ctx.moveTo(wx(-15.8), wz(22.0));
    ctx.lineTo(wx(-15.8), wz(-6.5));
    ctx.quadraticCurveTo(wx(-15.8), wz(-10.5), wx(-11.8), wz(-10.5));
    ctx.lineTo(wx(-4.0), wz(-10.5));
    ctx.lineTo(wx(-4.0), wz(-14.0));
    ctx.lineTo(wx(-16.8), wz(-14.0));
    ctx.lineTo(wx(-16.8), wz(-28.6));
    ctx.lineTo(wx(16.8), wz(-28.6));
    ctx.lineTo(wx(16.8), wz(-14.0));
    ctx.lineTo(wx(4.0), wz(-14.0));
    ctx.lineTo(wx(4.0), wz(-10.5));
    ctx.lineTo(wx(11.8), wz(-10.5));
    ctx.quadraticCurveTo(wx(15.8), wz(-10.5), wx(15.8), wz(-6.5));
    ctx.lineTo(wx(15.8), wz(22.0));
    ctx.stroke();
    // Inner edges of Corridor A & B
    ctx.beginPath();
    ctx.moveTo(wx(-8.2), wz(22.0));
    ctx.lineTo(wx(-8.2), wz(-2.5));
    ctx.lineTo(wx(8.2), wz(-2.5));
    ctx.lineTo(wx(8.2), wz(22.0));
    ctx.stroke();
    ctx.restore();

    // 3. Bold black dashed T-lines across the bridge & neck into C Bölgesi
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.28 * sx;
    ctx.setLineDash([0.9 * sx, 0.7 * sx]);
    ctx.beginPath();
    ctx.moveTo(wx(-12.0), wz(-6.5));
    ctx.lineTo(wx(12.0), wz(-6.5));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx(0), wz(-6.5));
    ctx.lineTo(wx(0), wz(-15.5));
    ctx.stroke();
    ctx.restore();

    // 4. Start zones A & B (60×60cm = 6.0×6.0u)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    rectW(-15.0, 22.0, -9.0, 28.0);
    rectW(9.0, 22.0, 15.0, 28.0);
    strokeBox(-15.0, 22.0, -9.0, 28.0, '#0f172a', 0.28);
    strokeBox(9.0, 22.0, 15.0, 28.0, '#0f172a', 0.28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold ' + Math.round(2.9 * sx) + 'px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', wx(-12.0), wz(25.1));
    ctx.fillText('B', wx(12.0), wz(25.1));

    // 5. Dağıtım Merkezi A & B framed pickup boxes (7-cube grids beside A & B corridors)
    ctx.fillStyle = 'rgba(241, 245, 249, 0.95)';
    rectW(-8.1, 16.5, -5.0, 24.9);
    rectW(5.0, 16.5, 8.1, 24.9);
    strokeBox(-8.1, 16.5, -5.0, 24.9, '#0f172a', 0.22);
    strokeBox(5.0, 16.5, 8.1, 24.9, '#0f172a', 0.22);

    // Decorative reference blue squares inside Dağıtım Merkezi B (mirror)
    ctx.fillStyle = '#2563eb';
    for (var bi = 0; bi < CUBE_SLOTS_Z.length; bi++) {
      rectW(6.8, CUBE_SLOTS_Z[bi] - 0.35, 7.5, CUBE_SLOTS_Z[bi] + 0.35);
    }

    // 6. Clean technical zone labels matching Resim 6 & 10
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.font = 'bold ' + Math.round(0.95 * sx) + 'px "Segoe UI", sans-serif';
    ctx.fillText('ZİPLİNE ALANI', wx(-12.0), wz(11.2));
    ctx.fillText('ZİPLİNE ALANI', wx(12.0), wz(11.2));
    ctx.font = 'bold ' + Math.round(1.05 * sx) + 'px "Segoe UI", sans-serif';
    ctx.fillText('C BÖLGESİ · ÜNİVERSİTE SAHASI', wx(0), wz(-14.9));
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = 'bold ' + Math.round(0.85 * sx) + 'px "Segoe UI", sans-serif';
    ctx.fillText('DAĞITIM A', wx(-6.55), wz(26.1));
    ctx.fillText('DAĞITIM B', wx(6.55), wz(26.1));
    ctx.fillText('A BÖLGESİ', wx(-12.0), wz(-12.0));
    ctx.fillText('B BÖLGESİ', wx(12.0), wz(-12.0));

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function createHazardTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#eab308';
    for (var x = -64; x < canvas.width + 64; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 28, 0);
      ctx.lineTo(x - 4, 64);
      ctx.lineTo(x - 32, 64);
      ctx.closePath();
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(8, 1);
    return tex;
  }

  function createRfidCoilTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b3556';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 6;
    for (var inset = 18; inset <= 60; inset += 14) {
      createRoundedRect(ctx, inset, inset, 256 - inset * 2, 256 - inset * 2, 18);
      ctx.stroke();
    }

    ctx.fillStyle = '#111827';
    createRoundedRect(ctx, 88, 88, 80, 80, 8);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RC522', 128, 120);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px Consolas, monospace';
    ctx.fillText('13.56MHz', 128, 144);

    return new THREE.CanvasTexture(canvas);
  }

  function createRfidChipTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f2f3f';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#f5c04e';
    ctx.lineWidth = 8;
    for (var inset = 16; inset <= 56; inset += 18) {
      createRoundedRect(ctx, inset, inset, 256 - inset * 2, 256 - inset * 2, 18);
      ctx.stroke();
    }

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(56, 128);
    ctx.lineTo(94, 128);
    ctx.moveTo(162, 128);
    ctx.lineTo(200, 128);
    ctx.stroke();

    ctx.fillStyle = '#0b0f19';
    createRoundedRect(ctx, 90, 90, 76, 76, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RFID', 128, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 16px Consolas, monospace';
    ctx.fillText('CHIP', 128, 144);

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function createUnderglowHaloTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.5)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }

  // Subtle dark route mask under translucent lane floor so QR strips stand out clearly
  function createRoadTrenchTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1160;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var sx = canvas.width / PLATFORM_W;
    var sz = canvas.height / PLATFORM_D;
    function wx(x) { return (x + PLATFORM_W / 2) * sx; }
    function wz(z) { return (z + PLATFORM_D / 2) * sz; }

    ctx.strokeStyle = 'rgba(5, 11, 20, 0.65)';
    ctx.lineWidth = 2.6 * sx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var segs = [
      [[LANE_A_X, START_POS.z], [LANE_A_X, BRIDGE_Z]],
      [[LANE_A_X, BRIDGE_Z], [0, BRIDGE_Z]],
      [[0, BRIDGE_Z], [0, C_MID_Z]],
      [[CITY_STATIONS_DEF[0].stopX, C_ENTRY_Z], [CITY_STATIONS_DEF[4].stopX, C_ENTRY_Z]],
      [[CITY_STATIONS_DEF[1].stopX, C_MID_Z], [CITY_STATIONS_DEF[3].stopX, C_MID_Z]]
    ];
    for (var s = 0; s < segs.length; s++) {
      ctx.beginPath();
      ctx.moveTo(wx(segs[s][0][0]), wz(segs[s][0][1]));
      ctx.lineTo(wx(segs[s][1][0]), wz(segs[s][1][1]));
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  // Seamless vertically repeating single-strip joined QR-code route ribbon texture
  function createQrRibbonTexture(seedHex, variant) {
    var isGreen = variant === 'green';
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = isGreen ? 'rgba(6, 46, 26, 0.96)' : 'rgba(8, 22, 36, 0.88)';
    ctx.fillRect(0, 0, 256, 512);

    var railOuter = isGreen ? '#4ade80' : '#334155';
    var railInner = isGreen ? '#bbf7d0' : '#475569';
    var pxA = isGreen ? '#4ade80' : '#38bdf8';
    var pxB = isGreen ? '#22c55e' : '#64748b';
    var finderOuter = isGreen ? '#86efac' : '#475569';
    var finderInner = isGreen ? '#dcfce7' : '#38bdf8';
    var arrowColor = isGreen ? '#fef08a' : 'rgba(148, 163, 184, 0.5)';

    // Continuous outer rails
    ctx.fillStyle = railOuter;
    ctx.fillRect(0, 0, 14, 512);
    ctx.fillRect(242, 0, 14, 512);
    ctx.fillStyle = railInner;
    ctx.fillRect(16, 0, 6, 512);
    ctx.fillRect(234, 0, 6, 512);

    var cols = 9;
    var rows = 18;
    var padX = 28;
    var cellW = (256 - padX * 2) / cols;
    var cellH = 512 / rows;

    var seed = hashString(seedHex || 'QR-ROUTE');
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if ((r % 9 >= 2 && r % 9 <= 5) && (c >= 3 && c <= 5)) {
          continue;
        }
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        if ((seed & 3) === 0 || (seed & 5) === 1) {
          ctx.fillStyle = (seed & 2) ? pxA : pxB;
          ctx.fillRect(padX + c * cellW + 2, r * cellH + 2, cellW - 4, cellH - 4);
        }
      }
    }

    function drawFinder(fx, fy, s) {
      ctx.fillStyle = finderOuter;
      ctx.fillRect(fx, fy, s, s);
      ctx.fillStyle = isGreen ? '#062e1a' : '#081624';
      ctx.fillRect(fx + s * 0.18, fy + s * 0.18, s * 0.64, s * 0.64);
      ctx.fillStyle = finderInner;
      ctx.fillRect(fx + s * 0.34, fy + s * 0.34, s * 0.32, s * 0.32);
    }
    drawFinder(30, 12, 48);
    drawFinder(178, 268, 48);

    function drawArrow(cy) {
      ctx.fillStyle = arrowColor;
      ctx.beginPath();
      ctx.moveTo(128, cy - 36);
      ctx.lineTo(176, cy + 16);
      ctx.lineTo(154, cy + 16);
      ctx.lineTo(128, cy - 12);
      ctx.lineTo(102, cy + 16);
      ctx.lineTo(80, cy + 16);
      ctx.closePath();
      ctx.fill();
    }
    drawArrow(120);
    drawArrow(376);

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function createMatchBannerTexture(cityName) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#052e16';
    createRoundedRect(ctx, 6, 6, 500, 116, 24);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 8;
    createRoundedRect(ctx, 6, 6, 500, 116, 24);
    ctx.stroke();

    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 42px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓ ÇİP EŞLEŞTİ!', 256, 48);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px Consolas, monospace';
    ctx.fillText(String(cityName || '').slice(0, 20), 256, 94);

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function createCubeSideTexture(titleText, subText, accentColor, revealed, isEmpty) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = isEmpty ? '#3a0d12' : (revealed ? '#0f2922' : '#1b283f');
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = accentColor || (isEmpty ? '#dc2626' : (revealed ? '#16a34a' : '#0284c7'));
    ctx.fillRect(0, 0, 256, 48);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isEmpty ? 'BOŞ ÇİP' : (revealed ? 'ÇÖZÜLDÜ' : 'GİZLİ KÜP'), 128, 25);

    ctx.strokeStyle = accentColor || (isEmpty ? '#ef4444' : (revealed ? '#22c55e' : '#38bdf8'));
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 240);

    if (isEmpty) {
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 42px "Segoe UI", sans-serif';
      ctx.fillText('BOŞ KÜP', 128, 120);
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 22px Consolas, monospace';
      ctx.fillText('ŞEHİR YOK', 128, 162);
    } else if (revealed) {
      var cityStr = String(titleText || '');
      var fs = cityStr.length > 10 ? 28 : 36;
      ctx.fillStyle = '#dcfce7';
      ctx.font = 'bold ' + fs + 'px "Segoe UI", sans-serif';
      ctx.fillText(cityStr.slice(0, 14), 128, 128);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 88px "Segoe UI", sans-serif';
      ctx.fillText('?', 128, 126);
    }

    ctx.fillStyle = isEmpty ? '#fca5a5' : (revealed ? '#86efac' : '#93c5fd');
    ctx.font = 'bold 18px Consolas, monospace';
    ctx.fillText(String(subText || '').slice(0, 18), 128, 208);

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function createStartPadTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);

    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.2)';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 182, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.setLineDash([22, 16]);
    ctx.strokeStyle = '#7dd3fc';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAŞLANGIÇ', 256, 404);

    ctx.font = 'bold 30px Consolas, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('BİTİŞ & BEKLEME', 256, 108);

    return new THREE.CanvasTexture(canvas);
  }

  function createDockSlotTexture(slotNum) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0c1c2e';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.setLineDash([20, 12]);
    ctx.strokeRect(14, 14, 228, 228);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.font = 'bold 64px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('#' + slotNum, 128, 128);

    return new THREE.CanvasTexture(canvas);
  }

  var state = {
    ready: false,
    renderer: null,
    scene: null,
    camera: null,
    viewport: null,
    maxAnisotropy: 1,
    clock: null,
    rafId: null,
    raycaster: null,
    mouseNdc: null,
    sharedChipTex: null,

    // Speed, counters & dual driving mode (Otonom / Manuel Kumanda)
    speedMultiplier: 1,
    deliveredTotal: 0,
    scenarioCityTarget: 0,
    scenarioCityDelivered: 0,
    keys: {},
    controlMode: 'auto', // 'auto' | 'manual'
    manualVel: 0,
    autoSpeed: 0,
    manualSteer: 0,
    manualBoomTarget: 0,
    manualDropToGround: false,
    manualDropPos: null,
    rcPad: { up: false, down: false, left: false, right: false, brake: false },

    // Earth Gravity (g = 9.8 m/s²) & suspension dynamics
    robotY: 0,
    robotVy: 0,
    robotGrounded: true,
    robotFallPitch: 0,
    robotFallRoll: 0,
    suspOffset: 0,
    suspVel: 0,
    chassisPitch: 0,
    chassisRoll: 0,
    prevRobotSpeed: 0,
    robotAccel: 0,
    robotYawRate: 0,
    physCubes: [],

    // Platform & robot mood lighting ('neutral' | 'green' | 'red')
    platformGlowMat: null,
    platformLightMode: 'neutral',
    underglowMat: null,
    underglowHaloMat: null,
    underglowLight: null,

    // Continuous single-strip joined QR route ribbon + under-road X-ray network
    qrRibbonMesh: null,
    qrRibbonTex: null,
    roadOverlayMat: null,
    roadXray: false,
    embeddedQrMats: [],

    // High-visibility 3D green chip-match beam (core tube + outer glow sheath + orbs)
    matchBeamGroup: null,
    matchBeamCore: null,
    matchBeamGlow: null,
    matchBeamCurve: null,
    matchBeamOrbs: [],
    matchBeamTimer: 0,

    // RTS Camera spherical orbit + WASD pan
    camMode: 'rts',
    followEnabled: false,
    camTarget: null,
    camTargetGoal: null,
    theta: 0.24,
    thetaGoal: 0.24,
    phi: 0.84,
    phiGoal: 0.84,
    radius: 34.0,
    radiusGoal: 34.0,
    pointer: {
      active: false,
      mode: 'orbit',
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      movedDist: 0,
      pinchDist: 0
    },

    // Simultaneous Twin-Platform Race State & Stopwatch
    race: {
      active: false,
      elapsed: 0,
      elevatorDone: false,
      elevatorTime: null,
      armDone: false,
      armTime: null,
      winner: null,
      onScanRevealed: null,
      onComplete: null,
      lastDomUpdate: 0
    },

    // Arena mode ('twin' | 'versus') & live sensor dashboard throttling
    arenaMode: 'twin',
    lastDeckCards: [],
    platform2Group: null,
    platform2EmbeddedQrMeshes: [],
    lastSensorDomUpdate: 0,
    imuCanvas: null,
    imuCtx: null,
    imuPitchHistory: [],
    wheelTorqueCanvas: null,
    wheelTorqueCtx: null,
    colorSensorCanvas: null,
    colorSensorCtx: null,
    versusDeadlockTimer: 0,

    // Active robot selector ('elevator' | 'arm') & independent Robotic Arm UGV state (Platform 2 @ X = +44)
    activeRobot: 'elevator',
    arm: {
      // Isolated Platform 2 arena fields (shared with state.stations in 1v1 versus mode)
      offsetX: ARM_OFFSET_X,
      stations: [],
      p2Stations: [],
      dockGroup: null,
      dockCubes: [],
      tempCubes: [],
      physCubes: [],
      scenarioCityTarget: 0,
      scenarioCityDelivered: 0,
      deliveredTotal: 0,
      nextFallbackBay: 0,
      platformGlowMat: null,
      platformLightMode: 'neutral',
      roadOverlayMat: null,
      embeddedQrMats: [],
      roadXray: false,
      qrRibbonMesh: null,
      qrRibbonTex: null,
      matchBeamGroup: null,
      matchBeamCore: null,
      matchBeamGlow: null,
      matchBeamOrbs: [],
      matchBeamCurve: null,
      matchBeamTimer: 0,
      // Arm robot kinematics & physics
      x: ARM_START_POS.x,
      z: ARM_START_POS.z,
      y: 0,
      vy: 0,
      grounded: true,
      heading: 0,
      speed: 0,
      forwardSpeed: 0,
      strafeSpeed: 0,
      wasOnRamp: false,
      prevSpeed: 0,
      accel: 0,
      yawRate: 0,
      steerAngle: 0,
      suspOffset: 0,
      suspVel: 0,
      chassisPitch: 0,
      chassisRoll: 0,
      fallPitch: 0,
      fallRoll: 0,
      manualVel: 0,
      autoSpeed: 0,
      manualSteer: 0,
      manualArmTarget: 0,
      location: 'start',
      group: null,
      bodyGroup: null,
      steerPivots: [],
      wheelSpinGroups: [],
      shoulderGroup: null,
      elbowGroup: null,
      wristGroup: null,
      jawL: null,
      jawR: null,
      carryGroup: null,
      rfidLedMat: null,
      beaconMat: null,
      underglowMat: null,
      underglowLight: null,
      scanRing: null,
      scanRingMat: null,
      oledCanvas: null,
      oledCtx: null,
      oledTex: null,
      reachZ: ARM_POSES.rest.z,
      reachY: ARM_POSES.rest.y,
      jawOpen: 1,
      queue: [],
      phase: 'IDLE',
      phaseTimer: 0,
      phaseProgress: 0,
      waypoints: [],
      waypointIndex: 0,
      activeMission: null,
      activeCube: null,
      heldItem: null,
      targetBay: -1,
      manualDropToGround: false,
      manualDropPos: null,
      cubeReleased: false,
      lastDelivered: null,
      liveText: 'Robotik kollu İKA hazır. Seçtiğiniz küpü tek tek alır, bilekteki RFID ile okur ve eşleşen şehre bırakır.',
      badgeText: 'KOLLU · HAZIR',
      badgeClass: 'idle'
    },

    // Robot kinematics — split into independent Lower (4-wheel base) & Upper (deck/OLED/chimney) modules
    robotGroup: null,
    lowerModuleGroup: null,
    upperModuleGroup: null,
    turntableRingMat: null,
    pivotState: 'none', // 'none' | 'turning_upper' | 'turning_lower'
    pivotPauseTimer: 0,
    lowerTurnDir: 0,
    robotX: START_POS.x,
    robotZ: START_POS.z,
    upperHeading: 0,
    lowerHeading: 0,
    robotHeading: 0,
    robotSpeed: 0,
    robotForwardSpeed: 0,
    robotStrafeSpeed: 0,
    wasOnRamp: false,
    robotLocation: 'start', // 'start' | 'cubes' | 'bay' | 'transit'
    steerAngle: 0,
    steerPivots: [],
    wheelSpinGroups: [],
    beaconMat: null,
    brakeLightMat: null,

    // External Boom-Mounted Dual-DC-Motor Opposing Friction-Roller Pinch Elevator (open bottom!)
    chimneyBoomGroup: null,
    boomSlideGroup: null,
    chimneyGroup: null,
    chimneyCubesGroup: null,
    leftRollerWall: null,
    rightRollerWall: null,
    leftRollers: [],          // 6 cream/white high-grip rubber rollers on left DC motor wall
    rightRollers: [],         // 6 cream/white high-grip rubber rollers on right DC motor wall
    leftMotorLedMat: null,
    rightMotorLedMat: null,
    dragCableMesh: null,      // single continuous solid cable anchored from elevator top to upper chassis
    lastCableBoom: -1,
    lastCableDrop: -1,
    lastCableBoost: -1,
    frontRfidLedMat: null,    // single MFRC522 RFID reader mounted on front wall (scans externally first!)
    imuLedMat: null,          // 3D IMU stability module indicator LED
    imu: {
      pitchDeg: 0,
      rollDeg: 0,
      cogHeight: 0.58,
      tipRiskPct: 0,
      active: false,
      onRamp: false,
      frontTorquePct: 50,
      rearTorquePct: 50,
      rampMode: 'flat',
      speedFactor: 1.0,
      elevatorClearanceBoost: 0,
      statusText: 'DÜZ ZEMİN · STABİL'
    },
    colorSensors: [],         // 4 bottom-corner RGB color sensors auto-detecting blue city squares
    colorSensorDetectedCount: 0,
    colorSensorMatchedStation: -1,
    chimneyScanRing: null,
    chimneyScanRingMat: null,
    chimneyStack: [],         // LIFO: index 0 = 1st cube pushed UP to top (KAT 5), last index = bottom (KAT 1)!
    deliveringBatch: false,
    boomExtend: 0,            // 0 = retracted (-1.54m), 1 = extended (-2.05m over cube/city pad)
    chimneyDrop: 0,           // 0 = lifted (+0.78m for driving), 1 = seated flush on ground pad (0.06m)
    pinchFrac: 1,             // permanently clamped tight against cube walls (±0.280m)
    rollerAngle: 0,           // accumulated roller spin angle (radians)
    rollerDir: 0,             // +1 push UP, -1 lower DOWN, 0 hold/stopped
    rollerShiftOffset: 0,     // smooth visual shift offset (in slots) during roller push/lower step
    activeSlotIndex: -1,
    chimneyActiveCube: null,
    chimneyPhaseProgress: 0,
    dischargedCubePlaced: false,
    lastDischarged: null,
    chimneyCanvas: null,
    chimneyCtx: null,
    chimneyLiveText: 'Çift DC motorlu sıkıştırmalı asansör hazır. Bir küpe tıklayın: asansör kutunun üstüne inip iki yan makarayla sıkıştırarak yukarı iter.',
    chimneyBadgeText: 'HAZIR',
    chimneyBadgeClass: 'idle',

    // OLED display
    oledCanvas: null,
    oledCtx: null,
    oledTex: null,

    // Stations & cubes
    stations: [],
    dockGroup: null,
    dockCubes: [],
    tempCubes: [],
    hoveredCube: null,
    nextFallbackBay: 0,
    lastCityLabel: null,

    // Mission state machine
    queue: [],
    activeMission: null,
    phase: 'IDLE',
    phaseTimer: 0,
    waypoints: [],
    waypointIndex: 0,
    currentTargetBay: -1,
    activeCube: null,

    // Callbacks
    onCardDropped: null,
    onCubeClicked: null,
    onBatchDelivered: null,
    lastTeleUpdate: 0,
    arenaFullscreen: false,

    // Time Control: Pause & Rewind / Timeline Scrubbing (20 Hz snapshot ring buffer = 120s)
    timeCtrl: {
      paused: false,
      rewinding: false,
      simTime: 0,
      recordAccum: 0,
      sampleInterval: 0.05,
      maxFrames: 2400,
      history: [],
      cursor: -1,
      cursorFloat: 0,
      lastDomUpdate: 0
    }
  };

  function setMoodLighting(mode) {
    state.platformLightMode = mode || 'neutral';
    var hex = 0x38bdf8;
    if (mode === 'green') hex = 0x22c55e;
    else if (mode === 'red') hex = 0xef4444;

    if (state.underglowMat) {
      state.underglowMat.color.setHex(hex);
      state.underglowMat.emissive.setHex(hex);
    }
    if (state.underglowHaloMat) {
      state.underglowHaloMat.color.setHex(hex);
    }
    if (state.underglowLight) {
      state.underglowLight.color.setHex(hex);
    }
  }

  function clearQrRouteRibbon() {
    if (state.qrRibbonMesh && state.scene) {
      state.scene.remove(state.qrRibbonMesh);
      if (state.qrRibbonMesh.geometry) state.qrRibbonMesh.geometry.dispose();
      if (state.qrRibbonMesh.material) state.qrRibbonMesh.material.dispose();
      state.qrRibbonMesh = null;
    }
    if (state.qrRibbonTex) {
      state.qrRibbonTex.dispose();
      state.qrRibbonTex = null;
    }
  }

  function buildRibbonGeometry(smoothPts, halfW, yOffset) {
    var samples = resamplePolyline(smoothPts, 0.25);
    if (samples.length < 2) return null;

    var positions = [];
    var uvs = [];
    var indices = [];

    for (var i = 0; i < samples.length; i++) {
      var prev = samples[Math.max(0, i - 1)];
      var next = samples[Math.min(samples.length - 1, i + 1)];
      var tx = next.x - prev.x;
      var tz = next.z - prev.z;
      var len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;
      var nx = -tz;
      var nz = tx;

      var p = samples[i];
      var tr = getTerrainHeightAndSlope(p.x, p.z);
      var y = (tr ? tr.y : 0) + yOffset;
      positions.push(p.x - nx * halfW, y, p.z - nz * halfW);
      positions.push(p.x + nx * halfW, y, p.z + nz * halfW);

      var v = p.dist / 2.6;
      uvs.push(0, v);
      uvs.push(1, v);

      if (i < samples.length - 1) {
        var b = i * 2;
        indices.push(b, b + 1, b + 2);
        indices.push(b + 1, b + 3, b + 2);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildEmbeddedQrNetwork(parent, offsetX, outMats, outMeshes) {
    var ox = offsetX || 0;
    var matsArr = outMats || [];
    var meshArr = outMeshes || [];
    var corridors = [
      [{ x: ox + LANE_A_X, z: START_POS.z - 0.5 }, { x: ox + LANE_A_X, z: BRIDGE_Z }],
      [{ x: ox + LANE_A_X, z: BRIDGE_Z }, { x: ox, z: BRIDGE_Z }],
      [{ x: ox, z: BRIDGE_Z }, { x: ox, z: C_MID_Z }],
      [{ x: ox + CITY_STATIONS_DEF[0].stopX, z: C_ENTRY_Z }, { x: ox + CITY_STATIONS_DEF[4].stopX, z: C_ENTRY_Z }],
      [{ x: ox + CITY_STATIONS_DEF[1].stopX, z: C_MID_Z }, { x: ox + CITY_STATIONS_DEF[3].stopX, z: C_MID_Z }],
      [{ x: ox, z: C_MID_Z }, { x: ox, z: CITY_STATIONS_DEF[2].stopZ }],
      [{ x: ox + CUBE_STOP_X, z: CUBE_SLOTS_Z[0] }, { x: ox + CUBE_STOP_X, z: CUBE_SLOTS_Z[CUBE_SLOTS_Z.length - 1] }]
    ];
    for (var i = 0; i < CITY_STATIONS_DEF.length; i++) {
      var def = CITY_STATIONS_DEF[i];
      if (i !== 2) {
        var jz = (i === 0 || i === 4) ? C_ENTRY_Z : C_MID_Z;
        corridors.push([{ x: ox + def.stopX, z: jz }, { x: ox + def.stopX, z: def.stopZ }]);
      }
    }

    var dimTex = createQrRibbonTexture('EMBED-NETWORK', 'dim');
    var mat = new THREE.MeshBasicMaterial({
      map: dimTex,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    matsArr.push(mat);

    corridors.forEach(function (pts) {
      var geo = buildRibbonGeometry(pts, 0.62, 0.032);
      if (!geo) return;
      var mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 3;
      parent.add(mesh);
      meshArr.push(mesh);
    });
    return { mats: matsArr, meshes: meshArr };
  }

  function buildQrRouteRibbon(smoothPts, seedHex) {
    clearQrRouteRibbon();
    if (!smoothPts || smoothPts.length < 2 || !state.scene) return;

    var geo = buildRibbonGeometry(smoothPts, 0.72, 0.044);
    if (!geo) return;

    var tex = createQrRibbonTexture(seedHex, 'green');
    var mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    state.scene.add(mesh);
    state.qrRibbonMesh = mesh;
    state.qrRibbonTex = tex;
  }

  function clearChipMatchBeam() {
    if (!state.matchBeamGroup) return;
    if (state.matchBeamCore) {
      state.matchBeamGroup.remove(state.matchBeamCore);
      state.matchBeamCore.geometry.dispose();
      state.matchBeamCore.material.dispose();
      state.matchBeamCore = null;
    }
    if (state.matchBeamGlow) {
      state.matchBeamGroup.remove(state.matchBeamGlow);
      state.matchBeamGlow.geometry.dispose();
      state.matchBeamGlow.material.dispose();
      state.matchBeamGlow = null;
    }
    state.matchBeamGroup.visible = false;
    state.matchBeamCurve = null;
    state.matchBeamTimer = 0;
  }

  function showChipMatchBeam(bayIndex, cityName) {
    var st = state.stations[bayIndex];
    if (!st || !state.matchBeamGroup) return;

    clearChipMatchBeam();

    var chPos = getExternalChimneyWorldPos(1.55);
    var start = new THREE.Vector3(chPos.x, chPos.y, chPos.z);
    var end = new THREE.Vector3(st.x, 0.25, st.padZ);
    var dist = start.distanceTo(end);
    var arcHeight = Math.max(4.6, dist * 0.28);
    var mid = new THREE.Vector3((start.x + end.x) / 2, arcHeight, (start.z + end.z) / 2);

    var curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    state.matchBeamCurve = curve;

    var coreGeo = new THREE.TubeGeometry(curve, 48, 0.14, 12, false);
    var coreMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.96
    });
    state.matchBeamCore = new THREE.Mesh(coreGeo, coreMat);
    state.matchBeamGroup.add(state.matchBeamCore);

    var glowGeo = new THREE.TubeGeometry(curve, 48, 0.32, 12, false);
    var glowMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    state.matchBeamGlow = new THREE.Mesh(glowGeo, glowMat);
    state.matchBeamGroup.add(state.matchBeamGlow);

    state.matchBeamGroup.visible = true;
    state.matchBeamTimer = 1.0;

    st.chipMatched = true;
    st.matchBannerTimer = 1.4;
    if (st.matchBannerMat) {
      st.matchBannerMat.map = createMatchBannerTexture(cityName);
      st.matchBannerMat.needsUpdate = true;
    }
    if (st.matchBanner) st.matchBanner.visible = true;
    if (st.chipLedMat) {
      st.chipLedMat.color.setHex(0x22c55e);
      st.chipLedMat.emissive.setHex(0x22c55e);
    }
    drawStationSign(st);
  }

  function drawOled(header, mainText, subText, accentColor) {
    if (!state.oledCtx || !state.oledTex) return;
    var ctx = state.oledCtx;
    var w = state.oledCanvas.width;
    var h = state.oledCanvas.height;

    ctx.fillStyle = '#07162b';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
    for (var sy = 0; sy < h; sy += 8) {
      ctx.fillRect(0, sy, w, 2);
    }

    ctx.fillStyle = accentColor === '#ef4444' ? '#4a1212' : '#242908';
    ctx.fillRect(0, 0, w, 78);
    ctx.fillStyle = accentColor === '#ef4444' ? '#fca5a5' : '#fde047';
    ctx.font = 'bold 38px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(header || 'SSD1306 OLED · HAZIR').slice(0, 22), w / 2, 40);

    ctx.strokeStyle = accentColor || '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 78);
    ctx.lineTo(w, 78);
    ctx.stroke();

    var lineMain = String(mainText || 'KUP BEKLIYOR');
    var fontSize = 72;
    if (lineMain.length > 10) fontSize = 58;
    if (lineMain.length > 14) fontSize = 46;
    ctx.fillStyle = accentColor === '#ef4444' ? '#fecaca' : '#a5f3fc';
    ctx.font = 'bold ' + fontSize + 'px "Segoe UI", Consolas, sans-serif';
    ctx.fillText(lineMain.slice(0, 20), w / 2, 174);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 32px Consolas, monospace';
    ctx.fillText(String(subText || '').slice(0, 28), w / 2, 264);

    ctx.strokeStyle = accentColor || '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    state.oledTex.needsUpdate = true;
  }

  function drawStationSign(station) {
    var ctx = station.signCtx;
    var w = station.signCanvas.width;
    var h = station.signCanvas.height;

    ctx.fillStyle = '#0f172a';
    createRoundedRect(ctx, 0, 0, w, h, 20);
    ctx.fill();

    var hasCity = Boolean(station.city);
    var accent = (station.flashTimer > 0 || station.chipMatched) ? '#22c55e' : (hasCity ? '#38bdf8' : '#475569');

    ctx.fillStyle = hasCity ? ((station.flashTimer > 0 || station.chipMatched) ? '#166534' : '#0369a1') : '#1e293b';
    createRoundedRect(ctx, 10, 10, w - 20, 62, 12);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var topLabel = 'İSTASYON ' + (station.index + 1);
    if (station.plateFormatted) {
      topLabel += '  ·  PLAKA ' + station.plateFormatted;
    }
    ctx.fillText(topLabel, w / 2, 42);

    ctx.fillStyle = hasCity ? '#e0f2fe' : '#94a3b8';
    var cityText = hasCity ? station.city : 'BEKLEMEDE';
    var fontSize = cityText.length > 12 ? 42 : 54;
    ctx.font = 'bold ' + fontSize + 'px "Segoe UI", sans-serif';
    ctx.fillText(cityText.slice(0, 18), w / 2, 138);

    if (station.chipMatched) {
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 28px Consolas, monospace';
      ctx.fillText('✓ ÇİP EŞLEŞTİ · TESLİM: ' + station.deliveredCount, w / 2, 212);
    } else {
      ctx.fillStyle = station.deliveredCount > 0 ? '#86efac' : '#94a3b8';
      ctx.font = 'bold 28px Consolas, monospace';
      ctx.fillText('RFID ÇİP HAZIR · TESLİM: ' + station.deliveredCount, w / 2, 212);
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    createRoundedRect(ctx, 4, 4, w - 8, h - 8, 18);
    ctx.stroke();

    station.signTex.needsUpdate = true;
  }

  function setMissionBadge(label, statusClass) {
    var badge = el('robot-mission-badge');
    if (!badge) return;
    badge.textContent = label;
    badge.className = 'mission-badge ' + (statusClass || 'idle');
  }

  function updateDeliveredHud() {
    var node = el('robot-delivered-count');
    if (node) {
      node.textContent = state.scenarioCityTarget > 0
        ? ('Teslim: ' + state.scenarioCityDelivered + ' / ' + state.scenarioCityTarget)
        : ('Teslim: ' + state.deliveredTotal);
    }
  }

  function updateTelemetry() {}

  function setBeaconColor(hex) {
    if (!state.beaconMat) return;
    state.beaconMat.color.setHex(hex);
    state.beaconMat.emissive.setHex(hex);
  }

  function setRfidLedColor(hex) {
    if (!state.frontRfidLedMat) return;
    state.frontRfidLedMat.color.setHex(hex);
    state.frontRfidLedMat.emissive.setHex(hex);
  }

  function setMotorLeds(hex, emissiveHex) {
    var em = typeof emissiveHex === 'number' ? emissiveHex : hex;
    if (state.leftMotorLedMat) {
      state.leftMotorLedMat.color.setHex(hex);
      state.leftMotorLedMat.emissive.setHex(em);
    }
    if (state.rightMotorLedMat) {
      state.rightMotorLedMat.color.setHex(hex);
      state.rightMotorLedMat.emissive.setHex(em);
    }
  }

  function setChimneyStatus(text, badgeText, badgeClass) {
    if (typeof text === 'string') state.chimneyLiveText = text;
    if (typeof badgeText === 'string') state.chimneyBadgeText = badgeText;
    if (typeof badgeClass === 'string') state.chimneyBadgeClass = badgeClass;
  }

  function resetReaderStatuses() {
    state.activeSlotIndex = -1;
    if (state.frontRfidLedMat) {
      var hasBottom = state.chimneyStack.length > 0;
      state.frontRfidLedMat.color.setHex(hasBottom ? 0x22c55e : 0x38bdf8);
      state.frontRfidLedMat.emissive.setHex(hasBottom ? 0x16a34a : 0x0284c7);
    }
    setMotorLeds(0x38bdf8, 0x0284c7);
  }

  function updateChimneyDom() {
    var titleEl = el('chimney-panel-title');
    var capEl = el('chimney-capacity-badge');
    var badgeEl = el('chimney-state-badge');
    var liveEl = el('chimney-live-action');
    var btnDispatch = el('btn-dispatch-chimney');

    if (state.activeRobot === 'arm') {
      var arm = state.arm;
      if (titleEl) titleEl.textContent = 'Robotik Kol Canlı Ekran';
      if (capEl) {
        var holdCnt = arm.heldItem ? 1 : 0;
        capEl.textContent = holdCnt + ' / 1 Küp';
        capEl.classList.toggle('complete', holdCnt === 1);
      }
      if (badgeEl) {
        badgeEl.textContent = arm.badgeText;
        badgeEl.className = 'mission-badge ' + (arm.badgeClass || 'idle');
      }
      if (liveEl) liveEl.textContent = arm.liveText;
      if (btnDispatch) {
        btnDispatch.classList.add('hidden');
        btnDispatch.disabled = true;
      }
      return;
    }

    if (titleEl) titleEl.textContent = 'Baca İçi Canlı Ekran';
    if (btnDispatch) btnDispatch.classList.remove('hidden');
    if (capEl) {
      capEl.textContent = state.chimneyStack.length + ' / ' + CHIMNEY_MAX_CAPACITY + ' Küp';
      capEl.classList.toggle('complete', state.chimneyStack.length >= CHIMNEY_MAX_CAPACITY);
    }
    if (badgeEl) {
      badgeEl.textContent = state.chimneyBadgeText;
      badgeEl.className = 'mission-badge ' + (state.chimneyBadgeClass || 'idle');
    }
    if (liveEl) {
      liveEl.textContent = state.chimneyLiveText;
    }
    if (btnDispatch) {
      btnDispatch.disabled = !(state.phase === 'IDLE' && state.chimneyStack.length > 0 && !state.deliveringBatch);
    }
  }

  function drawRollerWheel(ctx, cx, cy, r, angle, gripColor, rimColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // High-grip cream/white rubber tire
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = gripColor || '#f3ebd3';
    ctx.fill();
    ctx.strokeStyle = rimColor || '#9c8b68';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 4 visible radial tread notches so roller spin direction is unmistakable
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 4; i++) {
      var a = i * (Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 0.42), Math.sin(a) * (r * 0.42));
      ctx.lineTo(Math.cos(a) * (r * 0.96), Math.sin(a) * (r * 0.96));
      ctx.stroke();
    }

    // Center metallic bearing hub
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.2, r * 0.30), 0, Math.PI * 2);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.restore();
  }

  function renderArmCutaway(ctx, logicalW, logicalH, elapsed) {
    var arm = state.arm;
    ctx.fillStyle = '#070f1d';
    ctx.fillRect(0, 0, logicalW, logicalH);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.06)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < logicalW; gx += 20) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, logicalH); ctx.stroke();
    }
    for (var gy = 0; gy < logicalH; gy += 20) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(logicalW, gy); ctx.stroke();
    }

    // Top title bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(0, 0, logicalW, 28);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(logicalW, 28); ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 9.5px Consolas, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ROBOTİK KOLLU İKA · YAN KESİT', 10, 14);
    ctx.fillStyle = '#86efac';
    ctx.textAlign = 'right';
    ctx.fillText('TEKLİ (IK)', logicalW - 10, 14);

    // Side-view scale: 1m = 68px, ground at y = 342
    var sc = 68;
    var floorY = 342;
    var baseCx = 104;

    // Ground datum line
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(20, floorY); ctx.lineTo(logicalW - 20, floorY); ctx.stroke();
    ctx.setLineDash([]);

    // 4-wheel side silhouette + amber armored deck
    ctx.fillStyle = '#1e293b';
    createRoundedRect(ctx, baseCx - 66, floorY - 64, 132, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    createRoundedRect(ctx, baseCx - 54, floorY - 92, 54, 28, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Wheels
    [baseCx - 44, baseCx + 44].forEach(function (wx) {
      ctx.beginPath(); ctx.arc(wx, floorY - 22, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(wx, floorY - 22, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b'; ctx.fill();
    });

    // Solve exact IK joint positions in 2D side-view (forward = +X)
    var ik = solveArmIK(arm.reachZ, arm.reachY);
    var shX = baseCx - ARM_SHOULDER_Z * sc;
    var shY = floorY - ARM_SHOULDER_Y * sc;
    var elX = shX + Math.sin(ik.shoulderAngle) * ARM_L1 * sc;
    var elY = shY - Math.cos(ik.shoulderAngle) * ARM_L1 * sc;
    var wrX = elX + Math.sin(ik.shoulderAngle + ik.elbowBend) * ARM_L2 * sc;
    var wrY = elY - Math.cos(ik.shoulderAngle + ik.elbowBend) * ARM_L2 * sc;

    // Upper arm + forearm links
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elX, elY); ctx.stroke();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(elX, elY); ctx.lineTo(wrX, wrY); ctx.stroke();

    // Joint hubs
    [[shX, shY, 'OMUZ'], [elX, elY, 'DİRSEK'], [wrX, wrY, 'BİLEK']].forEach(function (pt, idx) {
      ctx.beginPath(); ctx.arc(pt[0], pt[1], idx === 0 ? 8 : 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
    });

    // Level wrist palm + MFRC522 RFID reader + parallel jaws
    ctx.fillStyle = '#334155';
    ctx.fillRect(wrX - 24, wrY - 4, 48, 8);
    ctx.fillStyle = '#0b4f8c';
    ctx.fillRect(wrX - 16, wrY + 4, 32, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(wrX - 11, wrY + 6, 22, 4);

    var jawHalf = lerp(19, 28, arm.jawOpen);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(wrX - jawHalf - 5, wrY + 4, 5, 32);
    ctx.fillRect(wrX + jawHalf, wrY + 4, 5, 32);

    // Carried cube or hovering target cube
    if (arm.heldItem) {
      var hc = arm.heldItem.decodeResult;
      ctx.fillStyle = '#14532d';
      createRoundedRect(ctx, wrX - 19, wrY + 11, 38, 36, 4);
      ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 7.5px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(hc && hc.city ? hc.city : 'KÜP').slice(0, 8), wrX, wrY + 30);
    } else if (arm.phase === 'ARM_REACH_SCAN' || arm.phase === 'ARM_SCANNING' || arm.phase === 'ARM_REJECT') {
      var tgtX = baseCx + 2.05 * sc;
      ctx.fillStyle = arm.phase === 'ARM_REJECT' ? '#450a0a' : '#1e3a5f';
      createRoundedRect(ctx, tgtX - 19, floorY - 40, 38, 38, 4);
      ctx.fill();
      ctx.strokeStyle = arm.phase === 'ARM_REJECT' ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(tgtX - 10, floorY - 38, 20, 4);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 8px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText(arm.phase === 'ARM_REJECT' ? 'BOŞ' : '?', tgtX, floorY - 20);
    }

    // RF scan arcs pulsing downward from wrist RFID reader
    if (arm.phase === 'ARM_SCANNING') {
      for (var w = 0; w < 3; w++) {
        var ph = ((elapsed * 2.8) + w * 0.33) % 1;
        ctx.strokeStyle = 'rgba(34, 211, 238, ' + (1 - ph).toFixed(2) + ')';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(wrX, wrY + 12, 8 + ph * 28, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }

    // Footer telemetry strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(0, logicalH - 42, logicalW, 42);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.beginPath(); ctx.moveTo(0, logicalH - 42); ctx.lineTo(logicalW, logicalH - 42); ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 8.8px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('UZANIM: ' + arm.reachZ.toFixed(2) + 'm | Y: ' + arm.reachY.toFixed(2) + 'm | KISKAÇ: ' + (arm.jawOpen < 0.35 ? 'KAPALI' : 'AÇIK'), 10, logicalH - 27);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'right';
    ctx.fillText((arm.heldItem ? '1' : '0') + ' / 1 KÜP', logicalW - 10, logicalH - 27);
    ctx.fillStyle = arm.heldItem ? '#86efac' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.font = '8.6px Consolas, monospace';
    var footTxt = arm.heldItem && arm.heldItem.decodeResult
      ? ('TAŞINIYOR → ' + arm.heldItem.decodeResult.city.toUpperCase())
      : '3-DOF Analitik IK Kol + Bilekte MFRC522 RFID Okuyucu';
    ctx.fillText(footTxt, logicalW / 2, logicalH - 12);
  }

  function renderChimneyCutaway(elapsed) {
    updateChimneyDom();
    if (!state.chimneyCanvas || !state.chimneyCtx) return;

    var canvas = state.chimneyCanvas;
    var ctx = state.chimneyCtx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var logicalW = 340;
    var logicalH = 275;
    if (canvas.width !== Math.round(logicalW * dpr) || canvas.height !== Math.round(logicalH * dpr)) {
      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    if (state.activeRobot === 'arm') {
      ctx.fillStyle = '#060d18';
      ctx.fillRect(0, 0, logicalW, logicalH);
      var scA = logicalH / 450;
      ctx.save();
      ctx.translate((logicalW - 340 * scA) / 2, 0);
      ctx.scale(scA, scA);
      renderArmCutaway(ctx, 340, 450, elapsed);
      ctx.restore();
      ctx.restore();
      return;
    }

    // Background
    ctx.fillStyle = '#060d18';
    ctx.fillRect(0, 0, logicalW, logicalH);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < logicalW; gx += 20) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, logicalH);
      ctx.stroke();
    }
    for (var gy = 0; gy < logicalH; gy += 20) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(logicalW, gy);
      ctx.stroke();
    }

    // Compact top title strip (0..22)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(0, 0, logicalW, 22);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(logicalW, 22);
    ctx.stroke();

    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 8.4px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SABİT MAKARA ASANSÖR · 5 KAT', 10, 11);
    ctx.fillStyle = '#86efac';
    ctx.textAlign = 'right';
    ctx.fillText('IMU+4×RGB', logicalW - 10, 11);

    // ===== COMPACT DUAL-DC-MOTOR OPPOSING FRICTION-ROLLER ELEVATOR CUTAWAY =====
    var floorY = 232;
    var activeLiftPhase = (state.phase === 'BOOM_EXTEND_SEAT' || state.phase === 'BOOM_RETRACT' ||
      state.phase === 'CHIMNEY_REJECT' || state.phase === 'CHIMNEY_DISCHARGE');
    var liftOffsetPx = activeLiftPhase ? Math.round((1 - clamp(state.chimneyDrop || 0, 0, 1)) * 12) : 0;

    var centerX = 122;
    var shaftW = 86;
    var shaftX = centerX - shaftW / 2;   // 79
    var shaftTopY = 40 - Math.round(liftOffsetPx * 0.4);
    var bottomOpenY = floorY - liftOffsetPx;
    var shaftH = bottomOpenY - shaftTopY;
    var slotStepPx = 28;
    var cubeW = 62;
    var cubeH = 26;
    var slotBaseY = bottomOpenY - slotStepPx;
    var rollerR = 5.8;
    var leftRollerX = (centerX - cubeW / 2) - rollerR;
    var rightRollerX = (centerX + cubeW / 2) + rollerR;
    var motorLedCol = state.rollerDir > 0 ? '#4ade80' : (state.rollerDir < 0 ? '#f59e0b' : '#38bdf8');
    var rfidLedCol = state.phase === 'CHIMNEY_SCANNING'
      ? (Math.sin(elapsed * 18) > 0 ? '#22d3ee' : '#0284c7')
      : (state.platformLightMode === 'red' ? '#ef4444' : (state.chimneyStack.length > 0 ? '#22c55e' : '#38bdf8'));

    // 1. Interior dark charcoal shaft back wall
    var backGrad = ctx.createLinearGradient(shaftX, shaftTopY, shaftX + shaftW, bottomOpenY);
    backGrad.addColorStop(0, '#171f2e');
    backGrad.addColorStop(0.55, '#0f172a');
    backGrad.addColorStop(1, '#090e1a');
    ctx.fillStyle = backGrad;
    ctx.fillRect(shaftX, shaftTopY, shaftW, shaftH);

    // Subtle KAT 1..KAT 5 height reference ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    for (var kt = 1; kt <= CHIMNEY_MAX_CAPACITY; kt++) {
      var ky = bottomOpenY - kt * slotStepPx;
      ctx.beginPath();
      ctx.moveTo(shaftX + 4, ky);
      ctx.lineTo(shaftX + shaftW - 4, ky);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = 'bold 5.8px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('K' + kt, shaftX + 3, ky + 6);
    }
    ctx.setLineDash([]);

    // Fixed ground floor datum line
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.50)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(28, floorY + 1);
    ctx.lineTo(212, floorY + 1);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Crimson/red top DC motor gearhead cap with integrated left/right status LEDs
    ctx.fillStyle = '#991b1b';
    createRoundedRect(ctx, shaftX - 15, shaftTopY - 12, shaftW + 30, 13, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.1;
    createRoundedRect(ctx, shaftX - 15, shaftTopY - 12, shaftW + 30, 13, 3.5);
    ctx.stroke();
    ctx.fillStyle = motorLedCol;
    ctx.beginPath();
    ctx.arc(shaftX - 5, shaftTopY - 5.5, 2.5, 0, Math.PI * 2);
    ctx.arc(shaftX + shaftW + 5, shaftTopY - 5.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fee2e2';
    ctx.font = 'bold 6.2px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DC MOTOR BAŞLIĞI', centerX, shaftTopY - 5.5);

    // Compact articulated drag-chain cable track routed to chassis terminal
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 16, shaftTopY - 12);
    ctx.bezierCurveTo(centerX - 42, shaftTopY - 24, 34, shaftTopY + 18, 40, shaftTopY + 70);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(29, shaftTopY + 68, 22, 12);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(29, shaftTopY + 68, 22, 12);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 5.2px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ŞASE', 40, shaftTopY + 74);

    // 3. Outer matte black/charcoal side frames (BOTTOM 100% OPEN)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(shaftX - 7, shaftTopY, 7, shaftH);
    ctx.fillRect(shaftX + shaftW, shaftTopY, 7, shaftH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(shaftX - 7, shaftTopY, 7, shaftH);
    ctx.strokeRect(shaftX + shaftW, shaftTopY, 7, shaftH);

    // Amber safety markers at open bottom intake edges
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(shaftX - 7, bottomOpenY - 5, 7, 5);
    ctx.fillRect(shaftX + shaftW, bottomOpenY - 5, 7, 5);

    var motorY = shaftTopY + shaftH * 0.44;

    // Helper: draw compact box/cube inside 2D cutaway
    function drawCutawayCube(cx, bottomY, label, accent, subText, glowGreen) {
      var x0 = cx - cubeW / 2;
      var y0 = bottomY - cubeH;
      ctx.save();
      if (glowGreen) {
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 7;
      }
      ctx.fillStyle = accent === '#ef4444' ? '#450a0a' : (glowGreen ? '#14532d' : '#1e3a5f');
      createRoundedRect(ctx, x0, y0, cubeW, cubeH, 3);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = accent;
      ctx.lineWidth = glowGreen ? 1.8 : 1.1;
      createRoundedRect(ctx, x0, y0, cubeW, cubeH, 3);
      ctx.stroke();

      // Golden RFID chip strip on top of cube
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x0 + 13, y0 + 1.5, cubeW - 26, 2.8);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 7.8px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(label || '?').slice(0, 11), cx, y0 + 11.5);
      ctx.fillStyle = accent === '#ef4444' ? '#fca5a5' : '#a5f3fc';
      ctx.font = 'bold 6.0px Consolas, monospace';
      ctx.fillText(String(subText || '').slice(0, 12), cx, y0 + 20.5);
    }

    // 5. Draw 5 face-to-face stacked cubes (index 0 = TOP KAT N, last = BOTTOM KAT 1)
    var stackLen = state.chimneyStack.length;
    for (var i = 0; i < stackLen; i++) {
      var stItem = state.chimneyStack[i];
      var baseSlot = (stackLen - 1) - i;
      var slotFrac = baseSlot + (state.rollerShiftOffset || 0);
      var cubeBotY = slotBaseY - slotFrac * slotStepPx;
      var isNextLifo = (i === stackLen - 1) && (state.phase === 'MATCH_BOTTOM_CUBE' || state.phase === 'DRIVING_TO_CITY');
      var resC = stItem.decodeResult;
      drawCutawayCube(
        centerX,
        cubeBotY,
        resC && resC.ok ? resC.city : '?',
        isNextLifo ? '#4ade80' : '#22c55e',
        resC && resC.plateFormatted ? ('PLK ' + resC.plateFormatted) : ('K' + (baseSlot + 1)),
        isNextLifo
      );
    }

    // 4× Bottom-Corner RGB Color Sensors (TCS34725) shown at base corners
    var csDet = state.colorSensorDetectedCount || 0;
    var csGlow = csDet === 4 ? '#22c55e' : (csDet > 0 ? '#38bdf8' : '#64748b');
    [shaftX + 2, shaftX + 18, shaftX + shaftW - 22, shaftX + shaftW - 6].forEach(function (sx, idx) {
      ctx.fillStyle = csDet > idx ? (csDet === 4 ? '#22c55e' : '#38bdf8') : '#0b4f8c';
      ctx.fillRect(sx - 3.5, bottomOpenY - 3, 7, 4);
      ctx.fillStyle = csDet === 4 ? 'rgba(34, 197, 94, 0.34)' : (csDet > idx ? 'rgba(56, 189, 248, 0.30)' : 'rgba(148, 163, 184, 0.14)');
      ctx.beginPath();
      ctx.moveTo(sx - 2.5, bottomOpenY + 1);
      ctx.lineTo(sx - 6, bottomOpenY + 10);
      ctx.lineTo(sx + 6, bottomOpenY + 10);
      ctx.lineTo(sx + 2.5, bottomOpenY + 1);
      ctx.closePath();
      ctx.fill();
    });

    // Entering / external pre-scan / stationary / rejected / exiting cube
    if (state.phase === 'EXTERNAL_RFID_SCAN' || state.phase === 'EXTERNAL_REJECT_RETRACT') {
      var isRejExt = state.phase === 'EXTERNAL_REJECT_RETRACT';
      var extX2D = 42;
      drawCutawayCube(extX2D, floorY, isRejExt ? 'BOŞ' : '?', isRejExt ? '#ef4444' : '#22d3ee', isRejExt ? 'İÇERİ ALINMADI' : 'DIŞTAN OKU', false);
      if (!isRejExt) {
        ctx.strokeStyle = 'rgba(34, 211, 238, ' + (0.45 + 0.45 * Math.sin(elapsed * 14)).toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(shaftX, slotBaseY - cubeH / 2);
        ctx.lineTo(extX2D + 20, floorY - cubeH / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (state.phase === 'BOOM_EXTEND_SEAT') {
      drawCutawayCube(centerX, floorY, '?', '#22c55e', 'ONAYLI · YERDE', true);
    } else if (state.phase === 'ROLLER_PINCH_PUSH') {
      var pU = clamp(state.chimneyPhaseProgress || 0, 0, 1);
      var easedPush = pU * pU * (3 - 2 * pU);
      var liftY2D = lerp(floorY, slotBaseY, easedPush);
      drawCutawayCube(centerX, liftY2D, '?', '#38bdf8', 'YUKARI ↑', false);
    } else if (state.phase === 'CHIMNEY_SCANNING') {
      drawCutawayCube(centerX, slotBaseY, '?', '#22d3ee', 'ÖN RFID', false);
    } else if (state.phase === 'CHIMNEY_REJECT') {
      var rejY = floorY;
      var rejLbl = 'YERDE SABİT';
      if (state.chimneyPhaseProgress < 0.52) {
        var trj2D = state.chimneyPhaseProgress / 0.52;
        var easedRj2D = trj2D * trj2D * (3 - 2 * trj2D);
        rejY = lerp(slotBaseY, floorY, easedRj2D);
        rejLbl = 'GERİ ↓';
      } else if (state.chimneyPhaseProgress < 0.64) {
        rejLbl = 'BIRAKILDI';
      }
      drawCutawayCube(centerX, rejY, 'BOŞ KÜP', '#ef4444', rejLbl, false);
    } else if (state.phase === 'CHIMNEY_DISCHARGE' && state.chimneyPhaseProgress >= 0.40 && state.chimneyPhaseProgress < 0.74) {
      var disCity = (state.activeMission && state.activeMission.decodeResult) ? state.activeMission.decodeResult.city : 'TESLİM';
      var tOut2D = (state.chimneyPhaseProgress - 0.40) / 0.34;
      var easedOut2D = tOut2D * tOut2D * (3 - 2 * tOut2D);
      var disY2D = lerp(slotBaseY, floorY - 2, easedOut2D);
      drawCutawayCube(centerX, disY2D, disCity, '#4ade80', 'TESLİM ↓', true);
    } else if (state.phase === 'IDLE' && stackLen === 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(centerX - 28, floorY - 24, 56, 23);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.60)';
      ctx.font = 'bold 6.2px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOŞ GİRİŞ', centerX, floorY - 12);
    }

    // 6. Draw 6 opposing pairs of cream/white rubber rollers + silver X-linkage scissor brackets
    var stageYs = [];
    for (var ri = 0; ri < ROLLER_STAGE_COUNT; ri++) {
      var ry = bottomOpenY - 14 - ri * 28;
      stageYs.push(ry);
      ctx.strokeStyle = '#d6c39c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(leftRollerX - rollerR, ry);
      ctx.lineTo(leftRollerX, ry);
      ctx.moveTo(rightRollerX, ry);
      ctx.lineTo(rightRollerX + rollerR, ry);
      ctx.stroke();

      drawRollerWheel(ctx, leftRollerX, ry, rollerR, -state.rollerAngle, '#f3ebd3', '#9c8b68');
      drawRollerWheel(ctx, rightRollerX, ry, rollerR, state.rollerAngle, '#f3ebd3', '#9c8b68');
    }

    // Silver X-linkage scissor bars connecting adjacent roller pairs
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    for (var si = 0; si < stageYs.length - 1; si += 2) {
      var yA = stageYs[si];
      var yB = stageYs[si + 1];
      ctx.beginPath();
      ctx.moveTo(leftRollerX - 7, yA);
      ctx.lineTo(leftRollerX - 1, yB);
      ctx.moveTo(leftRollerX - 1, yA);
      ctx.lineTo(leftRollerX - 7, yB);
      ctx.moveTo(rightRollerX + 1, yA);
      ctx.lineTo(rightRollerX + 7, yB);
      ctx.moveTo(rightRollerX + 7, yA);
      ctx.lineTo(rightRollerX + 1, yB);
      ctx.stroke();
    }

    // Direction arrows next to roller walls when motors spin
    if (state.rollerDir !== 0) {
      ctx.fillStyle = state.rollerDir > 0 ? '#4ade80' : '#f59e0b';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.rollerDir > 0 ? '↑' : '↓', leftRollerX, motorY - 8);
      ctx.fillText(state.rollerDir > 0 ? '↑' : '↓', rightRollerX, motorY - 8);
    }

    // 7. Single MFRC522 RFID reader mounted on the FRONT WALL of BOTTOM FLOOR (KAT 1)
    var rfidY = slotBaseY - cubeH / 2;
    ctx.fillStyle = '#0b4f8c';
    createRoundedRect(ctx, centerX - 19, rfidY - 6, 38, 12, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    createRoundedRect(ctx, centerX - 19, rfidY - 6, 38, 12, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(centerX - 13, rfidY - 3, 19, 6);
    ctx.beginPath();
    ctx.arc(centerX + 12, rfidY, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = rfidLedCol;
    ctx.fill();

    // 8. Right-side compact Turkish engineering callouts (Y = 46..216, zero overlap with footer 247..275)
    function drawCallout(lx, ly, tx, ty, line1, line2, col) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(tx - 4, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lx, ly, 2, 0, Math.PI * 2);
      ctx.fillStyle = col || '#cbd5e1';
      ctx.fill();
      ctx.fillStyle = col || '#e2e8f0';
      ctx.font = 'bold 8px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(line1, tx, ty - (line2 ? 3.5 : 0));
      if (line2) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '6.9px "Segoe UI", sans-serif';
        ctx.fillText(line2, tx, ty + 5.5);
      }
    }

    var imuPitchStr = (state.imu.pitchDeg >= 0 ? '+' : '') + state.imu.pitchDeg.toFixed(1) + '°';
    drawCallout(shaftX + shaftW + 8, shaftTopY - 5, 222, 46, 'DC Motor Başlığı', 'Üst kırmızı + LED', '#fca5a5');
    drawCallout(40, shaftTopY + 74, 222, 80, 'IMU Denge', state.imu.active ? ('RAMPA ' + imuPitchStr) : ('Düz ' + imuPitchStr + ' · Stabil'), state.imu.active ? '#f59e0b' : '#7dd3fc');
    drawCallout(rightRollerX + rollerR, stageYs[3] || 130, 222, 114, 'Sabit Makara', 'Daralmaz, yukarı çeker', '#fde68a');
    drawCallout(centerX + 32, slotBaseY - slotStepPx * 2.1, 222, 148, '5 Kutu Üst Üste', 'CoG: ' + state.imu.cogHeight.toFixed(2) + 'm (LIFO)', '#86efac');
    drawCallout(centerX + 19, rfidY, 222, 182, 'Dıştan Ön RFID', 'Almadan önce okur', '#38bdf8');
    drawCallout(shaftX + shaftW - 4, bottomOpenY - 1, 222, 216, '4× Alt RGB', csDet === 4 ? '4/4 MAVİ ✓' : (csDet + '/4 · Oto bırakma'), csGlow);

    // 9. Compact bottom footer strip (247..275)
    var motorText = 'TUTUYOR';
    var motorCol = '#7dd3fc';
    if (state.rollerDir > 0) { motorText = 'ÇEK ↑'; motorCol = '#4ade80'; }
    else if (state.rollerDir < 0) { motorText = 'İNDİR ↓'; motorCol = '#f59e0b'; }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(0, logicalH - 28, logicalW, 28);
    ctx.strokeStyle = state.imu.active ? 'rgba(245, 158, 11, 0.55)' : 'rgba(248, 113, 113, 0.30)';
    ctx.beginPath();
    ctx.moveTo(0, logicalH - 28);
    ctx.lineTo(logicalW, logicalH - 28);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = 'bold 7.6px Consolas, monospace';
    ctx.fillStyle = motorCol;
    ctx.fillText('MOTOR: ' + motorText, 10, logicalH - 18);

    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'right';
    ctx.fillText(stackLen + ' / ' + CHIMNEY_MAX_CAPACITY + ' KÜP', logicalW - 10, logicalH - 18);

    ctx.fillStyle = state.imu.active ? '#fcd34d' : (csDet === 4 ? '#86efac' : '#93c5fd');
    ctx.textAlign = 'center';
    ctx.font = 'bold 7.3px Consolas, monospace';
    ctx.fillText(
      'IMU ' + imuPitchStr + ' | TORK ' + state.imu.frontTorquePct + '/' + state.imu.rearTorquePct +
      ' | +' + Math.round((state.imu.elevatorClearanceBoost || 0) * 100) + 'cm | RGB ' + csDet + '/4',
      logicalW / 2,
      logicalH - 7.5
    );

    ctx.restore();
  }

  function createRfidCube(card, slotIndex, x, z, isTemp, targetDockGroup, platformTag) {
    var group = new THREE.Group();
    group.position.set(x, CUBE_DOCK_TOP_Y, z);

    var sideTex = createCubeSideTexture(
      '?',
      isTemp ? 'MANUEL KÜP' : ('KÜP #' + (slotIndex + 1)),
      '#0284c7',
      false,
      false
    );
    var sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.42, metalness: 0.16 });
    var topBottomMat = new THREE.MeshStandardMaterial({ color: 0x16243a, roughness: 0.55, metalness: 0.28 });

    var cubeMats = [sideMat, sideMat, topBottomMat, topBottomMat, sideMat, sideMat];
    var bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE), cubeMats);
    bodyMesh.position.y = CUBE_SIZE / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    if (!state.sharedChipTex) {
      state.sharedChipTex = createRfidChipTexture();
    }
    var chipEdgeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
    var chipTopMat = new THREE.MeshBasicMaterial({ map: state.sharedChipTex });
    var chipMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.035, 0.48),
      [chipEdgeMat, chipEdgeMat, chipTopMat, chipEdgeMat, chipEdgeMat, chipEdgeMat]
    );
    chipMesh.position.y = CUBE_SIZE + 0.0175;
    group.add(chipMesh);

    var ledMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2 });
    var led = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), ledMat);
    led.position.set(0.19, CUBE_SIZE + 0.04, -0.19);
    group.add(led);

    var ringMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    var ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.65, 24), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.025;
    group.add(ringMesh);

    var entry = {
      cardId: card.id || null,
      rawHex: card.hex || '',
      isScenarioCity: Boolean(!isTemp && !card.isEmpty && !card.invalid && card.sourceCity),
      slotIndex: slotIndex,
      x: x,
      z: z,
      isTemp: Boolean(isTemp),
      group: group,
      hitMesh: bodyMesh,
      sideMat: sideMat,
      ledMat: ledMat,
      ringMat: ringMat,
      status: 'waiting',
      vy: 0,
      grounded: true,
      floorY: CUBE_DOCK_TOP_Y,
      worldFall: false,
      platform: platformTag || 'elevator'
    };
    bodyMesh.userData.cubeEntry = entry;
    chipMesh.userData.cubeEntry = entry;

    (targetDockGroup || state.dockGroup).add(group);
    return entry;
  }

  function revealCubeVisual(cube, decodeResult) {
    if (!cube) return;
    if (decodeResult && decodeResult.ok) {
      var accent = decodeResult.mode === 'B' ? '#a855f7' : '#22c55e';
      var sub = decodeResult.plateFormatted
        ? ('PLAKA ' + decodeResult.plateFormatted)
        : (decodeResult.byteLength + 'B UTF-8');
      cube.sideMat.map = createCubeSideTexture(decodeResult.city, sub, accent, true, false);
      cube.sideMat.needsUpdate = true;
      cube.ledMat.color.setHex(0x22c55e);
      cube.ledMat.emissive.setHex(0x22c55e);
    } else if (decodeResult && decodeResult.isEmptyChip) {
      cube.sideMat.map = createCubeSideTexture('BOŞ KÜP', 'ŞEHİR YOK', '#ef4444', true, true);
      cube.sideMat.needsUpdate = true;
      cube.ledMat.color.setHex(0xef4444);
      cube.ledMat.emissive.setHex(0xef4444);
    } else {
      cube.sideMat.map = createCubeSideTexture('GEÇERSİZ', 'HATA!', '#ef4444', true, true);
      cube.sideMat.needsUpdate = true;
      cube.ledMat.color.setHex(0xef4444);
      cube.ledMat.emissive.setHex(0xef4444);
    }
  }

  function createKasisBandTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    // 5 alternating light-grey / dark-grey bands matching Resim 8 (Üstten)
    var bandColors = ['#9ca3af', '#374151', '#9ca3af', '#374151', '#9ca3af'];
    var bw = canvas.width / bandColors.length;
    for (var i = 0; i < bandColors.length; i++) {
      ctx.fillStyle = bandColors[i];
      ctx.fillRect(i * bw, 0, bw + 1, canvas.height);
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = state.maxAnisotropy;
    return tex;
  }

  function addZiplineAndKasis(platformGroup, laneX) {
    var steelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.42, metalness: 0.72 });
    var zipGreenMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x15803d,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.25
    });

    // Helper for black steel portal matching Resim 8 (slightly splayed side legs + flat top bar)
    function addPortal(zPos, height, topWidth, legSpread) {
      var pg = new THREE.Group();
      pg.position.set(laneX, 0, zPos);
      var crossBar = new THREE.Mesh(new THREE.BoxGeometry(topWidth + 0.36, 0.24, 0.24), steelMat);
      crossBar.position.set(0, height, 0);
      crossBar.castShadow = true;
      pg.add(crossBar);

      [-1, 1].forEach(function (side) {
        var topX = side * (topWidth / 2);
        var botX = topX + side * legSpread;
        var dx = topX - botX;
        var len = Math.hypot(dx, height);
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, len, 0.22), steelMat);
        leg.position.set((topX + botX) / 2, height / 2, 0);
        leg.rotation.z = Math.atan2(-dx, height);
        leg.castShadow = true;
        pg.add(leg);

        // Foot flange on platform surface
        var foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), steelMat);
        foot.position.set(botX, 0.04, 0);
        pg.add(foot);
      });
      platformGroup.add(pg);
    }

    // Y-Portal (70cm = 7.0u high) and X-Portal (90cm = 9.0u high), 100cm = 10.0u apart, 85cm = 8.5u wide
    addPortal(ZIPLINE_Y_Z, 7.0, 8.5, 0.35);
    addPortal(ZIPLINE_X_Z, 9.0, 8.5, 0.35);

    // Sloped green overhead zipline rail spanning Y (7.0u) -> X (9.0u)
    var zipDz = ZIPLINE_X_Z - ZIPLINE_Y_Z; // -10.0
    var zipDy = 9.0 - 7.0;                 // +2.0
    var zipLen = Math.hypot(zipDz, zipDy);
    var zipRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, zipLen), zipGreenMat);
    zipRail.position.set(laneX, (7.0 + 9.0) / 2, (ZIPLINE_Y_Z + ZIPLINE_X_Z) / 2);
    zipRail.rotation.x = Math.atan2(zipDy, -zipDz);
    zipRail.castShadow = true;
    platformGroup.add(zipRail);

    // 3D Trapezoidal Kasis / Ramp (Resim 8: 20cm climb, 5cm flat crest, 20cm descent, 10cm tall, 75cm wide)
    var rampMat = new THREE.MeshStandardMaterial({
      map: createKasisBandTexture(),
      roughness: 0.72,
      metalness: 0.12
    });
    var sideMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25 });
    var halfW = RAMP_WIDTH / 2;
    var rShape = new THREE.Shape();
    // Shape X maps to local +Z (after rotateY(-Math.PI/2)), Shape Y maps to +Y
    rShape.moveTo(RAMP_Z_END, 0);
    rShape.lineTo(RAMP_Z_START, 0);
    rShape.lineTo(RAMP_Z_CREST_S, RAMP_HEIGHT);
    rShape.lineTo(RAMP_Z_CREST_N, RAMP_HEIGHT);
    rShape.closePath();

    var rampGeo = new THREE.ExtrudeGeometry(rShape, {
      depth: RAMP_WIDTH,
      bevelEnabled: false
    });
    // Map cleanly so shape(x=Z, y=Y) extruding along +Z becomes X=[-halfW..+halfW], Z=[RAMP_Z_END..RAMP_Z_START]
    var posAttr = rampGeo.attributes.position;
    var uvAttr = rampGeo.attributes.uv;
    for (var vi = 0; vi < posAttr.count; vi++) {
      var origZ = posAttr.getX(vi);
      var origY = posAttr.getY(vi);
      var origX = posAttr.getZ(vi) - halfW;
      posAttr.setXYZ(vi, origX, origY, origZ);
      uvAttr.setXY(vi, (origX + halfW) / RAMP_WIDTH, (origZ - RAMP_Z_END) / (RAMP_Z_START - RAMP_Z_END));
    }
    rampGeo.computeVertexNormals();
    // Flip winding if normals point inward
    var rampMesh = new THREE.Mesh(rampGeo, [rampMat, sideMat]);
    // ExtrudeGeometry uses group 0 for front/back caps, group 1 for sides; swap so top gets stripes cleanly!
    var stripeMat = new THREE.MeshStandardMaterial({
      map: createKasisBandTexture(),
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide
    });
    rampMesh.material = [
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25, side: THREE.DoubleSide }),
      stripeMat
    ];
    rampMesh.position.set(laneX, 0, 0);
    rampMesh.receiveShadow = true;
    rampMesh.castShadow = true;
    platformGroup.add(rampMesh);

    // Subtle yellow crest warning strip along the 5cm flat top
    var crestStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(RAMP_WIDTH - 0.1, RAMP_Z_CREST_S - RAMP_Z_CREST_N),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    crestStrip.rotation.x = -Math.PI / 2;
    crestStrip.position.set(laneX, RAMP_HEIGHT + 0.015, RAMP_Z_CENTER);
    platformGroup.add(crestStrip);
  }

  function buildSinglePlatform(scene, offsetX, opts) {
    var platformGroup = new THREE.Group();
    platformGroup.position.x = offsetX;
    var accentHex = opts.accentHex || 0x38bdf8;
    var accentCss = opts.accentCss || '#38bdf8';

    // Base slab
    var baseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(PLATFORM_W, 0.85, PLATFORM_D),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, metalness: 0.25 })
    );
    baseMesh.position.y = -0.425;
    baseMesh.receiveShadow = true;
    platformGroup.add(baseMesh);

    // Illuminated platform floor plane (STRICTLY below the dark smooth asphalt road!)
    var glowMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      emissive: 0x0b1628,
      emissiveIntensity: 0.24,
      roughness: 0.72,
      metalness: 0.2
    });
    var glowDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(PLATFORM_W - 0.3, PLATFORM_D - 0.3),
      glowMat
    );
    glowDeck.rotation.x = -Math.PI / 2;
    glowDeck.position.y = 0.008;
    glowDeck.renderOrder = 0;
    glowDeck.receiveShadow = true;
    platformGroup.add(glowDeck);

    // Subtle deck grid
    var grid = new THREE.GridHelper(PLATFORM_W - 0.8, 46, 0x243b5a, 0x1b2b44);
    grid.scale.set(1, 1, PLATFORM_D / PLATFORM_W);
    grid.position.y = 0.012;
    grid.renderOrder = 1;
    platformGroup.add(grid);

    // Hazard perimeter trim
    var hazardTex = createHazardTexture();
    var trimMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.6, metalness: 0.15 });
    var fbGeo = new THREE.BoxGeometry(PLATFORM_W + 0.2, 0.3, 0.18);
    var lrGeo = new THREE.BoxGeometry(0.18, 0.3, PLATFORM_D + 0.2);

    var trimF = new THREE.Mesh(fbGeo, trimMat);
    trimF.position.set(0, -0.06, PLATFORM_D / 2);
    platformGroup.add(trimF);
    var trimB = trimF.clone();
    trimB.position.z = -PLATFORM_D / 2;
    platformGroup.add(trimB);
    var trimL = new THREE.Mesh(lrGeo, trimMat);
    trimL.position.set(-PLATFORM_W / 2, -0.06, 0);
    platformGroup.add(trimL);
    var trimR = trimL.clone();
    trimR.position.x = PLATFORM_W / 2;
    platformGroup.add(trimR);

    // Layer 2: Solid dark trench strictly inside the smooth rounded road outline
    var roadTrench = new THREE.Mesh(
      new THREE.PlaneGeometry(PLATFORM_W, PLATFORM_D),
      new THREE.MeshBasicMaterial({
        map: createRoadTrenchTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    roadTrench.rotation.x = -Math.PI / 2;
    roadTrench.position.y = 0.02;
    roadTrench.renderOrder = 2;
    platformGroup.add(roadTrench);

    // Layer 3: Continuous QR-code strips embedded underneath ALL road corridors (world-offset for Platform 2!)
    var embeddedBuilt = buildEmbeddedQrNetwork(scene, offsetX, [], []);
    var embeddedMats = embeddedBuilt.mats;
    var embeddedQrMeshes = embeddedBuilt.meshes;

    // Layer 5: Top smooth rounded dark road surface (turns translucent while carrying a cube so ALL QR strips show!)
    var roadOverlayMat = new THREE.MeshBasicMaterial({
      map: createSmoothRoadTexture(),
      transparent: true,
      opacity: 0.98,
      depthWrite: false
    });
    var roadOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(PLATFORM_W, PLATFORM_D),
      roadOverlayMat
    );
    roadOverlay.rotation.x = -Math.PI / 2;
    roadOverlay.position.y = 0.056;
    roadOverlay.renderOrder = 5;
    platformGroup.add(roadOverlay);

    // 3D Zipline portals & 3D trapezoidal Kasis ramps on BOTH A & B corridors!
    addZiplineAndKasis(platformGroup, LANE_A_X);
    addZiplineAndKasis(platformGroup, LANE_B_X);

    // 7 Flush glowing recessed cube floor pads inside Dağıtım Merkezi A & mirrored pads in B (for 1v1 Kapışma!)
    for (var s = 0; s < CUBE_SLOTS_Z.length; s++) {
      var padBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.04, 0.96),
        new THREE.MeshStandardMaterial({ color: 0x0f2540, emissive: accentHex, emissiveIntensity: 0.24, roughness: 0.5, metalness: 0.35 })
      );
      padBox.position.set(CUBE_DOCK_X, 0.04, CUBE_SLOTS_Z[s]);
      padBox.receiveShadow = true;
      platformGroup.add(padBox);

      var slotPad = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.86),
        new THREE.MeshBasicMaterial({ map: createDockSlotTexture(s + 1), transparent: true })
      );
      slotPad.rotation.x = -Math.PI / 2;
      slotPad.position.set(CUBE_DOCK_X, 0.063, CUBE_SLOTS_Z[s]);
      slotPad.renderOrder = 6;
      platformGroup.add(slotPad);

      var padBoxB = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.04, 0.96),
        new THREE.MeshStandardMaterial({ color: 0x1e1b2e, emissive: 0xf59e0b, emissiveIntensity: 0.22, roughness: 0.5, metalness: 0.35 })
      );
      padBoxB.position.set(-CUBE_DOCK_X, 0.04, CUBE_SLOTS_Z[s]);
      padBoxB.receiveShadow = true;
      platformGroup.add(padBoxB);

      var slotPadB = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.86),
        new THREE.MeshBasicMaterial({ map: createDockSlotTexture(s + 1), transparent: true })
      );
      slotPadB.rotation.x = -Math.PI / 2;
      slotPadB.position.set(-CUBE_DOCK_X, 0.063, CUBE_SLOTS_Z[s]);
      slotPadB.renderOrder = 6;
      platformGroup.add(slotPadB);
    }

    var dockSignCanvas = document.createElement('canvas');
    dockSignCanvas.width = 640;
    dockSignCanvas.height = 112;
    var dCtx = dockSignCanvas.getContext('2d');
    dCtx.fillStyle = '#0f172a';
    createRoundedRect(dCtx, 0, 0, 640, 112, 16);
    dCtx.fill();
    dCtx.strokeStyle = accentCss;
    dCtx.lineWidth = 6;
    createRoundedRect(dCtx, 3, 3, 634, 106, 14);
    dCtx.stroke();
    dCtx.fillStyle = opts.titleCss || '#7dd3fc';
    dCtx.font = 'bold 30px "Segoe UI", sans-serif';
    dCtx.textAlign = 'center';
    dCtx.textBaseline = 'middle';
    dCtx.fillText(opts.titleText, 320, 38);
    dCtx.fillStyle = '#e2e8f0';
    dCtx.font = 'bold 20px Consolas, monospace';
    dCtx.fillText(opts.subText, 320, 78);

    var dockSignTex = new THREE.CanvasTexture(dockSignCanvas);
    dockSignTex.anisotropy = state.maxAnisotropy;
    var dockSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.18),
      new THREE.MeshBasicMaterial({ map: dockSignTex })
    );
    dockSign.position.set(0, 0.86, 26.8);
    platformGroup.add(dockSign);

    var dockSignBack = new THREE.Mesh(
      new THREE.BoxGeometry(6.95, 1.28, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.4 })
    );
    dockSignBack.position.set(0, 0.86, 26.86);
    platformGroup.add(dockSignBack);

    // Overhead platform identifier banner behind city bays (visible in wide dual-platform view!)
    var headerCanvas = document.createElement('canvas');
    headerCanvas.width = 768;
    headerCanvas.height = 128;
    var hCtx = headerCanvas.getContext('2d');
    hCtx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    createRoundedRect(hCtx, 6, 6, 756, 116, 18);
    hCtx.fill();
    hCtx.strokeStyle = accentCss;
    hCtx.lineWidth = 8;
    createRoundedRect(hCtx, 6, 6, 756, 116, 18);
    hCtx.stroke();
    hCtx.fillStyle = opts.titleCss || '#7dd3fc';
    hCtx.font = 'bold 42px "Segoe UI", sans-serif';
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.fillText(opts.headerText, 384, 64);
    var headerTex = new THREE.CanvasTexture(headerCanvas);
    headerTex.anisotropy = state.maxAnisotropy;
    var headerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 2.65),
      new THREE.MeshBasicMaterial({ map: headerTex, side: THREE.DoubleSide })
    );
    headerMesh.position.set(0, 7.6, -29.2);
    platformGroup.add(headerMesh);

    // Start / Home Pad
    var startPad = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 4.0),
      new THREE.MeshBasicMaterial({ map: createStartPadTexture(), transparent: true, depthWrite: false })
    );
    startPad.rotation.x = -Math.PI / 2;
    startPad.position.set(START_POS.x, 0.064, START_POS.z);
    startPad.renderOrder = 6;
    platformGroup.add(startPad);

    var startRing = new THREE.Mesh(
      new THREE.RingGeometry(1.78, 1.94, 48),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    startRing.rotation.x = -Math.PI / 2;
    startRing.position.set(START_POS.x, 0.064, START_POS.z);
    startRing.renderOrder = 6;
    platformGroup.add(startRing);

    if (!state.sharedChipTex) {
      state.sharedChipTex = createRfidChipTexture();
    }

    // 5 Blue City Delivery Squares matching Üniversite Sahası (Resim 10: world X = offsetX + def.x, Z = def.z)
    var stationsArr = [];
    for (var i = 0; i < CITY_STATIONS_DEF.length; i++) {
      var def = CITY_STATIONS_DEF[i];
      var bx = def.x;
      var bz = def.z;
      var signZ = def.signZ;

      // Crisp royal-blue target square detected automatically by the elevator's 4 bottom RGB color sensors!
      var padMat = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.42,
        metalness: 0.22
      });
      var dropPad = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 1.65), padMat);
      dropPad.position.set(bx, 0.03, bz);
      dropPad.receiveShadow = true;
      platformGroup.add(dropPad);

      var borderMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.92 });
      var borderL = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.78), borderMat);
      borderL.rotation.x = -Math.PI / 2;
      borderL.position.set(bx - 0.86, 0.065, bz);
      platformGroup.add(borderL);
      var borderR = borderL.clone();
      borderR.position.x = bx + 0.86;
      platformGroup.add(borderR);
      var borderF = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.08), borderMat);
      borderF.rotation.x = -Math.PI / 2;
      borderF.position.set(bx, 0.065, bz + 0.86);
      platformGroup.add(borderF);
      var borderBk = borderF.clone();
      borderBk.position.z = bz - 0.86;
      platformGroup.add(borderBk);

      // Identical matching RFID Chip Socket on EVERY blue city square
      var chipEdgeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
      var chipTopMat = new THREE.MeshBasicMaterial({ map: state.sharedChipTex });
      var cityChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.048, 0.62),
        [chipEdgeMat, chipEdgeMat, chipTopMat, chipEdgeMat, chipEdgeMat, chipEdgeMat]
      );
      cityChip.position.set(bx, 0.084, bz);
      platformGroup.add(cityChip);

      var chipLedMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.3 });
      var chipLed = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), chipLedMat);
      chipLed.position.set(bx + 0.28, 0.125, bz - 0.28);
      platformGroup.add(chipLed);

      var chipRingMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      });
      var chipRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 28), chipRingMat);
      chipRing.rotation.x = -Math.PI / 2;
      chipRing.position.set(bx, 0.068, bz);
      platformGroup.add(chipRing);

      // Signpost pylon
      var postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
      var postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.25, 10), postMat);
      postL.position.set(bx - 1.05, 1.12, signZ);
      postL.castShadow = true;
      platformGroup.add(postL);
      var postR = postL.clone();
      postR.position.x = bx + 1.05;
      platformGroup.add(postR);

      var signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 256;
      var signCtx = signCanvas.getContext('2d');
      var signTex = new THREE.CanvasTexture(signCanvas);
      signTex.anisotropy = state.maxAnisotropy;

      var boardBacking = new THREE.Mesh(
        new THREE.BoxGeometry(3.55, 1.72, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 })
      );
      boardBacking.position.set(bx, 2.48, signZ);
      boardBacking.castShadow = true;
      platformGroup.add(boardBacking);

      var boardFace = new THREE.Mesh(
        new THREE.PlaneGeometry(3.38, 1.56),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      boardFace.position.set(bx, 2.48, signZ + 0.085);
      platformGroup.add(boardFace);

      // Floating "✓ ÇİP EŞLEŞTİ!" Holo-Banner
      var matchBannerMat = new THREE.MeshBasicMaterial({
        map: createMatchBannerTexture(''),
        transparent: true,
        side: THREE.DoubleSide
      });
      var matchBanner = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.74), matchBannerMat);
      matchBanner.position.set(bx, 3.85, signZ + 0.14);
      matchBanner.visible = false;
      platformGroup.add(matchBanner);

      var stackGroup = new THREE.Group();
      stackGroup.position.set(bx, 0.11, bz);
      platformGroup.add(stackGroup);

      var station = {
        index: i,
        x: offsetX + bx,
        padZ: bz,
        city: null,
        plateFormatted: null,
        deliveredCount: 0,
        claimedBy: null,
        flashTimer: 0,
        chipMatched: false,
        matchBannerTimer: 0,
        padMat: padMat,
        borderMat: borderMat,
        chipLedMat: chipLedMat,
        chipRingMat: chipRingMat,
        matchBanner: matchBanner,
        matchBannerMat: matchBannerMat,
        signCanvas: signCanvas,
        signCtx: signCtx,
        signTex: signTex,
        stackGroup: stackGroup
      };
      drawStationSign(station);
      stationsArr.push(station);
    }

    // High-visibility 3D Chip-Match Beam Group
    var matchBeamGroup = new THREE.Group();
    matchBeamGroup.visible = false;
    var matchBeamOrbs = [];
    for (var o = 0; o < 3; o++) {
      var orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xbbf7d0 })
      );
      matchBeamGroup.add(orb);
      matchBeamOrbs.push(orb);
    }
    scene.add(matchBeamGroup);

    var dockGroup = new THREE.Group();
    scene.add(dockGroup);
    scene.add(platformGroup);

    return {
      platformGroup: platformGroup,
      glowMat: glowMat,
      roadOverlayMat: roadOverlayMat,
      embeddedQrMats: embeddedMats,
      embeddedQrMeshes: embeddedQrMeshes,
      stations: stationsArr,
      matchBeamGroup: matchBeamGroup,
      matchBeamOrbs: matchBeamOrbs,
      dockGroup: dockGroup
    };
  }

  function buildPlatformAndStations(scene) {
    // Platform 1: Elevator UGV Arena @ X = 0
    var p1 = buildSinglePlatform(scene, 0, {
      accentHex: 0x38bdf8,
      accentCss: '#38bdf8',
      titleCss: '#7dd3fc',
      titleText: '7 KÜP · 5 ŞEHİR + 2 BOŞ ÇİP',
      subText: 'ASANSÖRLÜ İKA · 5 KUTU LIFO',
      headerText: 'PLATFORM 1 · ASANSÖRLÜ İKA'
    });
    state.platformGlowMat = p1.glowMat;
    state.roadOverlayMat = p1.roadOverlayMat;
    state.embeddedQrMats = p1.embeddedQrMats;
    state.stations = p1.stations;
    state.matchBeamGroup = p1.matchBeamGroup;
    state.matchBeamOrbs = p1.matchBeamOrbs;
    state.dockGroup = p1.dockGroup;

    // Platform 2: Robotic Arm UGV Arena @ X = +44 (hidden automatically in 1v1 Kapışma mode!)
    var p2 = buildSinglePlatform(scene, ARM_OFFSET_X, {
      accentHex: 0xf59e0b,
      accentCss: '#f59e0b',
      titleCss: '#fcd34d',
      titleText: '7 KÜP · 5 ŞEHİR + 2 BOŞ ÇİP',
      subText: 'ROBOTİK KOLLU İKA · TEKLİ TAŞIMA',
      headerText: 'PLATFORM 2 · ROBOTİK KOLLU İKA'
    });
    state.platform2Group = p2.platformGroup;
    state.platform2EmbeddedQrMeshes = p2.embeddedQrMeshes;
    state.arm.platformGlowMat = p2.glowMat;
    state.arm.roadOverlayMat = p2.roadOverlayMat;
    state.arm.embeddedQrMats = p2.embeddedQrMats;
    state.arm.p2Stations = p2.stations;
    state.arm.stations = p2.stations;
    state.arm.matchBeamGroup = p2.matchBeamGroup;
    state.arm.matchBeamOrbs = p2.matchBeamOrbs;
    state.arm.dockGroup = p2.dockGroup;
  }

  function buildMecanumWheelVisual(spinGroup, isFront, side, hubMat) {
    var coreGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.78, WHEEL_RADIUS * 0.78, 0.34, 24);
    coreGeo.rotateZ(Math.PI / 2);
    var coreMesh = new THREE.Mesh(coreGeo, new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.14 }));
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    spinGroup.add(coreMesh);

    var rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.34 });
    var rimPlateGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.85, WHEEL_RADIUS * 0.85, 0.04, 24);
    rimPlateGeo.rotateZ(Math.PI / 2);
    var rimOuter = new THREE.Mesh(rimPlateGeo, rimMat);
    rimOuter.position.x = 0.16;
    spinGroup.add(rimOuter);
    var rimInner = rimOuter.clone();
    rimInner.position.x = -0.16;
    spinGroup.add(rimInner);

    // 10 diagonal 45° Mecanum rollers in authentic X-configuration (FL:+45, FR:-45, RL:-45, RR:+45)
    var diagSign = isFront ? -(side || 1) : (side || 1);
    var rollerMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.56, metalness: 0.22 });
    var pinMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.68 });
    var rollerGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.32, 8);
    rollerGeo.rotateZ(Math.PI / 2);
    var pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6);
    pinGeo.rotateZ(Math.PI / 2);
    var rollerCount = 10;
    for (var i = 0; i < rollerCount; i++) {
      var theta = (i / rollerCount) * Math.PI * 2;
      var holder = new THREE.Group();
      holder.rotation.x = theta;
      var rGroup = new THREE.Group();
      rGroup.position.set(0, WHEEL_RADIUS - 0.046, 0);
      rGroup.rotation.y = diagSign * (Math.PI / 4);
      var roller = new THREE.Mesh(rollerGeo, rollerMat);
      roller.castShadow = true;
      rGroup.add(roller);
      rGroup.add(new THREE.Mesh(pinGeo, pinMat));
      holder.add(rGroup);
      spinGroup.add(holder);
    }

    var hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.39, 14);
    hubGeo.rotateZ(Math.PI / 2);
    spinGroup.add(new THREE.Mesh(hubGeo, hubMat));
  }

  function spinMecanumWheels(wheelGroups, vFwd, vRight, omega, dt) {
    if (!wheelGroups || wheelGroups.length === 0) return;
    if (Math.abs(vFwd) <= 0.001 && Math.abs(vRight) <= 0.001 && Math.abs(omega) <= 0.04) return;
    for (var i = 0; i < wheelGroups.length; i++) {
      var w = wheelGroups[i];
      var strafeSign = w.isFront ? -w.side : w.side;
      var wheelLinVel = vFwd + strafeSign * vRight + w.side * omega * 0.92;
      w.group.rotation.x -= (wheelLinVel / WHEEL_RADIUS) * dt;
    }
  }

  function getRemainingPathDistance(waypoints, idx, x, z) {
    if (!waypoints || idx >= waypoints.length) return 0;
    var curX = x, curZ = z;
    var total = 0;
    for (var k = idx; k < waypoints.length; k++) {
      total += Math.hypot(waypoints[k].x - curX, waypoints[k].z - curZ);
      curX = waypoints[k].x;
      curZ = waypoints[k].z;
    }
    return total;
  }

  function chooseHolonomicHeading(currX, currZ, targetX, targetZ, phase, cubeHeading, terr) {
    var dx = targetX - currX;
    var dz = targetZ - currZ;
    var localX = currX >= ARM_OFFSET_X - PLATFORM_HALF_W - 2 ? currX - ARM_OFFSET_X : currX;
    var nearRampSeg = terr.onRamp || terr.nearRamp || (
      (Math.abs(localX - LANE_A_X) <= 4.4 || Math.abs(localX - LANE_B_X) <= 4.4) &&
      Math.min(currZ, targetZ) <= RAMP_Z_START + 2.4 &&
      Math.max(currZ, targetZ) >= RAMP_Z_END - 2.2
    );
    if (nearRampSeg) {
      return { heading: dz <= 0 ? 0 : Math.PI, requireAlign: true };
    }
    var isCubePhase = (
      phase === 'DRIVING_TO_CUBE' || phase === 'GOING_TO_CUBE_WAIT' ||
      phase === 'ARM_DRIVING_TO_CUBE' || phase === 'ARM_GOING_TO_CUBE_WAIT'
    );
    if (isCubePhase && currZ >= 15.6 && targetZ >= 15.6) {
      return { heading: cubeHeading, requireAlign: false };
    }
    if (currZ <= C_ZONE_Z + 0.5 && targetZ <= C_ZONE_Z + 0.5) {
      return { heading: 0, requireAlign: false };
    }
    if (Math.abs(currZ - BRIDGE_Z) <= 1.2 && Math.abs(targetZ - BRIDGE_Z) <= 1.2) {
      var headingSouth = (
        phase === 'RETURNING_HOME' || phase === 'DRIVING_TO_CUBE' || phase === 'GOING_TO_CUBE_WAIT' ||
        phase === 'ARM_RETURNING_HOME' || phase === 'ARM_DRIVING_TO_CUBE' || phase === 'ARM_GOING_TO_CUBE_WAIT'
      );
      return { heading: headingSouth ? Math.PI : 0, requireAlign: false };
    }
    return { heading: Math.atan2(-dx, -dz), requireAlign: false };
  }

  function createWheelAssembly(isFront, side) {
    var steerPivot = new THREE.Group();
    var spinGroup = new THREE.Group();

    var hubMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.28
    });
    buildMecanumWheelVisual(spinGroup, Boolean(isFront), side || 1, hubMat);

    steerPivot.add(spinGroup);
    if (isFront) state.steerPivots.push(steerPivot);
    state.wheelSpinGroups.push({ group: spinGroup, isFront: Boolean(isFront), side: side || 1 });
    return steerPivot;
  }

  function buildRobot(scene) {
    var robot = new THREE.Group();
    robot.position.set(START_POS.x, 0, START_POS.z);

    // Two independent rotating modules mounted directly on the ground (no lifting cylinder)
    var lowerModule = new THREE.Group();
    lowerModule.rotation.order = 'YXZ';
    var upperModule = new THREE.Group();
    upperModule.rotation.order = 'YXZ';
    robot.add(lowerModule);
    robot.add(upperModule);

    var hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.58, roughness: 0.36 });
    var darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.4 });
    var trimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });
    var armMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.42, roughness: 0.35 });
    var servoMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });

    // ===== LOWER MODULE: solid armored 4-wheel UGV chassis, bumpers, turntable slew-ring bearing =====
    var mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.50, 2.24), hullMat);
    mainBody.position.set(0, 0.66, 0);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    lowerModule.add(mainBody);

    // Armored nose slope & rear counterweight deck (balances the external front boom chimney!)
    var noseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.24), servoMat);
    noseTrim.position.set(0, 0.60, -1.16);
    noseTrim.castShadow = true;
    lowerModule.add(noseTrim);

    var rearCounter = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.38, 0.38), servoMat);
    rearCounter.position.set(0, 0.64, 1.12);
    rearCounter.castShadow = true;
    lowerModule.add(rearCounter);

    // Side armored wheel-arch skirts
    var skirtGeo = new THREE.BoxGeometry(0.14, 0.28, 2.16);
    var skirtL = new THREE.Mesh(skirtGeo, darkMetalMat);
    skirtL.position.set(-0.84, 0.64, 0);
    lowerModule.add(skirtL);
    var skirtR = skirtL.clone();
    skirtR.position.x = 0.84;
    lowerModule.add(skirtR);

    // Solid central turntable slew-ring bearing (NO hydraulic lift cylinder!)
    var bearingPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.14, 32), servoMat);
    bearingPlate.position.set(0, 0.94, 0);
    bearingPlate.castShadow = true;
    lowerModule.add(bearingPlate);

    state.turntableRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      roughness: 0.25
    });
    var turntableRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.048, 10, 32), state.turntableRingMat);
    turntableRing.rotation.x = Math.PI / 2;
    turntableRing.position.set(0, 0.98, 0);
    lowerModule.add(turntableRing);

    // Underbody Underglow LED bars along the solid chassis + soft ground halo + real downward PointLight
    state.underglowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      roughness: 0.2
    });
    var ugSideGeo = new THREE.BoxGeometry(0.11, 0.09, 1.98);
    var ugL = new THREE.Mesh(ugSideGeo, state.underglowMat);
    ugL.position.set(-0.78, 0.36, 0);
    lowerModule.add(ugL);
    var ugR = ugL.clone();
    ugR.position.x = 0.78;
    lowerModule.add(ugR);

    var ugFrontGeo = new THREE.BoxGeometry(1.48, 0.09, 0.10);
    var ugF = new THREE.Mesh(ugFrontGeo, state.underglowMat);
    ugF.position.set(0, 0.36, -1.04);
    lowerModule.add(ugF);
    var ugB = ugF.clone();
    ugB.position.z = 1.04;
    lowerModule.add(ugB);

    state.underglowHaloMat = new THREE.MeshBasicMaterial({
      map: createUnderglowHaloTexture(),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ugHalo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.8), state.underglowHaloMat);
    ugHalo.rotation.x = -Math.PI / 2;
    ugHalo.position.set(0, 0.066, 0);
    ugHalo.renderOrder = 6;
    robot.add(ugHalo);

    state.underglowLight = new THREE.PointLight(0x38bdf8, 1.6, 7.2, 2);
    state.underglowLight.position.set(0, 0.85, 0);
    lowerModule.add(state.underglowLight);

    var sideStripGeo = new THREE.BoxGeometry(0.05, 0.08, 1.85);
    var stripL = new THREE.Mesh(sideStripGeo, trimMat);
    stripL.position.set(-0.92, 0.72, 0);
    lowerModule.add(stripL);
    var stripR = stripL.clone();
    stripR.position.x = 0.92;
    lowerModule.add(stripR);

    var hlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    var hlGeo = new THREE.BoxGeometry(0.32, 0.11, 0.06);
    var hlL = new THREE.Mesh(hlGeo, hlMat);
    hlL.position.set(-0.56, 0.72, -1.29);
    lowerModule.add(hlL);
    var hlR = hlL.clone();
    hlR.position.x = 0.56;
    lowerModule.add(hlR);

    state.brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.7
    });
    var rlGeo = new THREE.BoxGeometry(0.36, 0.1, 0.06);
    var rlL = new THREE.Mesh(rlGeo, state.brakeLightMat);
    rlL.position.set(-0.56, 0.72, 1.32);
    lowerModule.add(rlL);
    var rlR = rlL.clone();
    rlR.position.x = 0.56;
    lowerModule.add(rlR);

    var wheelPositions = [
      { x: -1.04, z: -0.78, front: true },
      { x: 1.04, z: -0.78, front: true },
      { x: -1.04, z: 0.78, front: false },
      { x: 1.04, z: 0.78, front: false }
    ];
    wheelPositions.forEach(function (wp) {
      var wheel = createWheelAssembly(wp.front, wp.x < 0 ? -1 : 1);
      wheel.position.set(wp.x, WHEEL_RADIUS, wp.z);
      lowerModule.add(wheel);

      var strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), servoMat);
      strut.position.set(wp.x < 0 ? -0.92 : 0.92, 0.52, wp.z);
      lowerModule.add(strut);
    });

    // ===== UPPER MODULE: solid armored deck, rear ballast pack, raised OLED, FRONT EXTERNAL BOOM CHIMNEY =====
    var upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 2.02), darkMetalMat);
    upperDeck.position.set(0, 1.09, 0);
    upperDeck.castShadow = true;
    upperDeck.receiveShadow = true;
    upperModule.add(upperDeck);

    // Rear electronics & battery counterweight housing (keeps CG centered behind external boom arm)
    var batteryPack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.42, 0.72), hullMat);
    batteryPack.position.set(0, 1.40, 0.62);
    batteryPack.castShadow = true;
    upperModule.add(batteryPack);

    var packAccent = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.06, 0.06), trimMat);
    packAccent.position.set(0, 1.56, 0.98);
    upperModule.add(packAccent);

    // 3D IMU 6-Axis Gyro/Accelerometer Stability Module mounted on upper deck center
    var imuGroup = new THREE.Group();
    imuGroup.position.set(0.26, 1.24, -0.05);
    var imuPcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.05, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.38, metalness: 0.35 })
    );
    imuGroup.add(imuPcb);
    var imuIc = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 })
    );
    imuIc.position.y = 0.04;
    imuGroup.add(imuIc);
    state.imuLedMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.8
    });
    var imuLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), state.imuLedMat);
    imuLed.position.set(0.09, 0.05, -0.07);
    imuGroup.add(imuLed);
    upperModule.add(imuGroup);

    // Bright front-facing visor LED on upper deck so upper module facing direction is unmistakable
    var visorStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.09, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    visorStrip.position.set(0, 1.12, -1.03);
    upperModule.add(visorStrip);

    // Raised & unobstructed high-contrast OLED Display (640x320) mounted above rear electronics pack
    state.oledCanvas = document.createElement('canvas');
    state.oledCanvas.width = 640;
    state.oledCanvas.height = 320;
    state.oledCtx = state.oledCanvas.getContext('2d');
    state.oledTex = new THREE.CanvasTexture(state.oledCanvas);
    state.oledTex.anisotropy = state.maxAnisotropy;

    var oledMount = new THREE.Group();
    oledMount.position.set(0, 2.08, OLED_LOCAL_Z);
    var oledStalk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.14), servoMat);
    oledStalk.position.set(0, -0.58, 0);
    oledStalk.castShadow = true;
    oledMount.add(oledStalk);

    var oledPanelGroup = new THREE.Group();
    oledPanelGroup.rotation.x = -0.38;
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.86, 0.09), darkMetalMat);
    bezel.castShadow = true;
    oledPanelGroup.add(bezel);

    var oledScreenMat = new THREE.MeshBasicMaterial({ map: state.oledTex });
    var oledScreenFront = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.76), oledScreenMat);
    oledScreenFront.position.z = 0.068;
    oledPanelGroup.add(oledScreenFront);

    var oledScreenBack = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.76), oledScreenMat);
    oledScreenBack.rotation.y = Math.PI;
    oledScreenBack.position.z = -0.068;
    oledPanelGroup.add(oledScreenBack);

    oledMount.add(oledPanelGroup);
    upperModule.add(oledMount);

    // ===== FRONT HORIZONTAL TELESCOPIC CANTILEVER BOOM + EXTERNAL DUAL-DC-MOTOR ROLLER-PINCH ELEVATOR =====
    var alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
    var cornerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.35 });
    var charcoalMat = new THREE.MeshStandardMaterial({ color: 0x161b24, metalness: 0.45, roughness: 0.55 });
    var crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc81e2b, metalness: 0.38, roughness: 0.42 });
    var rollerRubberMat = new THREE.MeshStandardMaterial({ color: 0xf3ebd3, roughness: 0.85, metalness: 0.05 });
    var rollerTreadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.2 });
    var rockerArmMat = new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.65, metalness: 0.12 });
    var dragChainMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62, metalness: 0.25 });
    var pcbBlueMat = new THREE.MeshStandardMaterial({ color: 0x0b4f8c, roughness: 0.4, metalness: 0.35 });

    // Fixed boom gantry mounted on the front deck edge (outside shaft sits ahead of robot nose!)
    var boomGroup = new THREE.Group();
    boomGroup.position.set(0, BOOM_MOUNT_Y, 0);

    var gantryBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.88), servoMat);
    gantryBase.position.set(0, -0.02, -0.52);
    gantryBase.castShadow = true;
    boomGroup.add(gantryBase);

    // Fixed twin outer telescopic guide sleeves pointing straight forward (-Z)
    [-0.32, 0.32].forEach(function (rx) {
      var sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.02), hullMat);
      sleeve.position.set(rx, 0.08, -0.78);
      sleeve.castShadow = true;
      boomGroup.add(sleeve);

      // Diagonal gusset brace transferring chimney cantilever load to upper deck
      var brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), armMat);
      brace.position.set(rx, 0.28, -0.44);
      brace.rotation.x = 0.58;
      boomGroup.add(brace);
    });

    // Sliding inner boom carriage carrying the ENTIRE external chimney forward to CHIMNEY_REACH
    var boomSlide = new THREE.Group();
    boomSlide.position.set(0, 0, CHIMNEY_BOOM_RETRACT_Z);

    // Extending twin brushed-aluminum telescopic bars back into the fixed sleeves
    [-0.32, 0.32].forEach(function (rx) {
      var innerBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.18), alumMat);
      innerBar.position.set(rx, 0.08, 0.92);
      innerBar.castShadow = true;
      boomSlide.add(innerBar);
    });

    // Vertical linear-lift clamp on the boom slide (chimney's rear spine glides through this yoke from -0.54 to -1.26)
    var yokePlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.16), armMat);
    yokePlate.position.set(0, 0.08, 0.50);
    yokePlate.castShadow = true;
    boomSlide.add(yokePlate);

    var liftColumn = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.72, 0.12), servoMat);
    liftColumn.position.set(0, 0.08, 0.50);
    boomSlide.add(liftColumn);

    boomGroup.add(boomSlide);
    upperModule.add(boomGroup);
    state.chimneyBoomGroup = boomGroup;
    state.boomSlideGroup = boomSlide;

    // External Dual-DC-Motor Opposing Friction-Roller Pinch Elevator (single-column, open bottom!)
    // Centered at x = 0, z = 0; inner shaft clears 0.56m cubes + 0.035m chip (0.595m) face-to-face up to KAT 5
    var chimneyGroup = new THREE.Group();
    chimneyGroup.position.set(0, CHIMNEY_LIFTED_Y, 0);

    // 4 matte charcoal corner extrusion columns (x = ±0.46, z = ±0.38)
    var colW = 0.068;
    var railGeo = new THREE.BoxGeometry(colW, CHIMNEY_HEIGHT, colW);
    [[-0.46, -0.38], [0.46, -0.38], [-0.46, 0.38], [0.46, 0.38]].forEach(function (ro) {
      var rail = new THREE.Mesh(railGeo, charcoalMat);
      rail.position.set(ro[0], CHIMNEY_HEIGHT / 2, ro[1]);
      rail.castShadow = true;
      chimneyGroup.add(rail);
    });

    // Crimson/red DC motor gearhead cap & accent side plates matching real-robot photo
    var topHead = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 0.86), crimsonMat);
    topHead.position.set(0, CHIMNEY_HEIGHT + 0.04, 0);
    topHead.castShadow = true;
    chimneyGroup.add(topHead);

    var topRedTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.36, 0.72), crimsonMat);
    topRedTrimL.position.set(-0.46, CHIMNEY_HEIGHT - 0.16, 0);
    chimneyGroup.add(topRedTrimL);
    var topRedTrimR = topRedTrimL.clone();
    topRedTrimR.position.x = 0.46;
    chimneyGroup.add(topRedTrimR);

    // Flush motor status LEDs integrated on the front of the crimson top motor head (no middle protruding modules!)
    state.leftMotorLedMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.8
    });
    state.rightMotorLedMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.8
    });
    var topLedL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), state.leftMotorLedMat);
    topLedL.position.set(-0.36, CHIMNEY_HEIGHT + 0.04, -0.44);
    chimneyGroup.add(topLedL);
    var topLedR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), state.rightMotorLedMat);
    topLedR.position.set(0.36, CHIMNEY_HEIGHT + 0.04, -0.44);
    chimneyGroup.add(topLedR);

    // Top cable strain-relief collar on rear-top edge of elevator head (clears beacon & topHead surface!)
    var topCableCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.10, 12), dragChainMat);
    topCableCollar.position.set(-0.24, CHIMNEY_HEIGHT + 0.15, 0.35);
    chimneyGroup.add(topCableCollar);

    // Bolted cable junction / terminal box mounted securely on upperModule chassis deck
    var cableAnchorBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), charcoalMat);
    cableAnchorBox.position.set(-0.20, 1.24, 0.08);
    cableAnchorBox.castShadow = true;
    upperModule.add(cableAnchorBox);
    var cableAnchorCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.12, 12), cornerMat);
    cableAnchorCollar.position.set(-0.20, 1.34, 0.08);
    upperModule.add(cableAnchorCollar);

    // Single-piece continuous solid black cable dynamically routed from elevator top collar to bolted chassis terminal
    state.dragCableMesh = new THREE.Mesh(createDragCableGeometry(0, 0), dragChainMat);
    state.dragCableMesh.castShadow = true;
    upperModule.add(state.dragCableMesh);
    state.lastCableBoom = 0;
    state.lastCableDrop = 0;

    // Amber safety intake skirt framing the 100% open bottom entry
    var rimAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.4 });
    var bRimF = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.05), rimAccentMat);
    bRimF.position.set(0, 0.02, -0.38);
    chimneyGroup.add(bRimF);
    var bRimB = bRimF.clone();
    bRimB.position.z = 0.38;
    chimneyGroup.add(bRimB);

    // 4× Bottom-Corner RGB Color Sensors (TCS34725) auto-detecting blue city squares!
    state.colorSensors = [];
    var csDefs = [
      { lx: -0.42, lz: -0.34, tag: 'FL' },
      { lx:  0.42, lz: -0.34, tag: 'FR' },
      { lx: -0.42, lz:  0.34, tag: 'BL' },
      { lx:  0.42, lz:  0.34, tag: 'BR' }
    ];
    csDefs.forEach(function (sd) {
      var csHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.048, 0.13),
        pcbBlueMat
      );
      csHousing.position.set(sd.lx, 0.03, sd.lz);
      chimneyGroup.add(csHousing);

      var csLedMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x475569,
        emissiveIntensity: 1.5
      });
      var csLed = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), csLedMat);
      csLed.position.set(sd.lx, 0.062, sd.lz);
      chimneyGroup.add(csLed);

      var csConeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      var csCone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 12), csConeMat);
      csCone.position.set(sd.lx, -0.20, sd.lz);
      chimneyGroup.add(csCone);

      state.colorSensors.push({
        tag: sd.tag,
        lx: sd.lx,
        lz: sd.lz,
        ledMat: csLedMat,
        coneMat: csConeMat,
        detected: false,
        stationIndex: -1
      });
    });

    // Rear vertical guide spine sliding through boom's amber yoke clamp (full -0.54..-1.26 travel!)
    var chimneyRearSpine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.09), cornerMat);
    chimneyRearSpine.position.set(0, 1.18, 0.44);
    chimneyRearSpine.castShadow = true;
    chimneyGroup.add(chimneyRearSpine);

    // Clear front & back acrylic viewing panes so cubes and opposing rubber rollers are fully visible!
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.11,
      roughness: 0.08,
      metalness: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, CHIMNEY_HEIGHT - 0.18), glassMat);
    frontGlass.position.set(0, CHIMNEY_HEIGHT / 2, -0.38);
    chimneyGroup.add(frontGlass);
    var backGlass = frontGlass.clone();
    backGlass.position.z = 0.38;
    chimneyGroup.add(backGlass);

    // Top status beacon mounted above crimson motor head
    state.beaconMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.25
    });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), state.beaconMat);
    beacon.position.set(0, CHIMNEY_HEIGHT + 0.26, 0);
    chimneyGroup.add(beacon);

    // ===== MOVABLE LEFT & RIGHT DC-MOTOR FRICTION-ROLLER WALLS =====
    // Clamped inner surface hits exact cube wall (±CUBE_SIZE / 2 = ±0.280) when pinchFrac = 1!
    var clampedRollerX = CUBE_SIZE / 2 + ROLLER_RADIUS; // 0.365
    var rollerStageYs = [0.28, 0.88, 1.48, 2.08, 2.68, 3.28];

    function buildRollerWall(side) {
      // side = -1 (left wall), +1 (right wall) — clean outer profile with no protruding middle motor boxes
      var wallGroup = new THREE.Group();
      var rollers = [];

      // Vertical carrier plate behind the rollers
      var carrierBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 3.32, 0.56), charcoalMat);
      carrierBar.position.set(side * 0.48, 1.78, 0);
      wallGroup.add(carrierBar);

      // 6 Cream/white high-grip rubber rollers with 4 dark tread bars so spin is unmistakably visible
      var tireGeo = new THREE.CylinderGeometry(ROLLER_RADIUS, ROLLER_RADIUS, 0.48, 18);
      tireGeo.rotateX(Math.PI / 2);
      var axleGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.54, 10);
      axleGeo.rotateX(Math.PI / 2);
      var treadGeo = new THREE.BoxGeometry(0.026, 0.016, 0.46);

      rollerStageYs.forEach(function (ry) {
        // Beige/tan angled rocker arm linking roller axle back to carrier plate
        var rocker = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.44), rockerArmMat);
        rocker.position.set(side * 0.425, ry, 0);
        wallGroup.add(rocker);

        var rGroup = new THREE.Group();
        rGroup.position.set(side * clampedRollerX, ry, 0);
        var tire = new THREE.Mesh(tireGeo, rollerRubberMat);
        tire.castShadow = true;
        rGroup.add(tire);
        rGroup.add(new THREE.Mesh(axleGeo, cornerMat));

        for (var ti = 0; ti < 4; ti++) {
          var a = ti * (Math.PI / 2);
          var tread = new THREE.Mesh(treadGeo, rollerTreadMat);
          tread.position.set(Math.cos(a) * (ROLLER_RADIUS - 0.004), Math.sin(a) * (ROLLER_RADIUS - 0.004), 0);
          tread.rotation.z = a + Math.PI / 2;
          rGroup.add(tread);
        }

        wallGroup.add(rGroup);
        rollers.push(rGroup);
      });

      // Silver X-linkage scissor brackets tying adjacent roller pairs (front & back faces)
      for (var si = 0; si < rollerStageYs.length - 1; si += 2) {
        var midY = (rollerStageYs[si] + rollerStageYs[si + 1]) / 2;
        [-0.27, 0.27].forEach(function (fz) {
          var barA = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.64, 0.022), alumMat);
          barA.position.set(side * 0.43, midY, fz);
          barA.rotation.z = 0.24;
          wallGroup.add(barA);
          var barB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.64, 0.022), alumMat);
          barB.position.set(side * 0.43, midY, fz);
          barB.rotation.z = -0.24;
          wallGroup.add(barB);
        });
      }

      return { group: wallGroup, rollers: rollers };
    }

    var leftWallBuilt = buildRollerWall(-1);
    var rightWallBuilt = buildRollerWall(1);
    chimneyGroup.add(leftWallBuilt.group);
    chimneyGroup.add(rightWallBuilt.group);
    state.leftRollerWall = leftWallBuilt.group;
    state.rightRollerWall = rightWallBuilt.group;
    state.leftRollers = leftWallBuilt.rollers;
    state.rightRollers = rightWallBuilt.rollers;

    // ===== SINGLE MFRC522 RFID READER MOUNTED ON FRONT INNER WALL OF BOTTOM FLOOR (KAT 1) =====
    var coilTex = createRfidCoilTexture();
    var rfidCenterY = CHIMNEY_BASE_LOCAL_Y + CUBE_SIZE / 2; // 0.88 (exact center height of KAT 1 cube!)
    var rfidGroup = new THREE.Group();
    rfidGroup.position.set(0, rfidCenterY, -0.37);

    var rfidPcb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.028), pcbBlueMat);
    rfidGroup.add(rfidPcb);

    // Coil graphic on BOTH inner (+Z toward cube) and outer (-Z toward camera) faces
    var rfidCoilInner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.29, 0.22),
      new THREE.MeshBasicMaterial({ map: coilTex })
    );
    rfidCoilInner.position.set(0, 0, 0.016);
    rfidGroup.add(rfidCoilInner);

    var rfidCoilOuter = new THREE.Mesh(
      new THREE.PlaneGeometry(0.29, 0.22),
      new THREE.MeshBasicMaterial({ map: coilTex })
    );
    rfidCoilOuter.rotation.y = Math.PI;
    rfidCoilOuter.position.set(0, 0, -0.016);
    rfidGroup.add(rfidCoilOuter);

    state.frontRfidLedMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.9
    });
    var rfidLedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), state.frontRfidLedMat);
    rfidLedMesh.position.set(0.14, 0.10, -0.024);
    rfidGroup.add(rfidLedMesh);
    var rfidLedBack = rfidLedMesh.clone();
    rfidLedBack.position.z = 0.024;
    rfidGroup.add(rfidLedBack);

    chimneyGroup.add(rfidGroup);

    // Animated vertical RF scan ring pulsing INWARD from front-wall RFID reader toward KAT 1 cube
    state.chimneyScanRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    var scanRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 28), state.chimneyScanRingMat);
    scanRing.position.set(0, rfidCenterY, -0.34);
    scanRing.visible = false;
    chimneyGroup.add(scanRing);
    state.chimneyScanRing = scanRing;

    // Container for cubes riding inside the dual-DC-motor roller-pinch shaft
    var chimneyCubesGroup = new THREE.Group();
    chimneyGroup.add(chimneyCubesGroup);
    state.chimneyCubesGroup = chimneyCubesGroup;

    // Attach external elevator to the sliding front cantilever boom!
    boomSlide.add(chimneyGroup);
    state.chimneyGroup = chimneyGroup;

    state.robotGroup = robot;
    state.lowerModuleGroup = lowerModule;
    state.upperModuleGroup = upperModule;

    drawOled('DC MOTORLU ASANSOR', '0 / 5 KUP YUKLU', 'RTS: WASD | Kupe Tikla', '#38bdf8');
    scene.add(robot);
  }

  // ===== SECOND 3D ROBOT: 3-DOF ANALYTICAL IK ROBOTIC ARM UGV (SINGLE-CUBE PICK / READ / DELIVER) =====
  function solveArmIK(reachZ, reachY) {
    var rawD = Math.hypot(reachZ, reachY) || 0.001;
    var maxReach = ARM_L1 + ARM_L2 - 0.04;
    var minReach = 0.22;
    var d = clamp(rawD, minReach, maxReach);
    var dz = reachZ * (d / rawD);
    var dy = reachY * (d / rawD);
    var cosBeta = clamp((ARM_L1 * ARM_L1 + ARM_L2 * ARM_L2 - d * d) / (2 * ARM_L1 * ARM_L2), -1, 1);
    var elbowInterior = Math.acos(cosBeta);
    var elbowBend = Math.PI - elbowInterior;
    var cosAlpha = clamp((ARM_L1 * ARM_L1 + d * d - ARM_L2 * ARM_L2) / (2 * ARM_L1 * d), -1, 1);
    var alpha = Math.acos(cosAlpha);
    var gamma = Math.atan2(dz, dy);
    var shoulderAngle = gamma - alpha;
    return { shoulderAngle: shoulderAngle, elbowBend: elbowBend };
  }

  function applyArmIK() {
    var arm = state.arm;
    if (!arm.shoulderGroup || !arm.elbowGroup || !arm.wristGroup) return;
    var ik = solveArmIK(arm.reachZ, arm.reachY);
    arm.shoulderGroup.rotation.x = -ik.shoulderAngle;
    arm.elbowGroup.rotation.x = -ik.elbowBend;
    arm.wristGroup.rotation.x = ik.shoulderAngle + ik.elbowBend; // keeps wrist, jaws & cube 100% level!
    var jawX = lerp(0.305, 0.375, clamp(arm.jawOpen, 0, 1));
    if (arm.jawL) arm.jawL.position.x = -jawX;
    if (arm.jawR) arm.jawR.position.x = jawX;
  }

  function drawArmOled(title, line1, line2, accent) {
    var arm = state.arm;
    if (!arm.oledCtx || !arm.oledTex) return;
    var ctx = arm.oledCtx;
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, 640, 320);
    ctx.strokeStyle = accent || '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 624, 304);
    ctx.fillStyle = accent || '#f59e0b';
    ctx.font = 'bold 34px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(title || '').slice(0, 22), 320, 74);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.fillText(String(line1 || '').slice(0, 18), 320, 168);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px Consolas, monospace';
    ctx.fillText(String(line2 || '').slice(0, 30), 320, 250);
    arm.oledTex.needsUpdate = true;
  }

  function setArmStatus(text, badgeText, badgeClass) {
    if (typeof text === 'string') state.arm.liveText = text;
    if (typeof badgeText === 'string') state.arm.badgeText = badgeText;
    if (typeof badgeClass === 'string') state.arm.badgeClass = badgeClass;
  }

  function setArmBeacon(hex) {
    if (!state.arm.beaconMat) return;
    state.arm.beaconMat.color.setHex(hex);
    state.arm.beaconMat.emissive.setHex(hex);
  }

  function setArmRfidLed(hex) {
    if (!state.arm.rfidLedMat) return;
    state.arm.rfidLedMat.color.setHex(hex);
    state.arm.rfidLedMat.emissive.setHex(hex);
  }

  function buildArmRobot(scene) {
    var arm = state.arm;
    var rootGroup = new THREE.Group();
    rootGroup.position.set(ARM_START_POS.x, 0, ARM_START_POS.z);

    var bodyGroup = new THREE.Group();
    bodyGroup.rotation.order = 'YXZ';
    rootGroup.add(bodyGroup);

    var hullMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.56, roughness: 0.38 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.62, roughness: 0.42 });
    var amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.42, roughness: 0.34 });
    var alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
    var pcbBlueMat = new THREE.MeshStandardMaterial({ color: 0x0b4f8c, roughness: 0.4, metalness: 0.35 });

    // 4 standard rubber wheels sharing exact WHEEL_RADIUS = 0.42 (non-holonomic comparison UGV)
    arm.steerPivots = [];
    arm.wheelSpinGroups = [];
    var wheelCoords = [
      { x: -1.02, z: -0.86, front: true, side: -1 },
      { x: 1.02, z: -0.86, front: true, side: 1 },
      { x: -1.02, z: 0.86, front: false, side: -1 },
      { x: 1.02, z: 0.86, front: false, side: 1 }
    ];
    wheelCoords.forEach(function (wc) {
      var piv = new THREE.Group();
      piv.position.set(wc.x, WHEEL_RADIUS, wc.z);
      var spinG = new THREE.Group();
      var tireGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.32, 20);
      tireGeo.rotateZ(Math.PI / 2);
      var tire = new THREE.Mesh(tireGeo, new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, metalness: 0.08 }));
      tire.castShadow = true;
      spinG.add(tire);
      var rimGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.56, WHEEL_RADIUS * 0.56, 0.34, 10);
      rimGeo.rotateZ(Math.PI / 2);
      spinG.add(new THREE.Mesh(rimGeo, amberMat));
      var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, WHEEL_RADIUS * 1.05), darkMat);
      spinG.add(spoke);
      piv.add(spinG);
      bodyGroup.add(piv);
      if (wc.front) arm.steerPivots.push(piv);
      arm.wheelSpinGroups.push({ group: spinG, side: wc.side });
    });

    // Armored chassis deck & amber underglow
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 2.04), hullMat);
    chassis.position.set(0, 0.68, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    bodyGroup.add(chassis);

    var visor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.10, 0.07), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    visor.position.set(0, 0.74, -1.04);
    bodyGroup.add(visor);

    arm.underglowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    var ugRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.32, 32), arm.underglowMat);
    ugRing.rotation.x = -Math.PI / 2;
    ugRing.position.set(0, 0.08, 0);
    bodyGroup.add(ugRing);
    arm.underglowLight = new THREE.PointLight(0xf59e0b, 1.1, 6.5);
    arm.underglowLight.position.set(0, 0.36, 0);
    bodyGroup.add(arm.underglowLight);

    // Rear counterweight & raised OLED display
    var rearPack = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.44, 0.70), darkMat);
    rearPack.position.set(0, 1.12, 0.62);
    rearPack.castShadow = true;
    bodyGroup.add(rearPack);

    arm.oledCanvas = document.createElement('canvas');
    arm.oledCanvas.width = 640;
    arm.oledCanvas.height = 320;
    arm.oledCtx = arm.oledCanvas.getContext('2d');
    arm.oledTex = new THREE.CanvasTexture(arm.oledCanvas);
    arm.oledTex.anisotropy = state.maxAnisotropy;

    var oledMount = new THREE.Group();
    oledMount.position.set(0, 1.88, 0.56);
    var stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.12), amberMat);
    stalk.position.set(0, -0.44, 0);
    oledMount.add(stalk);
    var panelG = new THREE.Group();
    panelG.rotation.x = -0.32;
    panelG.add(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 0.09), darkMat));
    var oledMat = new THREE.MeshBasicMaterial({ map: arm.oledTex });
    var scrF = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 0.72), oledMat);
    scrF.position.z = 0.056;
    panelG.add(scrF);
    var scrB = scrF.clone();
    scrB.rotation.y = Math.PI;
    scrB.position.z = -0.056;
    panelG.add(scrB);
    oledMount.add(panelG);
    bodyGroup.add(oledMount);

    // Top status beacon
    arm.beaconMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.25 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), arm.beaconMat);
    beacon.position.set(0, 2.48, 0.56);
    bodyGroup.add(beacon);

    // Turret base + 3-DOF Analytical IK Mechanical Arm mounted at (0, ARM_SHOULDER_Y, ARM_SHOULDER_Z)
    var shoulderBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 16), amberMat);
    shoulderBase.position.set(0, 1.11, ARM_SHOULDER_Z);
    shoulderBase.castShadow = true;
    bodyGroup.add(shoulderBase);

    var shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(0, ARM_SHOULDER_Y, ARM_SHOULDER_Z);
    var shHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 14), darkMat);
    shHub.rotation.z = Math.PI / 2;
    shoulderGroup.add(shHub);
    [-0.14, 0.14].forEach(function (sx) {
      var upperStrut = new THREE.Mesh(new THREE.BoxGeometry(0.08, ARM_L1, 0.14), alumMat);
      upperStrut.position.set(sx, ARM_L1 / 2, 0);
      upperStrut.castShadow = true;
      shoulderGroup.add(upperStrut);
    });

    var elbowGroup = new THREE.Group();
    elbowGroup.position.set(0, ARM_L1, 0);
    var elHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 14), amberMat);
    elHub.rotation.z = Math.PI / 2;
    elbowGroup.add(elHub);
    var foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, ARM_L2, 0.13), amberMat);
    foreArm.position.set(0, ARM_L2 / 2, 0);
    foreArm.castShadow = true;
    elbowGroup.add(foreArm);

    // Level-keeping wrist + MFRC522 RFID reader + parallel gripper jaws + carryGroup
    var wristGroup = new THREE.Group();
    wristGroup.position.set(0, ARM_L2, 0);
    var palm = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.28), darkMat);
    palm.castShadow = true;
    wristGroup.add(palm);

    var coilTex = createRfidCoilTexture();
    var rfidPcb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.26), pcbBlueMat);
    rfidPcb.position.set(0, -0.055, 0);
    wristGroup.add(rfidPcb);
    var rfidCoil = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.20), new THREE.MeshBasicMaterial({ map: coilTex }));
    rfidCoil.rotation.x = Math.PI / 2;
    rfidCoil.position.set(0, -0.078, 0);
    wristGroup.add(rfidCoil);

    arm.rfidLedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.8 });
    var rfidLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), arm.rfidLedMat);
    rfidLed.position.set(0.13, -0.055, -0.14);
    wristGroup.add(rfidLed);

    var jawGeo = new THREE.BoxGeometry(0.06, 0.56, 0.26);
    var jawL = new THREE.Mesh(jawGeo, alumMat);
    jawL.position.set(-0.375, -0.32, 0);
    jawL.castShadow = true;
    wristGroup.add(jawL);
    var jawR = jawL.clone();
    jawR.position.x = 0.375;
    wristGroup.add(jawR);

    arm.scanRingMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0, side: THREE.DoubleSide });
    var scanRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 24), arm.scanRingMat);
    scanRing.rotation.x = Math.PI / 2;
    scanRing.position.set(0, -0.12, 0);
    scanRing.visible = false;
    wristGroup.add(scanRing);

    var carryGroup = new THREE.Group();
    carryGroup.position.set(0, -ARM_CARRY_DROP_Y, 0);
    wristGroup.add(carryGroup);

    elbowGroup.add(wristGroup);
    shoulderGroup.add(elbowGroup);
    bodyGroup.add(shoulderGroup);

    arm.group = rootGroup;
    arm.bodyGroup = bodyGroup;
    arm.shoulderGroup = shoulderGroup;
    arm.elbowGroup = elbowGroup;
    arm.wristGroup = wristGroup;
    arm.jawL = jawL;
    arm.jawR = jawR;
    arm.scanRing = scanRing;
    arm.carryGroup = carryGroup;

    applyArmIK();
    drawArmOled('KOLLU IKA HAZIR', 'TEKLI KUP TASIMA', 'Kollu sekmesine gecin', '#f59e0b');
    scene.add(rootGroup);
  }

  function setCameraPreset(mode) {
    state.camMode = mode;
    if (mode === 'both' || mode === 'rts' || mode === 'overview') {
      state.followEnabled = false;
      if (state.arenaMode === 'versus') {
        state.camTargetGoal.set(0, 0.8, 0.0);
        state.thetaGoal = 0.06;
        state.phiGoal = 0.82;
        state.radiusGoal = 64.0;
      } else {
        state.camTargetGoal.set(ARM_OFFSET_X / 2, 0.8, 0.0);
        state.thetaGoal = 0.08;
        state.phiGoal = 0.84;
        state.radiusGoal = 82.0;
      }
    } else if (mode === 'robot') {
      state.followEnabled = false;
      var rx = state.activeRobot === 'arm' ? state.arm.x : state.robotX;
      var rz = state.activeRobot === 'arm' ? state.arm.z : state.robotZ;
      var rh = state.activeRobot === 'arm' ? state.arm.heading : state.upperHeading;
      state.camTargetGoal.set(rx, 2.35, rz);
      state.thetaGoal = rh + 0.72;
      state.phiGoal = 1.02;
      state.radiusGoal = 8.4;
    } else if (mode === 'oled') {
      state.followEnabled = false;
      var bx = state.activeRobot === 'arm' ? state.arm.x : state.robotX;
      var bz = state.activeRobot === 'arm' ? state.arm.z : state.robotZ;
      var bh = state.activeRobot === 'arm' ? state.arm.heading : state.upperHeading;
      var ox = bx + Math.sin(bh) * OLED_LOCAL_Z;
      var oz = bz + Math.cos(bh) * OLED_LOCAL_Z;
      state.camTargetGoal.set(ox, state.activeRobot === 'arm' ? 1.88 : 2.08, oz);
      state.thetaGoal = bh + 0.02;
      state.phiGoal = 1.08;
      state.radiusGoal = 3.1;
    }
    updateCameraButtons();
  }

  function updateCameraButtons() {
    var map = {
      both: 'btn-cam-both',
      rts: 'btn-cam-rts',
      overview: 'btn-cam-overview',
      robot: 'btn-cam-robot',
      oled: 'btn-cam-oled'
    };
    Object.keys(map).forEach(function (key) {
      var btn = el(map[key]);
      if (btn) btn.classList.toggle('active', !state.followEnabled && state.camMode === key);
    });
    var fBtn = el('btn-cam-follow');
    if (fBtn) fBtn.classList.toggle('active', state.followEnabled);
  }

  function clearTempCubes() {
    state.tempCubes.forEach(function (c) {
      if (c.group.parent) c.group.parent.remove(c.group);
    });
    state.tempCubes = [];
  }

  function deduplicatePath(raw) {
    if (!raw || raw.length < 2) return raw ? raw.slice() : [];
    var out = [raw[0]];
    for (var i = 1; i < raw.length; i++) {
      var prev = out[out.length - 1];
      if (Math.hypot(raw[i].x - prev.x, raw[i].z - prev.z) > 0.12) {
        out.push(raw[i]);
      }
    }
    return out;
  }

  // Strict BFS orthogonal road-graph router (ZERO off-road shortcuts!)
  function projectPointOntoRoadEdge(px, pz) {
    var bestEdge = ROAD_EDGES[0];
    var bestDist = Infinity;
    var bestX = ROAD_NODES[bestEdge[0]].x;
    var bestZ = ROAD_NODES[bestEdge[0]].z;

    for (var i = 0; i < ROAD_EDGES.length; i++) {
      var a = ROAD_NODES[ROAD_EDGES[i][0]];
      var b = ROAD_NODES[ROAD_EDGES[i][1]];
      var cx, cz;
      if (Math.abs(a.x - b.x) < 0.01) {
        cx = a.x;
        cz = clamp(pz, Math.min(a.z, b.z), Math.max(a.z, b.z));
      } else {
        cz = a.z;
        cx = clamp(px, Math.min(a.x, b.x), Math.max(a.x, b.x));
      }
      var d = Math.hypot(px - cx, pz - cz);
      if (d < bestDist) {
        bestDist = d;
        bestEdge = ROAD_EDGES[i];
        bestX = cx;
        bestZ = cz;
      }
    }
    return { edge: bestEdge, projX: bestX, projZ: bestZ, dist: bestDist };
  }

  function bfsRoadNodes(startId, goalId) {
    if (startId === goalId) return [startId];
    var queue = [[startId]];
    var visited = {};
    visited[startId] = true;
    while (queue.length > 0) {
      var path = queue.shift();
      var curr = path[path.length - 1];
      var nbrs = ROAD_ADJ[curr] || [];
      for (var i = 0; i < nbrs.length; i++) {
        var n = nbrs[i];
        if (visited[n]) continue;
        if (n === goalId) return path.concat([n]);
        visited[n] = true;
        queue.push(path.concat([n]));
      }
    }
    return [goalId];
  }

  function manhattanPathLength(pts) {
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].z - pts[i - 1].z);
    }
    return total;
  }

  function simplifyCollinearPath(pts) {
    if (!pts || pts.length < 2) return pts ? pts.slice() : [];
    var dedup = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
      var prev = dedup[dedup.length - 1];
      if (Math.hypot(pts[i].x - prev.x, pts[i].z - prev.z) > 0.06) {
        dedup.push(pts[i]);
      }
    }
    if (dedup.length < 3) return dedup;
    var out = [dedup[0]];
    for (var j = 1; j < dedup.length - 1; j++) {
      var A = out[out.length - 1];
      var B = dedup[j];
      var C = dedup[j + 1];
      var sameX = Math.abs(A.x - B.x) < 0.05 && Math.abs(B.x - C.x) < 0.05;
      var sameZ = Math.abs(A.z - B.z) < 0.05 && Math.abs(B.z - C.z) < 0.05;
      if (!sameX && !sameZ) {
        out.push(B);
      }
    }
    out.push(dedup[dedup.length - 1]);
    return out;
  }

  function buildRoadPathFromPoint(curX, curZ, targetNodeId, offsetX) {
    var ox = offsetX || 0;
    if (!ROAD_NODES[targetNodeId]) {
      return [{ x: curX, z: curZ }];
    }
    var lx = curX - ox;
    var proj = projectPointOntoRoadEdge(lx, curZ);
    var uId = proj.edge[0];
    var vId = proj.edge[1];

    function buildCandidate(firstNodeId) {
      var nodeIds = bfsRoadNodes(firstNodeId, targetNodeId);
      var pts = [];
      if (proj.dist > 0.04) {
        pts.push({ x: proj.projX, z: proj.projZ });
      } else {
        pts.push({ x: lx, z: curZ });
      }
      for (var k = 0; k < nodeIds.length; k++) {
        pts.push({ x: ROAD_NODES[nodeIds[k]].x, z: ROAD_NODES[nodeIds[k]].z });
      }
      return simplifyCollinearPath(pts);
    }

    var candU = buildCandidate(uId);
    var candV = buildCandidate(vId);
    var best = manhattanPathLength(candU) <= manhattanPathLength(candV) ? candU : candV;

    if (proj.dist > 0.04 && best.length > 0 && Math.hypot(best[0].x - lx, best[0].z - curZ) > 0.04) {
      best.unshift({ x: lx, z: curZ });
    }
    return best.map(function (p) { return { x: p.x + ox, z: p.z }; });
  }

  function buildStrictRoadPath(targetNodeId) {
    return buildRoadPathFromPoint(state.robotX, state.robotZ, targetNodeId, 0);
  }

  function getArmOffsetX() {
    return state.arenaMode === 'versus' ? 0 : ARM_OFFSET_X;
  }

  function getArmStartPos() {
    return state.arenaMode === 'versus' ? ARM_VERSUS_START : ARM_START_POS;
  }

  function getArmLane() {
    return state.arenaMode === 'versus' ? 'B' : 'A';
  }

  function getArmCubeStopX() {
    return state.arenaMode === 'versus' ? ARM_CUBE_STOP_X_B : ARM_CUBE_STOP_X_A;
  }

  function getArmCubeDockX() {
    return state.arenaMode === 'versus' ? (-CUBE_DOCK_X) : (ARM_OFFSET_X + CUBE_DOCK_X);
  }

  function getArmCubeHeading() {
    return state.arenaMode === 'versus' ? (Math.PI / 2) : (-Math.PI / 2);
  }

  function getArmStations() {
    return state.arenaMode === 'versus' ? state.stations : state.arm.p2Stations;
  }

  // Hybrid Arena Router:
  // - Inside C Bölgesi (z <= C_ZONE_Z): FREE DIRECT SHORTEST EUCLIDEAN PATH!
  // - Outside C Bölgesi (corridors A/B, Zipline, Kasis, T-Bridge): STRICT ORTHOGONAL LANE!
  function buildSmartArenaPath(curX, curZ, target, opts) {
    opts = opts || {};
    var ox = opts.offsetX || 0;
    var laneX = opts.lane === 'B' ? LANE_B_X : LANE_A_X;
    var lx = curX - ox;
    var tx = target.x - ox;
    var tz = target.z;
    var startInC = curZ <= C_ZONE_Z;
    var goalInC = tz <= C_ZONE_Z;

    var pts = [{ x: lx, z: curZ }];
    if (startInC && goalInC) {
      // Pure direct straight line inside open C Bölgesi!
      pts.push({ x: tx, z: tz });
    } else if (!startInC && goalInC) {
      // Orthogonal corridor -> Zipline -> Kasis Ramp -> T-Bridge -> C neck, then DIRECT straight line!
      if (curZ > CUBE_SLOTS_Z[CUBE_SLOTS_Z.length - 1] - 0.1 && Math.abs(lx - laneX) > 0.25) {
        pts.push({ x: laneX, z: curZ });
      }
      if (curZ > BRIDGE_Z + 0.15) {
        pts.push({ x: laneX, z: BRIDGE_Z });
      }
      if (Math.abs((pts[pts.length - 1].x) - 0) > 0.15) {
        pts.push({ x: 0, z: BRIDGE_Z });
      }
      pts.push({ x: 0, z: C_ENTRY_Z });
      pts.push({ x: tx, z: tz });
    } else if (startInC && !goalInC) {
      // Direct straight line inside C Bölgesi to central neck, then orthogonal T-Bridge -> Kasis -> Corridor!
      pts.push({ x: 0, z: C_ENTRY_Z });
      pts.push({ x: 0, z: BRIDGE_Z });
      pts.push({ x: laneX, z: BRIDGE_Z });
      if (Math.abs(tx - laneX) > 0.25) {
        pts.push({ x: laneX, z: tz });
      }
      pts.push({ x: tx, z: tz });
    } else {
      // Both outside C Bölgesi: stay cleanly on Corridor A/B and pickup lane
      if (Math.abs(lx - tx) < 0.25) {
        pts.push({ x: tx, z: tz });
      } else {
        var entryZ = curZ;
        if (Math.abs(lx - laneX) > 0.25) {
          pts.push({ x: laneX, z: curZ });
          entryZ = curZ;
        }
        if (Math.abs(entryZ - tz) > 0.25) {
          pts.push({ x: laneX, z: tz });
        }
        pts.push({ x: tx, z: tz });
      }
    }
    return simplifyCollinearPath(pts).map(function (p) { return { x: p.x + ox, z: p.z }; });
  }

  function buildRoadPathToCube(slotIndex) {
    var idx = clamp(slotIndex || 0, 0, CUBE_SLOTS_Z.length - 1);
    return buildSmartArenaPath(state.robotX, state.robotZ, { x: ELEV_CUBE_STOP_X, z: CUBE_SLOTS_Z[idx] }, { offsetX: 0, lane: 'A' });
  }

  function buildRoadPathToCubeWait(slotIndex) {
    var idx = clamp(slotIndex || 0, 0, CUBE_SLOTS_Z.length - 1);
    return buildSmartArenaPath(state.robotX, state.robotZ, { x: ELEV_CUBE_STOP_X, z: CUBE_SLOTS_Z[idx] }, { offsetX: 0, lane: 'A' });
  }

  function buildRoadPathToBay(bayIndex) {
    var idx = clamp(bayIndex || 0, 0, CITY_STATIONS_DEF.length - 1);
    var def = CITY_STATIONS_DEF[idx];
    return buildSmartArenaPath(state.robotX, state.robotZ, { x: def.stopX, z: def.stopZ }, { offsetX: 0, lane: 'A' });
  }

  function buildRoadPathToStart() {
    return buildSmartArenaPath(state.robotX, state.robotZ, { x: START_POS.x, z: START_POS.z }, { offsetX: 0, lane: 'A' });
  }

  function armBuildPathToCube(slotIndex) {
    var idx = clamp(slotIndex || 0, 0, CUBE_SLOTS_Z.length - 1);
    var ox = getArmOffsetX();
    return buildSmartArenaPath(state.arm.x, state.arm.z, { x: ox + getArmCubeStopX(), z: CUBE_SLOTS_Z[idx] }, { offsetX: ox, lane: getArmLane() });
  }

  function armBuildPathToBay(bayIndex) {
    var idx = clamp(bayIndex || 0, 0, CITY_STATIONS_DEF.length - 1);
    var ox = getArmOffsetX();
    var def = CITY_STATIONS_DEF[idx];
    return buildSmartArenaPath(state.arm.x, state.arm.z, { x: ox + def.stopX, z: def.armStopZ }, { offsetX: ox, lane: getArmLane() });
  }

  function armBuildPathToStart() {
    var ox = getArmOffsetX();
    var sp = getArmStartPos();
    return buildSmartArenaPath(state.arm.x, state.arm.z, { x: sp.x, z: sp.z }, { offsetX: ox, lane: getArmLane() });
  }

  function findNextWaitCubeSlot() {
    var waiting = state.dockCubes.find(function (c) {
      return c.status === 'waiting' && c.isScenarioCity;
    });
    if (waiting) return waiting.slotIndex;
    var anyWait = state.dockCubes.find(function (c) { return c.status === 'waiting'; });
    if (anyWait) return anyWait.slotIndex;
    return 3;
  }

  function getVersusClaimedCounts() {
    var elev = 0, armC = 0;
    for (var i = 0; i < state.stations.length; i++) {
      if (state.stations[i].claimedBy === 'elevator') elev++;
      else if (state.stations[i].claimedBy === 'arm') armC++;
    }
    return { elev: elev, arm: armC, total: elev + armC };
  }

  function hasUnclaimedCityInStack() {
    for (var i = 0; i < state.chimneyStack.length; i++) {
      var it = state.chimneyStack[i];
      if (!it || !it.decodeResult || !it.decodeResult.ok) continue;
      var city = String(it.decodeResult.city).toLowerCase();
      var st = state.stations.find(function (s) { return s.city && s.city.toLowerCase() === city; });
      if (st && !st.claimedBy) return true;
    }
    return false;
  }

  function allScenarioCitiesDone() {
    if (state.scenarioCityTarget <= 0) return false;
    if (state.arenaMode === 'versus') {
      return getVersusClaimedCounts().total >= state.scenarioCityTarget;
    }
    return state.scenarioCityDelivered >= state.scenarioCityTarget;
  }

  function lockLeftoverCubes() {
    state.queue = [];
    state.dockCubes.forEach(function (c) {
      if (c.status === 'waiting' || c.status === 'queued') {
        c.status = 'locked';
      }
    });
  }

  function syncDeckCities(cards) {
    state.lastDeckCards = (cards || []).slice();
    state.arm.stations = getArmStations();
    var isVersus = state.arenaMode === 'versus';
    if (state.platform2Group) state.platform2Group.visible = !isVersus;
    if (state.platform2EmbeddedQrMeshes) {
      state.platform2EmbeddedQrMeshes.forEach(function (m) { m.visible = !isVersus; });
    }
    state.dockCubes.forEach(function (c) {
      if (c.group.parent) c.group.parent.remove(c.group);
    });
    state.dockCubes = [];
    clearTempCubes();
    clearQrRouteRibbon();
    clearChipMatchBeam();
    state.roadXray = false;
    // Reset external boom & dual-DC-motor roller-pinch elevator
    if (state.chimneyCubesGroup) {
      while (state.chimneyCubesGroup.children.length > 0) {
        state.chimneyCubesGroup.remove(state.chimneyCubesGroup.children[0]);
      }
    }
    state.chimneyStack = [];
    state.deliveringBatch = false;
    state.boomExtend = 0;
    state.chimneyDrop = 0;
    state.pinchFrac = 1;
    state.rollerAngle = 0;
    state.rollerDir = 0;
    state.rollerShiftOffset = 0;
    state.activeSlotIndex = -1;
    state.chimneyActiveCube = null;
    state.chimneyPhaseProgress = 0;
    state.dischargedCubePlaced = false;
    if (state.chimneyScanRing) state.chimneyScanRing.visible = false;
    if (state.boomSlideGroup) state.boomSlideGroup.position.z = CHIMNEY_BOOM_RETRACT_Z;
    if (state.chimneyGroup) state.chimneyGroup.position.y = CHIMNEY_LIFTED_Y;
    resetReaderStatuses();
    setChimneyStatus('Çift DC motorlu sıkıştırmalı asansör hazır. Bir küpe tıklayın: asansör kutunun üstüne inip iki yan makarayla sıkıştırarak yukarı iter.', 'HAZIR', 'idle');
    resetArmRobot();
    stopSimultaneousRace(true);

    state.hoveredCube = null;
    state.activeCube = null;
    state.activeMission = null;
    state.queue = [];
    state.phase = 'IDLE';
    state.currentTargetBay = -1;

    // Reset robot to Start position and drop it onto its 4 suspension springs under g = 9.8 m/s²
    state.robotX = START_POS.x;
    state.robotZ = START_POS.z;
    state.robotY = 1.10;
    state.robotVy = 0;
    state.robotGrounded = false;
    state.robotFallPitch = 0;
    state.robotFallRoll = 0;
    state.suspOffset = 0;
    state.suspVel = 0;
    state.chassisPitch = 0;
    state.chassisRoll = 0;
    state.prevRobotSpeed = 0;
    state.robotAccel = 0;
    state.robotYawRate = 0;
    state.lastCableBoost = -1;
    state.versusDeadlockTimer = 0;
    state.imuPitchHistory = [];
    state.imu.pitchDeg = 0;
    state.imu.rollDeg = 0;
    state.imu.cogHeight = 0.58;
    state.imu.tipRiskPct = 0;
    state.imu.active = false;
    state.imu.onRamp = false;
    state.imu.frontTorquePct = 50;
    state.imu.rearTorquePct = 50;
    state.imu.rampMode = 'flat';
    state.imu.speedFactor = 1.0;
    state.imu.elevatorClearanceBoost = 0;
    state.imu.statusText = 'DÜZ ZEMİN · STABİL';
    state.colorSensorDetectedCount = 0;
    state.colorSensorMatchedStation = -1;
    state.manualVel = 0;
    state.autoSpeed = 0;
    state.manualSteer = 0;
    state.manualBoomTarget = 0;
    state.manualDropToGround = false;
    state.manualDropPos = null;
    state.physCubes = [];
    state.upperHeading = 0;
    state.lowerHeading = 0;
    state.robotHeading = 0;
    state.robotSpeed = 0;
    state.steerAngle = 0;
    state.robotLocation = 'start';
    state.lastCityLabel = null;
    state.pivotState = 'none';
    state.pivotPauseTimer = 0;
    state.lowerTurnDir = 0;
    if (state.lowerModuleGroup) state.lowerModuleGroup.rotation.set(0, 0, 0);
    if (state.upperModuleGroup) {
      state.upperModuleGroup.position.y = 0;
      state.upperModuleGroup.rotation.set(0, 0, 0);
    }

    state.stations.forEach(function (st) {
      st.city = null;
      st.plateFormatted = null;
      st.deliveredCount = 0;
      st.claimedBy = null;
      st.flashTimer = 0;
      st.chipMatched = false;
      st.matchBannerTimer = 0;
      if (st.matchBanner) st.matchBanner.visible = false;
      if (st.chipLedMat) {
        st.chipLedMat.color.setHex(0x38bdf8);
        st.chipLedMat.emissive.setHex(0x38bdf8);
      }
      while (st.stackGroup.children.length > 0) {
        st.stackGroup.remove(st.stackGroup.children[0]);
      }
      drawStationSign(st);
    });
    state.nextFallbackBay = 0;
    setMoodLighting('neutral');
    setBeaconColor(0x38bdf8);
    setRfidLedColor(0x38bdf8);
    setMissionBadge('HAZIR · BEKLEMEDE', 'idle');

    if (!cards || cards.length === 0) {
      state.scenarioCityTarget = 0;
      state.scenarioCityDelivered = 0;
      updateDeliveredHud();
      drawOled('Sanal RFID · HAZIR', 'KUP BEKLIYOR', 'Yeni senaryo baslat', '#38bdf8');
      resetTimeHistory();
      return;
    }

    var bayIndices = shuffleCopy([0, 1, 2, 3, 4]);
    var validCards = cards.filter(function (c) { return !c.invalid && !c.isEmpty && c.sourceCity; });
    state.scenarioCityTarget = Math.min(5, validCards.length);
    state.scenarioCityDelivered = 0;
    updateDeliveredHud();

    validCards.slice(0, 5).forEach(function (card, i) {
      var st = state.stations[bayIndices[i]];
      if (st) {
        st.city = card.sourceCity;
        st.plateFormatted = card.sourcePlate ? String(card.sourcePlate).padStart(2, '0') : null;
        drawStationSign(st);
      }
      var armSt = state.arm.p2Stations ? state.arm.p2Stations[bayIndices[i]] : null;
      if (armSt) {
        armSt.city = card.sourceCity;
        armSt.plateFormatted = card.sourcePlate ? String(card.sourcePlate).padStart(2, '0') : null;
        armSt.claimedBy = null;
        drawStationSign(armSt);
      }
    });

    state.arm.scenarioCityTarget = Math.min(5, validCards.length);
    state.arm.scenarioCityDelivered = 0;

    cards.slice(0, CUBE_SLOTS_Z.length).forEach(function (card, i) {
      // Platform 1 (Elevator UGV) cube inside Dağıtım Merkezi A
      var cube = createRfidCube(card, i, CUBE_DOCK_X, CUBE_SLOTS_Z[i], false, state.dockGroup, 'elevator');
      cube.group.position.y = 1.65 + i * 0.26;
      cube.vy = 0;
      cube.grounded = false;
      cube.floorY = CUBE_DOCK_TOP_Y;
      state.dockCubes.push(cube);

      // Platform 2 or Dağıtım Merkezi B (1v1 Kapışma!) identical twin cube
      var armCubeX = getArmCubeDockX();
      var armCube = createRfidCube(card, i, armCubeX, CUBE_SLOTS_Z[i], false, state.arm.dockGroup, 'arm');
      armCube.group.position.y = 1.65 + i * 0.26;
      armCube.vy = 0;
      armCube.grounded = false;
      armCube.floorY = CUBE_DOCK_TOP_Y;
      state.arm.dockCubes.push(armCube);
    });

    drawOled('SENARYO HAZIR!', cards.length + ' GIZLI KUP', 'Dis Baca: 0/5 · Tikla', '#38bdf8');
    setChimneyStatus('Senaryo hazır (' + cards.length + ' küp). Bir küpe tıklayın: dış kol uzanıp altı açık bacayı kutunun üstüne indirsin.', 'HAZIR · 0/5', 'idle');
    updateRaceDom(true);
    updateTelemetry(true);
    resetTimeHistory();
  }

  function ensureStationForCity(city, plateFormatted) {
    var existing = state.stations.find(function (st) {
      return st.city && st.city.toLowerCase() === String(city).toLowerCase();
    });
    if (existing) return existing.index;

    var empty = state.stations.find(function (st) { return !st.city; });
    var target = empty || state.stations[state.nextFallbackBay % state.stations.length];
    if (!empty) {
      state.nextFallbackBay = (state.nextFallbackBay + 1) % state.stations.length;
    }
    target.city = city;
    target.plateFormatted = plateFormatted || null;
    drawStationSign(target);
    return target.index;
  }

  // ===== ISOLATED PLATFORM 2 (ARM UGV) HELPERS =====
  function armAllScenarioCitiesDone() {
    if (state.arenaMode === 'versus') {
      return state.scenarioCityTarget > 0 && getVersusClaimedCounts().total >= state.scenarioCityTarget;
    }
    return state.arm.scenarioCityTarget > 0 && state.arm.scenarioCityDelivered >= state.arm.scenarioCityTarget;
  }

  function armLockLeftoverCubes() {
    state.arm.dockCubes.forEach(function (c) {
      if (c.status === 'waiting' || c.status === 'queued') c.status = 'locked';
    });
  }

  function armEnsureStationForCity(city, plateFormatted) {
    var arm = state.arm;
    var existing = arm.stations.find(function (st) {
      return st.city && st.city.toLowerCase() === String(city).toLowerCase();
    });
    if (existing) return existing.index;
    var empty = arm.stations.find(function (st) { return !st.city; });
    var target = empty || arm.stations[arm.nextFallbackBay % arm.stations.length];
    if (!empty) arm.nextFallbackBay = (arm.nextFallbackBay + 1) % arm.stations.length;
    target.city = city;
    target.plateFormatted = plateFormatted || null;
    drawStationSign(target);
    return target.index;
  }

  function armFindNextWaitCubeSlot() {
    var waiting = state.arm.dockCubes.find(function (c) { return c.status === 'waiting' && c.isScenarioCity; });
    if (waiting) return waiting.slotIndex;
    var anyWait = state.arm.dockCubes.find(function (c) { return c.status === 'waiting'; });
    return anyWait ? anyWait.slotIndex : 3;
  }

  function armSetMoodLighting(mode) {
    var arm = state.arm;
    arm.platformLightMode = mode || 'neutral';
    var hex = 0xf59e0b;
    if (mode === 'green') hex = 0x22c55e;
    else if (mode === 'red') hex = 0xef4444;
    if (arm.underglowMat) arm.underglowMat.color.setHex(hex);
    if (arm.underglowLight) arm.underglowLight.color.setHex(hex);
  }

  function armClearQrRouteRibbon() {
    var arm = state.arm;
    if (arm.qrRibbonMesh && state.scene) {
      state.scene.remove(arm.qrRibbonMesh);
      if (arm.qrRibbonMesh.geometry) arm.qrRibbonMesh.geometry.dispose();
      if (arm.qrRibbonMesh.material) arm.qrRibbonMesh.material.dispose();
      arm.qrRibbonMesh = null;
    }
    if (arm.qrRibbonTex) {
      arm.qrRibbonTex.dispose();
      arm.qrRibbonTex = null;
    }
  }

  function armBuildQrRouteRibbon(smoothPts, seedHex) {
    armClearQrRouteRibbon();
    if (!smoothPts || smoothPts.length < 2 || !state.scene) return;
    var geo = buildRibbonGeometry(smoothPts, 0.72, 0.044);
    if (!geo) return;
    var tex = createQrRibbonTexture(seedHex, 'green');
    var mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    state.scene.add(mesh);
    state.arm.qrRibbonMesh = mesh;
    state.arm.qrRibbonTex = tex;
  }

  function armClearChipMatchBeam() {
    var arm = state.arm;
    if (!arm.matchBeamGroup) return;
    if (arm.matchBeamCore) {
      arm.matchBeamGroup.remove(arm.matchBeamCore);
      arm.matchBeamCore.geometry.dispose();
      arm.matchBeamCore.material.dispose();
      arm.matchBeamCore = null;
    }
    if (arm.matchBeamGlow) {
      arm.matchBeamGroup.remove(arm.matchBeamGlow);
      arm.matchBeamGlow.geometry.dispose();
      arm.matchBeamGlow.material.dispose();
      arm.matchBeamGlow = null;
    }
    arm.matchBeamGroup.visible = false;
    arm.matchBeamCurve = null;
    arm.matchBeamTimer = 0;
  }

  function armShowChipMatchBeam(bayIndex) {
    var arm = state.arm;
    var st = arm.stations[bayIndex];
    if (!st || !arm.matchBeamGroup) return;
    armClearChipMatchBeam();
    var start = new THREE.Vector3(arm.x, 1.55, arm.z);
    var end = new THREE.Vector3(st.x, 0.25, st.padZ);
    var dist = start.distanceTo(end);
    var mid = new THREE.Vector3((start.x + end.x) / 2, Math.max(4.6, dist * 0.28), (start.z + end.z) / 2);
    var curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    arm.matchBeamCurve = curve;
    var coreMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, 0.14, 12, false),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.95 })
    );
    var glowMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, 0.34, 10, false),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    arm.matchBeamGroup.add(coreMesh);
    arm.matchBeamGroup.add(glowMesh);
    arm.matchBeamCore = coreMesh;
    arm.matchBeamGlow = glowMesh;
    arm.matchBeamGroup.visible = true;
    arm.matchBeamTimer = 1.15;
  }

  function resetArmRobot() {
    var arm = state.arm;
    if (arm.carryGroup) {
      while (arm.carryGroup.children.length > 0) {
        arm.carryGroup.remove(arm.carryGroup.children[0]);
      }
    }
    arm.dockCubes.forEach(function (c) {
      if (c.group.parent) c.group.parent.remove(c.group);
    });
    arm.dockCubes = [];
    arm.tempCubes.forEach(function (c) {
      if (c.group.parent) c.group.parent.remove(c.group);
    });
    arm.tempCubes = [];
    arm.physCubes = [];
    arm.stations = getArmStations();
    if (arm.p2Stations) {
      arm.p2Stations.forEach(function (st) {
        st.city = null;
        st.plateFormatted = null;
        st.deliveredCount = 0;
        st.claimedBy = null;
        st.flashTimer = 0;
        st.chipMatched = false;
        st.matchBannerTimer = 0;
        if (st.matchBanner) st.matchBanner.visible = false;
        while (st.stackGroup.children.length > 0) st.stackGroup.remove(st.stackGroup.children[0]);
        drawStationSign(st);
      });
    }
    arm.nextFallbackBay = 0;
    arm.scenarioCityTarget = 0;
    arm.scenarioCityDelivered = 0;
    armClearQrRouteRibbon();
    armClearChipMatchBeam();
    arm.roadXray = false;
    armSetMoodLighting('neutral');
    var spArm = getArmStartPos();
    arm.x = spArm.x;
    arm.z = spArm.z;
    arm.y = 1.15;
    arm.vy = 0;
    arm.grounded = false;
    arm.heading = 0;
    arm.speed = 0;
    arm.forwardSpeed = 0;
    arm.strafeSpeed = 0;
    arm.wasOnRamp = false;
    arm.prevSpeed = 0;
    arm.accel = 0;
    arm.yawRate = 0;
    arm.steerAngle = 0;
    arm.suspOffset = 0;
    arm.suspVel = 0;
    arm.chassisPitch = 0;
    arm.chassisRoll = 0;
    arm.fallPitch = 0;
    arm.fallRoll = 0;
    arm.manualVel = 0;
    arm.autoSpeed = 0;
    arm.manualSteer = 0;
    arm.manualArmTarget = 0;
    arm.location = 'start';
    arm.reachZ = ARM_POSES.rest.z;
    arm.reachY = ARM_POSES.rest.y;
    arm.jawOpen = 1;
    arm.queue = [];
    arm.phase = 'IDLE';
    arm.phaseTimer = 0;
    arm.phaseProgress = 0;
    arm.waypoints = [];
    arm.waypointIndex = 0;
    arm.activeMission = null;
    arm.activeCube = null;
    arm.heldItem = null;
    arm.targetBay = -1;
    arm.manualDropToGround = false;
    arm.manualDropPos = null;
    arm.cubeReleased = false;
    arm.lastDelivered = null;
    if (arm.scanRing) arm.scanRing.visible = false;
    setArmBeacon(0xf59e0b);
    setArmRfidLed(0x38bdf8);
    setArmStatus('Robotik kollu İKA hazır. Seçtiğiniz küpü tek tek alır, bilekteki RFID ile okur ve eşleşen şehre bırakır.', 'KOLLU · HAZIR', 'idle');
    drawArmOled('KOLLU IKA HAZIR', 'TEKLI KUP TASIMA', 'Küp secin: Al -> Oku -> Birak', '#f59e0b');
    applyArmIK();
  }

  function enqueueArmScan(payload) {
    var arm = state.arm;
    if (armAllScenarioCitiesDone() && payload.cardRef && payload.cardRef.isEmpty) {
      if (typeof payload.onMissionComplete === 'function') payload.onMissionComplete(false, -1, true);
      return;
    }
    if (arm.heldItem && state.controlMode === 'manual' && !state.race.active) {
      drawArmOled('KISKAÇ DOLU (1/1)', 'ONCE KUPU BIRAKIN', 'Istasyona sur -> B: Birak', '#f59e0b');
      return;
    }
    var targetCube = null;
    if (payload.cardRef && payload.cardRef.id) {
      targetCube = arm.dockCubes.find(function (c) {
        return c.cardId === payload.cardRef.id && c.status === 'waiting';
      }) || null;
    }
    if (targetCube) targetCube.status = 'queued';
    arm.queue.push(Object.assign({}, payload, { cube: targetCube }));
    updateTelemetry(true);
    if (arm.phase === 'IDLE' || arm.phase === 'ARM_GOING_TO_CUBE_WAIT') {
      startNextArmMission();
    }
  }

  function startNextArmMission() {
    var arm = state.arm;
    // Immediately return home once all city squares are filled — never inspect leftover cubes!
    if (armAllScenarioCitiesDone()) {
      arm.queue = [];
      armLockLeftoverCubes();
      arm.activeMission = null;
      arm.activeCube = null;
      armClearQrRouteRibbon();
      arm.roadXray = false;
      var doneArmLbl = state.arenaMode === 'versus'
        ? (getVersusClaimedCounts().arm + '/' + state.scenarioCityTarget)
        : (arm.scenarioCityDelivered + '/' + arm.scenarioCityTarget);
      if (arm.location !== 'start') {
        arm.waypoints = armBuildPathToStart();
        arm.waypointIndex = 0;
        arm.phase = 'ARM_RETURNING_HOME';
        arm.phaseTimer = 0;
        arm.location = 'transit';
        setArmBeacon(0x22c55e);
        if (state.activeRobot === 'arm') setMissionBadge('KOLLU · BAŞLANGICA DÖNÜŞ', 'ok');
        setArmStatus('Tüm şehirler doldu! Kalan küpler kontrol edilmeden doğrudan başlangıç konumuna dönülüyor.', 'BAŞLANGICA DÖNÜŞ', 'ok');
        drawArmOled('SEHIRLER DOLDU!', 'KALAN KUP ATLANDI', 'Baslangica donuluyor', '#22c55e');
      } else {
        arm.phase = 'IDLE';
        setArmBeacon(0x22c55e);
        if (state.activeRobot === 'arm') setMissionBadge('GÖREV TAMAMLANDI (' + doneArmLbl + ')', 'ok');
        setArmStatus('Tüm şehirler tamamlandı! Başlangıç konumunda bekleniyor.', 'TAMAMLANDI', 'ok');
        drawArmOled('GOREV TAMAMLANDI!', doneArmLbl + ' SEHIR', 'Baslangicta hazir', '#22c55e');
      }
      updateTelemetry(true);
      return;
    }

    if (arm.queue.length === 0) {
      arm.activeMission = null;
      arm.activeCube = null;
      armClearQrRouteRibbon();
      if (armAllScenarioCitiesDone()) {
        armLockLeftoverCubes();
        arm.roadXray = false;
        var dLbl = arm.scenarioCityDelivered + '/' + arm.scenarioCityTarget;
        if (arm.location !== 'start') {
          arm.waypoints = armBuildPathToStart();
          arm.waypointIndex = 0;
          arm.phase = 'ARM_RETURNING_HOME';
          arm.phaseTimer = 0;
          arm.location = 'transit';
          setArmBeacon(0x22c55e);
          if (state.activeRobot === 'arm') setMissionBadge('KOLLU · BAŞLANGICA DÖNÜŞ', 'ok');
          setArmStatus(state.arenaMode === 'versus' ? 'Kapışma bitti! Robotik kollu İKA B başlangıcına dönüyor.' : 'Tüm şehirler teslim edildi! Robotik kollu İKA kendi platformunda başlangıca dönüyor.', 'BAŞLANGICA DÖNÜŞ', 'ok');
          drawArmOled('TUM SEHIRLER TAMAM!', dLbl + ' TESLIM EDILDI', 'Baslangica donuluyor', '#22c55e');
        } else {
          arm.phase = 'IDLE';
          setArmBeacon(0x22c55e);
          if (state.activeRobot === 'arm') setMissionBadge('GÖREV TAMAMLANDI (' + dLbl + ')', 'ok');
          setArmStatus('Görev tamamlandı (' + dLbl + ')! Başlangıç noktasında bekleniyor.', 'TAMAMLANDI', 'ok');
          drawArmOled('GOREV TAMAMLANDI!', dLbl + ' SEHIR TESLIM', 'Baslangicta hazir', '#22c55e');
        }
      } else if (arm.dockCubes.some(function (c) { return c.status === 'waiting'; })) {
        if (arm.location === 'cubes') {
          arm.phase = 'IDLE';
          setArmBeacon(0xf59e0b);
          if (state.activeRobot === 'arm') setMissionBadge('KOLLU · KÜP BAŞINDA', 'idle');
          setArmStatus('Sıradaki küpe tıklayın: mekanik kol tek başına alıp eşleşen şehre bırakacaktır.', 'BEKLİYOR', 'idle');
        } else {
          arm.waypoints = armBuildPathToCube(armFindNextWaitCubeSlot());
          arm.waypointIndex = 0;
          arm.phase = 'ARM_GOING_TO_CUBE_WAIT';
          arm.phaseTimer = 0;
          arm.location = 'transit';
          setArmBeacon(0xf59e0b);
          if (state.activeRobot === 'arm') setMissionBadge('KOLLU · KÜP ALANINA GEÇİŞ', 'working');
          setArmStatus('Yeni küp emri için yükleme caddesine gidiliyor.', 'KÜP ALANINA GİDİŞ', 'working');
        }
      } else {
        arm.phase = 'IDLE';
        setArmBeacon(0xf59e0b);
        if (state.activeRobot === 'arm') setMissionBadge('KOLLU · HAZIR', 'idle');
      }
      updateTelemetry(true);
      return;
    }

    var mission = arm.queue.shift();
    arm.activeMission = mission;
    var cube = mission.cube;
    if (!cube) {
      var tx = arm.x - 2.05 * Math.sin(arm.heading || 0);
      var tz = arm.z - 2.05 * Math.cos(arm.heading || 0);
      cube = createRfidCube(
        { id: null, hex: mission.rawHex || '', mode: (mission.decodeResult && mission.decodeResult.mode) || 'A', invalid: false },
        0, tx, tz, true, arm.dockGroup, 'arm'
      );
      cube.group.position.y = CUBE_DOCK_TOP_Y;
      cube.status = 'queued';
      arm.tempCubes.push(cube);
    }
    arm.activeCube = cube;
    armClearQrRouteRibbon();
    armSetMoodLighting('neutral');

    if (cube.isTemp || (!state.race.active && state.activeRobot === 'arm' && state.controlMode === 'manual')) {
      arm.phase = 'ARM_REACH_SCAN';
      arm.phaseTimer = 0;
      arm.phaseProgress = 0;
      setArmBeacon(0x22d3ee);
      if (state.activeRobot === 'arm') setMissionBadge('KOL UZANIYOR', 'working');
      setArmStatus('Mekanik kol küpün üstüne uzanıp bilekteki RFID ile okuyacak.', 'KOL UZANIYOR', 'working');
      drawArmOled('KOL UZANIYOR', cube.isTemp ? 'MANUEL KUP' : ('KUP #' + (cube.slotIndex + 1)), 'Bilek RFID okuma', '#f59e0b');
    } else {
      arm.waypoints = armBuildPathToCube(cube.slotIndex);
      arm.waypointIndex = 0;
      arm.phase = 'ARM_DRIVING_TO_CUBE';
      arm.phaseTimer = 0;
      arm.location = 'transit';
      setArmBeacon(0xf59e0b);
      if (state.activeRobot === 'arm') setMissionBadge('KOLLU → KÜP #' + (cube.slotIndex + 1), 'working');
      setArmStatus('Robotik kollu İKA yol ağından Küp #' + (cube.slotIndex + 1) + ' hizasına gidiyor.', 'KÜPE GİDİLİYOR', 'working');
      drawArmOled('KÜPE GİDİLİYOR', 'KUP #' + (cube.slotIndex + 1), 'Tekli alim & teslim', '#fde047');
    }
    updateTelemetry(true);
  }

  function getStraightDistanceToStop(waypoints, idx, x, z) {
    if (!waypoints || idx >= waypoints.length) return 0;
    var curX = x, curZ = z;
    var first = waypoints[idx];
    var fdx = first.x - curX, fdz = first.z - curZ;
    var flen = Math.hypot(fdx, fdz);
    if (flen < 1e-4) return 0;
    var dirX = fdx / flen, dirZ = fdz / flen;
    var total = flen;
    curX = first.x; curZ = first.z;
    for (var k = idx + 1; k < waypoints.length; k++) {
      var nx = waypoints[k].x - curX;
      var nz = waypoints[k].z - curZ;
      var nlen = Math.hypot(nx, nz);
      if (nlen < 1e-4) continue;
      var dot = (nx / nlen) * dirX + (nz / nlen) * dirZ;
      if (dot < 0.96) break;
      total += nlen;
      curX = waypoints[k].x;
      curZ = waypoints[k].z;
    }
    return total;
  }

  function stepAutoVelocity(currentSpeed, maxSpeed, distToStop, dt, accelOverride) {
    var s = state.speedMultiplier;
    var accelRate = (typeof accelOverride === 'number' ? accelOverride : ROBOT_ACCEL) * s;
    var decelRate = ROBOT_DECEL * s;
    var brakeCap = Math.max(0.85 * s, Math.sqrt(2 * decelRate * Math.max(0, distToStop)));
    var targetSpeed = Math.min(maxSpeed, brakeCap);
    if (currentSpeed < targetSpeed) {
      return Math.min(targetSpeed, currentSpeed + accelRate * dt);
    }
    return Math.max(targetSpeed, currentSpeed - decelRate * dt);
  }

  function driveArmAlongWaypoints(dt, speed) {
    var arm = state.arm;
    arm.speed = 0;
    arm.forwardSpeed = 0;
    arm.strafeSpeed = 0;
    if (!arm.waypoints || arm.waypointIndex >= arm.waypoints.length) {
      arm.autoSpeed = 0;
      arm.yawRate = 0;
      return true;
    }
    var tgt = arm.waypoints[arm.waypointIndex];
    var dx = tgt.x - arm.x;
    var dz = tgt.z - arm.z;
    var dist = Math.hypot(dx, dz);
    if (dist <= 0.14) {
      arm.x = tgt.x;
      arm.z = tgt.z;
      arm.waypointIndex += 1;
      if (arm.waypointIndex >= arm.waypoints.length) {
        arm.autoSpeed = 0;
        arm.yawRate = 0;
        return true;
      }
      var nextTgt = arm.waypoints[arm.waypointIndex];
      var ndx = nextTgt.x - arm.x;
      var ndz = nextTgt.z - arm.z;
      var nlen = Math.hypot(ndx, ndz);
      var hdx = -Math.sin(arm.heading);
      var hdz = -Math.cos(arm.heading);
      if (nlen > 1e-4 && (hdx * (ndx / nlen) + hdz * (ndz / nlen)) < 0.96) {
        arm.autoSpeed = 0;
      }
      return false;
    }
    var desired = Math.atan2(-dx, -dz);
    var diff = normalizeAngle(desired - arm.heading);
    if (Math.abs(diff) > 0.08) {
      arm.autoSpeed = 0;
      var step = Math.sign(diff) * Math.min(Math.abs(diff), ROBOT_TURN_SPEED * state.speedMultiplier * dt);
      arm.heading = normalizeAngle(arm.heading + step);
      arm.yawRate = step / Math.max(dt, 0.005);
      arm.steerAngle = lerp(arm.steerAngle, Math.sign(diff) * 0.35, Math.min(1, dt * 8));
      return false;
    }
    arm.heading = desired;
    arm.yawRate = 0;
    arm.steerAngle = lerp(arm.steerAngle, 0, Math.min(1, dt * 10));
    var armTerr = sampleFourWheelTerrain(arm.x, arm.z, arm.heading);
    var armEffMax = speed;
    var armEffAccel = ROBOT_ACCEL;
    if (armTerr.forwardGradeSin > 0.08) {
      armEffMax = speed * (arm.heldItem ? 0.40 : 0.44);
      armEffAccel = ROBOT_ACCEL * Math.max(0.32, 1 - 1.05 * armTerr.forwardGradeSin);
    } else if (armTerr.forwardGradeSin < -0.08) {
      armEffMax = speed * 0.52;
    } else if (armTerr.onRamp) {
      armEffMax = speed * 0.58;
    }
    var distToStop = getStraightDistanceToStop(arm.waypoints, arm.waypointIndex, arm.x, arm.z);
    arm.autoSpeed = stepAutoVelocity(arm.autoSpeed, armEffMax, distToStop, dt, armEffAccel);
    var move = Math.min(dist, arm.autoSpeed * dt);
    arm.x += (dx / dist) * move;
    arm.z += (dz / dist) * move;
    arm.speed = move / Math.max(dt, 0.005);
    arm.forwardSpeed = arm.speed;
    return false;
  }

  function rotateArmToward(desired, dt) {
    var arm = state.arm;
    var diff = normalizeAngle(desired - arm.heading);
    var step = ROBOT_TURN_SPEED * state.speedMultiplier * dt;
    if (Math.abs(diff) <= step) {
      arm.heading = desired;
      arm.yawRate = 0;
      return true;
    }
    arm.heading = normalizeAngle(arm.heading + Math.sign(diff) * step);
    arm.yawRate = Math.sign(diff) * ROBOT_TURN_SPEED * state.speedMultiplier;
    return false;
  }

  function updateArmMissionState(dt, elapsed) {
    var arm = state.arm;
    var s = state.speedMultiplier;
    arm.speed = 0;
    arm.forwardSpeed = 0;
    arm.strafeSpeed = 0;
    arm.yawRate = 0;
    if (
      arm.phase !== 'ARM_DRIVING_TO_CUBE' &&
      arm.phase !== 'ARM_DRIVING_TO_CITY' &&
      arm.phase !== 'ARM_GOING_TO_CUBE_WAIT' &&
      arm.phase !== 'ARM_RETURNING_HOME' &&
      arm.phase !== 'ARM_YIELD_BACKOFF'
    ) {
      arm.autoSpeed = 0;
    }
    var mission = arm.activeMission;
    var cube = arm.activeCube;

    // Abort leftover cube inspection IMMEDIATELY as soon as all cities are filled!
    if (
      armAllScenarioCitiesDone() &&
      (arm.phase === 'ARM_DRIVING_TO_CUBE' ||
       arm.phase === 'ARM_REACH_SCAN' ||
       arm.phase === 'ARM_SCANNING' ||
       arm.phase === 'ARM_GRAB_LIFT' ||
       arm.phase === 'ARM_GOING_TO_CUBE_WAIT')
    ) {
      if (!arm.heldItem) {
        arm.reachZ = ARM_POSES.rest.z;
        arm.reachY = ARM_POSES.rest.y;
        arm.jawOpen = 1;
        arm.queue = [];
        startNextArmMission();
        return;
      }
    }

    if (arm.phase === 'ARM_DRIVING_TO_CUBE') {
      if (driveArmAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s)) {
        arm.location = 'cubes';
        if (rotateArmToward(getArmCubeHeading(), dt)) {
          arm.phase = 'ARM_REACH_SCAN';
          arm.phaseTimer = 0;
          arm.phaseProgress = 0;
          setArmBeacon(0x22d3ee);
          setMissionBadge('KOL UZANIYOR → #' + (cube.slotIndex + 1), 'working');
          setArmStatus('Küp #' + (cube.slotIndex + 1) + ' önünde duruldu; mekanik kol çipin üstüne uzanıyor.', 'KOL UZANIYOR', 'working');
        }
      }
    } else if (arm.phase === 'ARM_REACH_SCAN') {
      arm.phaseTimer += dt * s;
      var tR = clamp(arm.phaseTimer / 0.26, 0, 1);
      var eR = tR * tR * (3 - 2 * tR);
      arm.reachZ = lerp(ARM_POSES.rest.z, ARM_POSES.scan.z, eR);
      arm.reachY = lerp(ARM_POSES.rest.y, ARM_POSES.scan.y, eR);
      arm.jawOpen = 1;
      if (tR >= 1) {
        arm.phase = 'ARM_SCANNING';
        arm.phaseTimer = 0;
        setArmRfidLed(0x22d3ee);
        setMissionBadge('BİLEK RFID OKUNDU', 'working');
        setArmStatus('Bilekteki MFRC522 okuyucu küp çipini anında okudu.', 'OKUNDU', 'working');
        drawArmOled('RFID OKUMA', 'CIP OKUNUYOR', 'Bilek MFRC522', '#22d3ee');
      }
    } else if (arm.phase === 'ARM_SCANNING') {
      arm.phaseTimer += dt * s;
      if (arm.phaseTimer >= 0.06) {
        var res = mission.decodeResult;
        revealCubeVisual(cube, res);
        if (typeof mission.onScanRevealed === 'function') mission.onScanRevealed(res);
        if (!res.ok) {
          cube.status = 'rejected';
          setArmRfidLed(0xef4444);
          setArmBeacon(0xef4444);
          armSetMoodLighting('red');
          arm.phase = 'ARM_REJECT';
          arm.phaseTimer = 0;
          if (state.activeRobot === 'arm') setMissionBadge(res.isEmptyChip ? 'BOŞ KÜP REDDEDİLDİ' : 'GEÇERSİZ KÜP', 'err');
          setArmStatus('Boş/geçersiz küp tespit edildi! Mekanik kol küpü almadan geri çekiliyor.', 'REDDEDİLDİ', 'err');
          drawArmOled('BOS KUP!', 'ALINMADAN GERI', 'Yeni kup secin', '#ef4444');
        } else {
          var scanTargetBay = armEnsureStationForCity(res.city, res.plateFormatted);
          var scanTargetSt = arm.stations[scanTargetBay];
          if (state.arenaMode === 'versus' && scanTargetSt && scanTargetSt.claimedBy) {
            cube.status = 'rejected';
            setArmRfidLed(0xf59e0b);
            setArmBeacon(0xf59e0b);
            arm.phase = 'ARM_REJECT';
            arm.phaseTimer = 0;
            setArmStatus('"' + res.city + '" karesi zaten rakip tarafından alındı! Kollu İKA sonraki küpe geçiyor.', 'KARE DOLU · ATLANDI', 'working');
            drawArmOled('KARE DOLU!', res.city, 'Rakip aldi -> Atlandi', '#f59e0b');
          } else {
            setArmRfidLed(0x22c55e);
            setArmBeacon(0x22c55e);
            armSetMoodLighting('green');
            arm.targetBay = scanTargetBay;
            arm.phase = 'ARM_GRAB_LIFT';
            arm.phaseTimer = 0;
            arm.cubeReleased = false;
            if (state.activeRobot === 'arm') setMissionBadge('ONAY: ' + res.city.toUpperCase(), 'ok');
            setArmStatus('"' + res.city + '" doğrulandı! Kıskaç küpü tutup kaldırıyor.', 'KÜP ALINIYOR', 'ok');
            drawArmOled('DOGRULANDI!', res.city, 'Kiskac ile kaldiriliyor', '#22c55e');
          }
        }
        updateTelemetry(true);
      }
    } else if (arm.phase === 'ARM_REJECT') {
      arm.phaseTimer += dt * s;
      var tRj = clamp(arm.phaseTimer / 0.26, 0, 1);
      var eRj = tRj * tRj * (3 - 2 * tRj);
      arm.reachZ = lerp(ARM_POSES.scan.z, ARM_POSES.rest.z, eRj);
      arm.reachY = lerp(ARM_POSES.scan.y, ARM_POSES.rest.y, eRj);
      if (tRj >= 1) {
        setArmRfidLed(0x38bdf8);
        setArmBeacon(0xf59e0b);
        armSetMoodLighting('neutral');
        if (cube && cube.isTemp) {
          if (cube.group.parent) cube.group.parent.remove(cube.group);
          arm.tempCubes = arm.tempCubes.filter(function (tc) { return tc !== cube; });
        }
        if (typeof mission.onMissionComplete === 'function') mission.onMissionComplete(false, -1, false, 'rejected');
        if (arm.queue.length > 0 || armAllScenarioCitiesDone()) startNextArmMission();
        else {
          arm.activeMission = null;
          arm.activeCube = null;
          arm.phase = 'IDLE';
          updateTelemetry(true);
        }
      }
    } else if (arm.phase === 'ARM_GRAB_LIFT') {
      arm.phaseTimer += dt * s;
      var tG = clamp(arm.phaseTimer / 0.78, 0, 1);
      if (tG < 0.42) {
        var u1 = tG / 0.42;
        var e1 = u1 * u1 * (3 - 2 * u1);
        arm.reachZ = ARM_POSES.grab.z;
        arm.reachY = lerp(ARM_POSES.scan.y, ARM_POSES.grab.y, e1);
        arm.jawOpen = lerp(1, 0, e1);
      } else {
        if (!arm.cubeReleased) {
          arm.cubeReleased = true;
          if (cube && cube.group) {
            cube.status = 'picked';
            cube.ringMat.opacity = 0;
            if (cube.group.parent) cube.group.parent.remove(cube.group);
            arm.carryGroup.add(cube.group);
            cube.group.position.set(0, 0, 0);
            cube.group.rotation.set(0, 0, 0);
          }
          arm.heldItem = {
            cube: cube,
            decodeResult: mission.decodeResult,
            rawHex: mission.rawHex || '',
            mission: mission
          };
        }
        var u2 = (tG - 0.42) / 0.58;
        var e2 = u2 * u2 * (3 - 2 * u2);
        arm.reachZ = lerp(ARM_POSES.grab.z, ARM_POSES.carry.z, e2);
        arm.reachY = lerp(ARM_POSES.grab.y, ARM_POSES.carry.y, e2);
        arm.jawOpen = 0;
      }
      if (tG >= 1) {
        if (!state.race.active && state.activeRobot === 'arm' && state.controlMode === 'manual') {
          arm.phase = 'IDLE';
          arm.activeMission = null;
          arm.activeCube = null;
          arm.queue = [];
          armSetMoodLighting('neutral');
          setArmBeacon(0xf59e0b);
          setMissionBadge('KOLLU · MANUEL TAŞIMA', 'idle');
          setArmStatus('"' + arm.heldItem.decodeResult.city + '" kıskaçta! Ok tuşlarıyla istasyona sürüp B / Bırak basın.', 'MANUEL · 1/1', 'idle');
          drawArmOled('KUP KISKACTA', arm.heldItem.decodeResult.city, 'Istasyona sur -> B: Birak', '#22c55e');
        } else {
          var gRes = arm.heldItem.decodeResult;
          var strictPts = armBuildPathToBay(arm.targetBay);
          armBuildQrRouteRibbon(smoothCornerWaypoints(strictPts, CORNER_RADIUS), gRes.hex);
          arm.roadXray = true;
          armShowChipMatchBeam(arm.targetBay);
          arm.waypoints = strictPts;
          arm.waypointIndex = 0;
          arm.phase = 'ARM_DRIVING_TO_CITY';
          arm.location = 'transit';
          if (state.activeRobot === 'arm') setMissionBadge('KOLLU → ' + gRes.city.toUpperCase(), 'working');
          setArmStatus('"' + gRes.city + '" küpü C bölgesinden en kısa yolla İstasyon ' + (arm.targetBay + 1) + '\'e taşınıyor.', 'TAŞINIYOR: ' + gRes.city.toUpperCase(), 'working');
          drawArmOled('SEHRE GIDIS', gRes.city, 'En kisa yol -> IST ' + (arm.targetBay + 1), '#22c55e');
        }
        updateTelemetry(true);
      }
    } else if (arm.phase === 'ARM_DRIVING_TO_CITY') {
      if (state.arenaMode === 'versus' && arm.stations[arm.targetBay] && arm.stations[arm.targetBay].claimedBy === 'elevator') {
        arm.phase = 'ARM_VERSUS_DISCARD';
        arm.phaseTimer = 0;
        arm.cubeReleased = false;
        armClearQrRouteRibbon();
        setArmStatus('Asansörlü İKA hedef şehri daha önce kapattı! Kollu İKA küpü yere bırakıp yeni küpe yöneliyor.', 'HEDEF DOLDU', 'working');
        drawArmOled('KARE DOLDU!', 'ASANSOR ALDI', 'Kup birakiliyor...', '#f59e0b');
      } else if (driveArmAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s)) {
        arm.location = 'bay';
        if (rotateArmToward(0, dt)) {
          arm.phase = 'ARM_PLACE_CUBE';
          arm.phaseTimer = 0;
          arm.cubeReleased = false;
          setArmStatus('İstasyon ' + (arm.targetBay + 1) + ' önünde! 4×RGB sensörü olmadığı için kol hassas hizalayarak yavaşça indiriyor.', 'HASSAS HİZALAMA', 'working');
        }
      }
    } else if (arm.phase === 'ARM_VERSUS_DISCARD') {
      arm.phaseTimer += dt * s;
      var tD = clamp(arm.phaseTimer / 0.55, 0, 1);
      arm.reachZ = lerp(ARM_POSES.carry.z, ARM_POSES.rest.z, tD);
      arm.reachY = lerp(ARM_POSES.carry.y, ARM_POSES.rest.y, tD);
      if (tD >= 0.5 && !arm.cubeReleased) {
        arm.cubeReleased = true;
        var dropIt = arm.heldItem;
        arm.heldItem = null;
        if (dropIt && dropIt.cube) {
          var dcArm = dropIt.cube;
          if (dcArm.group.parent) dcArm.group.parent.remove(dcArm.group);
          dcArm.x = arm.x - 1.1 * Math.sin(arm.heading || 0);
          dcArm.z = arm.z - 1.1 * Math.cos(arm.heading || 0);
          dcArm.group.position.set(dcArm.x, CUBE_DOCK_TOP_Y + 0.25, dcArm.z);
          dcArm.vy = -0.35; dcArm.grounded = false; dcArm.floorY = CUBE_DOCK_TOP_Y;
          dcArm.status = 'rejected';
          arm.dockGroup.add(dcArm.group);
        }
        arm.jawOpen = 1;
      }
      if (tD >= 1) {
        arm.jawOpen = 1;
        armClearQrRouteRibbon();
        arm.roadXray = false;
        armSetMoodLighting('neutral');
        startNextArmMission();
      }
    } else if (arm.phase === 'ARM_PLACE_CUBE') {
      // Realistic robotic arm placement difficulty: hover micro-alignment (no 4×RGB!) -> slow descent -> careful release
      arm.phaseTimer += dt * s;
      var tP = clamp(arm.phaseTimer / 2.05, 0, 1);
      var st = arm.stations[arm.targetBay];
      if (tP < 0.38) {
        var uH = tP / 0.38;
        var eH = uH * uH * (3 - 2 * uH);
        arm.reachZ = lerp(ARM_POSES.carry.z, ARM_POSES.place.z, eH) + Math.sin(uH * Math.PI * 3) * (1 - uH) * 0.09;
        arm.reachY = lerp(ARM_POSES.carry.y, ARM_POSES.scan.y + 0.14, eH);
        arm.jawOpen = 0;
        if (uH > 0.2) drawArmOled('HASSAS HIZALAMA', 'OPTIK KONTROL...', '4xRGB yok -> Yavas!', '#f59e0b');
      } else if (tP < 0.74) {
        var uP = (tP - 0.38) / 0.36;
        var eP = uP * uP * (3 - 2 * uP);
        arm.reachZ = ARM_POSES.place.z;
        arm.reachY = lerp(ARM_POSES.scan.y + 0.14, ARM_POSES.place.y, eP);
        arm.jawOpen = 0;
      } else {
        if (!arm.cubeReleased) {
          arm.cubeReleased = true;
          var itemNow = arm.heldItem;
          arm.lastDelivered = itemNow;
          arm.heldItem = null;
          var stolenDuringDrop = (state.arenaMode === 'versus' && !arm.manualDropToGround && st && st.claimedBy && st.claimedBy !== 'arm');
          if (stolenDuringDrop) {
            arm.manualDropToGround = true;
            arm.manualDropPos = { x: arm.x - 1.15 * Math.sin(arm.heading || 0), z: arm.z - 1.15 * Math.cos(arm.heading || 0) };
          }
          if (itemNow && itemNow.cube) {
            var pCube = itemNow.cube;
            if (pCube.group.parent) pCube.group.parent.remove(pCube.group);
            if (arm.manualDropToGround && arm.manualDropPos) {
              pCube.x = arm.manualDropPos.x;
              pCube.z = arm.manualDropPos.z;
              pCube.group.position.set(pCube.x, CUBE_DOCK_TOP_Y + 0.14, pCube.z);
              pCube.group.rotation.set(0, 0, 0);
              pCube.vy = -0.35; pCube.grounded = false; pCube.floorY = CUBE_DOCK_TOP_Y;
              pCube.status = stolenDuringDrop ? 'rejected' : 'waiting';
              if (!stolenDuringDrop && !pCube.isTemp && arm.dockCubes.indexOf(pCube) === -1) arm.dockCubes.push(pCube);
              arm.dockGroup.add(pCube.group);
            } else if (st) {
              var idx = st.deliveredCount;
              var ox = idx === 0 ? 0 : (idx % 2 === 1 ? -0.44 : 0.44);
              var oz = idx < 2 ? 0 : 0.42;
              var oy = Math.floor(idx / 4) * CUBE_SIZE;
              pCube.group.position.set(ox, oy + 0.08, oz);
              pCube.group.rotation.set(0, 0, 0);
              pCube.vy = -0.35; pCube.grounded = false; pCube.floorY = oy;
              pCube.stationWorldX = st.x + ox; pCube.stationWorldZ = st.padZ + oz;
              pCube.status = 'delivered';
              st.stackGroup.add(pCube.group);
              if (arm.physCubes.indexOf(pCube) === -1) arm.physCubes.push(pCube);
              if (pCube.isScenarioCity) arm.scenarioCityDelivered += 1;
              if (state.arenaMode === 'versus' && !st.claimedBy) st.claimedBy = 'arm';
            }
          }
        }
        var uRel = (tP - 0.74) / 0.26;
        arm.jawOpen = lerp(0, 1, uRel);
      }
      if (tP >= 1) {
        arm.phase = 'ARM_RETRACT';
        arm.phaseTimer = 0;
      }
    } else if (arm.phase === 'ARM_RETRACT') {
      arm.phaseTimer += dt * s;
      var tRet = clamp(arm.phaseTimer / 0.45, 0, 1);
      var eRet = tRet * tRet * (3 - 2 * tRet);
      arm.reachZ = lerp(ARM_POSES.place.z, ARM_POSES.rest.z, eRet);
      arm.reachY = lerp(ARM_POSES.place.y, ARM_POSES.rest.y, eRet);
      arm.jawOpen = 1;
      if (tRet >= 1) {
        var delItem = arm.lastDelivered;
        arm.lastDelivered = null;
        var delRes = delItem ? delItem.decodeResult : null;
        var delMission = delItem ? delItem.mission : null;
        var wasGDrop = Boolean(arm.manualDropToGround);
        arm.manualDropToGround = false;
        arm.manualDropPos = null;
        var stFin = arm.stations[arm.targetBay];
        if (!wasGDrop && stFin) {
          stFin.deliveredCount += 1;
          stFin.flashTimer = 2.0;
          stFin.chipMatched = true;
          stFin.matchBannerTimer = 2.8;
          if (stFin.matchBanner) stFin.matchBanner.visible = true;
          drawStationSign(stFin);
          arm.deliveredTotal += 1;
          if (state.activeRobot === 'arm') updateDeliveredHud();
        }
        armClearQrRouteRibbon();
        arm.roadXray = false;
        armSetMoodLighting('neutral');
        setArmRfidLed(0x38bdf8);
        var doneAll = armAllScenarioCitiesDone();
        if (doneAll) armLockLeftoverCubes();
        if (!wasGDrop && delMission && typeof delMission.onMissionComplete === 'function') {
          delMission.onMissionComplete(true, arm.targetBay, doneAll, 'delivered');
        }
        if (!state.race.active && state.activeRobot === 'arm' && state.controlMode === 'manual') {
          arm.phase = 'IDLE';
          arm.activeMission = null;
          arm.activeCube = null;
          setArmBeacon(doneAll ? 0x22c55e : 0xf59e0b);
          setMissionBadge(wasGDrop ? 'KÜP ZEMİNE BIRAKILDI' : (doneAll ? 'GÖREV TAMAMLANDI!' : 'KOLLU · MANUEL'), doneAll ? 'ok' : 'idle');
          setArmStatus(wasGDrop ? 'Küp g=9.8 m/s² ile zemine bırakıldı.' : ('"' + (delRes ? delRes.city : '') + '" istasyonuna bırakıldı!'), 'MANUEL HAZIR', doneAll ? 'ok' : 'idle');
        } else {
          startNextArmMission();
        }
        updateTelemetry(true);
      }
    } else if (arm.phase === 'ARM_YIELD_BACKOFF') {
      arm.phaseTimer += dt * s;
      var backedOff = driveArmAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s);
      if (armAllScenarioCitiesDone()) {
        if (arm.heldItem) {
          arm.phase = 'ARM_VERSUS_DISCARD';
          arm.phaseTimer = 0;
          arm.cubeReleased = false;
        } else {
          startNextArmMission();
        }
      } else if (arm.heldItem && arm.stations[arm.targetBay] && arm.stations[arm.targetBay].claimedBy === 'elevator') {
        arm.phase = 'ARM_VERSUS_DISCARD';
        arm.phaseTimer = 0;
        arm.cubeReleased = false;
        setArmStatus('Asansörlü İKA kutuyu bıraktı! Kollu İKA başka boş şehre yöneliyor.', 'HEDEF DOLDU', 'working');
      } else if (backedOff && arm.phaseTimer >= 2.6) {
        if (arm.heldItem && arm.targetBay >= 0) {
          var yPts = armBuildPathToBay(arm.targetBay);
          arm.waypoints = yPts;
          arm.waypointIndex = 0;
          arm.phase = 'ARM_DRIVING_TO_CITY';
          setArmStatus('Yol açıldı, Kollu İKA şehre ilerliyor.', 'TAŞINIYOR', 'working');
        } else {
          startNextArmMission();
        }
      }
    } else if (arm.phase === 'ARM_GOING_TO_CUBE_WAIT') {
      if (driveArmAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s)) {
        arm.location = 'cubes';
        arm.phase = 'IDLE';
        setArmBeacon(0xf59e0b);
        setMissionBadge('KOLLU · KÜP BAŞINDA', 'idle');
        setArmStatus('Küp alanında bekleniyor. Sıradaki küpe tıklayın.', 'BEKLİYOR', 'idle');
        updateTelemetry(true);
      }
    } else if (arm.phase === 'ARM_RETURNING_HOME') {
      if (driveArmAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s)) {
        arm.location = 'start';
        if (rotateArmToward(0, dt)) {
          arm.phase = 'IDLE';
          setArmBeacon(0x22c55e);
          setMissionBadge('GÖREV TAMAMLANDI!', 'ok');
          setArmStatus('Tüm şehirler teslim edildi! Robotik kollu İKA başlangıçta hazır.', 'TAMAMLANDI', 'ok');
          updateTelemetry(true);
        }
      }
    }

    // Standard rubber wheel spin for Robotic Arm UGV (strictly frozen when stopped!)
    var dTh = Math.abs(arm.speed) > 0.001 ? -(arm.speed / WHEEL_RADIUS) * dt : 0;
    var tSp = (Math.abs(arm.yawRate) > 0.1 && Math.abs(arm.speed) < 0.05) ? (arm.yawRate * 0.9 * dt) : 0;
    if (dTh !== 0 || tSp !== 0) {
      arm.wheelSpinGroups.forEach(function (w) { w.group.rotation.x += dTh + tSp * w.side; });
    }
    arm.steerPivots.forEach(function (p) { p.rotation.y = arm.steerAngle; });

    // Unnecessary wrist scan ring animation disabled
    if (arm.scanRing) arm.scanRing.visible = false;

    applyArmIK();
  }

  function respawnArmAtStart(reasonText) {
    var arm = state.arm;
    arm.x = ARM_START_POS.x;
    arm.z = ARM_START_POS.z;
    arm.y = 1.60;
    arm.vy = 0;
    arm.grounded = false;
    arm.fallPitch = 0;
    arm.fallRoll = 0;
    arm.suspOffset = 0;
    arm.suspVel = 0;
    arm.manualVel = 0;
    arm.autoSpeed = 0;
    arm.speed = 0;
    arm.forwardSpeed = 0;
    arm.strafeSpeed = 0;
    arm.wasOnRamp = false;
    arm.heading = 0;
    arm.location = 'start';
    if (reasonText) {
      drawArmOled(reasonText, 'BASLANGICA BIRAKILDI', 'g=9.8 m/s2 yercekimi aktif', '#f59e0b');
      setMissionBadge(reasonText, 'working');
    }
    updateTelemetry(true);
  }

  function updateArmPhysics(dt) {
    var arm = state.arm;
    if (!arm.group) return;
    var safeDt = Math.max(dt, 0.005);
    var armPhysDt = dt * Math.max(1, state.speedMultiplier || 1);
    var rawArmAccel = (arm.speed - arm.prevSpeed) / safeDt;
    arm.accel = lerp(arm.accel || 0, clamp(rawArmAccel, -16, 16), Math.min(1, dt * 10));
    arm.prevSpeed = arm.speed;

    var supTerr = sampleFourWheelTerrain(arm.x, arm.z, arm.heading);
    if (supTerr.onRamp !== Boolean(arm.wasOnRamp)) {
      arm.suspVel -= 0.32;
      arm.wasOnRamp = Boolean(supTerr.onRamp);
    }
    var supY = getPlatformSupportY(arm.x, arm.z) !== null ? supTerr.meanY : null;
    var armFellUnderEdge = !arm.grounded && arm.y < -0.55;
    if (supY !== null && !armFellUnderEdge) {
      if (arm.grounded && arm.y <= supY + 0.55) {
        var armFollowK = Math.min(1, armPhysDt * 22);
        arm.y = lerp(arm.y, supY, armFollowK);
        if (arm.y < supY) arm.y = supY;
        arm.vy = 0;
        arm.grounded = true;
      } else {
        arm.vy -= GRAVITY * armPhysDt;
        arm.y += arm.vy * armPhysDt;
        if (arm.y <= supY) {
          var armImpactVy = arm.vy;
          arm.y = supY;
          arm.vy = 0;
          arm.grounded = true;
          if (armImpactVy < -0.35) {
            arm.suspVel += clamp(armImpactVy * 0.2, -1.2, 0);
          }
        } else {
          arm.grounded = false;
        }
      }
      arm.fallPitch = lerp(arm.fallPitch, 0, Math.min(1, dt * 8));
      arm.fallRoll = lerp(arm.fallRoll, 0, Math.min(1, dt * 8));
    } else {
      arm.grounded = false;
      arm.vy -= GRAVITY * dt;
      arm.y += arm.vy * dt;
      if (Math.abs(arm.z) > PLATFORM_HALF_D) arm.fallPitch += Math.sign(arm.z) * 0.9 * dt;
      if (Math.abs(arm.x - ARM_OFFSET_X) > PLATFORM_HALF_W) arm.fallRoll -= Math.sign(arm.x - ARM_OFFSET_X) * 0.9 * dt;
      if (arm.y < -11) respawnArmAtStart('KOLLU · DUSTU!');
    }

    var totalM = ARM_BASE_MASS + (arm.heldItem ? CUBE_MASS : 0);
    var sag = -((totalM - ARM_BASE_MASS) * GRAVITY) / SUSP_K;
    var sAcc = SUSP_K * (sag - arm.suspOffset) - SUSP_C * arm.suspVel;
    arm.suspVel += sAcc * dt;
    arm.suspOffset = clamp(arm.suspOffset + arm.suspVel * dt, -0.14, 0.14);

    var kA = Math.min(1, armPhysDt * 12);
    var aPitchTgt = supTerr.terrainPitch + clamp(arm.accel * 0.008, -0.055, 0.055);
    var aRollTgt = -supTerr.terrainRoll + clamp(arm.speed * arm.yawRate * 0.015, -0.06, 0.06);
    arm.chassisPitch = lerp(arm.chassisPitch, aPitchTgt, kA);
    arm.chassisRoll = lerp(arm.chassisRoll, aRollTgt, kA);

    arm.group.position.set(arm.x, arm.y, arm.z);
    arm.group.rotation.set(arm.fallPitch, 0, arm.fallRoll);
    arm.bodyGroup.position.y = arm.suspOffset;
    arm.bodyGroup.rotation.order = 'YXZ';
    arm.bodyGroup.rotation.set(arm.chassisPitch, arm.heading, arm.chassisRoll);
  }

  function armToggleExtend() {
    if (state.activeRobot !== 'arm' || state.controlMode !== 'manual' || state.arm.phase !== 'IDLE') return;
    state.arm.manualArmTarget = state.arm.manualArmTarget > 0.5 ? 0 : 1;
  }

  function armTriggerPickup() {
    var arm = state.arm;
    if (state.activeRobot !== 'arm' || state.controlMode !== 'manual' || arm.phase !== 'IDLE' || !arm.grounded) return;
    if (arm.heldItem) {
      drawArmOled('KISKAC DOLU (1/1)', 'ONCE KUPU BIRAKIN', 'Istasyona sur -> B: Birak', '#f59e0b');
      return;
    }
    var extX = arm.x - 2.05 * Math.sin(arm.heading || 0);
    var extZ = arm.z - 2.05 * Math.cos(arm.heading || 0);
    var best = null;
    var bestD = Infinity;
    arm.dockCubes.forEach(function (c) {
      if (c.status !== 'waiting') return;
      var d = Math.hypot(c.x - extX, c.z - extZ);
      if (d <= 2.3 && d < bestD) { bestD = d; best = c; }
    });
    if (!best || !best.cardId || typeof state.onCubeClicked !== 'function') {
      drawArmOled('YAKINDA KUP YOK', 'KUPE YAKLASIN', 'Kolu kupe cevirin', '#f59e0b');
      return;
    }
    best.x = extX; best.z = extZ;
    best.group.position.set(extX, CUBE_DOCK_TOP_Y, extZ);
    best.vy = 0; best.grounded = true;
    arm.manualVel = 0; arm.autoSpeed = 0; arm.speed = 0; arm.manualArmTarget = 0;
    state.onCubeClicked(best.cardId);
  }

  function armTriggerDrop() {
    var arm = state.arm;
    if (state.activeRobot !== 'arm' || state.controlMode !== 'manual' || arm.phase !== 'IDLE' || !arm.grounded) return;
    if (!arm.heldItem) {
      drawArmOled('KISKAC BOS (0/1)', 'ONCE KUP ALIN', 'Kupe yaklas -> Enter: Al', '#f59e0b');
      return;
    }
    var extX = arm.x - 2.05 * Math.sin(arm.heading || 0);
    var extZ = arm.z - 2.05 * Math.cos(arm.heading || 0);
    var res = arm.heldItem.decodeResult;
    var matchedSt = arm.stations.find(function (st) {
      return st.city && res && res.ok &&
        st.city.toLowerCase() === String(res.city).toLowerCase() &&
        Math.hypot(st.x - extX, st.padZ - extZ) <= 2.5;
    }) || null;

    arm.manualVel = 0; arm.autoSpeed = 0; arm.speed = 0; arm.manualArmTarget = 0;
    arm.cubeReleased = false;
    arm.phaseTimer = 0;
    if (matchedSt) {
      arm.targetBay = matchedSt.index;
      arm.manualDropToGround = false;
      arm.manualDropPos = null;
      armSetMoodLighting('green');
      armShowChipMatchBeam(matchedSt.index);
      setMissionBadge('KOLLU TESLİM → ' + res.city.toUpperCase(), 'ok');
      drawArmOled('ISTASYON ESLESTI!', res.city, 'Kol cipe indiriyor...', '#22c55e');
    } else {
      arm.targetBay = -1;
      arm.manualDropToGround = true;
      arm.manualDropPos = { x: extX, z: extZ };
      setMissionBadge('KOLLU · ZEMİNE BIRAKMA', 'working');
      drawArmOled('ZEMINE BIRAKILIYOR', res ? res.city : 'KUP', 'g=9.8 m/s2 serbest inis', '#f59e0b');
    }
    arm.phase = 'ARM_PLACE_CUBE';
    updateTelemetry(true);
  }

  function updateArmManualControl(dt) {
    var arm = state.arm;
    if (state.activeRobot !== 'arm' || state.controlMode !== 'manual' || arm.phase !== 'IDLE') return;
    var up = Boolean(state.keys['ArrowUp'] || state.rcPad.up);
    var down = Boolean(state.keys['ArrowDown'] || state.rcPad.down);
    var left = Boolean(state.keys['ArrowLeft'] || state.rcPad.left);
    var right = Boolean(state.keys['ArrowRight'] || state.rcPad.right);
    var brake = Boolean(state.keys['Space'] || state.rcPad.brake);
    updateRcKeyVisuals(up, down, left, right, brake);

    var poseTgt = arm.heldItem ? ARM_POSES.carry : (arm.manualArmTarget > 0.5 ? ARM_POSES.scan : ARM_POSES.rest);
    arm.reachZ = lerp(arm.reachZ, poseTgt.z, Math.min(1, dt * 6));
    arm.reachY = lerp(arm.reachY, poseTgt.y, Math.min(1, dt * 6));

    var steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    arm.strafeSpeed = 0;
    if (arm.grounded) {
      var armTerrMan = sampleFourWheelTerrain(arm.x, arm.z, arm.heading);
      var armSlopeDrag = 0.92 * GRAVITY * armTerrMan.forwardGradeSin * (1 + (arm.heldItem ? CUBE_MASS / ARM_BASE_MASS : 0));
      var maxSpd = ROBOT_MAX_MANUAL_SPEED * Math.min(state.speedMultiplier, 2.5);
      if (armTerrMan.forwardGradeSin > 0.08) maxSpd *= 0.50;
      var acc = ROBOT_ACCEL;
      if (brake) {
        var bS = 1.65 * GRAVITY * dt;
        arm.manualVel = Math.abs(arm.manualVel) <= bS ? 0 : arm.manualVel - Math.sign(arm.manualVel) * bS;
      } else if (up && !down) {
        arm.manualVel = Math.min(maxSpd, arm.manualVel + Math.max(1.2, acc - armSlopeDrag) * dt);
      } else if (down && !up) {
        arm.manualVel = Math.max(-maxSpd * 0.72, arm.manualVel - Math.max(1.2, acc + armSlopeDrag) * dt);
      } else {
        if (Math.abs(armTerrMan.forwardGradeSin) > 0.08) {
          arm.manualVel -= armSlopeDrag * 0.85 * dt;
          arm.manualVel *= Math.max(0, 1 - 0.85 * dt);
        } else {
          var fS = 0.58 * GRAVITY * dt;
          arm.manualVel = Math.abs(arm.manualVel) <= fS ? 0 : arm.manualVel - Math.sign(arm.manualVel) * fS;
        }
      }
      if (Math.abs(arm.manualVel) > 0.08) {
        var yr = steerInput * 2.15 * Math.sign(arm.manualVel) * Math.min(1, Math.abs(arm.manualVel) / 1.5);
        arm.heading = normalizeAngle(arm.heading + yr * dt);
        arm.yawRate = yr;
        arm.steerAngle = lerp(arm.steerAngle, steerInput * 0.42, Math.min(1, dt * 10));
      } else if (steerInput !== 0) {
        arm.heading = normalizeAngle(arm.heading + steerInput * 2.0 * dt);
        arm.yawRate = steerInput * 2.0;
        arm.steerAngle = lerp(arm.steerAngle, 0, Math.min(1, dt * 10));
      } else {
        if (Math.abs(armTerrMan.forwardGradeSin) <= 0.08) arm.manualVel = 0;
        arm.yawRate = 0;
        arm.steerAngle = lerp(arm.steerAngle, 0, Math.min(1, dt * 10));
      }
    } else {
      arm.yawRate = 0;
    }

    arm.x += -Math.sin(arm.heading) * arm.manualVel * dt;
    arm.z += -Math.cos(arm.heading) * arm.manualVel * dt;
    arm.forwardSpeed = arm.manualVel;
    arm.speed = Math.abs(arm.manualVel);

    var rcLine = el('rc-status-line');
    if (rcLine) {
      var gLbl = arm.grounded ? 'ZEMİNDE' : 'SERBEST DÜŞÜŞ!';
      var sLbl = Math.abs(arm.manualVel).toFixed(1) + ' m/s';
      var extX = arm.x - 2.05 * Math.sin(arm.heading || 0);
      var extZ = arm.z - 2.05 * Math.cos(arm.heading || 0);
      var prm = 'Yön tuşları ile sür';
      var nearC = !arm.heldItem && arm.dockCubes.find(function (c) {
        return c.status === 'waiting' && Math.hypot(c.x - extX, c.z - extZ) <= 2.3;
      });
      if (nearC) prm = 'Enter: Küp #' + (nearC.slotIndex + 1) + ' Al';
      else if (arm.heldItem) prm = 'B: Bırak (' + arm.heldItem.decodeResult.city + ')';
      rcLine.textContent = gLbl + ' · ' + sLbl + ' · ' + prm;
    }
  }

  function enqueueScan(payload) {
    if (!state.ready) return;
    if (state.activeRobot === 'arm') {
      enqueueArmScan(payload);
      return;
    }

    // Once all city cubes are delivered, do NOT read leftover empty cubes!
    if (allScenarioCitiesDone() && payload.cardRef && payload.cardRef.isEmpty) {
      if (typeof payload.onMissionComplete === 'function') {
        payload.onMissionComplete(false, -1, true);
      }
      return;
    }

    // If chimney already holds all target cities or is already full and delivering, skip new empty scans cleanly
    if (state.deliveringBatch || state.chimneyStack.length >= CHIMNEY_MAX_CAPACITY ||
        (state.scenarioCityTarget > 0 && state.chimneyStack.length >= state.scenarioCityTarget)) {
      if (typeof payload.onMissionComplete === 'function') {
        payload.onMissionComplete(false, -1, allScenarioCitiesDone());
      }
      return;
    }

    var targetCube = null;
    if (payload.cardRef && payload.cardRef.id) {
      targetCube = state.dockCubes.find(function (c) {
        return c.cardId === payload.cardRef.id && c.status === 'waiting';
      }) || null;
    }
    if (targetCube) {
      targetCube.status = 'queued';
    }

    state.queue.push(Object.assign({}, payload, { cube: targetCube }));
    updateTelemetry(true);

    // Start immediately if idle OR interrupt GOING_TO_CUBE_WAIT to head straight for the newly clicked cube!
    if (state.phase === 'IDLE' || state.phase === 'GOING_TO_CUBE_WAIT') {
      startNextMission();
    }
  }

  function clearQueue() {
    state.queue = [];
    updateTelemetry(true);
  }

  function dispatchChimney() {
    if (!state.ready || state.phase !== 'IDLE' || state.deliveringBatch || state.chimneyStack.length === 0) {
      return false;
    }
    state.queue = [];
    state.deliveringBatch = true;
    startNextBatchDelivery();
    return true;
  }

  function startNextBatchDelivery() {
    if (allScenarioCitiesDone()) {
      state.deliveringBatch = false;
      state.roadXray = false;
      clearQrRouteRibbon();
      resetReaderStatuses();
      setMoodLighting('neutral');
      lockLeftoverCubes();
      if (state.robotLocation !== 'start') {
        state.waypoints = buildRoadPathToStart();
        state.waypointIndex = 0;
        state.phase = 'RETURNING_HOME';
        state.phaseTimer = 0;
        state.robotLocation = 'transit';
        setBeaconColor(0x22c55e);
        setMissionBadge('KAPIŞMA BİTTİ · BAŞLANGICA DÖNÜŞ', 'ok');
        drawOled('KAPISMA TAMAM!', 'TUM SEHIRLER DOLU', 'Baslangica donuluyor', '#22c55e');
      } else {
        state.phase = 'IDLE';
      }
      return;
    }

    if (state.chimneyStack.length === 0) {
      state.deliveringBatch = false;
      state.roadXray = false;
      clearQrRouteRibbon();
      resetReaderStatuses();
      setMoodLighting('neutral');
      state.currentTargetBay = -1;
      state.activeMission = null;
      state.activeCube = null;
      state.chimneyActiveCube = null;
      state.boomExtend = 0;
      state.chimneyDrop = 0;
      state.pinchFrac = 1;
      state.rollerDir = 0;
      state.rollerShiftOffset = 0;
      state.dischargedCubePlaced = false;

      if (allScenarioCitiesDone()) {
        lockLeftoverCubes();
        var doneLabel = state.scenarioCityDelivered + '/' + state.scenarioCityTarget;
        if (state.robotLocation !== 'start') {
          state.waypoints = buildRoadPathToStart();
          state.waypointIndex = 0;
          state.phase = 'RETURNING_HOME';
          state.phaseTimer = 0;
          state.robotLocation = 'transit';
          setBeaconColor(0x22c55e);
          setMissionBadge(doneLabel + ' BİTTİ · BAŞLANGICA DÖNÜŞ', 'ok');
          setChimneyStatus('Bacadaki tüm şehirler teslim edildi! Robot yol ağından başlangıç noktasına dönüyor.', 'BAŞLANGICA DÖNÜŞ', 'ok');
          drawOled('TUM SEHIRLER TAMAM!', doneLabel + ' TESLIM EDILDI', 'Baslangic noktasina donus', '#22c55e');
        } else {
          state.phase = 'IDLE';
          setBeaconColor(0x22c55e);
          setRfidLedColor(0x22c55e);
          setMissionBadge('GÖREV TAMAMLANDI (' + doneLabel + ')', 'ok');
          setChimneyStatus('Görev tamamlandı (' + doneLabel + ')! Başlangıç noktasında bekleniyor.', 'TAMAMLANDI', 'ok');
          drawOled('GOREV TAMAMLANDI!', doneLabel + ' SEHIR TESLIM', 'Baslangic noktasinda hazir', '#22c55e');
        }
      } else if (state.dockCubes.some(function (c) { return c.status === 'waiting'; })) {
        state.waypoints = buildRoadPathToCubeWait(findNextWaitCubeSlot());
        state.waypointIndex = 0;
        state.phase = 'GOING_TO_CUBE_WAIT';
        state.phaseTimer = 0;
        state.robotLocation = 'transit';
        setBeaconColor(0x38bdf8);
        setMissionBadge('BACA BOŞ · KÜP ALANINA GEÇİŞ', 'working');
        setChimneyStatus('Baca boşaltıldı. Kalan küpler için yol ağından yükleme alanına gidiliyor.', 'KÜP ALANINA GİDİŞ', 'working');
        drawOled('BACA BOSALTILDI', 'KUP ALANINA DONUS', 'Yeni kup emri bekleniyor', '#38bdf8');
      } else {
        state.phase = 'IDLE';
        setBeaconColor(0x38bdf8);
        setMissionBadge('HAZIR · BEKLEMEDE', 'idle');
        setChimneyStatus('Baca boş. Yeni küp veya senaryo bekleniyor.', 'HAZIR', 'idle');
      }
      updateTelemetry(true);
      return;
    }

    // LIFO: Match the LAST collected cube (last element in array = ALWAYS at Slot 0 / KAT 1 bottom!)
    var topItem = state.chimneyStack[state.chimneyStack.length - 1];
    var res = topItem.decodeResult;

    state.currentTargetBay = ensureStationForCity(res.city, res.plateFormatted);
    topItem.targetBay = state.currentTargetBay;

    // 1v1 Kapışma pivot strategy: if arm ALREADY claimed the mouth cube's city, drop mouth cube & deliver unclaimed cube ABOVE it!
    if (state.arenaMode === 'versus') {
      var chkSt = state.stations[state.currentTargetBay];
      if (chkSt && chkSt.claimedBy && chkSt.claimedBy !== 'elevator') {
        if (hasUnclaimedCityInStack()) {
          state.activeMission = topItem.mission || null;
          state.activeCube = topItem.cube || null;
          state.chimneyActiveCube = topItem.cube || null;
          state.chimneyPhaseProgress = 0;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          state.dischargedCubePlaced = false;
          state.phase = 'VERSUS_EJECT_DISCARD';
          state.phaseTimer = 0;
          clearQrRouteRibbon();
          setBeaconColor(0xf59e0b);
          setMissionBadge('KARE DOLU · AĞIZDAKİ BIRAKILIYOR', 'working');
          setChimneyStatus('"' + res.city + '" karesini Kollu İKA aldı! Asansör ağzındaki küpü yere bırakıp üstteki boş şehre geçiyor.', 'STRATEJİ: BIRAK ↓', 'working');
          drawOled('KARE DOLU! AGIZDAKI', res.city + ' BIRAK', 'Ustteki bos sehre gec!', '#f59e0b');
          return;
        }
        // No unclaimed cubes left in stack -> stop delivering and head back for unclaimed cubes or Start
        state.deliveringBatch = false;
        state.roadXray = false;
        clearQrRouteRibbon();
        state.phase = 'IDLE';
        startNextMission();
        return;
      }
    }

    state.activeMission = topItem.mission || null;
    state.activeCube = topItem.cube || null;
    state.chimneyActiveCube = topItem.cube || null;

    var strictWaypoints = buildRoadPathToBay(state.currentTargetBay);
    var smoothRoute = smoothCornerWaypoints(strictWaypoints, CORNER_RADIUS);
    buildQrRouteRibbon(smoothRoute, res.hex);
    state.roadXray = true;
    setMoodLighting('green');
    showChipMatchBeam(state.currentTargetBay, res.city);

    resetReaderStatuses();
    state.activeSlotIndex = 0;
    setRfidLedColor(0x22c55e);
    setBeaconColor(0x22c55e);

    state.phase = 'MATCH_BOTTOM_CUBE';
    state.phaseTimer = 0;
    setMissionBadge('LIFO KAT 1 EŞLEŞTİ → ' + res.city.toUpperCase(), 'ok');
    setChimneyStatus('En alttaki küp (KAT 1 · "' + res.city + '") istasyon çipiyle eşleşti! Robot yoldan yeşil QR rotayla gidiyor.', 'EŞLEŞME: ' + res.city.toUpperCase(), 'ok');
    drawOled(
      'LIFO KAT 1 ESLESTI!',
      res.city,
      'QR ROTA → ISTASYON ' + (state.currentTargetBay + 1),
      '#22c55e'
    );
    updateTelemetry(true);
  }

  function startNextMission() {
    // If batch delivery already active, continue delivering LIFO from the lowest occupied slot
    if (state.deliveringBatch) {
      startNextBatchDelivery();
      return;
    }

    // Immediately return home once all city squares are filled — skip leftover cubes!
    if (allScenarioCitiesDone()) {
      state.queue = [];
      lockLeftoverCubes();
      state.activeMission = null;
      state.activeCube = null;
      state.chimneyActiveCube = null;
      state.currentTargetBay = -1;
      clearQrRouteRibbon();
      state.roadXray = false;
      var doneLabelImm = state.scenarioCityDelivered + '/' + state.scenarioCityTarget;
      if (state.robotLocation !== 'start') {
        state.waypoints = buildRoadPathToStart();
        state.waypointIndex = 0;
        state.phase = 'RETURNING_HOME';
        state.phaseTimer = 0;
        state.robotLocation = 'transit';
        setMoodLighting('neutral');
        setBeaconColor(0x22c55e);
        setMissionBadge(doneLabelImm + ' BİTTİ · BAŞLANGICA DÖNÜŞ', 'ok');
        drawOled('TUM SEHIRLER TAMAM!', doneLabelImm + ' TESLIM EDILDI', 'Baslangic noktasina donus', '#22c55e');
      } else {
        state.phase = 'IDLE';
        setMoodLighting('neutral');
        setBeaconColor(0x22c55e);
        setRfidLedColor(0x22c55e);
        setMissionBadge('GÖREV TAMAMLANDI (' + doneLabelImm + ')', 'ok');
        drawOled('GOREV TAMAMLANDI!', doneLabelImm + ' SEHIR TESLIM', 'Baslangic noktasinda hazir', '#22c55e');
      }
      updateTelemetry(true);
      return;
    }

    if (state.queue.length === 0) {
      state.activeMission = null;
      state.activeCube = null;
      state.chimneyActiveCube = null;
      state.currentTargetBay = -1;
      clearQrRouteRibbon();

      if (allScenarioCitiesDone()) {
        lockLeftoverCubes();
        state.roadXray = false;
        var doneLabel = state.scenarioCityDelivered + '/' + state.scenarioCityTarget;
        if (state.robotLocation !== 'start') {
          state.waypoints = buildRoadPathToStart();
          state.waypointIndex = 0;
          state.phase = 'RETURNING_HOME';
          state.phaseTimer = 0;
          state.robotLocation = 'transit';
          setMoodLighting('neutral');
          setBeaconColor(0x22c55e);
          setMissionBadge(doneLabel + ' BİTTİ · BAŞLANGICA DÖNÜŞ', 'ok');
          drawOled('TUM SEHIRLER TAMAM!', doneLabel + ' TESLIM EDILDI', 'Baslangic noktasina donus', '#22c55e');
        } else {
          state.phase = 'IDLE';
          setMoodLighting('neutral');
          setBeaconColor(0x22c55e);
          setRfidLedColor(0x22c55e);
          setMissionBadge('GÖREV TAMAMLANDI (' + doneLabel + ')', 'ok');
          drawOled('GOREV TAMAMLANDI!', doneLabel + ' SEHIR TESLIM', 'Baslangic noktasinda hazir', '#22c55e');
        }
      } else if (state.dockCubes.some(function (c) { return c.status === 'waiting'; })) {
        if (state.robotLocation === 'cubes') {
          state.phase = 'IDLE';
          setBeaconColor(0x38bdf8);
          setMissionBadge('KÜP BAŞINDA (' + state.chimneyStack.length + '/5)', 'idle');
          setChimneyStatus('Baca: ' + state.chimneyStack.length + '/5 küp. Sıradaki küpe tıklayın veya "Bacadaki Küpleri Dağıt"a basın.', 'BEKLİYOR', 'idle');
        } else {
          state.waypoints = buildRoadPathToCubeWait(findNextWaitCubeSlot());
          state.waypointIndex = 0;
          state.phase = 'GOING_TO_CUBE_WAIT';
          state.phaseTimer = 0;
          state.robotLocation = 'transit';
          setMoodLighting('neutral');
          setBeaconColor(0x38bdf8);
          setMissionBadge('KÜP ALANINA GEÇİLİYOR', 'working');
          drawOled('SIRADAKI EMIR', 'KUP ALANINA DONUS', 'Baca: ' + state.chimneyStack.length + '/5 hazir', '#38bdf8');
        }
      } else {
        state.phase = 'IDLE';
        setMoodLighting('neutral');
        setBeaconColor(0x38bdf8);
        setMissionBadge('HAZIR · BEKLEMEDE', 'idle');
      }
      updateTelemetry(true);
      return;
    }

    var mission = state.queue.shift();
    state.activeMission = mission;
    var cube = mission.cube;

    if (!cube) {
      var tempExtZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
      var tempX = state.robotX + tempExtZ * Math.sin(state.upperHeading || 0);
      var tempZ = state.robotZ + tempExtZ * Math.cos(state.upperHeading || 0);
      cube = createRfidCube(
        {
          id: null,
          hex: mission.rawHex || '',
          mode: mission.decodeResult && mission.decodeResult.mode ? mission.decodeResult.mode : 'A',
          invalid: false
        },
        0,
        tempX,
        tempZ,
        true
      );
      cube.group.position.y = CUBE_DOCK_TOP_Y;
      cube.status = 'queued';
      state.tempCubes.push(cube);
    }
    state.activeCube = cube;
    state.chimneyActiveCube = cube;

    clearQrRouteRibbon();
    setMoodLighting('neutral');

    var nextDepth = state.chimneyStack.length + 1;
    state.activeSlotIndex = 0; // Dual-DC-motor roller elevator always inserts new cube at KAT 1 (bottom) and pushes prior cubes UP!

    if (cube.isTemp || state.controlMode === 'manual') {
      state.chimneyPhaseProgress = 0;
      state.phase = 'EXTERNAL_RFID_SCAN';
      state.phaseTimer = 0;
      setBeaconColor(0x22d3ee);
      setMissionBadge('DIŞTAN RFID OKUMA', 'working');
      setChimneyStatus(
        cube.isTemp
          ? 'Ön duvar MFRC522 küpü içeri almadan dışarıdan tarıyor.'
          : 'Küp #' + (cube.slotIndex + 1) + ' içeri alınmadan önce dışarıdan RFID ile okunuyor.',
        'DIŞTAN OKUNUYOR',
        'working'
      );
      drawOled(
        'DIS RFID OKUMA',
        cube.isTemp ? 'MANUEL KUP' : ('KUP #' + (cube.slotIndex + 1)),
        'Almadan once taraniyor...',
        '#22d3ee'
      );
    } else {
      state.waypoints = buildRoadPathToCube(cube.slotIndex);
      state.waypointIndex = 0;
      state.phase = 'DRIVING_TO_CUBE';
      state.phaseTimer = 0;
      state.robotLocation = 'transit';
      setBeaconColor(0xf59e0b);
      setMissionBadge('KÜPE GİDİLİYOR: #' + (cube.slotIndex + 1), 'working');
      setChimneyStatus('Robot A koridorundan Küp #' + (cube.slotIndex + 1) + ' hizasına gidip dışarıdan RFID okuyacak.', 'KÜPE GİDİLİYOR', 'working');
      drawOled('DAGITIM MERKEZI A', 'KUP #' + (cube.slotIndex + 1) + ' HEDEF', 'Distan RFID okuma', '#fde047');
    }

    updateTelemetry(true);
  }

  function updateTurntableVisuals() {
    if (!state.turntableRingMat) return;
    if (state.pivotState === 'turning_upper') {
      state.turntableRingMat.color.setHex(0xfde047);
      state.turntableRingMat.emissive.setHex(0xfde047);
      state.turntableRingMat.emissiveIntensity = 1.9;
    } else if (state.pivotState === 'turning_lower') {
      state.turntableRingMat.color.setHex(0x22c55e);
      state.turntableRingMat.emissive.setHex(0x22c55e);
      state.turntableRingMat.emissiveIntensity = 1.75;
    } else {
      state.turntableRingMat.color.setHex(0x38bdf8);
      state.turntableRingMat.emissive.setHex(0x38bdf8);
      state.turntableRingMat.emissiveIntensity = 0.7;
    }
  }

  // Step-by-step two-module ground turn (NO hydraulic lift):
  //   1. turning_upper -> Upper module (OLED, arm, deck) turns first to face the target direction
  //   2. turning_lower -> Lower 4-wheel module counter-rotates its wheels on the ground to align
  function performModularTurn(desiredHeading, dt) {
    var diffUpper = normalizeAngle(desiredHeading - state.upperHeading);
    var diffLower = normalizeAngle(desiredHeading - state.lowerHeading);
    var s = state.speedMultiplier;

    if (state.pivotState === 'none') {
      if (Math.abs(diffUpper) <= 0.05 && Math.abs(diffLower) <= 0.05) {
        state.upperHeading = desiredHeading;
        state.lowerHeading = desiredHeading;
        state.robotHeading = desiredHeading;
        state.robotSpeed = 0;
        state.lowerTurnDir = 0;
        return true;
      }
      state.pivotState = 'turning_upper';
      state.pivotPauseTimer = 0;
      state.lowerTurnDir = 0;
    }

    state.robotSpeed = 0;
    state.steerAngle = 0;

    if (state.pivotState === 'turning_upper') {
      state.lowerTurnDir = 0;
      var uStep = ROBOT_TURN_SPEED * s * dt;
      if (Math.abs(diffUpper) > uStep) {
        state.upperHeading += Math.sign(diffUpper) * uStep;
      } else {
        state.upperHeading = desiredHeading;
        state.pivotPauseTimer += dt * s;
        if (state.pivotPauseTimer >= 0.12) {
          if (Math.abs(diffLower) <= 0.05) {
            state.lowerHeading = desiredHeading;
            state.pivotState = 'none';
            state.robotHeading = desiredHeading;
            return true;
          }
          state.pivotState = 'turning_lower';
        }
      }
      state.robotHeading = state.upperHeading;
      return false;
    }

    if (state.pivotState === 'turning_lower') {
      var lStep = ROBOT_TURN_SPEED * s * dt;
      if (Math.abs(diffLower) <= lStep) {
        state.lowerHeading = desiredHeading;
        state.lowerTurnDir = 0;
        state.pivotState = 'none';
        state.robotHeading = desiredHeading;
        return true;
      }
      state.lowerTurnDir = Math.sign(diffLower);
      state.lowerHeading += state.lowerTurnDir * lStep;
      state.robotHeading = state.upperHeading;
      return false;
    }

    return true;
  }

  function driveAlongWaypoints(dt, speed) {
    state.robotSpeed = 0;
    state.robotForwardSpeed = 0;
    state.robotStrafeSpeed = 0;
    state.lowerTurnDir = 0;
    state.pivotState = 'none';
    if (state.waypointIndex >= state.waypoints.length) {
      state.autoSpeed = 0;
      state.robotYawRate = 0;
      state.steerAngle = 0;
      return true;
    }

    var target = state.waypoints[state.waypointIndex];
    var dx = target.x - state.robotX;
    var dz = target.z - state.robotZ;
    var dist = Math.hypot(dx, dz);

    while (dist < 0.14) {
      state.robotX = target.x;
      state.robotZ = target.z;
      state.waypointIndex += 1;
      if (state.waypointIndex >= state.waypoints.length) {
        state.autoSpeed = 0;
        state.robotYawRate = 0;
        return true;
      }
      target = state.waypoints[state.waypointIndex];
      dx = target.x - state.robotX;
      dz = target.z - state.robotZ;
      dist = Math.hypot(dx, dz);
    }

    var terr = sampleFourWheelTerrain(state.robotX, state.robotZ, state.upperHeading);
    var hInfo = chooseHolonomicHeading(state.robotX, state.robotZ, target.x, target.z, state.phase, -Math.PI / 2, terr);
    var diff = normalizeAngle(hInfo.heading - state.upperHeading);
    var turnStep = ROBOT_TURN_SPEED * state.speedMultiplier * dt;
    if (Math.abs(diff) > 0.02) {
      var applied = Math.sign(diff) * Math.min(Math.abs(diff), turnStep);
      state.upperHeading = normalizeAngle(state.upperHeading + applied);
      state.robotYawRate = applied / Math.max(dt, 0.005);
    } else {
      state.upperHeading = hInfo.heading;
      state.robotYawRate = 0;
    }
    state.lowerHeading = state.upperHeading;
    state.robotHeading = state.upperHeading;
    state.steerAngle = 0;

    if (hInfo.requireAlign && Math.abs(diff) > 0.22) {
      state.autoSpeed = 0;
      return false;
    }

    var stackCount = state.chimneyStack ? state.chimneyStack.length : 0;
    var imuFactor = (state.imu && state.imu.active) ? state.imu.speedFactor : 1.0;
    var sinH0 = Math.sin(state.upperHeading);
    var cosH0 = Math.cos(state.upperHeading);
    var dirX = dx / dist;
    var dirZ = dz / dist;
    var latRatio = Math.abs(dirX * cosH0 + dirZ * (-sinH0)); // 0 = pure forward/back, 1 = pure sideways
    var mecanumDragFactor = 1 - 0.22 * latRatio; // realistic roller traction loss on diagonal/lateral travel (0.78..1.0)
    var effMaxSpeed = speed * imuFactor * mecanumDragFactor;
    var effAccel = terr.forwardGradeSin > 0.08
      ? ROBOT_ACCEL * Math.max(0.26, 1 - 1.15 * terr.forwardGradeSin * (1 + stackCount * 0.06))
      : ROBOT_ACCEL;
    var distToStop = hInfo.requireAlign
      ? getStraightDistanceToStop(state.waypoints, state.waypointIndex, state.robotX, state.robotZ)
      : getRemainingPathDistance(state.waypoints, state.waypointIndex, state.robotX, state.robotZ);
    state.autoSpeed = stepAutoVelocity(state.autoSpeed, effMaxSpeed, distToStop, dt, effAccel);
    var step = Math.min(dist, state.autoSpeed * dt);
    var vx = (dx / dist) * (step / Math.max(dt, 0.001));
    var vz = (dz / dist) * (step / Math.max(dt, 0.001));
    state.robotX += (dx / dist) * step;
    state.robotZ += (dz / dist) * step;
    var sinH = Math.sin(state.upperHeading);
    var cosH = Math.cos(state.upperHeading);
    state.robotForwardSpeed = vx * (-sinH) + vz * (-cosH);
    state.robotStrafeSpeed = vx * cosH + vz * (-sinH);
    state.robotSpeed = Math.hypot(state.robotForwardSpeed, state.robotStrafeSpeed);
    return false;
  }

  function rotateTowardHeading(desiredHeading, dt) {
    var diff = normalizeAngle(desiredHeading - state.upperHeading);
    var step = ROBOT_TURN_SPEED * state.speedMultiplier * dt;
    state.pivotState = 'none';
    state.lowerTurnDir = 0;
    state.steerAngle = 0;
    state.robotForwardSpeed = 0;
    state.robotStrafeSpeed = 0;
    state.robotSpeed = 0;
    if (Math.abs(diff) <= step) {
      state.upperHeading = desiredHeading;
      state.lowerHeading = desiredHeading;
      state.robotHeading = desiredHeading;
      state.robotYawRate = 0;
      return true;
    }
    state.upperHeading = normalizeAngle(state.upperHeading + Math.sign(diff) * step);
    state.lowerHeading = state.upperHeading;
    state.robotHeading = state.upperHeading;
    state.robotYawRate = Math.sign(diff) * ROBOT_TURN_SPEED * state.speedMultiplier;
    return false;
  }

  function createDragCableGeometry(boomExtend, chimneyDrop, liftBoost) {
    var liveBoomZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, boomExtend || 0);
    var travelY = CHIMNEY_LIFTED_Y + (liftBoost || 0);
    var liveChimY = BOOM_MOUNT_Y + lerp(travelY, CHIMNEY_SEATED_Y, chimneyDrop || 0);
    var headTopY = liveChimY + CHIMNEY_HEIGHT + 0.12;
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, headTopY + 0.06, liveBoomZ + 0.35),
      new THREE.Vector3(-0.24, headTopY + 0.42, liveBoomZ + 0.42),
      new THREE.Vector3(-0.24, headTopY + 0.62, liveBoomZ + 0.78),
      new THREE.Vector3(-0.22, Math.max(2.30, liveChimY + 2.35), Math.max(liveBoomZ + 0.88, -0.35)),
      new THREE.Vector3(-0.20, 1.32, 0.08)
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.048, 10, false);
  }

  function updateElevatorColorSensors(elapsed) {
    if (!state.colorSensors || state.colorSensors.length === 0) return;
    var boomZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
    var sinH = Math.sin(state.upperHeading || 0);
    var cosH = Math.cos(state.upperHeading || 0);
    var elevX = state.robotX + boomZ * sinH;
    var elevZ = state.robotZ + boomZ * cosH;

    var detectedCount = 0;
    var matchedIdx = -1;
    var isHoverCheck = state.phase === 'CHIMNEY_DISCHARGE';

    // 4× Bottom-Corner RGB Color Sensors sampling REAL surface color directly underneath each corner!
    for (var i = 0; i < state.colorSensors.length; i++) {
      var cs = state.colorSensors[i];
      var sx = elevX + cs.lx * cosH + cs.lz * sinH;
      var sz = elevZ - cs.lx * sinH + cs.lz * cosH;
      var hit = -1;
      for (var s = 0; s < state.stations.length; s++) {
        var st = state.stations[s];
        if (Math.abs(sx - st.x) <= 0.90 && Math.abs(sz - st.padZ) <= 0.90) {
          hit = s;
          break;
        }
      }
      cs.detected = hit !== -1;
      cs.stationIndex = hit;
      if (cs.detected) {
        detectedCount += 1;
        matchedIdx = hit;
        cs.r = 37; cs.g = 99; cs.b = 235; cs.label = 'MAVİ ✓';
      } else {
        var trS = getTerrainHeightAndSlope(sx, sz);
        if (trS && trS.onRamp) {
          cs.r = 120; cs.g = 128; cs.b = 140; cs.label = 'RAMPA';
        } else if (
          (Math.abs(sx - LANE_A_X) <= 3.9 && sz >= -10.5 && sz <= 28.0) ||
          (Math.abs(sx - LANE_B_X) <= 3.9 && sz >= -10.5 && sz <= 28.0) ||
          (sz <= -2.5 && sz >= -10.5 && Math.abs(sx) <= 15.8) ||
          (sz <= -14.0 && sz >= -28.6 && Math.abs(sx) <= 16.8)
        ) {
          cs.r = 232; cs.g = 240; cs.b = 250; cs.label = 'BEYAZ';
        } else {
          cs.r = 42; cs.g = 56; cs.b = 78; cs.label = 'GRİ';
        }
      }
    }

    state.colorSensorDetectedCount = detectedCount;
    state.colorSensorMatchedStation = matchedIdx;

    for (var j = 0; j < state.colorSensors.length; j++) {
      var cs2 = state.colorSensors[j];
      if (detectedCount === 4 && cs2.detected) {
        cs2.ledMat.color.setHex(0x22c55e);
        cs2.ledMat.emissive.setHex(0x22c55e);
        cs2.coneMat.color.setHex(0x22c55e);
        cs2.coneMat.opacity = 0.42 + 0.14 * Math.sin(elapsed * 10);
      } else if (cs2.detected) {
        cs2.ledMat.color.setHex(0x38bdf8);
        cs2.ledMat.emissive.setHex(0x0284c7);
        cs2.coneMat.color.setHex(0x38bdf8);
        cs2.coneMat.opacity = 0.34;
      } else {
        cs2.ledMat.color.setHex(isHoverCheck ? 0xf8fafc : 0x64748b);
        cs2.ledMat.emissive.setHex(isHoverCheck ? 0x94a3b8 : 0x1e293b);
        cs2.coneMat.color.setHex(isHoverCheck ? 0x38bdf8 : 0x94a3b8);
        cs2.coneMat.opacity = isHoverCheck ? 0.24 : 0.10;
      }
    }
  }

  function updateChimneyAndWheels(dt, elapsed) {
    // 1. True X-Mecanum holonomic wheel spin (STRICTLY frozen when vehicle is stopped!)
    state.steerPivots.forEach(function (piv) {
      piv.rotation.y = 0;
    });
    spinMecanumWheels(state.wheelSpinGroups, state.robotForwardSpeed, state.robotStrafeSpeed, state.robotYawRate, dt);

    // 2. External cantilever boom extension & IMU-adjusted vertical elevator height
    var curBoost = (state.imu && typeof state.imu.elevatorClearanceBoost === 'number') ? state.imu.elevatorClearanceBoost : 0;
    var travelY = CHIMNEY_LIFTED_Y + curBoost;
    if (state.boomSlideGroup) {
      state.boomSlideGroup.position.z = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
    }
    if (state.chimneyGroup) {
      state.chimneyGroup.position.y = lerp(travelY, CHIMNEY_SEATED_Y, state.chimneyDrop || 0);
    }

    // 3. Opposing DC-motor roller walls stay permanently FIXED width (never narrow!)
    if (state.leftRollerWall) state.leftRollerWall.position.x = 0;
    if (state.rightRollerWall) state.rightRollerWall.position.x = 0;

    // 3B. Dynamically update single-piece continuous cable tube between elevator top collar and chassis terminal
    var curBoom = state.boomExtend || 0;
    var curDrop = state.chimneyDrop || 0;
    if (state.dragCableMesh && (
      Math.abs(curBoom - state.lastCableBoom) > 1e-4 ||
      Math.abs(curDrop - state.lastCableDrop) > 1e-4 ||
      Math.abs(curBoost - state.lastCableBoost) > 1e-4
    )) {
      if (state.dragCableMesh.geometry) state.dragCableMesh.geometry.dispose();
      state.dragCableMesh.geometry = createDragCableGeometry(curBoom, curDrop, curBoost);
      state.lastCableBoom = curBoom;
      state.lastCableDrop = curDrop;
      state.lastCableBoost = curBoost;
    }

    // 4. Spin opposing rubber friction rollers ONLY while DC motors are active!
    // Three.js Y-up right-handed (+Z rear/out): left (+X inner face) needs +rotZ for UP, right (-X inner face) needs -rotZ for UP!
    if (state.rollerDir !== 0) {
      state.rollerAngle += state.rollerDir * 8.5 * state.speedMultiplier * dt;
      setMotorLeds(state.rollerDir > 0 ? 0x22c55e : 0xf59e0b, state.rollerDir > 0 ? 0x16a34a : 0xd97706);
    } else {
      setMotorLeds(0x38bdf8, 0x0284c7);
    }
    for (var lr = 0; lr < state.leftRollers.length; lr++) {
      state.leftRollers[lr].rotation.z = state.rollerAngle;
    }
    for (var rr = 0; rr < state.rightRollers.length; rr++) {
      state.rightRollers[rr].rotation.z = -state.rollerAngle;
    }

    // 5. Keep stored cubes stacked face-to-face inside the pinch rollers (shifting smoothly during motor push/lower!)
    var stackLen = state.chimneyStack.length;
    for (var i = 0; i < stackLen; i++) {
      var item = state.chimneyStack[i];
      if (!item || !item.cube || !item.cube.group) continue;
      if (item.cube.group.parent !== state.chimneyCubesGroup) continue;
      // Exiting bottom cube during CHIMNEY_DISCHARGE is positioned explicitly (0.60 -> 0.05)
      if (state.phase === 'CHIMNEY_DISCHARGE' && i === stackLen - 1 && state.chimneyPhaseProgress >= 0.38 && state.chimneyPhaseProgress < 0.72) {
        continue;
      }
      var baseSlot = (stackLen - 1) - i;
      var slotFrac = baseSlot + (state.rollerShiftOffset || 0);
      var cubeY = CHIMNEY_BASE_LOCAL_Y + slotFrac * CHIMNEY_SLOT_STEP;
      item.cube.group.position.set(0, cubeY, 0);
      item.cube.group.rotation.set(0, 0, 0);
    }

    // 6. Unnecessary 3D RF scan ring animation disabled
    if (state.chimneyScanRing) state.chimneyScanRing.visible = false;
  }

  function updateMissionState(dt) {
    // Unconditionally zero wheel motion every tick; only driving/yaw branches set non-zero values!
    state.robotSpeed = 0;
    state.robotForwardSpeed = 0;
    state.robotStrafeSpeed = 0;
    state.robotYawRate = 0;
    state.lowerTurnDir = 0;
    if (
      state.phase !== 'DRIVING_TO_CUBE' &&
      state.phase !== 'DRIVING_TO_CITY' &&
      state.phase !== 'GOING_TO_CUBE_WAIT' &&
      state.phase !== 'RETURNING_HOME'
    ) {
      state.autoSpeed = 0;
    }

    var s = state.speedMultiplier;
    var mission = state.activeMission;
    var cube = state.activeCube;

    // ===== COLLECT PHASE 1: Drive strictly in Corridor A and stop beside Dağıtım Merkezi A =====
    if (state.phase === 'DRIVING_TO_CUBE') {
      var arrivedCube = driveAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s);
      if (arrivedCube) {
        state.robotLocation = 'cubes';
        if (rotateTowardHeading(-Math.PI / 2, dt)) {
          state.chimneyPhaseProgress = 0;
          state.phase = 'EXTERNAL_RFID_SCAN';
          state.phaseTimer = 0;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          setBeaconColor(0x22d3ee);
          setRfidLedColor(0x22d3ee);
          setMissionBadge('DIŞTAN RFID OKUMA → #' + (cube.slotIndex + 1), 'working');
          setChimneyStatus('Küp #' + (cube.slotIndex + 1) + ' içeri alınmadan önce ön MFRC522 ile dışarıdan okunuyor.', 'DIŞTAN OKUNUYOR', 'working');
          drawOled('DIS RFID OKUMA', 'KUP #' + (cube.slotIndex + 1), 'Almadan once taraniyor', '#22d3ee');
          updateTelemetry(true);
        }
      }
      return;
    }

    // ===== COLLECT PHASE 1B: External MFRC522 RFID pre-scan (FIXED boom — NO forward thrust!) =====
    if (state.phase === 'EXTERNAL_RFID_SCAN') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.06, 0, 1);
      state.boomExtend = 0;
      state.chimneyDrop = 0;

      if (state.chimneyPhaseProgress >= 1) {
        var preRes = mission.decodeResult;
        revealCubeVisual(cube, preRes);
        if (typeof mission.onScanRevealed === 'function') {
          mission.onScanRevealed(preRes);
        }

        var skipClaimed = false;
        if (preRes.ok && state.arenaMode === 'versus') {
          var vIdx = ensureStationForCity(preRes.city, preRes.plateFormatted);
          if (state.stations[vIdx] && state.stations[vIdx].claimedBy) skipClaimed = true;
        }

        if (!preRes.ok || skipClaimed) {
          cube.status = 'rejected';
          setRfidLedColor(skipClaimed ? 0xf59e0b : 0xef4444);
          setBeaconColor(skipClaimed ? 0xf59e0b : 0xef4444);
          if (!skipClaimed) setMoodLighting('red');
          state.phase = 'EXTERNAL_REJECT_RETRACT';
          state.phaseTimer = 0;
          state.chimneyPhaseProgress = 0;
          if (skipClaimed) {
            setMissionBadge('KARE DOLU · ATLANDI', 'working');
            setChimneyStatus('"' + preRes.city + '" karesini Kollu İKA aldı! Küp içeri alınmadan atlanıyor.', 'DOLU · ATLANDI', 'working');
            drawOled('KARE DOLU!', preRes.city, 'Iceri alinmadan atla', '#f59e0b');
          } else if (preRes.isEmptyChip) {
            setMissionBadge('BOŞ KÜP! DIŞARIDAN REDDEDİLDİ', 'err');
            setChimneyStatus('BOŞ ÇİP dışarıdan tespit edildi! Küp asansöre hiç alınmadan reddedildi.', 'DIŞTAN RED · BOŞ', 'err');
            drawOled('BOS KUP! [DIS RED]', 'ICERI ALINMADI', 'Sonraki kupe geciliyor', '#ef4444');
          } else {
            setMissionBadge('GEÇERSİZ KÜP! DIŞ RED', 'err');
            setChimneyStatus('Geçersiz kart dışarıdan algılandı! Asansör içeri almadan devam ediyor.', 'DIŞTAN RED', 'err');
            drawOled('GECERSIZ KUP!', 'ICERI ALINMADI', String(preRes.errorCode || 'ERR'), '#ef4444');
          }
        } else {
          setRfidLedColor(0x22c55e);
          setBeaconColor(0x22c55e);
          setMoodLighting('green');
          state.phase = 'BOOM_EXTEND_SEAT';
          state.phaseTimer = 0;
          state.chimneyPhaseProgress = 0;
          setMissionBadge('ONAY: ' + preRes.city.toUpperCase() + ' · İNİYOR', 'ok');
          setChimneyStatus('"' + preRes.city + '" dışarıdan doğrulandı! Asansör ileri gitmeden doğrudan inip alacak.', 'İÇERİ ALINIYOR', 'ok');
          drawOled('DIS ONAY: ' + preRes.city, 'ASANSOR INIYOR', 'Ileri gitmeden dik inis', '#22c55e');
        }
        updateTelemetry(true);
      }
      return;
    }

    // ===== COLLECT PHASE 1C: Brief pause before advancing if external RFID rejected the cube =====
    if (state.phase === 'EXTERNAL_REJECT_RETRACT') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.06, 0, 1);
      state.boomExtend = 0;
      state.chimneyDrop = 0;

      if (state.chimneyPhaseProgress >= 1) {
        if (cube && cube.isTemp) {
          if (cube.group.parent) cube.group.parent.remove(cube.group);
          state.tempCubes = state.tempCubes.filter(function (tc) { return tc !== cube; });
        }
        resetReaderStatuses();
        setMoodLighting('neutral');
        if (typeof mission.onMissionComplete === 'function') {
          mission.onMissionComplete(false, -1, false, 'rejected');
        }
        if (state.queue.length > 0 || allScenarioCitiesDone()) {
          startNextMission();
        } else {
          state.activeMission = null;
          state.activeCube = null;
          state.phase = 'IDLE';
          if (cube && !cube.isTemp) state.robotLocation = 'cubes';
          setMissionBadge('BOŞ KÜP DIŞARIDAN REDDEDİLDİ', 'err');
          setChimneyStatus('Boş küp içeri alınmadan reddedildi. Baca: ' + state.chimneyStack.length + '/5 küp.', 'BOŞ KÜP REDDEDİLDİ', 'err');
          updateTelemetry(true);
        }
      }
      return;
    }

    // ===== COLLECT PHASE 2: Drop elevator straight DOWN over verified cube (ZERO forward thrust!) =====
    if (state.phase === 'BOOM_EXTEND_SEAT') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.42, 0, 1);
      state.boomExtend = 0;
      state.chimneyDrop = state.chimneyPhaseProgress * state.chimneyPhaseProgress * (3 - 2 * state.chimneyPhaseProgress);

      if (state.chimneyPhaseProgress >= 1) {
        state.boomExtend = 0;
        state.chimneyDrop = 1;
        if (cube && cube.group) {
          cube.status = 'picked';
          cube.ringMat.opacity = 0;
          if (cube.group.parent) cube.group.parent.remove(cube.group);
          state.chimneyCubesGroup.add(cube.group);
          cube.group.position.set(0, 0, 0);
          cube.group.rotation.set(0, 0, 0);
        }
        state.rollerDir = 1;
        state.rollerShiftOffset = 0;
        state.phase = 'ROLLER_PINCH_PUSH';
        state.phaseTimer = 0;
        state.chimneyPhaseProgress = 0;
        setMissionBadge('SABİT MAKARA YUKARI ÇEKİYOR ↑', 'working');
        setChimneyStatus('Dönen makaralar daralmadan sabit genişlikte küpü doğrudan yukarı çekiyor.', 'YUKARI ÇEKİLİYOR ↑', 'working');
        drawOled('DC MOTORLAR AKTIF', 'YUKARI CEKILIYOR ↑', 'Sabit genislik · daralmaz', '#38bdf8');
        updateTelemetry(true);
      }
      return;
    }

    // ===== COLLECT PHASE 3: Fixed-gap rollers pull verified cube straight UP and push onto LIFO stack =====
    if (state.phase === 'ROLLER_PINCH_PUSH') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.60, 0, 1);
      state.pinchFrac = 1;
      state.rollerDir = 1;
      var easedPush = state.chimneyPhaseProgress * state.chimneyPhaseProgress * (3 - 2 * state.chimneyPhaseProgress);
      state.rollerShiftOffset = easedPush;
      if (cube && cube.group) {
        cube.group.position.set(0, lerp(0, CHIMNEY_BASE_LOCAL_Y, easedPush), 0);
      }

      if (state.chimneyPhaseProgress >= 1) {
        state.pinchFrac = 1;
        state.rollerDir = 0;
        state.rollerShiftOffset = 0;
        var okRes = mission.decodeResult;
        setRfidLedColor(0x22c55e);
        setBeaconColor(0x22c55e);
        state.chimneyStack.push({
          cube: cube,
          decodeResult: okRes,
          rawHex: mission.rawHex || '',
          targetBay: -1,
          mission: mission
        });
        state.chimneyActiveCube = null;
        state.phase = 'BOOM_RETRACT';
        state.phaseTimer = 0;
        state.chimneyPhaseProgress = 0;
        setMissionBadge('ALINDI: ' + okRes.city.toUpperCase() + ' (' + state.chimneyStack.length + '/5)', 'ok');
        setChimneyStatus('"' + okRes.city + '" sabit makaralı asansöre istiflendi (' + state.chimneyStack.length + '/5 LIFO).', 'KAYIT: ' + okRes.city.toUpperCase(), 'ok');
        drawOled('BASARIYLA ALINDI', okRes.city, 'LIFO Istif: ' + state.chimneyStack.length + '/5', '#22c55e');
        updateTelemetry(true);
      }
      return;
    }

    // ===== COLLECT PHASE 4: Scan newly lifted cube at KAT 1 using the FRONT WALL MFRC522 RFID reader =====
    if (state.phase === 'CHIMNEY_SCANNING') {
      state.phaseTimer += dt * s;
      if (state.phaseTimer >= 0.70) {
        var res = mission.decodeResult;
        revealCubeVisual(cube, res);
        if (typeof mission.onScanRevealed === 'function') {
          mission.onScanRevealed(res);
        }

        if (!res.ok) {
          cube.status = 'rejected';
          setRfidLedColor(0xef4444);
          setBeaconColor(0xef4444);
          setMoodLighting('red');
          state.rollerDir = -1;
          state.dischargedCubePlaced = false;
          state.phase = 'CHIMNEY_REJECT';
          state.phaseTimer = 0;
          state.chimneyPhaseProgress = 0;

          if (res.isEmptyChip) {
            setMissionBadge('BOŞ KÜP! GERİ İNDİRİLİYOR', 'err');
            setChimneyStatus('BOŞ ÇİP tespit edildi! İki DC motor ters dönerek boş küpü altı açık girişten yere bırakıyor.', 'BOŞ KÜP REDDİ', 'err');
            drawOled('BOS KUP! [VERI YOK]', 'DC MOTOR GERI ↓', 'Yerine indiriliyor', '#ef4444');
          } else {
            setMissionBadge('GEÇERSİZ KÜP! REDDEDİLİYOR', 'err');
            setChimneyStatus('Geçersiz kart algılandı! DC motorlar geri dönerek küpü yere bırakıyor.', 'GEÇERSİZ KÜP', 'err');
            drawOled('HATA: DOGRULAMA!', 'GECERSIZ KUP', String(res.errorCode || 'ERR'), '#ef4444');
          }
        } else {
          setRfidLedColor(0x22c55e);
          setBeaconColor(0x22c55e);
          setMoodLighting('green');
          state.chimneyStack.push({
            cube: cube,
            decodeResult: res,
            rawHex: mission.rawHex || '',
            targetBay: -1,
            mission: mission
          });
          state.rollerShiftOffset = 0;
          state.chimneyActiveCube = null;
          state.phase = 'BOOM_RETRACT';
          state.phaseTimer = 0;
          state.chimneyPhaseProgress = 0;
          setMissionBadge('ONAY: ' + res.city.toUpperCase() + ' (' + state.chimneyStack.length + '/5)', 'ok');
          setChimneyStatus('"' + res.city + '" doğrulandı! Makaralar kutuları sıkıştırarak tutarken asansör toplanıyor.', 'KAYIT: ' + res.city.toUpperCase(), 'ok');
          drawOled('DOGRULANDI!', res.city, 'LIFO Istif: ' + state.chimneyStack.length + '/5', '#22c55e');
        }
        updateTelemetry(true);
      }
      return;
    }

    // ===== COLLECT PHASE 4B: Reverse DC motors down (0..0.52), release cube w/ g=9.8 (0.52..0.64), lift & retract (0.64..1.00) =====
    if (state.phase === 'CHIMNEY_REJECT') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 1.05, 0, 1);

      if (state.chimneyPhaseProgress < 0.52) {
        var trj = state.chimneyPhaseProgress / 0.52;
        var easedRj = trj * trj * (3 - 2 * trj);
        state.pinchFrac = 1;
        state.rollerDir = -1;
        state.rollerShiftOffset = 1 - easedRj;
        if (cube && cube.group && cube.group.parent === state.chimneyCubesGroup) {
          cube.group.position.set(0, lerp(CHIMNEY_BASE_LOCAL_Y, 0, easedRj), 0);
        }
      } else if (state.chimneyPhaseProgress < 0.64) {
        // Release cube smoothly onto ground pad with g = 9.8 m/s² settle and relax rollers if shaft is empty
        if (!state.dischargedCubePlaced) {
          state.dischargedCubePlaced = true;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          if (cube) {
            if (cube.group.parent) cube.group.parent.remove(cube.group);
            if (cube.isTemp) {
              state.tempCubes = state.tempCubes.filter(function (tc) { return tc !== cube; });
            } else {
              cube.group.position.set(cube.x, CUBE_DOCK_TOP_Y + 0.08, cube.z);
              cube.group.rotation.set(0, 0, 0);
              cube.vy = -0.35;
              cube.grounded = false;
              cube.floorY = CUBE_DOCK_TOP_Y;
              state.dockGroup.add(cube.group);
            }
          }
        }
      } else {
        var tLift = (state.chimneyPhaseProgress - 0.64) / 0.36;
        if (tLift < 0.50) {
          state.chimneyDrop = 1 - (tLift / 0.50);
          state.boomExtend = 1;
        } else {
          state.chimneyDrop = 0;
          state.boomExtend = 1 - ((tLift - 0.50) / 0.50);
        }
      }

      if (state.chimneyPhaseProgress >= 1) {
        state.boomExtend = 0;
        state.chimneyDrop = 0;
        state.rollerDir = 0;
        state.rollerShiftOffset = 0;
        state.pinchFrac = 1;
        state.dischargedCubePlaced = false;
        state.chimneyActiveCube = null;
        resetReaderStatuses();
        setMoodLighting('neutral');
        if (typeof mission.onMissionComplete === 'function') {
          mission.onMissionComplete(false, -1, false, 'rejected');
        }
        if (state.queue.length > 0 || allScenarioCitiesDone()) {
          startNextMission();
        } else {
          state.activeMission = null;
          state.activeCube = null;
          state.phase = 'IDLE';
          if (cube && !cube.isTemp) state.robotLocation = 'cubes';
          setMissionBadge('BOŞ KÜP GERİ BIRAKILDI', 'err');
          setChimneyStatus('Boş küp yerine bırakıldı ve dış kol toplandı. Baca: ' + state.chimneyStack.length + '/5 küp.', 'BOŞ KÜP REDDEDİLDİ', 'err');
          updateTelemetry(true);
        }
      }
      return;
    }

    // ===== COLLECT PHASE 5: Lift elevator straight UP (boom stays fixed at 0!) =====
    if (state.phase === 'BOOM_RETRACT') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.34, 0, 1);
      state.boomExtend = 0;
      var trLift = state.chimneyPhaseProgress;
      state.chimneyDrop = 1 - (trLift * trLift * (3 - 2 * trLift));

      if (state.chimneyPhaseProgress >= 1) {
        state.chimneyDrop = 0;
        state.boomExtend = 0;
        var storedRes = mission.decodeResult;
        resetReaderStatuses();

        if (typeof mission.onMissionComplete === 'function') {
          mission.onMissionComplete(true, -1, false, 'loaded');
        }

        var scenarioReady = state.scenarioCityTarget > 0 && state.chimneyStack.length >= state.scenarioCityTarget;
        var chimneyFull = state.chimneyStack.length >= CHIMNEY_MAX_CAPACITY;
        var tempImmediate = cube && cube.isTemp && state.queue.length === 0;

        if (state.controlMode === 'manual') {
          state.activeMission = null;
          state.activeCube = null;
          state.phase = 'IDLE';
          state.queue = [];
          setMoodLighting('neutral');
          setBeaconColor(0x38bdf8);
          setMissionBadge('MANUEL · BACA: ' + state.chimneyStack.length + '/5', 'idle');
          setChimneyStatus('"' + storedRes.city + '" bacaya alındı (' + state.chimneyStack.length + '/5). Yön tuşlarıyla sürün; istasyonda B veya Bırak basın.', 'MANUEL · ' + state.chimneyStack.length + '/5', 'idle');
          drawOled('MANUEL: ' + state.chimneyStack.length + '/5 KUP', 'SON: ' + storedRes.city, 'Istasyona sur -> B: Birak', '#22c55e');
          updateTelemetry(true);
        } else if (scenarioReady || chimneyFull || tempImmediate) {
          if (scenarioReady) {
            lockLeftoverCubes();
          }
          state.queue = [];
          state.deliveringBatch = true;
          startNextBatchDelivery();
        } else if (state.queue.length > 0) {
          setMoodLighting('neutral');
          startNextMission();
        } else {
          state.activeMission = null;
          state.activeCube = null;
          state.phase = 'IDLE';
          setMoodLighting('neutral');
          setBeaconColor(0x38bdf8);
          setMissionBadge('BACA: ' + state.chimneyStack.length + '/5 · SIRADAKİ KÜP', 'idle');
          setChimneyStatus('"' + storedRes.city + '" bacaya eklendi (' + state.chimneyStack.length + '/5 LIFO). Sıradaki küpe tıklayın veya dağıtımı başlatın.', 'HAZIR · ' + state.chimneyStack.length + '/5', 'idle');
          drawOled('BACA: ' + state.chimneyStack.length + '/5 KUP', 'SON: ' + storedRes.city, 'Siradaki kupu secin', '#22c55e');
          updateTelemetry(true);
        }
      }
      return;
    }

    // ===== VERSUS STRATEGY: Eject bottom mouth cube outward so unclaimed city cube ABOVE it can be delivered! =====
    if (state.phase === 'VERSUS_EJECT_DISCARD') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 0.48, 0, 1);
      var ejItem = state.chimneyStack[state.chimneyStack.length - 1];
      var ejCube = ejItem ? ejItem.cube : null;
      state.boomExtend = 0;
      if (state.chimneyPhaseProgress < 0.25) {
        var tEjD = state.chimneyPhaseProgress / 0.25;
        state.chimneyDrop = tEjD * tEjD * (3 - 2 * tEjD);
      } else if (state.chimneyPhaseProgress < 0.65) {
        state.chimneyDrop = 1;
        var teE = (state.chimneyPhaseProgress - 0.25) / 0.40;
        state.rollerDir = -1;
        state.rollerShiftOffset = -teE;
        if (ejCube && ejCube.group && ejCube.group.parent === state.chimneyCubesGroup) {
          ejCube.group.position.set(0, lerp(CHIMNEY_BASE_LOCAL_Y, 0.08, teE), 0);
        }
      } else {
        if (!state.dischargedCubePlaced) {
          state.dischargedCubePlaced = true;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          var popped = state.chimneyStack.pop();
          var poppedCity = (popped && popped.decodeResult && popped.decodeResult.city) ? popped.decodeResult.city : 'KÜP';
          if (popped && popped.cube) {
            var pc = popped.cube;
            var dropW = getExternalChimneyWorldPos(0.35);
            if (pc.group.parent) pc.group.parent.remove(pc.group);
            var sideSign = state.robotX >= 0 ? -1 : 1;
            var ejAng = (state.upperHeading || 0) + sideSign * 0.65;
            pc.x = dropW.x;
            pc.z = dropW.z;
            pc.group.position.set(dropW.x, CUBE_DOCK_TOP_Y + 0.35, dropW.z);
            pc.vx = -Math.sin(ejAng) * 4.2;
            pc.vz = -Math.cos(ejAng) * 4.2;
            pc.vy = 1.85;
            pc.spinZ = sideSign * 4.5;
            pc.grounded = false;
            pc.floorY = CUBE_DOCK_TOP_Y;
            pc.status = 'rejected';
            state.dockGroup.add(pc.group);
          }
          setMissionBadge('AĞIZDAN ATILDI: ' + poppedCity.toUpperCase(), 'working');
          setChimneyStatus('"' + poppedCity + '" küpü robot kol tarafından doldurulduğu için ağızdan fırlatıldı! Üstteki küpe geçiliyor.', 'ATILDI → SIRADAKİ', 'working');
          drawOled('AGIZDAN ATILDI!', poppedCity + ' -> ATILDI', 'Sira digerinde!', '#f59e0b');
        }
        var tEjL = clamp((state.chimneyPhaseProgress - 0.65) / 0.35, 0, 1);
        state.chimneyDrop = 1 - (tEjL * tEjL * (3 - 2 * tEjL));
      }
      if (state.chimneyPhaseProgress >= 1) {
        state.chimneyDrop = 0;
        state.rollerDir = 0;
        state.rollerShiftOffset = 0;
        state.dischargedCubePlaced = false;
        state.chimneyActiveCube = null;
        startNextBatchDelivery();
      }
      return;
    }

    // ===== LIFO DELIVERY PHASE 1: Match bottom cube (Slot 0 / KAT 1) with city station =====
    if (state.phase === 'MATCH_BOTTOM_CUBE') {
      if (state.arenaMode === 'versus' && state.stations[state.currentTargetBay] && state.stations[state.currentTargetBay].claimedBy === 'arm') {
        startNextBatchDelivery();
        return;
      }
      state.phaseTimer += dt * s;
      if (state.phaseTimer >= 0.06) {
        state.waypoints = buildRoadPathToBay(state.currentTargetBay);
        state.waypointIndex = 0;
        state.phase = 'DRIVING_TO_CITY';
        state.phaseTimer = 0;
        state.robotLocation = 'transit';
        var topPeek = state.chimneyStack[state.chimneyStack.length - 1];
        var matchCity = topPeek ? topPeek.decodeResult.city : '';
        setMissionBadge('DAĞITIM → ' + matchCity, 'working');
        setChimneyStatus('Robot C bölgesinden en kısa yolla "' + matchCity + '" istasyonuna (İst. ' + (state.currentTargetBay + 1) + ') gidiyor.', 'TAŞINIYOR: ' + matchCity.toUpperCase(), 'working');
      }
      return;
    }

    // ===== LIFO DELIVERY PHASE 2: Drive via shortest C-zone path to bay stop =====
    if (state.phase === 'DRIVING_TO_CITY') {
      if (state.arenaMode === 'versus' && state.stations[state.currentTargetBay] && state.stations[state.currentTargetBay].claimedBy === 'arm') {
        startNextBatchDelivery();
        return;
      }
      var arrivedCity = driveAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s);
      if (arrivedCity) {
        state.robotLocation = 'bay';
        if (rotateTowardHeading(0, dt)) {
          var dItem = state.chimneyStack[state.chimneyStack.length - 1];
          state.activeSlotIndex = 0;
          state.chimneyActiveCube = dItem ? dItem.cube : null;
          state.chimneyPhaseProgress = 0;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          state.dischargedCubePlaced = false;
          state.phase = 'CHIMNEY_DISCHARGE';
          state.phaseTimer = 0;
          var cityName = dItem ? dItem.decodeResult.city : '';
          setChimneyStatus('İstasyon ' + (state.currentTargetBay + 1) + ' önünde duruldu! Dış asansör uzanıp "' + cityName + '" küpünü altın çipin üstüne indirecek.', 'ÇIKIŞ: ' + cityName.toUpperCase(), 'ok');
          drawOled('ISTASYON ' + (state.currentTargetBay + 1), 'ASANSOR INDIRIYOR', cityName, '#22c55e');
        }
      }
      return;
    }

    // ===== LIFO DELIVERY PHASE 3: Extend boom & seat → reverse DC motors (0.60 → 0.05) → lift & retract =====
    if (state.phase === 'CHIMNEY_DISCHARGE') {
      state.phaseTimer += dt * s;
      state.chimneyPhaseProgress = clamp(state.phaseTimer / 1.25, 0, 1);

      var st = state.stations[state.currentTargetBay];
      if (!state.dischargedCubePlaced && !state.manualDropToGround && state.arenaMode === 'versus' && st && st.claimedBy === 'arm') {
        state.chimneyDrop = 0;
        state.rollerDir = 0;
        state.rollerShiftOffset = 0;
        state.chimneyActiveCube = null;
        startNextBatchDelivery();
        return;
      }
      var dItemLive = state.chimneyStack[state.chimneyStack.length - 1];
      var dCube = dItemLive ? dItemLive.cube : null;

      state.boomExtend = 0;
      if (state.chimneyPhaseProgress < 0.20) {
        state.chimneyDrop = 0;
        if (state.colorSensorDetectedCount === 4) {
          drawOled('4x RENK SENSORU!', '4/4 MAVI KARE OK', 'Otomatik birakma...', '#22c55e');
          setMissionBadge('4/4 MAVİ KARE · OTO BIRAKMA', 'ok');
        }
      } else if (state.chimneyPhaseProgress < 0.38) {
        var td1 = (state.chimneyPhaseProgress - 0.20) / 0.18;
        state.chimneyDrop = td1 * td1 * (3 - 2 * td1);
      } else if (state.chimneyPhaseProgress < 0.72) {
        state.chimneyDrop = 1;
        state.pinchFrac = 1;
        var t2 = (state.chimneyPhaseProgress - 0.38) / 0.34;
        var easedDrop = t2 * t2 * (3 - 2 * t2);
        state.rollerDir = -1;
        state.rollerShiftOffset = -easedDrop;
        if (dCube && dCube.group && dCube.group.parent === state.chimneyCubesGroup) {
          dCube.group.position.set(0, lerp(CHIMNEY_BASE_LOCAL_Y, 0.05, easedDrop), 0);
        }
      } else {
        if (!state.dischargedCubePlaced) {
          state.dischargedCubePlaced = true;
          state.rollerDir = 0;
          state.rollerShiftOffset = 0;
          var popNow = state.chimneyStack.pop();
          state.lastDischarged = popNow || null;
          if (popNow && popNow.cube) {
            var placedCube = popNow.cube;
            if (placedCube.group.parent) placedCube.group.parent.remove(placedCube.group);
            if (state.manualDropToGround && state.manualDropPos) {
              var dropX = state.manualDropPos.x;
              var dropZ = state.manualDropPos.z;
              placedCube.x = dropX;
              placedCube.z = dropZ;
              placedCube.group.position.set(dropX, CUBE_DOCK_TOP_Y + 0.14, dropZ);
              placedCube.group.rotation.set(0, 0, 0);
              placedCube.vy = -0.35;
              placedCube.grounded = false;
              placedCube.floorY = CUBE_DOCK_TOP_Y;
              placedCube.status = 'waiting';
              if (!placedCube.isTemp && state.dockCubes.indexOf(placedCube) === -1) {
                state.dockCubes.push(placedCube);
              }
              state.dockGroup.add(placedCube.group);
            } else if (st) {
              var idx = st.deliveredCount;
              var offsetX = idx === 0 ? 0 : ((idx % 2 === 1 ? -0.44 : 0.44));
              var offsetZ = idx < 2 ? 0 : 0.42;
              var offsetY = Math.floor(idx / 4) * CUBE_SIZE;
              placedCube.group.position.set(offsetX, offsetY + 0.08, offsetZ);
              placedCube.group.rotation.set(0, 0, 0);
              placedCube.vy = -0.35;
              placedCube.grounded = false;
              placedCube.floorY = offsetY;
              placedCube.stationWorldX = st.x + offsetX;
              placedCube.stationWorldZ = st.padZ + offsetZ;
              placedCube.status = 'delivered';
              st.stackGroup.add(placedCube.group);
              if (state.physCubes.indexOf(placedCube) === -1) {
                state.physCubes.push(placedCube);
              }
              if (placedCube.isScenarioCity) {
                state.scenarioCityDelivered += 1;
              }
              if (state.arenaMode === 'versus' && !st.claimedBy) st.claimedBy = 'elevator';
            }
          }
          state.pinchFrac = 1;
        }
        var t3 = clamp((state.chimneyPhaseProgress - 0.72) / 0.28, 0, 1);
        state.chimneyDrop = 1 - (t3 * t3 * (3 - 2 * t3));
      }

      if (state.chimneyPhaseProgress >= 1) {
        var discharged = state.lastDischarged;
        state.lastDischarged = null;
        var resOk = discharged ? discharged.decodeResult : null;

        state.boomExtend = 0;
        state.chimneyDrop = 0;
        state.rollerDir = 0;
        state.rollerShiftOffset = 0;
        state.pinchFrac = 1;
        state.dischargedCubePlaced = false;

        var wasGroundDrop = Boolean(state.manualDropToGround);
        state.manualDropToGround = false;
        state.manualDropPos = null;

        if (!wasGroundDrop && st) {
          st.deliveredCount += 1;
          st.flashTimer = 2.0;
          st.chipMatched = true;
          st.matchBannerTimer = 2.8;
          if (st.matchBanner) st.matchBanner.visible = true;
          drawStationSign(st);
        }

        if (!wasGroundDrop) {
          state.deliveredTotal += 1;
          state.lastCityLabel = resOk ? resOk.city : state.lastCityLabel;
          updateDeliveredHud();
        }
        state.chimneyActiveCube = null;
        resetReaderStatuses();

        clearQrRouteRibbon();
        state.roadXray = false;
        setMoodLighting('neutral');

        var allDone = allScenarioCitiesDone();
        if (allDone) {
          lockLeftoverCubes();
        }
        if (!wasGroundDrop && typeof state.onBatchDelivered === 'function' && resOk) {
          state.onBatchDelivered(resOk.city, state.currentTargetBay, allDone);
        }

        if (state.controlMode === 'manual') {
          state.activeMission = null;
          state.activeCube = null;
          state.phase = 'IDLE';
          setBeaconColor(allDone ? 0x22c55e : 0x38bdf8);
          setMissionBadge(
            wasGroundDrop ? 'KÜP ZEMİNE BIRAKILDI' : (allDone ? 'GÖREV TAMAMLANDI!' : ('MANUEL · BACA: ' + state.chimneyStack.length + '/5')),
            allDone ? 'ok' : 'idle'
          );
          setChimneyStatus(
            wasGroundDrop
              ? 'Küp g=9.8 m/s² yerçekimiyle platform zeminine bırakıldı. Tekrar alabilirsiniz.'
              : ('"' + (resOk ? resOk.city : '') + '" istasyonuna bırakıldı! Manuel kontrol aktif.'),
            wasGroundDrop ? 'BIRAKILDI' : 'TESLİM EDİLDİ',
            wasGroundDrop ? 'idle' : 'ok'
          );
          drawOled(
            wasGroundDrop ? 'ZEMINE BIRAKILDI' : 'ISTASYON TESLIM!',
            resOk ? resOk.city : 'KUP',
            'Manuel kontrol aktif',
            wasGroundDrop ? '#38bdf8' : '#22c55e'
          );
        } else {
          startNextBatchDelivery();
        }
        updateTelemetry(true);
      }
      return;
    }

    if (state.phase === 'GOING_TO_CUBE_WAIT') {
      var atWait = driveAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s);
      if (atWait) {
        state.robotLocation = 'cubes';
        if (rotateTowardHeading(-Math.PI / 2, dt)) {
          state.phase = 'IDLE';
          setMoodLighting('neutral');
          setBeaconColor(0x38bdf8);
          setMissionBadge('KÜP BAŞINDA EMİR BEKLİYOR', 'idle');
          setChimneyStatus('Küp caddesinde hazır. Yeni küpe tıklayın: dış kol uzanıp altı açık bacayı kutunun üstüne indirsin.', 'KÜP BAŞINDA HAZIR', 'idle');
          drawOled('KUP CADDESINDE HAZIR', 'SON: ' + (state.lastCityLabel || '-'), 'Yeni kup emri bekleniyor', '#38bdf8');
          updateTelemetry(true);
        }
      }
      return;
    }

    if (state.phase === 'RETURNING_HOME') {
      var home = driveAlongWaypoints(dt, ROBOT_MAX_AUTO_SPEED * s);
      if (home) {
        state.robotLocation = 'start';
        if (rotateTowardHeading(0, dt)) {
          var doneLabelHome = state.scenarioCityDelivered + '/' + (state.scenarioCityTarget || state.deliveredTotal);
          state.phase = 'IDLE';
          setMoodLighting('neutral');
          setBeaconColor(0x22c55e);
          setRfidLedColor(0x22c55e);
          setMissionBadge('GÖREV TAMAMLANDI (' + doneLabelHome + ')', 'ok');
          setChimneyStatus('Görev tamamlandı (' + doneLabelHome + ')! Robot başlangıç noktasında bekliyor.', 'TAMAMLANDI', 'ok');
          drawOled('GOREV TAMAMLANDI!', doneLabelHome + ' SEHIR TESLIM', 'Baslangic noktasinda bitti', '#22c55e');
          updateTelemetry(true);
        }
      }
    }
  }

  // ===== EARTH GRAVITY (g = 9.8 m/s²), SUSPENSION & MANUAL RC CONTROLLER =====
  function updateCubePhysics(cube, dt, baseWorldX, baseWorldZ) {
    if (!cube || !cube.group) return;
    var hasHoriz = Math.abs(cube.vx || 0) > 0.02 || Math.abs(cube.vz || 0) > 0.02;
    if (!hasHoriz && cube.grounded && Math.abs(cube.vy || 0) < 0.001 && Math.abs(cube.group.position.y - cube.floorY) < 0.002) {
      return;
    }
    if (hasHoriz) {
      cube.x += (cube.vx || 0) * dt;
      cube.z += (cube.vz || 0) * dt;
      cube.group.position.x = cube.x;
      cube.group.position.z = cube.z;
      baseWorldX = cube.x;
      baseWorldZ = cube.z;
    }
    var support = getPlatformSupportY(baseWorldX, baseWorldZ);
    cube.vy = (cube.vy || 0) - GRAVITY * dt;
    cube.group.position.y += cube.vy * dt;

    if (support !== null) {
      var effectiveFloor = Math.max(cube.floorY, support);
      if (cube.group.position.y <= effectiveFloor) {
        cube.group.position.y = effectiveFloor;
        if (cube.vy < -0.45) {
          cube.vy = -cube.vy * CUBE_RESTITUTION;
          cube.grounded = false;
        } else {
          cube.vy = 0;
          cube.grounded = true;
        }
      }
      if (cube.grounded && hasHoriz) {
        var damp = Math.exp(-5.8 * dt);
        cube.vx = (cube.vx || 0) * damp;
        cube.vz = (cube.vz || 0) * damp;
        if (Math.hypot(cube.vx, cube.vz) < 0.04) {
          cube.vx = 0;
          cube.vz = 0;
          cube.spinZ = 0;
          cube.group.rotation.set(0, 0, 0);
        } else {
          cube.group.rotation.z *= damp;
        }
      } else if (!cube.grounded && hasHoriz && cube.spinZ) {
        cube.group.rotation.z += cube.spinZ * dt;
      }
    } else {
      // Dropped off the edge of the platform -> free-fall tumble under g = 9.8 m/s²
      cube.grounded = false;
      cube.group.rotation.x += 1.8 * dt;
      if (cube.group.position.y < -14) {
        if (state.dockCubes.indexOf(cube) !== -1) {
          var rz = CUBE_SLOTS_Z[clamp(cube.slotIndex || 0, 0, CUBE_SLOTS_Z.length - 1)];
          cube.x = CUBE_DOCK_X;
          cube.z = rz;
          cube.vx = 0;
          cube.vz = 0;
          cube.spinZ = 0;
          cube.group.position.set(CUBE_DOCK_X, 1.8, rz);
          cube.group.rotation.set(0, 0, 0);
          cube.vy = 0;
          cube.grounded = false;
          cube.floorY = CUBE_DOCK_TOP_Y;
        }
      }
    }
  }

  function updateAllCubesPhysics(dt) {
    for (var i = 0; i < state.dockCubes.length; i++) {
      var dc = state.dockCubes[i];
      if (dc.group && dc.group.parent === state.dockGroup) {
        updateCubePhysics(dc, dt, dc.x, dc.z);
      }
    }
    for (var j = 0; j < state.tempCubes.length; j++) {
      var tc = state.tempCubes[j];
      if (tc.group && tc.group.parent === state.dockGroup) {
        updateCubePhysics(tc, dt, tc.x, tc.z);
      }
    }
    for (var k = 0; k < state.physCubes.length; k++) {
      var pc = state.physCubes[k];
      if (pc && pc.group && pc.group.parent && pc.group.parent !== state.chimneyCubesGroup) {
        updateCubePhysics(pc, dt, pc.stationWorldX || 0, pc.stationWorldZ || BAY_PAD_Z);
      }
    }
    // Platform 2 (Robotic Arm UGV) cubes under g = 9.8 m/s²
    var arm = state.arm;
    for (var ai = 0; ai < arm.dockCubes.length; ai++) {
      var adc = arm.dockCubes[ai];
      if (adc.group && adc.group.parent === arm.dockGroup) {
        updateCubePhysics(adc, dt, adc.x, adc.z);
      }
    }
    for (var aj = 0; aj < arm.tempCubes.length; aj++) {
      var atc = arm.tempCubes[aj];
      if (atc.group && atc.group.parent === arm.dockGroup) {
        updateCubePhysics(atc, dt, atc.x, atc.z);
      }
    }
    for (var ak = 0; ak < arm.physCubes.length; ak++) {
      var apc = arm.physCubes[ak];
      if (apc && apc.group && apc.group.parent && apc.group.parent !== arm.carryGroup) {
        updateCubePhysics(apc, dt, apc.stationWorldX || ARM_OFFSET_X, apc.stationWorldZ || BAY_PAD_Z);
      }
    }
  }

  function respawnRobotAtStart(reasonText) {
    state.robotX = START_POS.x;
    state.robotZ = START_POS.z;
    state.robotY = 1.60;
    state.robotVy = 0;
    state.robotGrounded = false;
    state.robotFallPitch = 0;
    state.robotFallRoll = 0;
    state.suspOffset = 0;
    state.suspVel = 0;
    state.chassisPitch = 0;
    state.chassisRoll = 0;
    state.manualVel = 0;
    state.autoSpeed = 0;
    state.manualSteer = 0;
    state.manualBoomTarget = 0;
    state.boomExtend = 0;
    state.chimneyDrop = 0;
    state.robotSpeed = 0;
    state.robotForwardSpeed = 0;
    state.robotStrafeSpeed = 0;
    state.wasOnRamp = false;
    state.lowerTurnDir = 0;
    state.pivotState = 'none';
    state.upperHeading = 0;
    state.lowerHeading = 0;
    state.robotHeading = 0;
    state.robotLocation = 'start';
    if (reasonText) {
      drawOled(reasonText, 'BASLANGICA BIRAKILDI', 'g=9.8 m/s2 yercekimi aktif', '#f59e0b');
      setMissionBadge(reasonText, 'working');
    }
    updateTelemetry(true);
  }

  function updateRobotPhysics(dt) {
    var safeDt = Math.max(dt, 0.005);
    var physDt = dt * Math.max(1, state.speedMultiplier || 1);
    var rawAccel = (state.robotSpeed - state.prevRobotSpeed) / safeDt;
    state.robotAccel = lerp(state.robotAccel || 0, clamp(rawAccel, -16, 16), Math.min(1, dt * 10));
    state.prevRobotSpeed = state.robotSpeed;

    var terr = sampleFourWheelTerrain(state.robotX, state.robotZ, state.upperHeading);
    if (terr.onRamp !== Boolean(state.wasOnRamp)) {
      state.suspVel -= 0.32;
      state.wasOnRamp = Boolean(terr.onRamp);
    }
    var supportY = getPlatformSupportY(state.robotX, state.robotZ) !== null ? terr.meanY : null;
    var fellUnderEdge = !state.robotGrounded && state.robotY < -0.55;
    if (supportY !== null && !fellUnderEdge) {
      if (state.robotGrounded && state.robotY <= supportY + 0.55) {
        var followK = Math.min(1, physDt * 22);
        state.robotY = lerp(state.robotY, supportY, followK);
        if (state.robotY < supportY) state.robotY = supportY;
        state.robotVy = 0;
        state.robotGrounded = true;
      } else {
        state.robotVy -= GRAVITY * physDt;
        state.robotY += state.robotVy * physDt;
        if (state.robotY <= supportY) {
          var impactVy = state.robotVy;
          state.robotY = supportY;
          state.robotVy = 0;
          state.robotGrounded = true;
          if (impactVy < -0.35) {
            state.suspVel += clamp(impactVy * 0.2, -1.2, 0);
          }
        } else {
          state.robotGrounded = false;
        }
      }
      state.robotFallPitch = lerp(state.robotFallPitch, 0, Math.min(1, dt * 8));
      state.robotFallRoll = lerp(state.robotFallRoll, 0, Math.min(1, dt * 8));
    } else {
      // Off platform edge: true free-fall under Earth gravity (9.8 m/s²) with tipping inertia!
      state.robotGrounded = false;
      state.robotVy -= GRAVITY * dt;
      state.robotY += state.robotVy * dt;
      if (Math.abs(state.robotZ) > PLATFORM_HALF_D) {
        state.robotFallPitch += Math.sign(state.robotZ) * 0.9 * dt;
      }
      if (Math.abs(state.robotX) > PLATFORM_HALF_W) {
        state.robotFallRoll -= Math.sign(state.robotX) * 0.9 * dt;
      }
      if (state.robotY < -11) {
        respawnRobotAtStart('PLATFORMDAN DUSTU!');
      }
    }

    // 4-wheel spring-damper suspension ODE under totalMass * g
    var totalMass = getTotalRobotMass();
    var stackCount = state.chimneyStack ? state.chimneyStack.length : 0;
    var targetSag = -((totalMass - ROBOT_BASE_MASS) * GRAVITY) / SUSP_K;
    var suspAcc = SUSP_K * (targetSag - state.suspOffset) - SUSP_C * state.suspVel;
    state.suspVel += suspAcc * dt;
    state.suspOffset = clamp(state.suspOffset + state.suspVel * dt, -0.06, 0.06);

    // ===== IMU 6-AXIS CLOSED-LOOP RAMP STABILIZATION & ELEVATOR HEIGHT CONTROL =====
    var cogHeight = 0.58 + stackCount * 0.14;
    var imuActive = Boolean(terr.nearRamp);
    var targetBoost = 0;
    var speedFactor = 1.0;
    var frontTorque = 50;
    var rearTorque = 50;
    var rampMode = 'flat';
    var statusText = 'DÜZ ZEMİN · STABİL';
    var tipRiskPct = 0;

    if (imuActive) {
      if (terr.forwardGradeSin > 0.08) {
        speedFactor = clamp(0.44 - stackCount * 0.032, 0.28, 0.44);
        frontTorque = 70;
        rearTorque = 30;
        rampMode = 'climb';
        statusText = 'IMU AKTİF · RAMPA ÇIKIŞ (ÖN %70)';
      } else if (terr.forwardGradeSin < -0.08) {
        speedFactor = clamp(0.46 - stackCount * 0.025, 0.34, 0.46);
        frontTorque = 30;
        rearTorque = 70;
        rampMode = 'descent';
        statusText = 'IMU AKTİF · RAMPA İNİŞ (ARKA %70)';
      } else {
        speedFactor = clamp(0.56 - stackCount * 0.02, 0.44, 0.56);
        frontTorque = 50;
        rearTorque = 50;
        rampMode = 'flat';
        statusText = 'IMU AKTİF · ZİRVE GEÇİŞİ';
      }
      targetBoost = terr.onRamp ? 0.34 : 0.18;
      tipRiskPct = clamp(Math.round(14 + stackCount * 4.5 + Math.abs(terr.forwardGradeSin) * 28), 12, 48);
    }

    state.imu.active = imuActive;
    state.imu.onRamp = terr.onRamp;
    state.imu.cogHeight = cogHeight;
    state.imu.speedFactor = speedFactor;
    state.imu.frontTorquePct = frontTorque;
    state.imu.rearTorquePct = rearTorque;
    state.imu.rampMode = rampMode;
    state.imu.statusText = statusText;
    state.imu.tipRiskPct = tipRiskPct;
    state.imu.elevatorClearanceBoost = lerp(state.imu.elevatorClearanceBoost, targetBoost, Math.min(1, physDt * 5.5));

    if (state.imuLedMat) {
      if (imuActive) {
        state.imuLedMat.color.setHex(0xf59e0b);
        state.imuLedMat.emissive.setHex(0xd97706);
      } else {
        state.imuLedMat.color.setHex(0x22d3ee);
        state.imuLedMat.emissive.setHex(0x0891b2);
      }
    }

    // Whole-vehicle rigid ramp pitch & roll under Earth gravity (matches Arm UGV, zero hinge wobble)
    var accelPitch = clamp(state.robotAccel * (imuActive ? 0.0036 : 0.008), -0.045, 0.045);
    var turnRoll = clamp(state.robotSpeed * state.robotYawRate * 0.016, -0.065, 0.065);
    var targetPitch = terr.terrainPitch + accelPitch;
    var targetRoll = -terr.terrainRoll + turnRoll;
    var kAtt = Math.min(1, physDt * 12);
    state.chassisPitch = lerp(state.chassisPitch, targetPitch, kAtt);
    state.chassisRoll = lerp(state.chassisRoll, targetRoll, kAtt);
    state.imu.pitchDeg = (state.chassisPitch * 180) / Math.PI;
    state.imu.rollDeg = (state.chassisRoll * 180) / Math.PI;
  }

  function updateRcKeyVisuals(up, down, left, right, brake) {
    var pairs = [
      ['rc-btn-up', up],
      ['rc-btn-down', down],
      ['rc-btn-left', left],
      ['rc-btn-right', right],
      ['rc-btn-brake', brake]
    ];
    for (var i = 0; i < pairs.length; i++) {
      var node = el(pairs[i][0]);
      if (node) node.classList.toggle('pressed', Boolean(pairs[i][1]));
    }
  }

  function setRobotMode(robotType, mode) {
    var nextRobot = robotType === 'arm' ? 'arm' : 'elevator';
    var nextMode = mode === 'manual' ? 'manual' : 'auto';
    state.activeRobot = nextRobot;
    state.controlMode = nextMode;
    state.rcPad = { up: false, down: false, left: false, right: false, brake: false };
    updateRcKeyVisuals(false, false, false, false, false);

    var btnElAuto = el('btn-mode-auto');
    var btnElMan = el('btn-mode-manual');
    var btnArmAuto = el('btn-arm-auto');
    var btnArmMan = el('btn-arm-manual');
    var rcPanel = el('manual-controller');
    var rcTitle = el('rc-robot-title');
    var rcBoom = el('rc-btn-boom');
    var hintEl = el('arena-hud-hint');

    if (btnElAuto) btnElAuto.classList.toggle('active', nextRobot === 'elevator' && nextMode === 'auto');
    if (btnElMan) btnElMan.classList.toggle('active', nextRobot === 'elevator' && nextMode === 'manual');
    if (btnArmAuto) btnArmAuto.classList.toggle('active', nextRobot === 'arm' && nextMode === 'auto');
    if (btnArmMan) btnArmMan.classList.toggle('active', nextRobot === 'arm' && nextMode === 'manual');
    if (rcPanel) rcPanel.classList.toggle('hidden', nextMode !== 'manual');
    if (rcTitle) rcTitle.textContent = nextRobot === 'arm' ? '🎮 KOLLU İKA KUMANDA' : '🎮 ASANSÖRLÜ KUMANDA';
    if (rcBoom) rcBoom.textContent = nextRobot === 'arm' ? '🦾 Kol Uzat' : '🪜 Baca Kol';

    if (nextRobot === 'arm') {
      var arm = state.arm;
      if (nextMode === 'manual') {
        arm.queue = [];
        arm.phase = 'IDLE';
        arm.activeMission = null;
        arm.activeCube = null;
        arm.manualVel = 0;
        arm.autoSpeed = 0;
        arm.manualArmTarget = 0;
        clearQrRouteRibbon();
        state.roadXray = false;
        setMoodLighting('neutral');
        setArmBeacon(0xf59e0b);
        state.followEnabled = true;
        state.radiusGoal = clamp(state.radiusGoal, 9, 14);
        state.phiGoal = 0.96;
        updateCameraButtons();
        setMissionBadge('KOLLU · MANUEL AKTİF', 'working');
        setArmStatus('Robotik kollu manuel mod! ↑↓←→ sür, Enter: Küp Al/Oku, B: Bırak, G: Kol Uzat, R: Başlangıç.', 'MANUEL AKTİF', 'working');
        drawArmOled('KOLLU MANUEL', 'YON TUSLARI: SUR', 'Enter:Al | B:Birak | G:Kol', '#f59e0b');
        if (hintEl) hintEl.textContent = 'Kollu Manuel: ↑↓←→ Sür · Boşluk: Fren · Enter: Al/Oku · B: Bırak · G: Kol Uzat · R: Başlangıç · WASD: Kamera';
      } else {
        arm.manualVel = 0;
        arm.autoSpeed = 0;
        arm.manualArmTarget = 0;
        arm.speed = 0;
        arm.yawRate = 0;
        setArmBeacon(0xf59e0b);
        setMissionBadge('KOLLU · OTONOM HAZIR', 'idle');
        setArmStatus('Robotik kollu otonom mod aktif. Bir küpe tıklayın: kol tek başına alıp okur ve ilgili şehre bırakır.', 'OTONOM HAZIR', 'idle');
        drawArmOled('KOLLU OTONOM', 'KUPE TIKLAYIN', 'Tekli alim -> RFID -> Sehir', '#f59e0b');
        if (hintEl) hintEl.textContent = 'Kollu Otonom: Küpe Tıkla → Tek tek al, bilekten RFID oku, eşleşen şehre bırak · RTS Kamera: WASD';
      }
      updateChimneyDom();
      updateTelemetry(true);
      return;
    }

    if (nextMode === 'manual') {
      state.queue = [];
      state.deliveringBatch = false;
      state.phase = 'IDLE';
      state.activeMission = null;
      state.activeCube = null;
      state.chimneyActiveCube = null;
      state.pivotState = 'none';
      state.lowerTurnDir = 0;
      state.lowerHeading = state.upperHeading;
      state.manualVel = 0;
      state.autoSpeed = 0;
      state.manualSteer = 0;
      state.manualBoomTarget = 0;
      state.boomExtend = 0;
      state.chimneyDrop = 0;
      state.manualDropToGround = false;
      state.manualDropPos = null;
      clearQrRouteRibbon();
      state.roadXray = false;
      setMoodLighting('neutral');
      setBeaconColor(0x38bdf8);
      state.followEnabled = true;
      state.radiusGoal = clamp(state.radiusGoal, 9, 14);
      state.phiGoal = 0.96;
      updateCameraButtons();
      setMissionBadge('MANUEL KUMANDA AKTİF', 'working');
      setChimneyStatus('Manuel kumanda aktif! Ok tuşlarıyla (↑↓←→) sürün, Enter: Al/Oku, B: Bırak, G: Baca Kol, R: Başlangıç.', 'MANUEL AKTİF', 'working');
      drawOled('MANUEL KUMANDA', 'YON TUSLARI: SUR', 'Enter:Al | B:Birak | G:Kol', '#38bdf8');
      if (hintEl) {
        hintEl.textContent = 'Manuel: ↑↓←→ Sür · Boşluk: Fren · Enter: Al/Oku · B: Bırak · G: Baca Kol · R: Başlangıç · WASD: Kamera';
      }
    } else {
      state.manualVel = 0;
      state.autoSpeed = 0;
      state.manualSteer = 0;
      state.manualBoomTarget = 0;
      state.boomExtend = 0;
      state.chimneyDrop = 0;
      state.robotSpeed = 0;
      state.lowerTurnDir = 0;
      state.robotYawRate = 0;
      state.manualDropToGround = false;
      state.manualDropPos = null;
      setBeaconColor(0x38bdf8);
      setMissionBadge('OTONOM · HAZIR', 'idle');
      setChimneyStatus('Otonom sürüş aktif. Bir küpe tıklayın: robot yol ağından gidip dış bacayla kutuyu alsın.', 'OTONOM HAZIR', 'idle');
      drawOled('OTONOM SURUS', 'KUPE TIKLAYIN', 'g=9.8 m/s2 yercekimi aktif', '#38bdf8');
      if (hintEl) {
        hintEl.textContent = 'RTS Kamera: WASD / Ok (Shift: Hızlı) · Q/E veya Sürükle: Döndür · Tekerlek: Yakınlaştır · Küpe Tıkla: Bacaya Al ve Okut';
      }
    }
    updateTelemetry(true);
  }

  function setControlMode(mode) {
    setRobotMode(state.activeRobot || 'elevator', mode);
  }

  function manualToggleBoom() {
    if (state.controlMode !== 'manual' || state.phase !== 'IDLE') return;
    state.manualBoomTarget = state.manualBoomTarget > 0.5 ? 0 : 1;
  }

  function manualTriggerPickup() {
    if (state.controlMode !== 'manual' || state.phase !== 'IDLE' || !state.robotGrounded) return;
    if (state.chimneyStack.length >= CHIMNEY_MAX_CAPACITY) {
      drawOled('BACA DOLU! (5/5)', 'ONCE KUP BIRAKIN', 'Istasyona sur -> B: Birak', '#f59e0b');
      return;
    }
    var pickExtZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
    var extX = state.robotX + pickExtZ * Math.sin(state.upperHeading || 0);
    var extZ = state.robotZ + pickExtZ * Math.cos(state.upperHeading || 0);
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < state.dockCubes.length; i++) {
      var c = state.dockCubes[i];
      if (c.status !== 'waiting') continue;
      var dExt = Math.hypot(c.x - extX, c.z - extZ);
      if (dExt <= 2.1 && dExt < bestDist) {
        bestDist = dExt;
        best = c;
      }
    }
    if (!best) {
      // Fallback: check slightly broader area in front of robot nose
      for (var j = 0; j < state.dockCubes.length; j++) {
        var c2 = state.dockCubes[j];
        if (c2.status !== 'waiting') continue;
        var dRob = Math.hypot(c2.x - state.robotX, c2.z - state.robotZ);
        if (dRob <= 2.6 && dRob < bestDist) {
          bestDist = dRob;
          best = c2;
        }
      }
    }
    if (!best || !best.cardId || typeof state.onCubeClicked !== 'function') {
      drawOled('YAKINDA KUP YOK', 'KUPE YAKLASIN', 'Bacayi kupe dogru cevirin', '#f59e0b');
      return;
    }
    // Snap cube horizontally directly under extended external chimney center for clean physical scoop
    best.x = extX;
    best.z = extZ;
    best.group.position.x = extX;
    best.group.position.z = extZ;
    best.group.position.y = CUBE_DOCK_TOP_Y;
    best.vy = 0;
    best.grounded = true;
    state.manualVel = 0;
    state.autoSpeed = 0;
    state.robotSpeed = 0;
    state.manualBoomTarget = 0;
    state.onCubeClicked(best.cardId);
  }

  function manualTriggerDrop() {
    if (state.controlMode !== 'manual' || state.phase !== 'IDLE' || !state.robotGrounded) return;
    if (state.chimneyStack.length === 0) {
      drawOled('BACA BOS (0/5)', 'ONCE KUP ALIN', 'Kupe yaklasip Enter basin', '#f59e0b');
      return;
    }
    var curExtZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
    var extX = state.robotX + curExtZ * Math.sin(state.upperHeading || 0);
    var extZ = state.robotZ + curExtZ * Math.cos(state.upperHeading || 0);
    var topItem = state.chimneyStack[state.chimneyStack.length - 1];
    var res = topItem.decodeResult;

    // Check if near the MATCHING city station within 2.4m of extended chimney center
    var matchedSt = null;
    for (var i = 0; i < state.stations.length; i++) {
      var st = state.stations[i];
      if (!st.city || !res || !res.ok) continue;
      if (st.city.toLowerCase() !== String(res.city).toLowerCase()) continue;
      if (Math.hypot(st.x - extX, st.padZ - extZ) <= 2.4) {
        matchedSt = st;
        break;
      }
    }

    state.manualVel = 0;
    state.autoSpeed = 0;
    state.robotSpeed = 0;
    state.manualBoomTarget = 0;
    state.activeSlotIndex = 0;
    state.chimneyActiveCube = topItem.cube || null;
    state.activeMission = topItem.mission || null;
    state.chimneyPhaseProgress = 0;
    state.rollerDir = 0;
    state.rollerShiftOffset = 0;
    state.dischargedCubePlaced = false;

    if (matchedSt) {
      state.currentTargetBay = matchedSt.index;
      state.manualDropToGround = false;
      state.manualDropPos = null;
      setMoodLighting('green');
      showChipMatchBeam(matchedSt.index, res.city);
      setMissionBadge('MANUEL TESLİM → ' + res.city.toUpperCase(), 'ok');
      setChimneyStatus('Eşleşen "' + res.city + '" istasyonu! Küp altın çipin üstüne indiriliyor.', 'TESLİM EDİLİYOR', 'ok');
      drawOled('ISTASYON ESLESTI!', res.city, 'Kup cipe indiriliyor...', '#22c55e');
    } else {
      state.currentTargetBay = -1;
      state.manualDropToGround = true;
      state.manualDropPos = { x: extX, z: extZ };
      setMissionBadge('KÜP ZEMİNE BIRAKILIYOR', 'working');
      setChimneyStatus('Küp g=9.8 m/s² yerçekimiyle platform zeminine bırakılıyor.', 'BIRAKILIYOR', 'working');
      drawOled('KUP BIRAKILIYOR', res ? res.city : 'KUP', 'g=9.8 m/s2 serbest inis', '#38bdf8');
    }
    state.phase = 'CHIMNEY_DISCHARGE';
    state.phaseTimer = 0;
    updateTelemetry(true);
  }

  function updateManualControl(dt) {
    if (state.activeRobot !== 'elevator' || state.controlMode !== 'manual' || state.phase !== 'IDLE') {
      state.robotYawRate = 0;
      return;
    }
    var up = Boolean(state.keys['ArrowUp'] || state.rcPad.up);
    var down = Boolean(state.keys['ArrowDown'] || state.rcPad.down);
    var left = Boolean(state.keys['ArrowLeft'] || state.rcPad.left);
    var right = Boolean(state.keys['ArrowRight'] || state.rcPad.right);
    var brake = Boolean(state.keys['Space'] || state.rcPad.brake);
    updateRcKeyVisuals(up, down, left, right, brake);

    // Smooth manual boom extend/retract preview toggle (key G / button Baca Kol)
    var kBoom = Math.min(1, dt * 6);
    state.boomExtend = lerp(state.boomExtend, state.manualBoomTarget, kBoom);
    state.chimneyDrop = lerp(state.chimneyDrop, state.manualBoomTarget * 0.45, kBoom);

    var steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    var strafeMode = Boolean(state.keys['ShiftLeft'] || state.keys['ShiftRight']);
    state.robotStrafeSpeed = 0;

    if (state.robotGrounded) {
      var elevTerrMan = sampleFourWheelTerrain(state.robotX, state.robotZ, state.upperHeading);
      var elevTotalMass = getTotalRobotMass();
      var elevSlopeDrag = 0.92 * GRAVITY * elevTerrMan.forwardGradeSin * (elevTotalMass / ROBOT_BASE_MASS);
      var maxSpeed = ROBOT_MAX_MANUAL_SPEED * Math.min(state.speedMultiplier, 2.5);
      if (state.imu && state.imu.active) maxSpeed *= state.imu.speedFactor;
      else if (elevTerrMan.forwardGradeSin > 0.08) maxSpeed *= 0.50;
      var accel = ROBOT_ACCEL;
      var frictionDecel = 0.58 * GRAVITY; // 5.68 m/s² rubber-on-asphalt rolling/drag decel
      var brakeDecel = 1.65 * GRAVITY;    // 16.17 m/s² strong brake

      if (brake) {
        var bStep = brakeDecel * dt;
        if (Math.abs(state.manualVel) <= bStep) state.manualVel = 0;
        else state.manualVel -= Math.sign(state.manualVel) * bStep;
      } else if (up && !down) {
        state.manualVel = Math.min(maxSpeed, state.manualVel + Math.max(1.2, accel - elevSlopeDrag) * dt);
      } else if (down && !up) {
        state.manualVel = Math.max(-maxSpeed * 0.72, state.manualVel - Math.max(1.2, accel + elevSlopeDrag) * dt);
      } else {
        if (Math.abs(elevTerrMan.forwardGradeSin) > 0.08) {
          state.manualVel -= elevSlopeDrag * 0.85 * dt;
          state.manualVel *= Math.max(0, 1 - 0.85 * dt);
        } else {
          var fStep = frictionDecel * dt;
          if (Math.abs(state.manualVel) <= fStep) state.manualVel = 0;
          else state.manualVel -= Math.sign(state.manualVel) * fStep;
        }
      }

      if (strafeMode && steerInput !== 0) {
        var elevStrafe = -steerInput * maxSpeed * 0.82;
        state.robotStrafeSpeed = elevStrafe;
        state.robotYawRate = 0;
        state.pivotState = 'none';
        state.lowerTurnDir = 0;
        state.steerAngle = 0;
        state.robotX += Math.cos(state.upperHeading) * elevStrafe * dt;
        state.robotZ += -Math.sin(state.upperHeading) * elevStrafe * dt;
      } else if (Math.abs(state.manualVel) > 0.08) {
        var yawRate = steerInput * 2.15 * Math.sign(state.manualVel) * Math.min(1, Math.abs(state.manualVel) / 1.5);
        state.upperHeading = normalizeAngle(state.upperHeading + yawRate * dt);
        state.lowerHeading = state.upperHeading;
        state.robotHeading = state.upperHeading;
        state.robotYawRate = yawRate;
        state.pivotState = 'none';
        state.lowerTurnDir = 0;
        state.steerAngle = 0;
      } else if (steerInput !== 0) {
        // Stationary Mecanum yaw-in-place so user can aim the external boom precisely
        var pivRate = steerInput * 2.0;
        state.upperHeading = normalizeAngle(state.upperHeading + pivRate * dt);
        state.lowerHeading = state.upperHeading;
        state.robotHeading = state.upperHeading;
        state.robotYawRate = pivRate;
        state.pivotState = 'none';
        state.lowerTurnDir = 0;
        state.steerAngle = 0;
      } else {
        if (Math.abs(elevTerrMan.forwardGradeSin) <= 0.08) state.manualVel = 0;
        state.robotSpeed = 0;
        state.robotYawRate = 0;
        state.pivotState = 'none';
        state.lowerTurnDir = 0;
        state.steerAngle = 0;
      }
    } else {
      // Airborne: preserve horizontal momentum, zero traction & zero steering
      state.robotYawRate = 0;
      state.pivotState = 'none';
      state.lowerTurnDir = 0;
    }

    state.robotX += -Math.sin(state.upperHeading) * state.manualVel * dt;
    state.robotZ += -Math.cos(state.upperHeading) * state.manualVel * dt;
    state.robotForwardSpeed = state.manualVel;
    state.robotSpeed = Math.hypot(state.robotForwardSpeed, state.robotStrafeSpeed);

    // Update live RC controller status line
    var rcLine = el('rc-status-line');
    if (rcLine) {
      var groundLabel = state.robotGrounded ? 'ZEMİNDE' : 'SERBEST DÜŞÜŞ!';
      var speedLabel = Math.abs(state.manualVel).toFixed(1) + ' m/s';
      var prompt = 'Yön tuşları ile sür';
      var rcExtZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
      var extX = state.robotX + rcExtZ * Math.sin(state.upperHeading || 0);
      var extZ = state.robotZ + rcExtZ * Math.cos(state.upperHeading || 0);
      var nearCube = state.dockCubes.find(function (c) {
        return c.status === 'waiting' && Math.hypot(c.x - extX, c.z - extZ) <= 2.1;
      });
      if (nearCube) {
        prompt = 'Enter: Küp #' + (nearCube.slotIndex + 1) + ' Al';
      } else if (state.chimneyStack.length > 0) {
        var topItem = state.chimneyStack[state.chimneyStack.length - 1];
        var matchSt = state.stations.find(function (st) {
          return st.city && topItem.decodeResult && topItem.decodeResult.ok &&
            st.city.toLowerCase() === String(topItem.decodeResult.city).toLowerCase() &&
            Math.hypot(st.x - extX, st.padZ - extZ) <= 2.4;
        });
        prompt = (state.colorSensorDetectedCount === 4 && matchSt)
          ? ('4/4 MAVİ ✓ B: ' + matchSt.city + ' Oto Bırak!')
          : (matchSt ? ('B: ' + matchSt.city + ' Teslim Et!') : ('B: Bırak (' + state.chimneyStack.length + '/5)'));
      }
      rcLine.textContent = groundLabel + ' · ' + speedLabel + ' · ' + prompt;
    }
  }

  function updateRtsKeyboardCamera(dt) {
    var allowArrowsForCam = (state.controlMode !== 'manual');
    var fwd = 0;
    if (state.keys['KeyW'] || (allowArrowsForCam && state.keys['ArrowUp'])) fwd += 1;
    if (state.keys['KeyS'] || (allowArrowsForCam && state.keys['ArrowDown'])) fwd -= 1;

    var strafe = 0;
    if (state.keys['KeyD'] || (allowArrowsForCam && state.keys['ArrowRight'])) strafe += 1;
    if (state.keys['KeyA'] || (allowArrowsForCam && state.keys['ArrowLeft'])) strafe -= 1;

    var yaw = 0;
    if (state.keys['KeyQ']) yaw += 1;
    if (state.keys['KeyE']) yaw -= 1;

    if (yaw !== 0) {
      state.thetaGoal += yaw * 1.65 * dt;
    }

    if (fwd !== 0 || strafe !== 0) {
      if (state.followEnabled || state.camMode !== 'rts') {
        state.followEnabled = false;
        state.camMode = 'rts';
        updateCameraButtons();
      }
      var fast = (state.keys['ShiftLeft'] || state.keys['ShiftRight']) ? 1.85 : 1.0;
      var speed = (12 + state.radius * 0.45) * fast;
      var len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;

      var sinT = Math.sin(state.theta);
      var cosT = Math.cos(state.theta);
      var dx = (-sinT * fwd + cosT * strafe) * speed * dt;
      var dz = (-cosT * fwd - sinT * strafe) * speed * dt;

      state.camTargetGoal.x = clamp(state.camTargetGoal.x + dx, -PLATFORM_HALF_W, ARM_OFFSET_X + PLATFORM_HALF_W);
      state.camTargetGoal.z = clamp(state.camTargetGoal.z + dz, -PLATFORM_HALF_D, PLATFORM_HALF_D);
    }
  }

  function updateCamera(dt) {
    updateRtsKeyboardCamera(dt);

    if (state.followEnabled) {
      var fx = state.activeRobot === 'arm' ? state.arm.x : state.robotX;
      var fz = state.activeRobot === 'arm' ? state.arm.z : state.robotZ;
      var fh = state.activeRobot === 'arm' ? state.arm.heading : state.upperHeading;
      state.camTargetGoal.set(fx, 2.2, fz);
      state.thetaGoal = lerpAngle(state.thetaGoal, fh + 0.25, Math.min(1, dt * 4));
    } else if (state.camMode === 'robot') {
      state.camTargetGoal.set(
        state.activeRobot === 'arm' ? state.arm.x : state.robotX,
        2.35,
        state.activeRobot === 'arm' ? state.arm.z : state.robotZ
      );
    } else if (state.camMode === 'oled') {
      var cx0 = state.activeRobot === 'arm' ? state.arm.x : state.robotX;
      var cz0 = state.activeRobot === 'arm' ? state.arm.z : state.robotZ;
      var ch0 = state.activeRobot === 'arm' ? state.arm.heading : state.upperHeading;
      var ox = cx0 + Math.sin(ch0) * OLED_LOCAL_Z;
      var oz = cz0 + Math.cos(ch0) * OLED_LOCAL_Z;
      state.camTargetGoal.set(ox, state.activeRobot === 'arm' ? 1.88 : 2.08, oz);
    }

    var smooth = Math.min(1, dt * 8);
    state.camTarget.lerp(state.camTargetGoal, smooth);
    state.theta = lerp(state.theta, state.thetaGoal, smooth);
    state.phi = lerp(state.phi, state.phiGoal, smooth);
    state.radius = lerp(state.radius, state.radiusGoal, smooth);

    var sinPhi = Math.sin(state.phi);
    var cx = state.camTarget.x + state.radius * sinPhi * Math.sin(state.theta);
    var cy = Math.max(0.65, state.camTarget.y + state.radius * Math.cos(state.phi));
    var cz = state.camTarget.z + state.radius * sinPhi * Math.cos(state.theta);

    state.camera.position.set(cx, cy, cz);
    state.camera.lookAt(state.camTarget);
  }

  function findHoveredCube(clientX, clientY) {
    if (!state.raycaster || !state.mouseNdc || !state.viewport) return null;
    var rect = state.viewport.getBoundingClientRect();
    state.mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    state.mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    state.raycaster.setFromCamera(state.mouseNdc, state.camera);

    var targets = [];
    state.dockCubes.forEach(function (c) {
      if (c.status === 'waiting') targets.push(c.hitMesh);
    });
    state.arm.dockCubes.forEach(function (c) {
      if (c.status === 'waiting') targets.push(c.hitMesh);
    });
    if (targets.length === 0) return null;

    var hits = state.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;
    return hits[0].object.userData.cubeEntry || null;
  }

  function updateHoverTip(cube) {
    var tip = el('cube-hover-tip');
    var vp = state.viewport;
    if (cube) {
      vp.classList.add('cube-hover');
      if (tip) {
        tip.textContent = 'Küp #' + (cube.slotIndex + 1) + ' · Tıkla: Robot çipi okusun';
        tip.classList.remove('hidden');
      }
    } else {
      vp.classList.remove('cube-hover');
      if (tip) tip.classList.add('hidden');
    }
  }

  function updateMoodLightingVisuals(dt, elapsed) {
    if (state.platformGlowMat) {
      var targetColor = new THREE.Color(0x162033);
      var targetEmissive = new THREE.Color(0x0b1628);
      var targetIntensity = 0.22;
      var haloOpacity = 0.42;

      if (state.platformLightMode === 'green') {
        targetColor.setHex(0x14532d);
        targetEmissive.setHex(0x22c55e);
        targetIntensity = 0.56 + 0.16 * (0.5 + 0.5 * Math.sin(elapsed * 6));
        haloOpacity = 0.85;
      } else if (state.platformLightMode === 'red') {
        targetColor.setHex(0x7f1d1d);
        targetEmissive.setHex(0xef4444);
        targetIntensity = 0.65 + 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 10));
        haloOpacity = 0.92;
      }

      var k = Math.min(1, dt * 6);
      state.platformGlowMat.color.lerp(targetColor, k);
      state.platformGlowMat.emissive.lerp(targetEmissive, k);
      state.platformGlowMat.emissiveIntensity = lerp(state.platformGlowMat.emissiveIntensity, targetIntensity, k);
      if (state.underglowHaloMat) {
        state.underglowHaloMat.opacity = lerp(state.underglowHaloMat.opacity, haloOpacity, k);
      }
      if (state.underglowLight) {
        var lightInt = state.platformLightMode === 'neutral' ? 1.5 : 3.0;
        state.underglowLight.intensity = lerp(state.underglowLight.intensity, lightInt, k);
      }
    }

    // Translucent X-ray road effect: fade asphalt layer while carrying a city cube so ALL under-road QR strips show!
    if (state.roadOverlayMat) {
      var targetRoadOp = state.roadXray ? 0.22 : 0.98;
      state.roadOverlayMat.opacity = lerp(state.roadOverlayMat.opacity, targetRoadOp, Math.min(1, dt * 6));
    }
    if (state.embeddedQrMats && state.embeddedQrMats.length > 0) {
      var targetEmbOp = state.roadXray ? 0.72 : 0.0;
      for (var em = 0; em < state.embeddedQrMats.length; em++) {
        state.embeddedQrMats[em].opacity = lerp(state.embeddedQrMats[em].opacity, targetEmbOp, Math.min(1, dt * 6));
      }
    }

    // Scroll continuous green QR-code route ribbon forward along the road
    if (state.qrRibbonTex) {
      state.qrRibbonTex.offset.y -= dt * 1.25 * state.speedMultiplier;
    }

    // Animate 3D glowing green chip-match beam (~1s burst) & traveling energy orbs
    if (state.matchBeamTimer > 0 && state.matchBeamCurve) {
      state.matchBeamTimer = Math.max(0, state.matchBeamTimer - dt);
      var fade = Math.min(1, state.matchBeamTimer * 2.2);
      if (state.matchBeamCore) {
        state.matchBeamCore.material.opacity = fade * (0.85 + 0.15 * Math.sin(elapsed * 14));
      }
      if (state.matchBeamGlow) {
        state.matchBeamGlow.material.opacity = fade * (0.35 + 0.15 * Math.sin(elapsed * 10));
      }
      for (var i = 0; i < state.matchBeamOrbs.length; i++) {
        var t = (elapsed * 1.35 + i / state.matchBeamOrbs.length) % 1;
        var pos = state.matchBeamCurve.getPointAt(t);
        state.matchBeamOrbs[i].position.copy(pos);
      }
      if (state.matchBeamTimer === 0) {
        clearChipMatchBeam();
      }
    }

    // Platform 2 (Robotic Arm UGV) independent mood lighting, X-ray QR road & match beam
    var arm = state.arm;
    if (arm.platformGlowMat) {
      var aCol = new THREE.Color(0x162033);
      var aEm = new THREE.Color(0x0b1628);
      var aInt = 0.22;
      if (arm.platformLightMode === 'green') {
        aCol.setHex(0x14532d); aEm.setHex(0x22c55e);
        aInt = 0.56 + 0.16 * (0.5 + 0.5 * Math.sin(elapsed * 6));
      } else if (arm.platformLightMode === 'red') {
        aCol.setHex(0x7f1d1d); aEm.setHex(0xef4444);
        aInt = 0.65 + 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 10));
      }
      var ak = Math.min(1, dt * 6);
      arm.platformGlowMat.color.lerp(aCol, ak);
      arm.platformGlowMat.emissive.lerp(aEm, ak);
      arm.platformGlowMat.emissiveIntensity = lerp(arm.platformGlowMat.emissiveIntensity, aInt, ak);
      if (arm.underglowLight) arm.underglowLight.intensity = lerp(arm.underglowLight.intensity, arm.platformLightMode === 'neutral' ? 1.1 : 2.8, ak);
    }
    if (arm.roadOverlayMat) {
      arm.roadOverlayMat.opacity = lerp(arm.roadOverlayMat.opacity, arm.roadXray ? 0.22 : 0.98, Math.min(1, dt * 6));
    }
    if (arm.embeddedQrMats && arm.embeddedQrMats.length > 0) {
      for (var aem = 0; aem < arm.embeddedQrMats.length; aem++) {
        arm.embeddedQrMats[aem].opacity = lerp(arm.embeddedQrMats[aem].opacity, arm.roadXray ? 0.72 : 0.0, Math.min(1, dt * 6));
      }
    }
    if (arm.qrRibbonTex) {
      arm.qrRibbonTex.offset.y -= dt * 1.25 * state.speedMultiplier;
    }
    if (arm.matchBeamTimer > 0 && arm.matchBeamCurve) {
      arm.matchBeamTimer = Math.max(0, arm.matchBeamTimer - dt);
      var aFade = Math.min(1, arm.matchBeamTimer * 2.2);
      if (arm.matchBeamCore) arm.matchBeamCore.material.opacity = aFade * (0.85 + 0.15 * Math.sin(elapsed * 14));
      if (arm.matchBeamGlow) arm.matchBeamGlow.material.opacity = aFade * (0.35 + 0.15 * Math.sin(elapsed * 10));
      for (var ao = 0; ao < arm.matchBeamOrbs.length; ao++) {
        var at = (elapsed * 1.35 + ao / arm.matchBeamOrbs.length) % 1;
        arm.matchBeamOrbs[ao].position.copy(arm.matchBeamCurve.getPointAt(at));
      }
      if (arm.matchBeamTimer === 0) armClearChipMatchBeam();
    }
  }

  function formatRaceTime(sec) {
    return (Math.max(0, sec || 0)).toFixed(2).padStart(5, '0') + ' sn';
  }

  function updateSensorDashboard(force) {
    var now = performance.now();
    if (!force && now - state.lastSensorDomUpdate < 85) return;
    state.lastSensorDomUpdate = now;

    // 1. Live IMU Sensor Dashboard
    var imu = state.imu;
    var elPitch = el('imu-pitch-val');
    var elRoll = el('imu-roll-val');
    var elCog = el('imu-cog-val');
    var elTorque = el('imu-torque-val');
    var elSpd = el('imu-speed-val');
    var elLift = el('imu-lift-val');
    var elPill = el('imu-status-pill');
    var elNote = el('imu-action-note');
    var stackN = state.chimneyStack ? state.chimneyStack.length : 0;

    if (elPitch) elPitch.textContent = (imu.pitchDeg >= 0 ? '+' : '') + imu.pitchDeg.toFixed(1) + '°';
    if (elRoll) elRoll.textContent = (imu.rollDeg >= 0 ? '+' : '') + imu.rollDeg.toFixed(1) + '°';
    if (elCog) elCog.textContent = imu.cogHeight.toFixed(2) + 'm · ' + stackN + 'k';
    if (elTorque) elTorque.textContent = imu.frontTorquePct + '/' + imu.rearTorquePct + '%';
    if (elSpd) elSpd.textContent = '%' + Math.round((imu.speedFactor || 1) * 100);
    if (elLift) elLift.textContent = '+' + Math.round((imu.elevatorClearanceBoost || 0) * 100) + ' cm';
    if (elPill) {
      elPill.textContent = imu.active ? 'RAMPA AKTİF' : 'STABİL';
      elPill.className = 'sensor-pill ' + (imu.active ? 'warn' : 'ok');
    }
    if (elNote) {
      if (imu.active) {
        elNote.textContent = imu.statusText + ' · Devrilme riski %' + imu.tipRiskPct + ' (sınırlandı)';
      } else {
        elNote.textContent = 'Düz zemin — normal sürüş ve 50/50 teker torku.';
      }
    }

    // 2. Live 4× Bottom RGB Color Sensors Dashboard
    var csDet = state.colorSensorDetectedCount || 0;
    var csPill = el('cs-summary-pill');
    var csNote = el('cs-action-note');
    if (csPill) {
      csPill.textContent = csDet === 4 ? '4/4 MAVİ ✓' : (csDet + '/4 ARIYOR');
      csPill.className = 'sensor-pill ' + (csDet === 4 ? 'ok' : (csDet > 0 ? 'warn' : 'idle'));
    }
    for (var i = 0; i < 4; i++) {
      var cs = state.colorSensors && state.colorSensors[i];
      var tile = el('cs-tile-' + i);
      var dot = el('cs-dot-' + i);
      var rgbEl = el('cs-rgb-' + i);
      if (!cs) continue;
      if (tile) {
        tile.className = 'cs-tile' + (csDet === 4 && cs.detected ? ' locked' : (cs.detected ? ' detected' : ''));
      }
      if (dot) {
        dot.style.background = 'rgb(' + (cs.r || 64) + ',' + (cs.g || 80) + ',' + (cs.b || 100) + ')';
      }
      if (rgbEl) {
        rgbEl.textContent = (cs.label || 'ZEMİN') + ' (' + (cs.r || 0) + ',' + (cs.g || 0) + ',' + (cs.b || 0) + ')';
      }
    }
    if (csNote) {
      if (csDet === 4 && state.colorSensorMatchedStation >= 0) {
        var mst = state.stations[state.colorSensorMatchedStation];
        csNote.textContent = '✓ 4/4 Mavi kare kilitlendi (' + (mst && mst.city ? mst.city : ('İst ' + (state.colorSensorMatchedStation + 1))) + ') — bırakmaya hazır!';
      } else if (csDet > 0) {
        csNote.textContent = csDet + '/4 sensör mavi karede — ortalama yapılıyor...';
      } else {
        csNote.textContent = 'Alt 4 renk sensörü mavi şehir karesini tarıyor...';
      }
    }

    // 3. Synchronized Front/Rear Wheel Torque Table & Meters
    updateWheelTorqueTable();
  }

  function getWheelTorqueMode() {
    var imu = state.imu || {};
    if (imu.rampMode === 'climb' || imu.rampMode === 'descent' || imu.rampMode === 'flat') return imu.rampMode;
    if ((imu.frontTorquePct || 50) > (imu.rearTorquePct || 50)) return 'climb';
    if ((imu.rearTorquePct || 50) > (imu.frontTorquePct || 50)) return 'descent';
    return 'flat';
  }

  function updateWheelTorqueTable() {
    var imu = state.imu || {};
    var fPct = typeof imu.frontTorquePct === 'number' ? imu.frontTorquePct : 50;
    var rPct = typeof imu.rearTorquePct === 'number' ? imu.rearTorquePct : 50;
    var mode = getWheelTorqueMode();

    var elFV = el('wt-front-val');
    var elRV = el('wt-rear-val');
    var elFB = el('wt-front-bar');
    var elRB = el('wt-rear-bar');
    var elPill = el('wt-mode-pill');
    var rFlat = el('wt-row-flat');
    var rClimb = el('wt-row-climb');
    var rDesc = el('wt-row-descent');

    if (elFV) elFV.textContent = '%' + fPct;
    if (elRV) elRV.textContent = '%' + rPct;
    if (elFB) {
      elFB.style.width = fPct + '%';
      elFB.className = 'wt-bar-fill front' + (mode === 'climb' ? ' is-high' : (mode === 'descent' ? ' is-low' : ''));
    }
    if (elRB) {
      elRB.style.width = rPct + '%';
      elRB.className = 'wt-bar-fill rear' + (mode === 'descent' ? ' is-high' : (mode === 'climb' ? ' is-low' : ''));
    }
    if (elPill) {
      if (mode === 'climb') {
        elPill.textContent = '▲ RAMPA ÇIKIŞ · 70/30';
        elPill.className = 'wt-pill climb';
      } else if (mode === 'descent') {
        elPill.textContent = '▼ RAMPA İNİŞ · 30/70';
        elPill.className = 'wt-pill descent';
      } else {
        elPill.textContent = 'DÜZ YOL · 50/50';
        elPill.className = 'wt-pill flat';
      }
    }
    if (rFlat) rFlat.className = mode === 'flat' ? 'active-flat' : '';
    if (rClimb) rClimb.className = mode === 'climb' ? 'active-climb' : '';
    if (rDesc) rDesc.className = mode === 'descent' ? 'active-descent' : '';
  }

  function renderWheelTorqueVisual(elapsed) {
    if (!state.wheelTorqueCanvas || !state.wheelTorqueCtx) return;
    var cv = state.wheelTorqueCanvas;
    var c = state.wheelTorqueCtx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 112, H = 126;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    c.save();
    c.scale(dpr, dpr);

    // Background + subtle blueprint grid
    c.fillStyle = '#050b15';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    c.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 16) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
    for (var gy = 0; gy < H; gy += 16) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }

    var imu = state.imu || {};
    var fPct = typeof imu.frontTorquePct === 'number' ? imu.frontTorquePct : 50;
    var rPct = typeof imu.rearTorquePct === 'number' ? imu.rearTorquePct : 50;
    var mode = getWheelTorqueMode();

    // Front/Rear labels
    c.font = 'bold 8px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = mode === 'climb' ? '#fde68a' : '#7dd3fc';
    c.fillText('▲ ÖN', W / 2, 11);
    c.fillStyle = mode === 'descent' ? '#fca5a5' : '#94a3b8';
    c.fillText('ARKA', W / 2, H - 10);

    // Axles
    c.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(28, 40); c.lineTo(84, 40);
    c.moveTo(28, 82); c.lineTo(84, 82);
    c.stroke();

    // Subtle dashed chassis outline (keeps focus purely on the 4 wheels!)
    c.save();
    c.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    c.fillStyle = 'rgba(15, 23, 42, 0.55)';
    c.lineWidth = 1.2;
    c.setLineDash([4, 3]);
    createRoundedRect(c, 34, 24, 44, 74, 6);
    c.fill();
    c.stroke();
    c.restore();

    // Helper: draw one top-down Mecanum wheel with diagonal rollers + torque glow
    function drawTopWheel(x, y, w, h, pct, isFront, side) {
      var isHigh = pct >= 65;
      var isLow = pct <= 35;
      var col = '#38bdf8';
      var fillCol = 'rgba(14, 165, 233, 0.32)';
      if (isHigh && isFront) {
        col = '#f59e0b';
        fillCol = 'rgba(245, 158, 11, 0.46)';
      } else if (isHigh && !isFront) {
        col = '#ef4444';
        fillCol = 'rgba(239, 68, 68, 0.46)';
      } else if (isLow) {
        col = '#64748b';
        fillCol = 'rgba(71, 85, 105, 0.32)';
      }
      c.save();
      if (isHigh) {
        c.shadowColor = col;
        c.shadowBlur = 6 + 3 * Math.sin((elapsed || 0) * 6);
      }
      c.fillStyle = fillCol;
      createRoundedRect(c, x, y, w, h, 3.5);
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = isHigh ? 1.9 : 1.3;
      createRoundedRect(c, x, y, w, h, 3.5);
      c.stroke();
      c.restore();

      // Diagonal 45° Mecanum treads
      c.strokeStyle = isHigh ? '#f8fafc' : 'rgba(226, 232, 240, 0.55)';
      c.lineWidth = 1.2;
      for (var t = 4; t < h - 2; t += 6) {
        c.beginPath();
        if ((isFront && side === -1) || (!isFront && side === 1)) {
          c.moveTo(x + 2, y + t - 2);
          c.lineTo(x + w - 2, y + t + 2);
        } else {
          c.moveTo(x + w - 2, y + t - 2);
          c.lineTo(x + 2, y + t + 2);
        }
        c.stroke();
      }
    }

    // 2 Front wheels + 2 Rear wheels
    drawTopWheel(15, 26, 13, 28, fPct, true, -1);
    drawTopWheel(84, 26, 13, 28, fPct, true, 1);
    drawTopWheel(15, 68, 13, 28, rPct, false, -1);
    drawTopWheel(84, 68, 13, 28, rPct, false, 1);

    // Direction force arrows (climb: front pull ↑ | descent: rear brake ↓)
    if (mode === 'climb') {
      c.fillStyle = '#fbbf24';
      c.font = 'bold 11px "Segoe UI", sans-serif';
      c.fillText('↑', 21.5, 19);
      c.fillText('↑', 90.5, 19);
    } else if (mode === 'descent') {
      c.fillStyle = '#f87171';
      c.font = 'bold 11px "Segoe UI", sans-serif';
      c.fillText('↓', 21.5, 105);
      c.fillText('↓', 90.5, 105);
    }

    // Inside-chassis axle torque percentage badges
    c.font = 'bold 8.5px Consolas, monospace';
    c.fillStyle = mode === 'climb' ? '#fde68a' : (mode === 'descent' ? '#94a3b8' : '#e0f2fe');
    c.fillText('%' + fPct, W / 2, 40.5);
    c.fillStyle = mode === 'descent' ? '#fecaca' : (mode === 'climb' ? '#94a3b8' : '#e0f2fe');
    c.fillText('%' + rPct, W / 2, 82.5);

    c.restore();
  }

  function renderLiveSensorCanvases(elapsed) {
    renderWheelTorqueVisual(elapsed);
    // 1. LIVE IMU HORIZON + PITCH WAVEFORM CANVAS (240×112)
    if (state.imuCanvas && state.imuCtx) {
      var ic = state.imuCtx;
      var iw = 240, ih = 112;
      ic.fillStyle = '#050b16';
      ic.fillRect(0, 0, iw, ih);

      var imu = state.imu;
      var pitchDeg = clamp(imu.pitchDeg || 0, -35, 35);
      state.imuPitchHistory.push(pitchDeg);
      if (state.imuPitchHistory.length > 72) state.imuPitchHistory.shift();

      // Left half: Artificial Horizon / Tilt Gauge
      var cx = 50, cy = 54, r = 36;
      ic.save();
      ic.beginPath();
      ic.arc(cx, cy, r, 0, Math.PI * 2);
      ic.fillStyle = '#0b1628';
      ic.fill();
      ic.lineWidth = 2;
      ic.strokeStyle = imu.active ? '#f59e0b' : '#38bdf8';
      ic.stroke();
      ic.clip();

      // Tilted ground horizon fill
      ic.save();
      ic.translate(cx, cy);
      ic.rotate(-(pitchDeg * Math.PI) / 180);
      ic.fillStyle = 'rgba(30, 58, 95, 0.72)';
      ic.fillRect(-50, 0, 100, 50);
      ic.strokeStyle = imu.active ? '#fbbf24' : '#38bdf8';
      ic.lineWidth = 1.6;
      ic.beginPath();
      ic.moveTo(-45, 0); ic.lineTo(45, 0);
      ic.stroke();
      // Tiny tilted robot silhouette
      ic.fillStyle = '#e2e8f0';
      ic.fillRect(-11, -8, 22, 6);
      ic.fillStyle = '#ef4444';
      ic.fillRect(4, -18, 5, 11);
      ic.restore();
      ic.restore();

      // Level crosshair & angle readout
      ic.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ic.lineWidth = 1;
      ic.beginPath(); ic.moveTo(cx - r, cy); ic.lineTo(cx - r + 7, cy); ic.moveTo(cx + r - 7, cy); ic.lineTo(cx + r, cy); ic.stroke();
      ic.fillStyle = imu.active ? '#fcd34d' : '#7dd3fc';
      ic.font = 'bold 10px Consolas, monospace';
      ic.textAlign = 'center';
      ic.fillText((pitchDeg >= 0 ? '+' : '') + pitchDeg.toFixed(1) + '°', cx, ih - 8);

      // Right half: Live Scrolling Pitch Waveform
      var gx = 98, gy = 14, gw = 132, gh = 62;
      ic.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ic.fillRect(gx, gy, gw, gh);
      ic.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ic.strokeRect(gx, gy, gw, gh);
      // Zero line
      ic.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ic.setLineDash([3, 3]);
      ic.beginPath(); ic.moveTo(gx, gy + gh / 2); ic.lineTo(gx + gw, gy + gh / 2); ic.stroke();
      ic.setLineDash([]);
      // Waveform line
      var hist = state.imuPitchHistory;
      if (hist.length > 1) {
        ic.strokeStyle = imu.active ? '#f59e0b' : '#22d3ee';
        ic.lineWidth = 1.8;
        ic.beginPath();
        for (var hi = 0; hi < hist.length; hi++) {
          var hx = gx + (hi / 71) * gw;
          var hy = gy + gh / 2 - (hist[hi] / 35) * (gh * 0.44);
          if (hi === 0) ic.moveTo(hx, hy);
          else ic.lineTo(hx, hy);
        }
        ic.stroke();
      }
      // Front/Rear Torque bar under waveform
      var fPct = clamp(imu.frontTorquePct || 50, 0, 100);
      var bx = gx, by = 84, bw = gw, bh = 10;
      ic.fillStyle = '#0284c7';
      ic.fillRect(bx, by, bw * (fPct / 100), bh);
      ic.fillStyle = '#f59e0b';
      ic.fillRect(bx + bw * (fPct / 100), by, bw * (1 - fPct / 100), bh);
      ic.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ic.strokeRect(bx, by, bw, bh);
      ic.fillStyle = '#e2e8f0';
      ic.font = 'bold 8.5px Consolas, monospace';
      ic.textAlign = 'left';
      ic.fillText('ÖN ' + fPct + '%', bx, 105);
      ic.textAlign = 'right';
      ic.fillText('ARKA ' + (100 - fPct) + '%', bx + bw, 105);
    }

    // 2. LIVE 4× BOTTOM RGB COLOR SENSOR OPTICAL AREA-CHECK CANVAS (240×122)
    if (state.colorSensorCanvas && state.colorSensorCtx) {
      var cc = state.colorSensorCtx;
      var cw = 240, ch = 122;
      cc.fillStyle = '#050b16';
      cc.fillRect(0, 0, cw, ch);

      var midX = cw / 2, midY = 54;
      var pxPerM = 28; // top-down scale showing ~4.3m vertical × 8.5m horizontal around elevator mouth

      // Compute elevator world center
      var cBoomZ = lerp(CHIMNEY_BOOM_RETRACT_Z, CHIMNEY_BOOM_EXTEND_Z, state.boomExtend || 0);
      var sinH = Math.sin(state.upperHeading || 0);
      var cosH = Math.cos(state.upperHeading || 0);
      var elevX = state.robotX + cBoomZ * sinH;
      var elevZ = state.robotZ + cBoomZ * cosH;

      // Subtle floor grid
      cc.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      cc.lineWidth = 1;
      for (var gx2 = 0; gx2 < cw; gx2 += 20) {
        cc.beginPath(); cc.moveTo(gx2, 0); cc.lineTo(gx2, ch - 24); cc.stroke();
      }
      for (var gy2 = 0; gy2 < ch - 24; gy2 += 20) {
        cc.beginPath(); cc.moveTo(0, gy2); cc.lineTo(cw, gy2); cc.stroke();
      }

      // Draw nearby blue city squares projected into elevator's LOCAL top-down frame!
      for (var si = 0; si < state.stations.length; si++) {
        var st = state.stations[si];
        var dxW = st.x - elevX;
        var dzW = st.padZ - elevZ;
        if (Math.hypot(dxW, dzW) > 6.5) continue;
        // Transform world offset into elevator local (xRight, zBack)
        var lx = dxW * cosH - dzW * sinH;
        var lz = dxW * sinH + dzW * cosH;
        var sx = midX + lx * pxPerM;
        var sy = midY + lz * pxPerM;
        var sq = 1.80 * pxPerM;
        cc.fillStyle = st.claimedBy === 'elevator' ? 'rgba(34, 197, 94, 0.48)' : 'rgba(37, 99, 235, 0.72)';
        cc.fillRect(sx - sq / 2, sy - sq / 2, sq, sq);
        cc.strokeStyle = '#60a5fa';
        cc.lineWidth = 1.5;
        cc.strokeRect(sx - sq / 2, sy - sq / 2, sq, sq);
        if (st.city) {
          cc.fillStyle = '#e0f2fe';
          cc.font = 'bold 7.5px Consolas, monospace';
          cc.textAlign = 'center';
          cc.fillText(st.city.slice(0, 8), sx, sy + 2);
        }
      }

      // Draw elevator base footprint (0.96 × 0.78 m)
      var ew = 0.96 * pxPerM, eh = 0.78 * pxPerM;
      var det = state.colorSensorDetectedCount || 0;
      cc.strokeStyle = det === 4 ? '#4ade80' : '#f59e0b';
      cc.lineWidth = 1.6;
      cc.setLineDash([4, 2]);
      cc.strokeRect(midX - ew / 2, midY - eh / 2, ew, eh);
      cc.setLineDash([]);

      // Draw all 4 corner RGB sensors live!
      var labels = ['ÖS', 'ÖG', 'AS', 'AG'];
      for (var ci = 0; ci < 4; ci++) {
        var cs = state.colorSensors && state.colorSensors[ci];
        if (!cs) continue;
        var px = midX + cs.lx * pxPerM;
        var py = midY + cs.lz * pxPerM;
        cc.beginPath();
        cc.arc(px, py, cs.detected ? 6.5 : 5, 0, Math.PI * 2);
        cc.fillStyle = det === 4 && cs.detected ? '#22c55e' : (cs.detected ? '#38bdf8' : '#334155');
        cc.fill();
        cc.lineWidth = 1.5;
        cc.strokeStyle = cs.detected ? '#e0f2fe' : '#64748b';
        cc.stroke();
        cc.fillStyle = '#050b16';
        cc.font = 'bold 6.5px Consolas, monospace';
        cc.textAlign = 'center';
        cc.fillText(labels[ci], px, py + 2);
      }

      // Footer optical lock banner
      cc.fillStyle = det === 4 ? 'rgba(22, 163, 74, 0.28)' : 'rgba(15, 23, 42, 0.95)';
      cc.fillRect(0, ch - 22, cw, 22);
      cc.strokeStyle = det === 4 ? 'rgba(74, 222, 128, 0.7)' : 'rgba(56, 189, 248, 0.3)';
      cc.beginPath(); cc.moveTo(0, ch - 22); cc.lineTo(cw, ch - 22); cc.stroke();
      cc.fillStyle = det === 4 ? '#86efac' : (det > 0 ? '#7dd3fc' : '#94a3b8');
      cc.font = 'bold 8.5px Consolas, monospace';
      cc.textAlign = 'center';
      cc.fillText(
        det === 4
          ? '✓ RENKLİ ALAN GÖRÜLDÜ (4/4) · BIRAK'
          : (det > 0 ? ('◐ KISMİ MAVİ ALAN (' + det + '/4) · HİZALA') : '○ RENKLİ ALAN ARANIYOR (0/4)'),
        cw / 2,
        ch - 8
      );
    }
  }

  function setArenaMode(mode) {
    var next = mode === 'versus' ? 'versus' : 'twin';
    state.arenaMode = next;
    state.versusDeadlockTimer = 0;
    var btnTwin = el('btn-arena-twin');
    var btnVs = el('btn-arena-versus');
    if (btnTwin) btnTwin.classList.toggle('active', next === 'twin');
    if (btnVs) btnVs.classList.toggle('active', next === 'versus');
    stopSimultaneousRace(true);
    if (state.lastDeckCards && state.lastDeckCards.length > 0) {
      syncDeckCities(state.lastDeckCards);
    }
    setCameraPreset('both');
    updateRaceDom(true);
    updateSensorDashboard(true);
  }

  function updateRaceDom(force) {
    var now = performance.now();
    var r = state.race;
    if (!force && now - r.lastDomUpdate < 65) return;
    r.lastDomUpdate = now;

    var elTE = el('race-time-elevator');
    var elTA = el('race-time-arm');
    var elTD = el('race-time-diff');
    var elSE = el('race-stat-elevator');
    var elSA = el('race-stat-arm');
    var elWin = el('race-winner-badge');
    var elNE = el('race-name-elevator');
    var elNA = el('race-name-arm');
    var elDL = el('race-diff-label');
    var btnRace = el('btn-race-both');
    var btnFsRace = el('btn-fs-race-both');

    var isVs = state.arenaMode === 'versus';
    if (elNE) elNE.textContent = isVs ? '🏗️ Asansörlü İKA · A Şeridi' : '🏗️ Asansörlü İKA · Platform 1';
    if (elNA) elNA.textContent = isVs ? '🦾 Robotik Kollu İKA · B Şeridi' : '🦾 Robotik Kollu İKA · Platform 2';
    if (elDL) elDL.textContent = isVs ? '⚔️ Kapışma Skoru' : '⏱️ Süre Farkı (Δt)';

    if (isVs) {
      var vc = getVersusClaimedCounts();
      if (elTE) elTE.textContent = vc.elev + ' Şehir';
      if (elTA) elTA.textContent = vc.arm + ' Şehir';
      if (elTD) elTD.textContent = vc.elev + ' - ' + vc.arm;
      if (elSE) {
        elSE.textContent = r.active ? ('KAPIŞIYOR · ' + formatRaceTime(r.elapsed)) : (r.elevatorDone ? '✓ BİTTİ' : 'HAZIR');
        elSE.className = 'race-pill ' + (r.elevatorDone ? 'done' : (r.active ? 'running' : 'idle'));
      }
      if (elSA) {
        elSA.textContent = r.active ? ('KAPIŞIYOR · ' + formatRaceTime(r.elapsed)) : (r.armDone ? '✓ BİTTİ' : 'HAZIR');
        elSA.className = 'race-pill ' + (r.armDone ? 'done' : (r.active ? 'running' : 'idle'));
      }
      if (elWin) {
        if (!r.active && r.elevatorDone && r.armDone) {
          if (vc.elev > vc.arm) elWin.textContent = '🏆 Kapışma: Asansörlü İKA ' + vc.elev + '–' + vc.arm + ' kazandı!';
          else if (vc.arm > vc.elev) elWin.textContent = '🏆 Kapışma: Kollu İKA ' + vc.arm + '–' + vc.elev + ' kazandı!';
          else elWin.textContent = '🤝 Kapışma berabere! (' + vc.elev + '–' + vc.arm + ')';
        } else if (r.active) {
          elWin.textContent = '⚔️ Aynı sahada 5 şehir için 1v1 kapışma sürüyor...';
        } else {
          elWin.textContent = '1v1 Kapışma modu hazır — Başlat’a basın!';
        }
      }
      if (btnRace) {
        btnRace.classList.toggle('racing', r.active);
        btnRace.textContent = r.active ? '⏹ Kapışmayı Durdur' : '⚔️ 1v1 Kapışmayı Başlat';
      }
      if (btnFsRace) {
        btnFsRace.classList.toggle('racing', r.active);
        btnFsRace.textContent = r.active ? '⏹ Durdur' : '⚔️ Başlat';
      }
      return;
    }

    var elevShown = r.elevatorDone ? r.elevatorTime : (r.active ? r.elapsed : (r.elevatorTime || 0));
    var armShown = r.armDone ? r.armTime : (r.active ? r.elapsed : (r.armTime || 0));
    var diff = 0;
    if (r.elevatorDone && r.armDone) {
      diff = Math.abs(r.elevatorTime - r.armTime);
    } else if (r.elevatorDone && r.active) {
      diff = Math.max(0, r.elapsed - r.elevatorTime);
    } else if (r.armDone && r.active) {
      diff = Math.max(0, r.elapsed - r.armTime);
    }

    if (elTE) elTE.textContent = formatRaceTime(elevShown);
    if (elTA) elTA.textContent = formatRaceTime(armShown);
    if (elTD) elTD.textContent = diff.toFixed(2) + ' sn';

    if (elSE) {
      var eProg = state.scenarioCityDelivered + '/' + (state.scenarioCityTarget || 5);
      elSE.textContent = r.elevatorDone ? ('✓ BİTTİ · ' + eProg) : (r.active ? ('KOŞUYOR · ' + eProg) : ('HAZIR · ' + eProg));
      elSE.className = 'race-pill ' + (r.elevatorDone ? 'done' : (r.active ? 'running' : 'idle'));
    }
    if (elSA) {
      var aProg = state.arm.scenarioCityDelivered + '/' + (state.arm.scenarioCityTarget || 5);
      elSA.textContent = r.armDone ? ('✓ BİTTİ · ' + aProg) : (r.active ? ('KOŞUYOR · ' + aProg) : ('HAZIR · ' + aProg));
      elSA.className = 'race-pill ' + (r.armDone ? 'done' : (r.active ? 'running' : 'idle'));
    }
    if (elWin) {
      if (r.elevatorDone && r.armDone) {
        if (diff < 0.05) elWin.textContent = '🤝 Berabere!';
        else if (r.winner === 'elevator') elWin.textContent = '🏆 Asansörlü İKA ' + diff.toFixed(2) + ' sn daha hızlı!';
        else elWin.textContent = '🏆 Kollu İKA ' + diff.toFixed(2) + ' sn daha hızlı!';
      } else if (r.elevatorDone && r.active) {
        elWin.textContent = '🏁 Asansörlü İKA bitirdi! Kollu bekleniyor...';
      } else if (r.armDone && r.active) {
        elWin.textContent = '🏁 Kollu İKA bitirdi! Asansörlü bekleniyor...';
      } else if (r.active) {
        elWin.textContent = '⚡ İki platformda eş zamanlı yarış devam ediyor...';
      } else {
        elWin.textContent = 'İkisini aynı anda başlatmaya hazır';
      }
    }
    if (btnRace) {
      btnRace.classList.toggle('racing', r.active);
      btnRace.textContent = r.active ? '⏹ Yarışı Durdur' : '🏁 İkisini Aynı Anda Başlat';
    }
    if (btnFsRace) {
      btnFsRace.classList.toggle('racing', r.active);
      btnFsRace.textContent = r.active ? '⏹ Durdur' : '🏁 Başlat';
    }
  }

  function updateRaceTimer(dt) {
    var r = state.race;
    if (!r.active) return;
    r.elapsed += dt * state.speedMultiplier;

    if (!r.elevatorDone && allScenarioCitiesDone() && state.phase === 'IDLE' && state.robotLocation === 'start') {
      r.elevatorDone = true;
      r.elevatorTime = r.elapsed;
      if (!r.winner) r.winner = 'elevator';
    }
    if (!r.armDone && armAllScenarioCitiesDone() && state.arm.phase === 'IDLE' && state.arm.location === 'start') {
      r.armDone = true;
      r.armTime = r.elapsed;
      if (!r.winner) r.winner = 'arm';
    }

    if (r.elevatorDone && r.armDone) {
      r.active = false;
      var diff = Math.abs(r.elevatorTime - r.armTime);
      if (state.arenaMode === 'versus') {
        var vcEnd = getVersusClaimedCounts();
        if (vcEnd.elev > vcEnd.arm) r.winner = 'elevator';
        else if (vcEnd.arm > vcEnd.elev) r.winner = 'arm';
        else if (diff < 0.05) r.winner = 'tie';
      } else if (diff < 0.05) {
        r.winner = 'tie';
      }
      if (typeof r.onComplete === 'function') {
        r.onComplete({ elevatorTime: r.elevatorTime, armTime: r.armTime, diff: diff, winner: r.winner });
      }
      updateRaceDom(true);
    } else {
      updateRaceDom(false);
    }
  }

  function stopSimultaneousRace(silent) {
    state.race.active = false;
    state.versusDeadlockTimer = 0;
    state.race.elevatorDone = false;
    state.race.elevatorTime = null;
    state.race.armDone = false;
    state.race.armTime = null;
    state.race.elapsed = 0;
    state.race.winner = null;
    if (!silent) {
      state.queue = [];
      state.arm.queue = [];
    }
    updateRaceDom(true);
  }

  function startSimultaneousRace(cards, callbacks) {
    if (!state.ready || !cards || cards.length === 0) return false;
    callbacks = callbacks || {};
    if (state.timeCtrl.paused || state.timeCtrl.rewinding) {
      setTimePaused(false);
    }
    state.controlMode = 'auto';
    state.activeRobot = 'elevator';
    var rcPanel = el('manual-controller');
    if (rcPanel) rcPanel.classList.add('hidden');
    var btnElAuto = el('btn-mode-auto'), btnElMan = el('btn-mode-manual');
    var btnArmAuto = el('btn-arm-auto'), btnArmMan = el('btn-arm-manual');
    if (btnElAuto) btnElAuto.classList.add('active');
    if (btnElMan) btnElMan.classList.remove('active');
    if (btnArmAuto) btnArmAuto.classList.remove('active');
    if (btnArmMan) btnArmMan.classList.remove('active');

    setCameraPreset('both');

    var r = state.race;
    r.active = true;
    r.elapsed = 0;
    r.elevatorDone = false;
    r.elevatorTime = null;
    r.armDone = false;
    r.armTime = null;
    r.winner = null;
    r.onScanRevealed = callbacks.onScanRevealed || null;
    r.onComplete = callbacks.onComplete || null;

    var CodecRef = root.RfidCodec;
    cards.forEach(function (card) {
      var res = CodecRef ? CodecRef.decodeRfidId(card.hex) : { ok: false };
      // Queue on Platform 1 (Elevator UGV)
      var eCube = state.dockCubes.find(function (c) { return c.cardId === card.id && c.status === 'waiting'; }) || null;
      if (eCube) eCube.status = 'queued';
      state.queue.push({
        rawHex: card.hex,
        cardRef: card,
        decodeResult: res,
        cube: eCube,
        onScanRevealed: function (rev) {
          if (typeof r.onScanRevealed === 'function') r.onScanRevealed('elevator', rev, card.hex, card);
        }
      });
      // Queue identical copy on Platform 2 (Robotic Arm UGV)
      var aCube = state.arm.dockCubes.find(function (c) { return c.cardId === card.id && c.status === 'waiting'; }) || null;
      if (aCube) aCube.status = 'queued';
      state.arm.queue.push({
        rawHex: card.hex,
        cardRef: card,
        decodeResult: res,
        cube: aCube,
        onScanRevealed: function (rev) {
          if (typeof r.onScanRevealed === 'function') r.onScanRevealed('arm', rev, card.hex, card);
        }
      });
    });

    if (state.phase === 'IDLE' || state.phase === 'GOING_TO_CUBE_WAIT') startNextMission();
    if (state.arm.phase === 'IDLE' || state.arm.phase === 'ARM_GOING_TO_CUBE_WAIT') startNextArmMission();
    updateRaceDom(true);
    return true;
  }

  function pauseRenderLoop() {
    state.renderPaused = true;
    if (state.rafId !== null && state.rafId !== undefined) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function resumeRenderLoop() {
    if (!state.ready || !state.renderPaused || document.hidden) return;
    state.renderPaused = false;
    if (state.clock) state.clock.getDelta();
    if (state.rafId === null || state.rafId === undefined) animate();
  }

  function formatTimeSec(sec) {
    var s = Math.max(0, Number(sec) || 0);
    return (s < 10 ? '0' : '') + s.toFixed(2);
  }

  function cloneWaypoints(wps) {
    if (!wps || !wps.length) return [];
    return wps.map(function (p) { return { x: p.x, z: p.z }; });
  }

  function clonePos(p) {
    return p ? { x: p.x, z: p.z } : null;
  }

  function collectAllTrackedCubes() {
    var seen = [];
    function addList(list) {
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c && c.group && seen.indexOf(c) === -1) seen.push(c);
      }
    }
    addList(state.dockCubes);
    addList(state.tempCubes);
    addList(state.physCubes);
    addList(state.arm.dockCubes);
    addList(state.arm.tempCubes);
    addList(state.arm.physCubes);
    return seen;
  }

  function captureStationSnap(st) {
    return {
      st: st,
      city: st.city,
      plateFormatted: st.plateFormatted,
      deliveredCount: st.deliveredCount,
      chipMatched: st.chipMatched,
      flashTimer: st.flashTimer,
      matchBannerTimer: st.matchBannerTimer,
      matchBannerVisible: Boolean(st.matchBanner && st.matchBanner.visible),
      claimedBy: st.claimedBy || null
    };
  }

  function captureTimeSnapshot() {
    var tc = state.timeCtrl;
    var arm = state.arm;
    var tracked = collectAllTrackedCubes();
    var cubesSnap = tracked.map(function (c) {
      return {
        cube: c,
        parent: c.group.parent || null,
        visible: c.group.visible,
        px: c.group.position.x,
        py: c.group.position.y,
        pz: c.group.position.z,
        rx: c.group.rotation.x,
        ry: c.group.rotation.y,
        rz: c.group.rotation.z,
        status: c.status,
        x: c.x,
        z: c.z,
        vy: c.vy,
        grounded: c.grounded,
        floorY: c.floorY,
        stationWorldX: c.stationWorldX,
        stationWorldZ: c.stationWorldZ,
        ringOpacity: c.ringMat ? c.ringMat.opacity : 0,
        ringColor: c.ringMat ? c.ringMat.color.getHex() : 0x38bdf8,
        inPhysElev: state.physCubes.indexOf(c) !== -1,
        inPhysArm: arm.physCubes.indexOf(c) !== -1
      };
    });

    var badgeEl = el('robot-mission-badge');
    return {
      simTime: tc.simTime,
      versusDeadlockTimer: state.versusDeadlockTimer,
      deliveredTotal: state.deliveredTotal,
      scenarioCityTarget: state.scenarioCityTarget,
      scenarioCityDelivered: state.scenarioCityDelivered,
      nextFallbackBay: state.nextFallbackBay,
      lastCityLabel: state.lastCityLabel,
      platformLightMode: state.platformLightMode,
      roadXray: state.roadXray,
      matchBeamTimer: state.matchBeamTimer,
      missionBadgeText: badgeEl ? badgeEl.textContent : '',
      missionBadgeClass: badgeEl ? badgeEl.className : 'mission-badge idle',

      // Elevator UGV kinematics & mission state
      robotX: state.robotX,
      robotY: state.robotY,
      robotZ: state.robotZ,
      robotVy: state.robotVy,
      robotGrounded: state.robotGrounded,
      robotFallPitch: state.robotFallPitch,
      robotFallRoll: state.robotFallRoll,
      suspOffset: state.suspOffset,
      suspVel: state.suspVel,
      chassisPitch: state.chassisPitch,
      chassisRoll: state.chassisRoll,
      prevRobotSpeed: state.prevRobotSpeed,
      robotAccel: state.robotAccel,
      robotYawRate: state.robotYawRate,
      upperHeading: state.upperHeading,
      lowerHeading: state.lowerHeading,
      robotHeading: state.robotHeading,
      robotSpeed: state.robotSpeed,
      robotForwardSpeed: state.robotForwardSpeed,
      robotStrafeSpeed: state.robotStrafeSpeed,
      wasOnRamp: state.wasOnRamp,
      robotLocation: state.robotLocation,
      steerAngle: state.steerAngle,
      wheelRotX: state.wheelSpinGroups.map(function (w) { return w && w.group ? w.group.rotation.x : 0; }),
      pivotState: state.pivotState,
      pivotPauseTimer: state.pivotPauseTimer,
      lowerTurnDir: state.lowerTurnDir,
      manualVel: state.manualVel,
      autoSpeed: state.autoSpeed,
      manualSteer: state.manualSteer,
      manualBoomTarget: state.manualBoomTarget,
      manualDropToGround: state.manualDropToGround,
      manualDropPos: clonePos(state.manualDropPos),
      boomExtend: state.boomExtend,
      chimneyDrop: state.chimneyDrop,
      pinchFrac: state.pinchFrac,
      rollerAngle: state.rollerAngle,
      rollerDir: state.rollerDir,
      rollerShiftOffset: state.rollerShiftOffset,
      activeSlotIndex: state.activeSlotIndex,
      chimneyActiveCube: state.chimneyActiveCube,
      chimneyPhaseProgress: state.chimneyPhaseProgress,
      dischargedCubePlaced: state.dischargedCubePlaced,
      lastDischarged: state.lastDischarged,
      deliveringBatch: state.deliveringBatch,
      chimneyStack: state.chimneyStack.map(function (it) { return Object.assign({}, it); }),
      chimneyLiveText: state.chimneyLiveText,
      chimneyBadgeText: state.chimneyBadgeText,
      chimneyBadgeClass: state.chimneyBadgeClass,
      queue: state.queue.slice(),
      activeMission: state.activeMission,
      activeCube: state.activeCube,
      phase: state.phase,
      phaseTimer: state.phaseTimer,
      waypoints: cloneWaypoints(state.waypoints),
      waypointIndex: state.waypointIndex,
      currentTargetBay: state.currentTargetBay,
      imu: Object.assign({}, state.imu),
      imuPitchHistory: state.imuPitchHistory.slice(),
      colorSensorDetectedCount: state.colorSensorDetectedCount,
      colorSensorMatchedStation: state.colorSensorMatchedStation,

      // Robotic Arm UGV kinematics & mission state
      arm: {
        x: arm.x,
        y: arm.y,
        z: arm.z,
        vy: arm.vy,
        grounded: arm.grounded,
        heading: arm.heading,
        speed: arm.speed,
        forwardSpeed: arm.forwardSpeed,
        strafeSpeed: arm.strafeSpeed,
        wasOnRamp: arm.wasOnRamp,
        prevSpeed: arm.prevSpeed,
        accel: arm.accel,
        yawRate: arm.yawRate,
        steerAngle: arm.steerAngle,
        wheelRotX: arm.wheelSpinGroups.map(function (w) { return w && w.group ? w.group.rotation.x : 0; }),
        suspOffset: arm.suspOffset,
        suspVel: arm.suspVel,
        chassisPitch: arm.chassisPitch,
        chassisRoll: arm.chassisRoll,
        fallPitch: arm.fallPitch,
        fallRoll: arm.fallRoll,
        manualVel: arm.manualVel,
        autoSpeed: arm.autoSpeed,
        manualSteer: arm.manualSteer,
        manualArmTarget: arm.manualArmTarget,
        location: arm.location,
        reachZ: arm.reachZ,
        reachY: arm.reachY,
        jawOpen: arm.jawOpen,
        queue: arm.queue.slice(),
        phase: arm.phase,
        phaseTimer: arm.phaseTimer,
        phaseProgress: arm.phaseProgress,
        waypoints: cloneWaypoints(arm.waypoints),
        waypointIndex: arm.waypointIndex,
        activeMission: arm.activeMission,
        activeCube: arm.activeCube,
        heldItem: arm.heldItem ? Object.assign({}, arm.heldItem) : null,
        targetBay: arm.targetBay,
        manualDropToGround: arm.manualDropToGround,
        manualDropPos: clonePos(arm.manualDropPos),
        cubeReleased: arm.cubeReleased,
        lastDelivered: arm.lastDelivered,
        scenarioCityTarget: arm.scenarioCityTarget,
        scenarioCityDelivered: arm.scenarioCityDelivered,
        deliveredTotal: arm.deliveredTotal,
        nextFallbackBay: arm.nextFallbackBay,
        platformLightMode: arm.platformLightMode,
        roadXray: arm.roadXray,
        matchBeamTimer: arm.matchBeamTimer,
        liveText: arm.liveText,
        badgeText: arm.badgeText,
        badgeClass: arm.badgeClass
      },

      race: {
        active: state.race.active,
        elapsed: state.race.elapsed,
        elevatorDone: state.race.elevatorDone,
        elevatorTime: state.race.elevatorTime,
        armDone: state.race.armDone,
        armTime: state.race.armTime,
        winner: state.race.winner
      },

      stations: state.stations.map(captureStationSnap),
      p2Stations: (arm.p2Stations || []).map(captureStationSnap),
      cubes: cubesSnap
    };
  }

  function restoreStationSnap(ss) {
    var st = ss.st;
    var signDirty = (st.deliveredCount !== ss.deliveredCount || st.chipMatched !== ss.chipMatched || st.city !== ss.city);
    st.city = ss.city;
    st.plateFormatted = ss.plateFormatted;
    st.deliveredCount = ss.deliveredCount;
    st.chipMatched = ss.chipMatched;
    st.flashTimer = ss.flashTimer;
    st.matchBannerTimer = ss.matchBannerTimer;
    st.claimedBy = ss.claimedBy;
    if (st.matchBanner) st.matchBanner.visible = ss.matchBannerVisible;
    if (signDirty) drawStationSign(st);
  }

  function restoreTimeSnapshot(idx) {
    var tc = state.timeCtrl;
    if (!tc.history.length) return;
    var clamped = Math.max(0, Math.min(tc.history.length - 1, idx));
    var snap = tc.history[clamped];
    var arm = state.arm;

    tc.cursor = clamped;
    tc.cursorFloat = clamped;
    tc.simTime = snap.simTime;
    state.versusDeadlockTimer = snap.versusDeadlockTimer;
    state.deliveredTotal = snap.deliveredTotal;
    state.scenarioCityTarget = snap.scenarioCityTarget;
    state.scenarioCityDelivered = snap.scenarioCityDelivered;
    state.nextFallbackBay = snap.nextFallbackBay;
    state.lastCityLabel = snap.lastCityLabel;
    state.roadXray = snap.roadXray;
    state.matchBeamTimer = snap.matchBeamTimer;

    var badgeEl = el('robot-mission-badge');
    if (badgeEl && snap.missionBadgeText) {
      badgeEl.textContent = snap.missionBadgeText;
      badgeEl.className = snap.missionBadgeClass;
    }

    // Elevator UGV
    state.robotX = snap.robotX;
    state.robotY = snap.robotY;
    state.robotZ = snap.robotZ;
    state.robotVy = snap.robotVy;
    state.robotGrounded = snap.robotGrounded;
    state.robotFallPitch = snap.robotFallPitch;
    state.robotFallRoll = snap.robotFallRoll;
    state.suspOffset = snap.suspOffset;
    state.suspVel = snap.suspVel;
    state.chassisPitch = snap.chassisPitch;
    state.chassisRoll = snap.chassisRoll;
    state.prevRobotSpeed = snap.prevRobotSpeed;
    state.robotAccel = snap.robotAccel;
    state.robotYawRate = snap.robotYawRate;
    state.upperHeading = snap.upperHeading;
    state.lowerHeading = snap.lowerHeading;
    state.robotHeading = snap.robotHeading;
    state.robotSpeed = snap.robotSpeed;
    state.robotForwardSpeed = snap.robotForwardSpeed;
    state.robotStrafeSpeed = snap.robotStrafeSpeed;
    state.wasOnRamp = snap.wasOnRamp;
    state.robotLocation = snap.robotLocation;
    state.steerAngle = snap.steerAngle;
    state.pivotState = snap.pivotState;
    state.pivotPauseTimer = snap.pivotPauseTimer;
    state.lowerTurnDir = snap.lowerTurnDir;
    state.manualVel = snap.manualVel;
    state.autoSpeed = snap.autoSpeed;
    state.manualSteer = snap.manualSteer;
    state.manualBoomTarget = snap.manualBoomTarget;
    state.manualDropToGround = snap.manualDropToGround;
    state.manualDropPos = clonePos(snap.manualDropPos);
    state.boomExtend = snap.boomExtend;
    state.chimneyDrop = snap.chimneyDrop;
    state.pinchFrac = snap.pinchFrac;
    state.rollerAngle = snap.rollerAngle;
    state.rollerDir = snap.rollerDir;
    state.rollerShiftOffset = snap.rollerShiftOffset;
    state.activeSlotIndex = snap.activeSlotIndex;
    state.chimneyActiveCube = snap.chimneyActiveCube;
    state.chimneyPhaseProgress = snap.chimneyPhaseProgress;
    state.dischargedCubePlaced = snap.dischargedCubePlaced;
    state.lastDischarged = snap.lastDischarged;
    state.deliveringBatch = snap.deliveringBatch;
    state.chimneyStack = snap.chimneyStack.map(function (it) { return Object.assign({}, it); });
    state.chimneyLiveText = snap.chimneyLiveText;
    state.chimneyBadgeText = snap.chimneyBadgeText;
    state.chimneyBadgeClass = snap.chimneyBadgeClass;
    state.queue = snap.queue.slice();
    state.activeMission = snap.activeMission;
    state.activeCube = snap.activeCube;
    state.phase = snap.phase;
    state.phaseTimer = snap.phaseTimer;
    state.waypoints = cloneWaypoints(snap.waypoints);
    state.waypointIndex = snap.waypointIndex;
    state.currentTargetBay = snap.currentTargetBay;
    state.imu = Object.assign({}, snap.imu);
    state.imuPitchHistory = snap.imuPitchHistory.slice();
    state.colorSensorDetectedCount = snap.colorSensorDetectedCount;
    state.colorSensorMatchedStation = snap.colorSensorMatchedStation;

    // Robotic Arm UGV
    var as = snap.arm;
    arm.x = as.x;
    arm.y = as.y;
    arm.z = as.z;
    arm.vy = as.vy;
    arm.grounded = as.grounded;
    arm.heading = as.heading;
    arm.speed = as.speed;
    arm.forwardSpeed = as.forwardSpeed;
    arm.strafeSpeed = as.strafeSpeed;
    arm.wasOnRamp = as.wasOnRamp;
    arm.prevSpeed = as.prevSpeed;
    arm.accel = as.accel;
    arm.yawRate = as.yawRate;
    arm.steerAngle = as.steerAngle;
    arm.suspOffset = as.suspOffset;
    arm.suspVel = as.suspVel;
    arm.chassisPitch = as.chassisPitch;
    arm.chassisRoll = as.chassisRoll;
    arm.fallPitch = as.fallPitch;
    arm.fallRoll = as.fallRoll;
    arm.manualVel = as.manualVel;
    arm.autoSpeed = as.autoSpeed;
    arm.manualSteer = as.manualSteer;
    arm.manualArmTarget = as.manualArmTarget;
    arm.location = as.location;
    arm.reachZ = as.reachZ;
    arm.reachY = as.reachY;
    arm.jawOpen = as.jawOpen;
    arm.queue = as.queue.slice();
    arm.phase = as.phase;
    arm.phaseTimer = as.phaseTimer;
    arm.phaseProgress = as.phaseProgress;
    arm.waypoints = cloneWaypoints(as.waypoints);
    arm.waypointIndex = as.waypointIndex;
    arm.activeMission = as.activeMission;
    arm.activeCube = as.activeCube;
    arm.heldItem = as.heldItem ? Object.assign({}, as.heldItem) : null;
    arm.targetBay = as.targetBay;
    arm.manualDropToGround = as.manualDropToGround;
    arm.manualDropPos = clonePos(as.manualDropPos);
    arm.cubeReleased = as.cubeReleased;
    arm.lastDelivered = as.lastDelivered;
    arm.scenarioCityTarget = as.scenarioCityTarget;
    arm.scenarioCityDelivered = as.scenarioCityDelivered;
    arm.deliveredTotal = as.deliveredTotal;
    arm.nextFallbackBay = as.nextFallbackBay;
    arm.roadXray = as.roadXray;
    arm.matchBeamTimer = as.matchBeamTimer;
    arm.liveText = as.liveText;
    arm.badgeText = as.badgeText;
    arm.badgeClass = as.badgeClass;

    // Race stopwatch & winner
    state.race.active = snap.race.active;
    state.race.elapsed = snap.race.elapsed;
    state.race.elevatorDone = snap.race.elevatorDone;
    state.race.elevatorTime = snap.race.elevatorTime;
    state.race.armDone = snap.race.armDone;
    state.race.armTime = snap.race.armTime;
    state.race.winner = snap.race.winner;

    // Restore cubes & exact Three.js parent group reparenting
    var newPhysElev = [];
    var newPhysArm = [];
    snap.cubes.forEach(function (cs) {
      var c = cs.cube;
      if (!c || !c.group) return;
      if (cs.parent && c.group.parent !== cs.parent) {
        if (c.group.parent) c.group.parent.remove(c.group);
        cs.parent.add(c.group);
      } else if (!cs.parent && c.group.parent) {
        c.group.parent.remove(c.group);
      }
      c.group.visible = cs.visible;
      c.group.position.set(cs.px, cs.py, cs.pz);
      c.group.rotation.set(cs.rx, cs.ry, cs.rz);
      c.status = cs.status;
      c.x = cs.x;
      c.z = cs.z;
      c.vy = cs.vy;
      c.grounded = cs.grounded;
      c.floorY = cs.floorY;
      c.stationWorldX = cs.stationWorldX;
      c.stationWorldZ = cs.stationWorldZ;
      if (c.ringMat) {
        c.ringMat.opacity = cs.ringOpacity;
        c.ringMat.color.setHex(cs.ringColor);
      }
      if (cs.inPhysElev) newPhysElev.push(c);
      if (cs.inPhysArm) newPhysArm.push(c);
    });
    state.physCubes = newPhysElev;
    arm.physCubes = newPhysArm;

    // Restore stations & signboards
    snap.stations.forEach(restoreStationSnap);
    snap.p2Stations.forEach(restoreStationSnap);

    // Clear stale route ribbons / chip match beams if inactive at target moment
    if (state.matchBeamTimer <= 0) clearChipMatchBeam();
    if (arm.matchBeamTimer <= 0) armClearChipMatchBeam();
    if (state.phase === 'IDLE') clearQrRouteRibbon();
    if (arm.phase === 'IDLE') armClearQrRouteRibbon();

    // Apply 3D transforms for both robots immediately
    if (state.robotGroup) {
      state.robotGroup.position.set(state.robotX, state.robotY, state.robotZ);
      state.robotGroup.rotation.set(state.robotFallPitch, 0, state.robotFallRoll);
    }
    if (snap.wheelRotX) {
      for (var wi = 0; wi < state.wheelSpinGroups.length; wi++) {
        if (state.wheelSpinGroups[wi] && state.wheelSpinGroups[wi].group && typeof snap.wheelRotX[wi] === 'number') {
          state.wheelSpinGroups[wi].group.rotation.x = snap.wheelRotX[wi];
        }
      }
    }
    if (state.lowerModuleGroup) {
      state.lowerModuleGroup.rotation.order = 'YXZ';
      state.lowerModuleGroup.rotation.set(state.chassisPitch, state.lowerHeading, state.chassisRoll);
    }
    if (state.upperModuleGroup) {
      state.upperModuleGroup.position.y = state.suspOffset;
      state.upperModuleGroup.rotation.order = 'YXZ';
      state.upperModuleGroup.rotation.set(state.chassisPitch, state.upperHeading, state.chassisRoll);
    }
    if (arm.group && arm.bodyGroup) {
      arm.group.position.set(arm.x, arm.y, arm.z);
      arm.group.rotation.set(arm.fallPitch, 0, arm.fallRoll);
      arm.bodyGroup.position.y = arm.suspOffset;
      arm.bodyGroup.rotation.order = 'YXZ';
      arm.bodyGroup.rotation.set(arm.chassisPitch, arm.heading, arm.chassisRoll);
      if (as.wheelRotX) {
        for (var awi = 0; awi < arm.wheelSpinGroups.length; awi++) {
          if (arm.wheelSpinGroups[awi] && arm.wheelSpinGroups[awi].group && typeof as.wheelRotX[awi] === 'number') {
            arm.wheelSpinGroups[awi].group.rotation.x = as.wheelRotX[awi];
          }
        }
      }
      if (arm.steerPivots) {
        arm.steerPivots.forEach(function (p) { p.rotation.y = arm.steerAngle; });
      }
      applyArmIK();
    }

    var t = snap.simTime;
    setMoodLighting(snap.platformLightMode);
    armSetMoodLighting(as.platformLightMode);
    updateTurntableVisuals();
    updateChimneyAndWheels(0, t);
    updateElevatorColorSensors(t);
    updateDeliveredHud();
    updateChimneyDom();
    updateRaceDom(true);
    updateSensorDashboard(true);
    renderLiveSensorCanvases(t);
    renderChimneyCutaway(t);
    updateTimeControlDom(true);
  }

  function recordTimeSnapshotNow() {
    var tc = state.timeCtrl;
    if (!state.ready) return;
    if (tc.cursor >= 0 && tc.cursor < tc.history.length - 1) {
      tc.history.length = tc.cursor + 1;
    }
    tc.history.push(captureTimeSnapshot());
    if (tc.history.length > tc.maxFrames) {
      tc.history.shift();
    }
    tc.cursor = tc.history.length - 1;
    tc.cursorFloat = tc.cursor;
  }

  function resetTimeHistory() {
    var tc = state.timeCtrl;
    tc.history = [];
    tc.simTime = 0;
    tc.recordAccum = 0;
    tc.paused = false;
    tc.rewinding = false;
    tc.cursor = -1;
    tc.cursorFloat = 0;
    if (state.ready) {
      recordTimeSnapshotNow();
    }
    updateTimeControlDom(true);
  }

  function setTimePaused(paused) {
    var tc = state.timeCtrl;
    var nextPaused = Boolean(paused);
    tc.rewinding = false;
    if (!nextPaused && tc.cursor >= 0 && tc.cursor < tc.history.length - 1) {
      tc.history.length = tc.cursor + 1;
      tc.cursorFloat = tc.cursor;
    }
    tc.paused = nextPaused;
    if (state.clock) state.clock.getDelta();
    updateTimeControlDom(true);
  }

  function toggleTimePause() {
    if (state.timeCtrl.rewinding) {
      setTimePaused(true);
    } else {
      setTimePaused(!state.timeCtrl.paused);
    }
  }

  function setTimeRewinding(rewinding) {
    var tc = state.timeCtrl;
    if (rewinding) {
      if (tc.history.length <= 1 || tc.cursor <= 0) {
        tc.rewinding = false;
        tc.paused = true;
      } else {
        tc.rewinding = true;
        tc.paused = true;
        tc.cursorFloat = tc.cursor;
      }
    } else {
      tc.rewinding = false;
      // Stay paused on the scrubbed frame so user can inspect or press Devam Et
      tc.paused = true;
    }
    if (state.clock) state.clock.getDelta();
    updateTimeControlDom(true);
  }

  function stepTimeBySeconds(deltaSec) {
    var tc = state.timeCtrl;
    if (tc.history.length === 0) return;
    var deltaFrames = Math.round(deltaSec / tc.sampleInterval);
    tc.rewinding = false;
    tc.paused = true;
    var target = Math.max(0, Math.min(tc.history.length - 1, tc.cursor + deltaFrames));
    restoreTimeSnapshot(target);
  }

  function scrubToFrame(index) {
    var tc = state.timeCtrl;
    if (tc.history.length === 0) return;
    tc.rewinding = false;
    tc.paused = true;
    restoreTimeSnapshot(Number(index) || 0);
  }

  function updateTimeControlDom(force) {
    var tc = state.timeCtrl;
    var now = performance.now ? performance.now() : Date.now();
    if (!force && now - tc.lastDomUpdate < 100) return;
    tc.lastDomUpdate = now;

    var btnPause = el('btn-time-pause');
    var btnRewind = el('btn-time-rewind');
    var btnBack = el('btn-time-step-back');
    var btnFwd = el('btn-time-step-fwd');
    var pill = el('time-mode-pill');
    var slider = el('time-scrub-slider');
    var readout = el('time-scrub-readout');

    var totalFrames = tc.history.length;
    var maxIdx = Math.max(0, totalFrames - 1);
    var curIdx = Math.max(0, Math.min(maxIdx, tc.cursor >= 0 ? tc.cursor : maxIdx));
    var curTime = tc.history[curIdx] ? tc.history[curIdx].simTime : tc.simTime;
    var totalTime = tc.history[maxIdx] ? tc.history[maxIdx].simTime : tc.simTime;

    if (btnPause) {
      btnPause.classList.toggle('paused', tc.paused && !tc.rewinding);
      btnPause.textContent = tc.paused ? '▶ Devam Et' : '⏸ Duraklat';
    }
    if (btnRewind) {
      btnRewind.classList.toggle('rewinding', tc.rewinding);
      btnRewind.textContent = tc.rewinding ? '⏹ Sarmayı Durdur' : '⏪ Geri Sar';
      btnRewind.disabled = !tc.rewinding && (totalFrames <= 1 || curIdx <= 0);
    }
    if (btnBack) btnBack.disabled = totalFrames <= 1 || curIdx <= 0;
    if (btnFwd) btnFwd.disabled = totalFrames <= 1 || curIdx >= maxIdx;

    if (pill) {
      if (tc.rewinding) {
        pill.textContent = '⏪ GERİ SARILIYOR';
        pill.className = 'time-mode-pill rewinding';
      } else if (tc.paused) {
        pill.textContent = '⏸ DURAKLATILDI';
        pill.className = 'time-mode-pill paused';
      } else {
        pill.textContent = '● CANLI';
        pill.className = 'time-mode-pill live';
      }
    }

    if (slider) {
      slider.max = String(maxIdx);
      slider.value = String(curIdx);
      slider.classList.toggle('paused', tc.paused && !tc.rewinding);
      slider.classList.toggle('rewinding', tc.rewinding);
    }
    if (readout) {
      readout.textContent = formatTimeSec(curTime) + ' / ' + formatTimeSec(totalTime) + ' sn';
    }
  }

  function applyRewindSubframe(cursorFloat) {
    var tc = state.timeCtrl;
    if (!tc.history.length) return;
    var cf = Math.max(0, Math.min(tc.history.length - 1, cursorFloat));
    var discreteIdx = Math.round(cf);
    if (discreteIdx !== tc.cursor) {
      restoreTimeSnapshot(discreteIdx);
    }
    tc.cursorFloat = cf;

    var i0 = Math.floor(cf);
    var i1 = Math.min(tc.history.length - 1, i0 + 1);
    var f = cf - i0;
    var s0 = tc.history[i0];
    var s1 = tc.history[i1];
    if (!s0 || !s1 || i0 === i1) return;

    // Smooth 60 FPS position & exact road-proportional wheel rotation reversal for Elevator UGV
    if (state.robotGroup && Math.hypot(s1.robotX - s0.robotX, s1.robotZ - s0.robotZ) < 4.0) {
      state.robotGroup.position.set(
        lerp(s0.robotX, s1.robotX, f),
        lerp(s0.robotY, s1.robotY, f),
        lerp(s0.robotZ, s1.robotZ, f)
      );
      if (s0.wheelRotX && s1.wheelRotX) {
        for (var wi = 0; wi < state.wheelSpinGroups.length; wi++) {
          var wg = state.wheelSpinGroups[wi];
          if (wg && wg.group && typeof s0.wheelRotX[wi] === 'number' && typeof s1.wheelRotX[wi] === 'number') {
            wg.group.rotation.x = lerp(s0.wheelRotX[wi], s1.wheelRotX[wi], f);
          }
        }
      }
      var rAng = lerp(s0.rollerAngle, s1.rollerAngle, f);
      for (var lr = 0; lr < state.leftRollers.length; lr++) state.leftRollers[lr].rotation.z = rAng;
      for (var rr = 0; rr < state.rightRollers.length; rr++) state.rightRollers[rr].rotation.z = -rAng;
    }

    // Smooth 60 FPS position, steering & exact road-proportional wheel rotation reversal for Arm UGV
    var arm = state.arm;
    if (arm.group && s0.arm && s1.arm && Math.hypot(s1.arm.x - s0.arm.x, s1.arm.z - s0.arm.z) < 4.0) {
      arm.group.position.set(
        lerp(s0.arm.x, s1.arm.x, f),
        lerp(s0.arm.y, s1.arm.y, f),
        lerp(s0.arm.z, s1.arm.z, f)
      );
      if (s0.arm.wheelRotX && s1.arm.wheelRotX) {
        for (var awi = 0; awi < arm.wheelSpinGroups.length; awi++) {
          var awg = arm.wheelSpinGroups[awi];
          if (awg && awg.group && typeof s0.arm.wheelRotX[awi] === 'number' && typeof s1.arm.wheelRotX[awi] === 'number') {
            awg.group.rotation.x = lerp(s0.arm.wheelRotX[awi], s1.arm.wheelRotX[awi], f);
          }
        }
      }
      if (arm.steerPivots) {
        var steerNow = lerp(s0.arm.steerAngle, s1.arm.steerAngle, f);
        arm.steerPivots.forEach(function (p) { p.rotation.y = steerNow; });
      }
    }
  }

  function animate() {
    if (state.renderPaused) {
      state.rafId = null;
      return;
    }
    state.rafId = window.requestAnimationFrame(animate);
    var dt = Math.min(state.clock.getDelta(), 0.05);
    var elapsed = state.clock.elapsedTime;

    // Time Control: Rewind / Pause (RTS camera stays 100% responsive!)
    if (state.timeCtrl.rewinding) {
      var stepF = (dt * state.speedMultiplier) / state.timeCtrl.sampleInterval;
      state.timeCtrl.cursorFloat = Math.max(0, state.timeCtrl.cursorFloat - stepF);
      applyRewindSubframe(state.timeCtrl.cursorFloat);
      if (state.timeCtrl.cursorFloat <= 0) {
        state.timeCtrl.rewinding = false;
        state.timeCtrl.paused = true;
        updateTimeControlDom(true);
      } else {
        updateTimeControlDom(false);
      }
      updateCamera(dt);
      state.renderer.render(state.scene, state.camera);
      return;
    }
    if (state.timeCtrl.paused) {
      updateCamera(dt);
      state.renderer.render(state.scene, state.camera);
      return;
    }

    updateMissionState(dt, elapsed);
    updateArmMissionState(dt, elapsed);
    updateManualControl(dt);
    updateArmManualControl(dt);
    updateRobotPhysics(dt);
    updateArmPhysics(dt);
    // Elevator-priority anti-collision & head-to-head deadlock breaker inside shared C Bölgesi!
    if (state.arenaMode === 'versus' && state.robotGrounded && state.arm.grounded && state.robotZ <= -2.0 && state.arm.z <= -2.0) {
      var sepX = state.robotX - state.arm.x;
      var sepZ = state.robotZ - state.arm.z;
      var sepD = Math.hypot(sepX, sepZ);
      var nx = sepD > 0.01 ? sepX / sepD : 1;
      var nz = sepD > 0.01 ? sepZ / sepD : 0;
      if (sepD > 0.01 && sepD < 2.55) {
        var overlap = 2.55 - sepD;
        var elevPriority = (
          state.phase === 'CHIMNEY_DISCHARGE' ||
          state.phase === 'DRIVING_TO_CITY' ||
          state.arm.phase === 'ARM_YIELD_BACKOFF'
        );
        if (elevPriority) {
          // NEVER push Elevator off its city drop spot — only move Arm aside!
          state.arm.x -= nx * overlap;
          state.arm.z -= nz * overlap;
        } else {
          state.robotX += nx * overlap * 0.15;
          state.robotZ += nz * overlap * 0.15;
          state.arm.x -= nx * overlap * 0.85;
          state.arm.z -= nz * overlap * 0.85;
        }
      }
      var bothActive = (
        state.phase !== 'IDLE' && state.phase !== 'RETURNING_HOME' &&
        state.arm.phase !== 'IDLE' && state.arm.phase !== 'ARM_RETURNING_HOME' &&
        state.arm.phase !== 'ARM_YIELD_BACKOFF' && state.arm.phase !== 'ARM_VERSUS_DISCARD'
      );
      if (sepD < 3.25 && bothActive) {
        state.versusDeadlockTimer += dt * state.speedMultiplier;
        if (state.versusDeadlockTimer >= 0.85) {
          state.versusDeadlockTimer = 0;
          var rdx = sepD > 0.05 ? -nx : 0.85;
          var rdz = sepD > 0.05 ? -nz : 0.52;
          var rx = clamp(state.arm.x + rdx * 5.2, -14.5, 14.5);
          var rz = clamp(state.arm.z + rdz * 5.2, -25.5, -14.8);
          state.arm.phase = 'ARM_YIELD_BACKOFF';
          state.arm.phaseTimer = 0;
          state.arm.waypoints = [{ x: state.arm.x, z: state.arm.z }, { x: rx, z: rz }];
          state.arm.waypointIndex = 0;
          armClearQrRouteRibbon();
          setArmStatus('Kafa kafaya gelindi! Kollu İKA geri çekiliyor, Asansörlü İKA kutuyu yerleştiriyor.', 'YOL VERİLİYOR', 'working');
          drawArmOled('YOL VERILIYOR!', 'ASANSOR ONCELIGI', 'Geri cekiliyor...', '#f59e0b');
        }
      } else {
        state.versusDeadlockTimer = Math.max(0, state.versusDeadlockTimer - dt * 1.5);
      }
    } else {
      state.versusDeadlockTimer = Math.max(0, state.versusDeadlockTimer - dt);
    }
    updateAllCubesPhysics(dt);
    updateMoodLightingVisuals(dt, elapsed);
    updateRaceTimer(dt);

    state.dockCubes.forEach(function (c) {
      if (c === state.hoveredCube && c.status === 'waiting') {
        c.ringMat.color.setHex(0xfde047);
        c.ringMat.opacity = 0.95;
      } else if (c.status === 'waiting') {
        c.ringMat.color.setHex(0x38bdf8);
        c.ringMat.opacity = 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(elapsed * 3.5 + c.slotIndex));
      } else if (c.status === 'queued') {
        c.ringMat.color.setHex(0xf59e0b);
        c.ringMat.opacity = 0.8;
      } else if (c.status === 'rejected') {
        c.ringMat.color.setHex(0xef4444);
        c.ringMat.opacity = 0.55 + 0.35 * Math.sin(elapsed * 8);
      } else if (c.status === 'locked') {
        c.ringMat.color.setHex(0x475569);
        c.ringMat.opacity = 0.2;
      } else {
        c.ringMat.opacity = 0;
      }
    });

    state.stations.forEach(function (st) {
      if (st.matchBannerTimer > 0) {
        st.matchBannerTimer = Math.max(0, st.matchBannerTimer - dt);
        st.matchBanner.position.y = 4.05 + Math.sin(elapsed * 5) * 0.1;
        if (st.matchBannerTimer === 0) {
          st.matchBanner.visible = false;
        }
      }
      if (st.flashTimer > 0) {
        st.flashTimer = Math.max(0, st.flashTimer - dt);
        st.padMat.emissive.setHex(0x22c55e);
        st.padMat.emissiveIntensity = 0.28 + st.flashTimer * 0.6;
        st.borderMat.color.setHex(0x22c55e);
        st.chipRingMat.color.setHex(0x4ade80);
        st.chipRingMat.opacity = 0.6 + 0.4 * Math.sin(elapsed * 8);
        if (st.flashTimer === 0) drawStationSign(st);
      } else if (st.chipMatched) {
        st.padMat.emissive.setHex(0x16a34a);
        st.padMat.emissiveIntensity = 0.32;
        st.borderMat.color.setHex(0x22c55e);
        st.chipRingMat.color.setHex(0x22c55e);
        st.chipRingMat.opacity = 0.55;
      } else {
        st.padMat.emissive.setHex(st.city ? 0x0ea5e9 : 0x1e293b);
        st.padMat.emissiveIntensity = st.city ? 0.28 : 0.1;
        st.borderMat.color.setHex(st.city ? 0x38bdf8 : 0x475569);
        st.chipRingMat.color.setHex(st.city ? 0x38bdf8 : 0x475569);
        st.chipRingMat.opacity = st.city ? (0.35 + 0.2 * Math.sin(elapsed * 3 + st.index)) : 0.15;
      }
    });

    // Animate Platform 2 station flash & banners too!
    state.arm.stations.forEach(function (st) {
      if (st.matchBannerTimer > 0) {
        st.matchBannerTimer = Math.max(0, st.matchBannerTimer - dt);
        st.matchBanner.position.y = 4.05 + Math.sin(elapsed * 5) * 0.1;
        if (st.matchBannerTimer === 0) st.matchBanner.visible = false;
      }
      if (st.flashTimer > 0) {
        st.flashTimer = Math.max(0, st.flashTimer - dt);
        st.padMat.emissive.setHex(0x22c55e);
        st.padMat.emissiveIntensity = 0.28 + st.flashTimer * 0.6;
        st.borderMat.color.setHex(0x22c55e);
        st.chipRingMat.color.setHex(0x4ade80);
        st.chipRingMat.opacity = 0.6 + 0.4 * Math.sin(elapsed * 8);
        if (st.flashTimer === 0) drawStationSign(st);
      } else if (st.chipMatched) {
        st.padMat.emissive.setHex(0x16a34a);
        st.padMat.emissiveIntensity = 0.32;
        st.borderMat.color.setHex(0x22c55e);
        st.chipRingMat.color.setHex(0x22c55e);
        st.chipRingMat.opacity = 0.55;
      }
    });
    state.arm.dockCubes.forEach(function (c) {
      if (c === state.hoveredCube && c.status === 'waiting') {
        c.ringMat.color.setHex(0xfde047); c.ringMat.opacity = 0.95;
      } else if (c.status === 'waiting') {
        c.ringMat.color.setHex(0xf59e0b); c.ringMat.opacity = 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(elapsed * 3.5 + c.slotIndex));
      } else if (c.status === 'queued') {
        c.ringMat.color.setHex(0xf59e0b); c.ringMat.opacity = 0.8;
      } else if (c.status === 'rejected') {
        c.ringMat.color.setHex(0xef4444); c.ringMat.opacity = 0.55 + 0.35 * Math.sin(elapsed * 8);
      } else if (c.status === 'locked') {
        c.ringMat.color.setHex(0x475569); c.ringMat.opacity = 0.2;
      } else {
        c.ringMat.opacity = 0;
      }
    });

    state.robotGroup.position.set(state.robotX, state.robotY, state.robotZ);
    state.robotGroup.rotation.set(state.robotFallPitch, 0, state.robotFallRoll);
    if (state.lowerModuleGroup) {
      state.lowerModuleGroup.rotation.order = 'YXZ';
      state.lowerModuleGroup.rotation.set(state.chassisPitch, state.lowerHeading, state.chassisRoll);
    }
    if (state.upperModuleGroup) {
      state.upperModuleGroup.position.y = state.suspOffset;
      state.upperModuleGroup.rotation.order = 'YXZ';
      state.upperModuleGroup.rotation.set(state.chassisPitch, state.upperHeading, state.chassisRoll);
    }
    state.robotHeading = state.upperHeading;

    updateTurntableVisuals();
    updateChimneyAndWheels(dt, elapsed);
    updateElevatorColorSensors(elapsed);
    updateSensorDashboard(false);
    renderLiveSensorCanvases(elapsed);
    renderChimneyCutaway(elapsed);

    // Record 20 Hz simulation snapshot for rewind / timeline scrubbing
    state.timeCtrl.simTime += dt * state.speedMultiplier;
    state.timeCtrl.recordAccum += dt * state.speedMultiplier;
    if (state.timeCtrl.history.length === 0 || state.timeCtrl.recordAccum >= state.timeCtrl.sampleInterval) {
      state.timeCtrl.recordAccum = 0;
      recordTimeSnapshotNow();
    }
    updateTimeControlDom(false);

    updateCamera(dt);
    updateTelemetry(false);

    state.renderer.render(state.scene, state.camera);
  }

  function bindControls() {
    var vp = state.viewport;

    vp.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
    });

    vp.addEventListener('mousedown', function (ev) {
      state.pointer.active = true;
      state.pointer.downX = ev.clientX;
      state.pointer.downY = ev.clientY;
      state.pointer.lastX = ev.clientX;
      state.pointer.lastY = ev.clientY;
      state.pointer.movedDist = 0;
      state.pointer.mode = (ev.button === 2 || ev.shiftKey) ? 'pan' : 'orbit';
      vp.classList.add('grabbing');
    });

    window.addEventListener('mousemove', function (ev) {
      if (!state.pointer.active) {
        var hover = findHoveredCube(ev.clientX, ev.clientY);
        state.hoveredCube = hover;
        updateHoverTip(hover);
        return;
      }

      var dx = ev.clientX - state.pointer.lastX;
      var dy = ev.clientY - state.pointer.lastY;
      state.pointer.lastX = ev.clientX;
      state.pointer.lastY = ev.clientY;
      state.pointer.movedDist += Math.hypot(dx, dy);

      if (state.pointer.mode === 'orbit') {
        state.thetaGoal -= dx * 0.0085;
        state.phiGoal = clamp(state.phiGoal - dy * 0.007, 0.22, 1.44);
      } else {
        state.followEnabled = false;
        state.camMode = 'rts';
        var panScale = state.radius * 0.0018;
        var cosT = Math.cos(state.theta);
        var sinT = Math.sin(state.theta);
        state.camTargetGoal.x = clamp(state.camTargetGoal.x - (dx * cosT - dy * sinT) * panScale, -PLATFORM_HALF_W, ARM_OFFSET_X + PLATFORM_HALF_W);
        state.camTargetGoal.z = clamp(state.camTargetGoal.z + (dx * sinT + dy * cosT) * panScale, -PLATFORM_HALF_D, PLATFORM_HALF_D);
        updateCameraButtons();
      }
    });

    window.addEventListener('mouseup', function (ev) {
      if (state.pointer.active && ev.button === 0 && state.pointer.movedDist < 6) {
        var clicked = findHoveredCube(ev.clientX, ev.clientY);
        if (clicked && clicked.cardId && typeof state.onCubeClicked === 'function') {
          if (clicked.platform === 'arm' && state.activeRobot !== 'arm') setRobotMode('arm', state.controlMode);
          else if (clicked.platform === 'elevator' && state.activeRobot !== 'elevator') setRobotMode('elevator', state.controlMode);
          state.onCubeClicked(clicked.cardId);
        }
      }
      state.pointer.active = false;
      vp.classList.remove('grabbing');
    });

    vp.addEventListener('mouseleave', function () {
      state.hoveredCube = null;
      updateHoverTip(null);
    });

    vp.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var delta = ev.deltaY > 0 ? 1.12 : 0.89;
      state.radiusGoal = clamp(state.radiusGoal * delta, 2.6, 115);
    }, { passive: false });

    vp.addEventListener('touchstart', function (ev) {
      if (ev.touches.length === 1) {
        state.pointer.active = true;
        state.pointer.mode = 'orbit';
        state.pointer.downX = ev.touches[0].clientX;
        state.pointer.downY = ev.touches[0].clientY;
        state.pointer.lastX = ev.touches[0].clientX;
        state.pointer.lastY = ev.touches[0].clientY;
        state.pointer.movedDist = 0;
      } else if (ev.touches.length === 2) {
        state.pointer.active = true;
        state.pointer.mode = 'pinch';
        state.pointer.pinchDist = Math.hypot(
          ev.touches[0].clientX - ev.touches[1].clientX,
          ev.touches[0].clientY - ev.touches[1].clientY
        );
      }
    }, { passive: true });

    vp.addEventListener('touchmove', function (ev) {
      if (!state.pointer.active) return;
      if (ev.touches.length === 1 && state.pointer.mode === 'orbit') {
        var dx = ev.touches[0].clientX - state.pointer.lastX;
        var dy = ev.touches[0].clientY - state.pointer.lastY;
        state.pointer.lastX = ev.touches[0].clientX;
        state.pointer.lastY = ev.touches[0].clientY;
        state.pointer.movedDist += Math.hypot(dx, dy);
        state.thetaGoal -= dx * 0.0085;
        state.phiGoal = clamp(state.phiGoal - dy * 0.007, 0.22, 1.44);
      } else if (ev.touches.length === 2 && state.pointer.mode === 'pinch') {
        var dist = Math.hypot(
          ev.touches[0].clientX - ev.touches[1].clientX,
          ev.touches[0].clientY - ev.touches[1].clientY
        );
        if (state.pointer.pinchDist > 0) {
          state.radiusGoal = clamp(state.radiusGoal * (state.pointer.pinchDist / dist), 2.6, 46);
        }
        state.pointer.pinchDist = dist;
      }
    }, { passive: true });

    vp.addEventListener('touchend', function () {
      state.pointer.active = false;
    });

    vp.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      vp.classList.add('drag-over');
    });
    vp.addEventListener('dragleave', function () {
      vp.classList.remove('drag-over');
    });
    vp.addEventListener('drop', function (ev) {
      ev.preventDefault();
      vp.classList.remove('drag-over');
      var cardId = ev.dataTransfer.getData('text/plain');
      if (cardId && typeof state.onCardDropped === 'function') {
        state.onCardDropped(cardId);
      }
    });

    var btnCamBoth = el('btn-cam-both');
    if (btnCamBoth) btnCamBoth.addEventListener('click', function () { setCameraPreset('both'); });
    el('btn-cam-rts').addEventListener('click', function () { setCameraPreset('rts'); });
    el('btn-cam-overview').addEventListener('click', function () { setCameraPreset('overview'); });
    el('btn-cam-robot').addEventListener('click', function () { setCameraPreset('robot'); });
    el('btn-cam-oled').addEventListener('click', function () { setCameraPreset('oled'); });
    el('btn-cam-follow').addEventListener('click', function () {
      state.followEnabled = !state.followEnabled;
      if (state.followEnabled) {
        state.radiusGoal = clamp(state.radiusGoal, 5.5, 11.5);
        state.phiGoal = 1.02;
      }
      updateCameraButtons();
    });
    el('btn-zoom-in').addEventListener('click', function () {
      state.radiusGoal = clamp(state.radiusGoal * 0.82, 2.6, 115);
    });
    el('btn-zoom-out').addEventListener('click', function () {
      state.radiusGoal = clamp(state.radiusGoal * 1.22, 2.6, 115);
    });
    el('btn-cam-reset').addEventListener('click', function () {
      setCameraPreset('rts');
    });

    function cycleSpeed() {
      var speeds = [1, 2, 3, 4];
      var nextIdx = (speeds.indexOf(state.speedMultiplier) + 1) % speeds.length;
      state.speedMultiplier = speeds[nextIdx];
      var label = 'Hız: ' + state.speedMultiplier + 'x';
      var btnMainSpeed = el('btn-robot-speed');
      var btnFsSpeed = el('btn-fs-speed');
      if (btnMainSpeed) btnMainSpeed.textContent = label;
      if (btnFsSpeed) btnFsSpeed.textContent = label;
    }

    el('btn-robot-speed').addEventListener('click', cycleSpeed);
    var btnFsSpeedEl = el('btn-fs-speed');
    if (btnFsSpeedEl) btnFsSpeedEl.addEventListener('click', cycleSpeed);

    // Fullscreen Competition Arena controls
    var btnArenaFs = el('btn-arena-fullscreen');
    var btnHudFs = el('btn-hud-fullscreen');
    var btnFsNew = el('btn-fs-new-scenario');
    var btnFsRace = el('btn-fs-race-both');
    if (btnArenaFs) btnArenaFs.addEventListener('click', toggleArenaFullscreen);
    if (btnHudFs) btnHudFs.addEventListener('click', toggleArenaFullscreen);
    if (btnFsNew) {
      btnFsNew.addEventListener('click', function () {
        var spawnBtn = el('btn-spawn-cubes-3d');
        if (spawnBtn) spawnBtn.click();
      });
    }
    if (btnFsRace) {
      btnFsRace.addEventListener('click', function () {
        var raceBtn = el('btn-race-both');
        if (raceBtn) raceBtn.click();
      });
    }
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && state.arenaFullscreen) {
        exitArenaFullscreen();
      } else {
        resize();
        window.requestAnimationFrame(resize);
      }
    });

    // Time Control Bar bindings (Pause / Rewind / Step / Scrub Slider)
    var btnTimePause = el('btn-time-pause');
    var btnTimeRewind = el('btn-time-rewind');
    var btnTimeBack = el('btn-time-step-back');
    var btnTimeFwd = el('btn-time-step-fwd');
    var timeSlider = el('time-scrub-slider');
    if (btnTimePause) btnTimePause.addEventListener('click', toggleTimePause);
    if (btnTimeRewind) btnTimeRewind.addEventListener('click', function () { setTimeRewinding(!state.timeCtrl.rewinding); });
    if (btnTimeBack) btnTimeBack.addEventListener('click', function () { stepTimeBySeconds(-3); });
    if (btnTimeFwd) btnTimeFwd.addEventListener('click', function () { stepTimeBySeconds(3); });
    if (timeSlider) {
      timeSlider.addEventListener('input', function () {
        scrubToFrame(timeSlider.value);
      });
    }

    var btnDispatch = el('btn-dispatch-chimney');
    if (btnDispatch) {
      btnDispatch.addEventListener('click', function () {
        dispatchChimney();
      });
    }

    var btnArenaTwin = el('btn-arena-twin');
    var btnArenaVersus = el('btn-arena-versus');
    if (btnArenaTwin) btnArenaTwin.addEventListener('click', function () { setArenaMode('twin'); });
    if (btnArenaVersus) btnArenaVersus.addEventListener('click', function () { setArenaMode('versus'); });

    // Dual-robot Autonomous / Manual mode switcher (4 tabs!)
    var btnModeAuto = el('btn-mode-auto');
    var btnModeManual = el('btn-mode-manual');
    var btnArmAuto = el('btn-arm-auto');
    var btnArmManual = el('btn-arm-manual');
    if (btnModeAuto) {
      btnModeAuto.addEventListener('click', function () { setRobotMode('elevator', 'auto'); });
    }
    if (btnModeManual) {
      btnModeManual.addEventListener('click', function () { setRobotMode('elevator', 'manual'); });
    }
    if (btnArmAuto) {
      btnArmAuto.addEventListener('click', function () { setRobotMode('arm', 'auto'); });
    }
    if (btnArmManual) {
      btnArmManual.addEventListener('click', function () { setRobotMode('arm', 'manual'); });
    }

    // On-screen RC Controller hold buttons
    function bindRcHold(id, key) {
      var btn = el(id);
      if (!btn) return;
      function down(ev) {
        ev.preventDefault();
        state.rcPad[key] = true;
      }
      function up() {
        state.rcPad[key] = false;
      }
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
    }
    bindRcHold('rc-btn-up', 'up');
    bindRcHold('rc-btn-down', 'down');
    bindRcHold('rc-btn-left', 'left');
    bindRcHold('rc-btn-right', 'right');
    bindRcHold('rc-btn-brake', 'brake');

    var btnPickup = el('rc-btn-pickup');
    if (btnPickup) btnPickup.addEventListener('click', function () {
      if (state.activeRobot === 'arm') armTriggerPickup();
      else manualTriggerPickup();
    });
    var btnDrop = el('rc-btn-drop');
    if (btnDrop) btnDrop.addEventListener('click', function () {
      if (state.activeRobot === 'arm') armTriggerDrop();
      else manualTriggerDrop();
    });
    var btnBoom = el('rc-btn-boom');
    if (btnBoom) btnBoom.addEventListener('click', function () {
      if (state.activeRobot === 'arm') armToggleExtend();
      else manualToggleBoom();
    });
    var btnRespawn = el('rc-btn-respawn');
    if (btnRespawn) btnRespawn.addEventListener('click', function () {
      if (state.activeRobot === 'arm') respawnArmAtStart('KOLLU · BASLANGICA DONDU');
      else respawnRobotAtStart('BASLANGICA DONDU');
    });

    window.addEventListener('keydown', function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable)) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'].indexOf(ev.code) !== -1) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(ev.code) !== -1) {
          ev.preventDefault();
        }
        state.keys[ev.code] = true;
      }
      if (!ev.repeat) {
        if (ev.code === 'Escape' && state.arenaFullscreen) {
          ev.preventDefault();
          exitArenaFullscreen();
          return;
        } else if (ev.code === 'KeyP') {
          toggleTimePause();
          return;
        } else if (ev.code === 'KeyZ') {
          stepTimeBySeconds(-3);
          return;
        } else if (ev.code === 'KeyX') {
          setTimeRewinding(!state.timeCtrl.rewinding);
          return;
        }
      }
      if (state.controlMode === 'manual' && !ev.repeat) {
        if (ev.code === 'Enter') {
          ev.preventDefault();
          if (state.activeRobot === 'arm') armTriggerPickup();
          else manualTriggerPickup();
        } else if (ev.code === 'KeyB') {
          if (state.activeRobot === 'arm') armTriggerDrop();
          else manualTriggerDrop();
        } else if (ev.code === 'KeyG') {
          if (state.activeRobot === 'arm') armToggleExtend();
          else manualToggleBoom();
        } else if (ev.code === 'KeyR') {
          if (state.activeRobot === 'arm') respawnArmAtStart('KOLLU · BASLANGICA DONDU');
          else respawnRobotAtStart('BASLANGICA DONDU');
        }
      }
    });

    window.addEventListener('keyup', function (ev) {
      state.keys[ev.code] = false;
    });

    window.addEventListener('resize', resize);
  }

  function syncFullscreenUi() {
    var on = Boolean(state.arenaFullscreen);
    var btnFs = el('btn-arena-fullscreen');
    var btnHud = el('btn-hud-fullscreen');
    if (btnFs) {
      btnFs.classList.toggle('is-fullscreen', on);
      btnFs.textContent = on ? '✕ Tam Ekrandan Çık' : '⛶ Tam Ekran';
    }
    if (btnHud) {
      btnHud.textContent = on ? '✕' : '⛶';
      btnHud.title = on ? 'Tam Ekrandan Çık (Esc)' : 'Tam Ekran (Esc ile çık)';
    }
    var btnFsSpeed = el('btn-fs-speed');
    if (btnFsSpeed) btnFsSpeed.textContent = 'Hız: ' + state.speedMultiplier + 'x';
  }

  function scheduleFullscreenResize() {
    resize();
    window.requestAnimationFrame(resize);
    window.setTimeout(resize, 120);
  }

  function enterArenaFullscreen() {
    var panel = el('arena-panel');
    if (!panel) return;
    panel.classList.add('arena-fullscreen');
    document.body.classList.add('arena-fs-lock');
    state.arenaFullscreen = true;
    syncFullscreenUi();
    scheduleFullscreenResize();
    try {
      if (panel.requestFullscreen && !document.fullscreenElement) {
        var pr = panel.requestFullscreen();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function () {});
        }
      }
    } catch (e) {}
  }

  function exitArenaFullscreen() {
    var panel = el('arena-panel');
    if (panel) panel.classList.remove('arena-fullscreen');
    document.body.classList.remove('arena-fs-lock');
    state.arenaFullscreen = false;
    syncFullscreenUi();
    scheduleFullscreenResize();
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var pr = document.exitFullscreen();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function () {});
        }
      }
    } catch (e) {}
  }

  function toggleArenaFullscreen() {
    if (state.arenaFullscreen) exitArenaFullscreen();
    else enterArenaFullscreen();
  }

  function resize() {
    if (!state.ready || !state.viewport) return;
    var w = Math.max(200, state.viewport.clientWidth);
    var h = Math.max(200, state.viewport.clientHeight);
    state.camera.aspect = w / h;
    state.camera.updateProjectionMatrix();
    state.renderer.setSize(w, h);
  }

  function init(options) {
    if (typeof THREE === 'undefined') return false;
    var vp = el('robot-3d-viewport');
    if (!vp) return false;

    options = options || {};
    state.viewport = vp;
    state.onCardDropped = options.onCardDropped || null;
    state.onCubeClicked = options.onCubeClicked || null;
    state.onBatchDelivered = options.onBatchDelivered || null;
    state.chimneyCanvas = el('chimney-canvas');
    state.chimneyCtx = state.chimneyCanvas ? state.chimneyCanvas.getContext('2d') : null;
    state.imuCanvas = el('imu-live-canvas');
    state.imuCtx = state.imuCanvas ? state.imuCanvas.getContext('2d') : null;
    state.wheelTorqueCanvas = el('wheel-torque-canvas');
    state.wheelTorqueCtx = state.wheelTorqueCanvas ? state.wheelTorqueCanvas.getContext('2d') : null;
    state.colorSensorCanvas = el('color-sensor-canvas');
    state.colorSensorCtx = state.colorSensorCanvas ? state.colorSensorCanvas.getContext('2d') : null;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    } catch (e) {
      vp.innerHTML = '<div class="arena-fallback">WebGL kullanılamıyor. Tarayıcı 3D hızlandırmasını açarak tekrar deneyin.</div>';
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(Math.max(200, vp.clientWidth), Math.max(200, vp.clientHeight));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    vp.insertBefore(renderer.domElement, vp.firstChild);

    state.renderer = renderer;
    state.maxAnisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
    state.raycaster = new THREE.Raycaster();
    state.mouseNdc = new THREE.Vector2();

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09111f);
    scene.fog = new THREE.Fog(0x09111f, 125, 290);
    state.scene = scene;

    var camera = new THREE.PerspectiveCamera(44, Math.max(200, vp.clientWidth) / Math.max(200, vp.clientHeight), 0.1, 420);
    state.camera = camera;
    state.camTarget = new THREE.Vector3(ARM_OFFSET_X / 2, 0.8, 0.0);
    state.camTargetGoal = new THREE.Vector3(ARM_OFFSET_X / 2, 0.8, 0.0);

    var hemi = new THREE.HemisphereLight(0xcbe8ff, 0x162238, 0.95);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(22, 46, 32);
    keyLight.target.position.set(22, 0, 0);
    scene.add(keyLight.target);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.camera.left = -56;
    keyLight.shadow.camera.right = 56;
    keyLight.shadow.camera.top = 42;
    keyLight.shadow.camera.bottom = -42;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    var rimLight = new THREE.DirectionalLight(0x38bdf8, 0.52);
    rimLight.position.set(-18, 11, -16);
    scene.add(rimLight);

    buildPlatformAndStations(scene);
    buildRobot(scene);
    buildArmRobot(scene);

    state.clock = new THREE.Clock();
    state.ready = true;

    bindControls();
    setCameraPreset('both');
    updateDeliveredHud();
    updateRaceDom(true);
    updateSensorDashboard(true);
    updateTelemetry(true);
    resetTimeHistory();
    state.renderPaused = false;
    if (!state.visibilityBound) {
      state.visibilityBound = true;
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) pauseRenderLoop();
        else resumeRenderLoop();
      });
      window.addEventListener('blur', pauseRenderLoop);
      window.addEventListener('focus', resumeRenderLoop);
      window.addEventListener('pointerdown', resumeRenderLoop);
    }
    animate();

    return true;
  }

  root.RobotArena = {
    init: init,
    isReady: function () { return state.ready; },
    isScenarioComplete: allScenarioCitiesDone,
    syncDeckCities: syncDeckCities,
    enqueueScan: enqueueScan,
    clearQueue: clearQueue,
    dispatchChimney: dispatchChimney,
    getChimneyCount: function () { return state.chimneyStack.length; },
    isBatchDelivering: function () { return state.deliveringBatch; },
    setCameraPreset: setCameraPreset,
    setArenaMode: setArenaMode,
    getArenaMode: function () { return state.arenaMode; },
    setRobotMode: setRobotMode,
    setControlMode: setControlMode,
    getActiveRobot: function () { return state.activeRobot; },
    isArmBusy: function () { return state.arm.phase !== 'IDLE'; },
    startSimultaneousRace: startSimultaneousRace,
    stopSimultaneousRace: stopSimultaneousRace,
    isRaceActive: function () { return Boolean(state.race.active); },
    getControlMode: function () { return state.controlMode; },
    setTimePaused: setTimePaused,
    toggleTimePause: toggleTimePause,
    setTimeRewinding: setTimeRewinding,
    stepTimeBySeconds: stepTimeBySeconds,
    enterArenaFullscreen: enterArenaFullscreen,
    exitArenaFullscreen: exitArenaFullscreen,
    toggleArenaFullscreen: toggleArenaFullscreen,
    isArenaFullscreen: function () { return Boolean(state.arenaFullscreen); },
    getTimeControlState: function () {
      var tc = state.timeCtrl;
      return {
        paused: tc.paused,
        rewinding: tc.rewinding,
        cursor: tc.cursor,
        totalFrames: tc.history.length,
        simTime: tc.simTime
      };
    }
  };
})(window);
