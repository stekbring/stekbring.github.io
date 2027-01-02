import {
  protoOf180f3jzyo7rfj as protoOf,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  equals2au1ep9vhcato as equals,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
  initMetadataForCompanion1wyw17z38v6ac as initMetadataForCompanion,
  initMetadataForObject1cxne3s9w65el as initMetadataForObject,
  Unit_instance14hm69wy3kr8u as Unit_instance,
  Enum3alwj03lh1n41 as Enum,
  VOID7hggqo3abtya as VOID,
  numberToInt1ygmcfwhs2fkq as numberToInt,
  emptyList1g2z5xcrvp2zy as emptyList,
  ArrayList_init_$Create$2rimpp4x9tjd3 as ArrayList_init_$Create$,
  sum2ku6kbgxq0lee as sum,
  NoSuchElementException_init_$Create$3t0s5oqnkdmdn as NoSuchElementException_init_$Create$,
  toString1pkumu07cwy4m as toString,
  toString30pk9tzaqopn as toString_0,
  Exceptiondt2hlxn7j7vw as Exception,
  Exception_init_$Init$3c1h61we8oiuv as Exception_init_$Init$,
  captureStack1fzi4aczwc4hg as captureStack,
  collectionSizeOrDefault36dulx8yinfqm as collectionSizeOrDefault,
  ArrayList_init_$Create$3m1kyiqequwm5 as ArrayList_init_$Create$_0,
  get_indices3txodfl5wuu5j as get_indices,
  Collection1k04j3hzsbod0 as Collection,
  isInterface3d6p8outrmvmk as isInterface,
  isFinite2t9l5a275mxm6 as isFinite,
  compareTo3ankvs086tmwq as compareTo,
  until1jbpn0z3f8lbg as until,
  Triple1vhi3d0dgpnjb as Triple,
  listOf1jh22dvmctj1r as listOf,
  lastOrNull1aq5oz189qoe1 as lastOrNull,
  first58ocm7j58k3q as first,
  addAll1k27qatfgp3k5 as addAll,
  min1hp1v7yf4yjv0 as min,
  max3idzx6y8yn3fk as max,
  to2cs3ny02qtbcb as to,
  reversed22y3au42jl32b as reversed,
  checkIndexOverflow3frtmheghr0th as checkIndexOverflow,
  noWhenBranchMatchedException2a6r7ubxgky5j as noWhenBranchMatchedException,
  coerceIn10f36k81le1mm as coerceIn,
  Paire9pteg33gng7 as Pair,
  coerceIn1xblvmyr0tby6 as coerceIn_0,
  plus20p0vtfmu0596 as plus,
  copyToArray2j022khrow2yi as copyToArray,
  ensureNotNull1e947j3ixpazm as ensureNotNull,
  toIntArray27j90pvfixv10 as toIntArray,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var hypot = Math.hypot;
var imul = Math.imul;
//endregion
//region block: pre-declaration
initMetadataForClass(LatLon, 'LatLon');
initMetadataForClass(Vec, 'Vec');
initMetadataForCompanion(Companion);
initMetadataForClass(LocalFrame, 'LocalFrame');
initMetadataForObject(Mini3Camera, 'Mini3Camera');
initMetadataForClass(Mode, 'Mode', VOID, Enum);
initMetadataForClass(Finish, 'Finish', VOID, Enum);
initMetadataForClass(Settings, 'Settings', Settings);
initMetadataForClass(Waypoint, 'Waypoint');
initMetadataForClass(PhotoLine, 'PhotoLine');
initMetadataForClass(Plan, 'Plan');
initMetadataForClass(PlanError, 'PlanError', VOID, Exception);
initMetadataForObject(Planner, 'Planner');
initMetadataForClass(Follow, 'Follow', VOID, Enum);
initMetadataForClass(Terrain, 'Terrain');
initMetadataForClass(ProfilePoint, 'ProfilePoint');
initMetadataForCompanion(Companion_0);
initMetadataForClass(HeightPlan, 'HeightPlan');
//endregion
function radians(deg) {
  return deg / 180.0 * 3.141592653589793;
}
function degrees(rad) {
  return rad * 180.0 / 3.141592653589793;
}
function LatLon(lat, lon) {
  this.a3_1 = lat;
  this.b3_1 = lon;
}
protoOf(LatLon).toString = function () {
  return 'LatLon(lat=' + this.a3_1 + ', lon=' + this.b3_1 + ')';
};
protoOf(LatLon).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LatLon))
    return false;
  var tmp0_other_with_cast = other instanceof LatLon ? other : THROW_CCE();
  if (!equals(this.a3_1, tmp0_other_with_cast.a3_1))
    return false;
  if (!equals(this.b3_1, tmp0_other_with_cast.b3_1))
    return false;
  return true;
};
function Vec(x, y) {
  this.c3_1 = x;
  this.d3_1 = y;
}
protoOf(Vec).e3 = function (o) {
  return new Vec(this.c3_1 + o.c3_1, this.d3_1 + o.d3_1);
};
protoOf(Vec).f3 = function (o) {
  return new Vec(this.c3_1 - o.c3_1, this.d3_1 - o.d3_1);
};
protoOf(Vec).g3 = function (k) {
  return new Vec(this.c3_1 * k, this.d3_1 * k);
};
protoOf(Vec).h3 = function (o) {
  return this.c3_1 * o.c3_1 + this.d3_1 * o.d3_1;
};
protoOf(Vec).i3 = function () {
  var tmp0 = this.c3_1;
  // Inline function 'kotlin.math.hypot' call
  var y = this.d3_1;
  return hypot(tmp0, y);
};
protoOf(Vec).toString = function () {
  return 'Vec(x=' + this.c3_1 + ', y=' + this.d3_1 + ')';
};
protoOf(Vec).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Vec))
    return false;
  var tmp0_other_with_cast = other instanceof Vec ? other : THROW_CCE();
  if (!equals(this.c3_1, tmp0_other_with_cast.c3_1))
    return false;
  if (!equals(this.d3_1, tmp0_other_with_cast.d3_1))
    return false;
  return true;
};
function Companion() {
  this.j3_1 = 111132.0;
}
protoOf(Companion).k3 = function (lat) {
  // Inline function 'kotlin.math.cos' call
  var x = radians(lat);
  return 111320.0 * Math.cos(x);
};
var Companion_instance;
function Companion_getInstance() {
  return Companion_instance;
}
function LocalFrame(origin) {
  this.l3_1 = origin;
  this.m3_1 = 111132.0;
  this.n3_1 = Companion_instance.k3(this.l3_1.a3_1);
}
protoOf(LocalFrame).o3 = function (p) {
  return new Vec((p.b3_1 - this.l3_1.b3_1) * this.n3_1, (p.a3_1 - this.l3_1.a3_1) * this.m3_1);
};
protoOf(LocalFrame).p3 = function (v) {
  return new LatLon(this.l3_1.a3_1 + v.d3_1 / this.m3_1, this.l3_1.b3_1 + v.c3_1 / this.n3_1);
};
function distance(a, b) {
  return (new LocalFrame(a)).o3(b).i3();
}
function headingVec(deg) {
  // Inline function 'kotlin.math.sin' call
  var x = radians(deg);
  var tmp = Math.sin(x);
  // Inline function 'kotlin.math.cos' call
  var x_0 = radians(deg);
  var tmp$ret$1 = Math.cos(x_0);
  return new Vec(tmp, tmp$ret$1);
}
function wrap180(deg) {
  var d = deg % 360.0;
  if (d > 180)
    d = d - 360.0;
  if (d <= -180)
    d = d + 360.0;
  return d;
}
function Mini3Camera() {
  Mini3Camera_instance = this;
  this.q3_1 = 4000;
  var tmp = this;
  // Inline function 'kotlin.math.tan' call
  var x = radians(82.1 / 2);
  tmp.r3_1 = Math.tan(x);
}
protoOf(Mini3Camera).s3 = function (altitude) {
  return 2 * altitude * this.r3_1 * 0.8;
};
protoOf(Mini3Camera).t3 = function (altitude) {
  return 2 * altitude * this.r3_1 * 0.6;
};
protoOf(Mini3Camera).u3 = function (altitude) {
  return this.s3(altitude) / 4000 * 100;
};
var Mini3Camera_instance;
function Mini3Camera_getInstance() {
  if (Mini3Camera_instance == null)
    new Mini3Camera();
  return Mini3Camera_instance;
}
var Mode_ORTHO_instance;
var Mode_MODEL3D_instance;
var Mode_ROUTE_instance;
var Mode_entriesInitialized;
function Mode_initEntries() {
  if (Mode_entriesInitialized)
    return Unit_instance;
  Mode_entriesInitialized = true;
  Mode_ORTHO_instance = new Mode('ORTHO', 0);
  Mode_MODEL3D_instance = new Mode('MODEL3D', 1);
  Mode_ROUTE_instance = new Mode('ROUTE', 2);
}
function Mode(name, ordinal) {
  Enum.call(this, name, ordinal);
}
var Finish_RETURN_HOME_instance;
var Finish_HOVER_instance;
var Finish_entriesInitialized;
function Finish_initEntries() {
  if (Finish_entriesInitialized)
    return Unit_instance;
  Finish_entriesInitialized = true;
  Finish_RETURN_HOME_instance = new Finish('RETURN_HOME', 0);
  Finish_HOVER_instance = new Finish('HOVER', 1);
}
function Finish(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function Settings(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow) {
  mode = mode === VOID ? Mode_ORTHO_getInstance() : mode;
  altitude = altitude === VOID ? 50.0 : altitude;
  frontOverlap = frontOverlap === VOID ? 0.8 : frontOverlap;
  sideOverlap = sideOverlap === VOID ? 0.75 : sideOverlap;
  angle = angle === VOID ? null : angle;
  maxSpeed = maxSpeed === VOID ? 5.0 : maxSpeed;
  photoInterval = photoInterval === VOID ? 2.5 : photoInterval;
  finish = finish === VOID ? Finish_RETURN_HOME_getInstance() : finish;
  returnBattery = returnBattery === VOID ? 30 : returnBattery;
  maxDistance = maxDistance === VOID ? 500.0 : maxDistance;
  follow = follow === VOID ? Follow_TAKEOFF_getInstance() : follow;
  this.v3_1 = mode;
  this.w3_1 = altitude;
  this.x3_1 = frontOverlap;
  this.y3_1 = sideOverlap;
  this.z3_1 = angle;
  this.a4_1 = maxSpeed;
  this.b4_1 = photoInterval;
  this.c4_1 = finish;
  this.d4_1 = returnBattery;
  this.e4_1 = maxDistance;
  this.f4_1 = follow;
}
protoOf(Settings).g4 = function (mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow) {
  return new Settings(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow);
};
protoOf(Settings).h4 = function (mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow, $super) {
  mode = mode === VOID ? this.v3_1 : mode;
  altitude = altitude === VOID ? this.w3_1 : altitude;
  frontOverlap = frontOverlap === VOID ? this.x3_1 : frontOverlap;
  sideOverlap = sideOverlap === VOID ? this.y3_1 : sideOverlap;
  angle = angle === VOID ? this.z3_1 : angle;
  maxSpeed = maxSpeed === VOID ? this.a4_1 : maxSpeed;
  photoInterval = photoInterval === VOID ? this.b4_1 : photoInterval;
  finish = finish === VOID ? this.c4_1 : finish;
  returnBattery = returnBattery === VOID ? this.d4_1 : returnBattery;
  maxDistance = maxDistance === VOID ? this.e4_1 : maxDistance;
  follow = follow === VOID ? this.f4_1 : follow;
  return $super === VOID ? this.g4(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow) : $super.g4.call(this, mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, follow);
};
protoOf(Settings).toString = function () {
  return 'Settings(mode=' + this.v3_1.toString() + ', altitude=' + this.w3_1 + ', frontOverlap=' + this.x3_1 + ', sideOverlap=' + this.y3_1 + ', angle=' + this.z3_1 + ', maxSpeed=' + this.a4_1 + ', photoInterval=' + this.b4_1 + ', finish=' + this.c4_1.toString() + ', returnBattery=' + this.d4_1 + ', maxDistance=' + this.e4_1 + ', follow=' + this.f4_1.toString() + ')';
};
protoOf(Settings).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Settings))
    return false;
  var tmp0_other_with_cast = other instanceof Settings ? other : THROW_CCE();
  if (!this.v3_1.equals(tmp0_other_with_cast.v3_1))
    return false;
  if (!equals(this.w3_1, tmp0_other_with_cast.w3_1))
    return false;
  if (!equals(this.x3_1, tmp0_other_with_cast.x3_1))
    return false;
  if (!equals(this.y3_1, tmp0_other_with_cast.y3_1))
    return false;
  if (!equals(this.z3_1, tmp0_other_with_cast.z3_1))
    return false;
  if (!equals(this.a4_1, tmp0_other_with_cast.a4_1))
    return false;
  if (!equals(this.b4_1, tmp0_other_with_cast.b4_1))
    return false;
  if (!this.c4_1.equals(tmp0_other_with_cast.c4_1))
    return false;
  if (!(this.d4_1 === tmp0_other_with_cast.d4_1))
    return false;
  if (!equals(this.e4_1, tmp0_other_with_cast.e4_1))
    return false;
  if (!this.f4_1.equals(tmp0_other_with_cast.f4_1))
    return false;
  return true;
};
function Waypoint(at, altitude, heading, pitch, photo, hover) {
  heading = heading === VOID ? null : heading;
  pitch = pitch === VOID ? -45.0 : pitch;
  photo = photo === VOID ? true : photo;
  hover = hover === VOID ? 0.0 : hover;
  this.i4_1 = at;
  this.j4_1 = altitude;
  this.k4_1 = heading;
  this.l4_1 = pitch;
  this.m4_1 = photo;
  this.n4_1 = hover;
}
protoOf(Waypoint).toString = function () {
  return 'Waypoint(at=' + this.i4_1.toString() + ', altitude=' + this.j4_1 + ', heading=' + this.k4_1 + ', pitch=' + this.l4_1 + ', photo=' + this.m4_1 + ', hover=' + this.n4_1 + ')';
};
protoOf(Waypoint).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Waypoint))
    return false;
  var tmp0_other_with_cast = other instanceof Waypoint ? other : THROW_CCE();
  if (!this.i4_1.equals(tmp0_other_with_cast.i4_1))
    return false;
  if (!equals(this.j4_1, tmp0_other_with_cast.j4_1))
    return false;
  if (!equals(this.k4_1, tmp0_other_with_cast.k4_1))
    return false;
  if (!equals(this.l4_1, tmp0_other_with_cast.l4_1))
    return false;
  if (!(this.m4_1 === tmp0_other_with_cast.m4_1))
    return false;
  if (!equals(this.n4_1, tmp0_other_with_cast.n4_1))
    return false;
  return true;
};
function PhotoLine(start, end, yaw, gimbalPitch, photoSpacing, speed, pass, altitude, photo, hover, isPoint) {
  photo = photo === VOID ? true : photo;
  hover = hover === VOID ? 0.0 : hover;
  isPoint = isPoint === VOID ? false : isPoint;
  this.o4_1 = start;
  this.p4_1 = end;
  this.q4_1 = yaw;
  this.r4_1 = gimbalPitch;
  this.s4_1 = photoSpacing;
  this.t4_1 = speed;
  this.u4_1 = pass;
  this.v4_1 = altitude;
  this.w4_1 = photo;
  this.x4_1 = hover;
  this.y4_1 = isPoint;
}
protoOf(PhotoLine).i3 = function () {
  return distance(this.o4_1, this.p4_1);
};
protoOf(PhotoLine).z4 = function () {
  var tmp;
  if (!this.w4_1) {
    tmp = 0;
  } else if (this.y4_1) {
    tmp = 1;
  } else {
    // Inline function 'kotlin.math.floor' call
    var x = this.i3() / this.s4_1 + 1.0E-6;
    var tmp$ret$0 = Math.floor(x);
    tmp = numberToInt(tmp$ret$0) + 1 | 0;
  }
  return tmp;
};
protoOf(PhotoLine).toString = function () {
  return 'PhotoLine(start=' + this.o4_1.toString() + ', end=' + this.p4_1.toString() + ', yaw=' + this.q4_1 + ', gimbalPitch=' + this.r4_1 + ', photoSpacing=' + this.s4_1 + ', speed=' + this.t4_1 + ', pass=' + this.u4_1 + ', altitude=' + this.v4_1 + ', photo=' + this.w4_1 + ', hover=' + this.x4_1 + ', isPoint=' + this.y4_1 + ')';
};
protoOf(PhotoLine).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof PhotoLine))
    return false;
  var tmp0_other_with_cast = other instanceof PhotoLine ? other : THROW_CCE();
  if (!this.o4_1.equals(tmp0_other_with_cast.o4_1))
    return false;
  if (!this.p4_1.equals(tmp0_other_with_cast.p4_1))
    return false;
  if (!equals(this.q4_1, tmp0_other_with_cast.q4_1))
    return false;
  if (!equals(this.r4_1, tmp0_other_with_cast.r4_1))
    return false;
  if (!equals(this.s4_1, tmp0_other_with_cast.s4_1))
    return false;
  if (!equals(this.t4_1, tmp0_other_with_cast.t4_1))
    return false;
  if (!(this.u4_1 === tmp0_other_with_cast.u4_1))
    return false;
  if (!equals(this.v4_1, tmp0_other_with_cast.v4_1))
    return false;
  if (!(this.w4_1 === tmp0_other_with_cast.w4_1))
    return false;
  if (!equals(this.x4_1, tmp0_other_with_cast.x4_1))
    return false;
  if (!(this.y4_1 === tmp0_other_with_cast.y4_1))
    return false;
  return true;
};
function slopeSeconds($this, f) {
  var tmp0 = f.c5_1;
  var tmp$ret$0;
  $l$block: {
    // Inline function 'kotlin.collections.zipWithNext' call
    var iterator = tmp0.b();
    if (!iterator.c()) {
      tmp$ret$0 = emptyList();
      break $l$block;
    }
    // Inline function 'kotlin.collections.mutableListOf' call
    var result = ArrayList_init_$Create$();
    var current = iterator.d();
    while (iterator.c()) {
      var next = iterator.d();
      // Inline function 'se.gridview.core.Plan.slopeSeconds.<anonymous>' call
      var a = current;
      var d = next.i5_1 - a.i5_1;
      var tmp;
      if (!(a.m5_1 === next.m5_1) || a.m5_1 < 0) {
        tmp = 0.0;
      } else {
        // Inline function 'kotlin.math.abs' call
        var x = next.j5_1 - a.j5_1;
        // Inline function 'kotlin.math.max' call
        var b = Math.abs(x) / 1.5 - d / $this.p5_1.f(a.m5_1).t4_1;
        tmp = Math.max(0.0, b);
      }
      var tmp$ret$4 = tmp;
      result.l(tmp$ret$4);
      current = next;
    }
    tmp$ret$0 = result;
  }
  return sum(tmp$ret$0);
}
function Plan(area, settings, lines, terrain, heights, home) {
  terrain = terrain === VOID ? null : terrain;
  heights = heights === VOID ? null : heights;
  home = home === VOID ? area.f(0) : home;
  this.n5_1 = area;
  this.o5_1 = settings;
  this.p5_1 = lines;
  this.q5_1 = terrain;
  this.r5_1 = heights;
  this.s5_1 = home;
  this.t5_1 = !(this.q5_1 == null) && !(this.r5_1 == null) ? new HeightPlan(this.q5_1, this.r5_1, this.p5_1, this.s5_1) : null;
  var tmp = this;
  // Inline function 'kotlin.collections.sumOf' call
  var sum_0 = 0;
  var _iterator__ex2g4s = this.p5_1.b();
  while (_iterator__ex2g4s.c()) {
    var element = _iterator__ex2g4s.d();
    var tmp_0 = sum_0;
    // Inline function 'se.gridview.core.Plan.photos.<anonymous>' call
    sum_0 = tmp_0 + element.z4() | 0;
  }
  tmp.u5_1 = sum_0;
  var tmp_1 = this;
  // Inline function 'kotlin.collections.sumOf' call
  var sum_1 = 0;
  var _iterator__ex2g4s_0 = this.p5_1.b();
  while (_iterator__ex2g4s_0.c()) {
    var element_0 = _iterator__ex2g4s_0.d();
    var tmp_2 = sum_1;
    // Inline function 'se.gridview.core.Plan.distance.<anonymous>' call
    sum_1 = tmp_2 + element_0.i3();
  }
  var tmp_3 = sum_1;
  var tmp2 = this.p5_1;
  var tmp$ret$4;
  $l$block: {
    // Inline function 'kotlin.collections.zipWithNext' call
    var iterator = tmp2.b();
    if (!iterator.c()) {
      tmp$ret$4 = emptyList();
      break $l$block;
    }
    // Inline function 'kotlin.collections.mutableListOf' call
    var result = ArrayList_init_$Create$();
    var current = iterator.d();
    while (iterator.c()) {
      var next = iterator.d();
      // Inline function 'se.gridview.core.Plan.distance.<anonymous>' call
      var a = current;
      var tmp$ret$6 = distance(a.p4_1, next.o4_1);
      result.l(tmp$ret$6);
      current = next;
    }
    tmp$ret$4 = result;
  }
  tmp_1.v5_1 = tmp_3 + sum(tmp$ret$4);
  this.w5_1 = this.o5_1.v3_1.equals(Mode_ROUTE_getInstance());
  this.x5_1 = this.w5_1 ? 0.0 : polygonArea(this.n5_1);
  var tmp_4 = this;
  var tmp0_safe_receiver = this.t5_1;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.d5_1;
  var tmp_5;
  if (tmp1_elvis_lhs == null) {
    // Inline function 'kotlin.collections.maxOf' call
    var iterator_0 = this.p5_1.b();
    if (!iterator_0.c())
      throw NoSuchElementException_init_$Create$();
    // Inline function 'se.gridview.core.Plan.top.<anonymous>' call
    var maxValue = iterator_0.d().v4_1;
    while (iterator_0.c()) {
      // Inline function 'se.gridview.core.Plan.top.<anonymous>' call
      var v = iterator_0.d().v4_1;
      // Inline function 'kotlin.comparisons.maxOf' call
      var a_0 = maxValue;
      maxValue = Math.max(a_0, v);
    }
    tmp_5 = maxValue;
  } else {
    tmp_5 = tmp1_elvis_lhs;
  }
  tmp_4.y5_1 = tmp_5;
  var tmp_6 = this;
  var tmp0_safe_receiver_0 = this.t5_1;
  var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.h5_1;
  tmp_6.z5_1 = tmp1_elvis_lhs_0 == null ? this.y5_1 : tmp1_elvis_lhs_0;
  var tmp_7 = this;
  var tmp0_safe_receiver_1 = this.t5_1;
  var tmp1_elvis_lhs_1 = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.f5_1;
  tmp_7.a6_1 = tmp1_elvis_lhs_1 == null ? this.y5_1 : tmp1_elvis_lhs_1;
  var tmp_8 = this;
  var tmp_9 = this.e6(0, 0.0);
  // Inline function 'kotlin.math.max' call
  var a_1 = this.y5_1;
  var tmp_10 = tmp_9 + 2 * Math.max(a_1, 0.0) / 2.0 + 60.0;
  var tmp0_safe_receiver_2 = this.t5_1;
  var tmp_11;
  if (tmp0_safe_receiver_2 == null) {
    tmp_11 = null;
  } else {
    // Inline function 'kotlin.let' call
    // Inline function 'se.gridview.core.Plan.seconds.stub_for_inlining' call
    tmp_11 = slopeSeconds(this, tmp0_safe_receiver_2);
  }
  var tmp1_elvis_lhs_2 = tmp_11;
  tmp_8.b6_1 = tmp_10 + (tmp1_elvis_lhs_2 == null ? 0.0 : tmp1_elvis_lhs_2);
  var tmp_12 = this;
  // Inline function 'kotlin.math.ceil' call
  var x = this.b6_1 / 1200.0;
  var tmp$ret$14 = Math.ceil(x);
  tmp_12.c6_1 = numberToInt(tmp$ret$14);
  this.d6_1 = Mini3Camera_getInstance().u3(this.o5_1.w3_1);
}
protoOf(Plan).e6 = function (line, along) {
  if (line >= this.p5_1.e())
    return 0.0;
  var rest = this.p5_1.n(line, this.p5_1.e());
  // Inline function 'kotlin.collections.sumOf' call
  var sum_0 = 0;
  var _iterator__ex2g4s = rest.b();
  while (_iterator__ex2g4s.c()) {
    var element = _iterator__ex2g4s.d();
    var tmp = sum_0;
    // Inline function 'se.gridview.core.Plan.secondsFrom.<anonymous>' call
    sum_0 = tmp + (element.i3() / element.t4_1 + element.x4_1 + (element.y4_1 && !element.w4_1 && element.x4_1 === 0.0 ? 1.0 : 6.0));
  }
  var tmp_0 = sum_0 - along / rest.f(0).t4_1;
  var tmp$ret$2;
  $l$block: {
    // Inline function 'kotlin.collections.zipWithNext' call
    var iterator = rest.b();
    if (!iterator.c()) {
      tmp$ret$2 = emptyList();
      break $l$block;
    }
    // Inline function 'kotlin.collections.mutableListOf' call
    var result = ArrayList_init_$Create$();
    var current = iterator.d();
    while (iterator.c()) {
      var next = iterator.d();
      // Inline function 'se.gridview.core.Plan.secondsFrom.<anonymous>' call
      var a = current;
      var tmp1 = distance(a.p4_1, next.o4_1) / this.f6(next);
      // Inline function 'kotlin.math.abs' call
      var x = a.v4_1 - next.v4_1;
      // Inline function 'kotlin.math.max' call
      var b = Math.abs(x) / 1.5;
      var tmp$ret$6 = Math.max(tmp1, b);
      result.l(tmp$ret$6);
      current = next;
    }
    tmp$ret$2 = result;
  }
  return tmp_0 + sum(tmp$ret$2);
};
protoOf(Plan).f6 = function (l) {
  return l.y4_1 ? l.t4_1 : 6.0;
};
protoOf(Plan).toString = function () {
  return 'Plan(area=' + toString(this.n5_1) + ', settings=' + this.o5_1.toString() + ', lines=' + toString(this.p5_1) + ', terrain=' + toString_0(this.q5_1) + ', heights=' + toString_0(this.r5_1) + ', home=' + this.s5_1.toString() + ')';
};
protoOf(Plan).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Plan))
    return false;
  var tmp0_other_with_cast = other instanceof Plan ? other : THROW_CCE();
  if (!equals(this.n5_1, tmp0_other_with_cast.n5_1))
    return false;
  if (!this.o5_1.equals(tmp0_other_with_cast.o5_1))
    return false;
  if (!equals(this.p5_1, tmp0_other_with_cast.p5_1))
    return false;
  if (!equals(this.q5_1, tmp0_other_with_cast.q5_1))
    return false;
  if (!equals(this.r5_1, tmp0_other_with_cast.r5_1))
    return false;
  if (!this.s5_1.equals(tmp0_other_with_cast.s5_1))
    return false;
  return true;
};
function PlanError(message) {
  Exception_init_$Init$(message, this);
  captureStack(this, PlanError);
}
function polygonArea(area) {
  if (area.e() < 3)
    return 0.0;
  var f = new LocalFrame(area.f(0));
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(area, 10));
  var _iterator__ex2g4s = area.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'se.gridview.core.polygonArea.stub_for_inlining' call
    var tmp$ret$0 = f.o3(item);
    destination.l(tmp$ret$0);
  }
  var p = destination;
  // Inline function 'kotlin.collections.sumOf' call
  var sum = 0;
  var progression = get_indices(p);
  var inductionVariable = progression.k2_1;
  var last = progression.l2_1;
  if (inductionVariable <= last)
    do {
      var element = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp = sum;
      // Inline function 'se.gridview.core.polygonArea.<anonymous>' call
      var i = element;
      var a = p.f(i);
      var b = p.f((i + 1 | 0) % p.e() | 0);
      sum = tmp + (a.c3_1 * b.d3_1 - b.c3_1 * a.d3_1);
    }
     while (!(element === last));
  // Inline function 'kotlin.math.abs' call
  var x = sum;
  return Math.abs(x) / 2;
}
function checkPlaces($this, p) {
  var tmp$ret$0;
  $l$block_0: {
    // Inline function 'kotlin.collections.any' call
    var tmp;
    if (isInterface(p, Collection)) {
      tmp = p.g();
    } else {
      tmp = false;
    }
    if (tmp) {
      tmp$ret$0 = false;
      break $l$block_0;
    }
    var _iterator__ex2g4s = p.b();
    while (_iterator__ex2g4s.c()) {
      var element = _iterator__ex2g4s.d();
      // Inline function 'se.gridview.core.Planner.checkPlaces.<anonymous>' call
      var tmp_0;
      var tmp_1;
      if (!isFinite(element.a3_1) || !isFinite(element.b3_1)) {
        tmp_1 = true;
      } else {
        // Inline function 'kotlin.math.abs' call
        var x = element.a3_1;
        tmp_1 = Math.abs(x) > 85;
      }
      if (tmp_1) {
        tmp_0 = true;
      } else {
        // Inline function 'kotlin.math.abs' call
        var x_0 = element.b3_1;
        tmp_0 = Math.abs(x_0) > 180;
      }
      if (tmp_0) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
    }
    tmp$ret$0 = false;
  }
  if (tmp$ret$0)
    throw new PlanError('Uppdraget har en ogiltig koordinat.');
}
function checkFlight($this, s) {
  check($this, 'Farten', s.a4_1, 1.0, 10.0, 'm/s');
  check($this, 'Batterigr\xE4nsen', s.d4_1, 20.0, 80.0, '%');
  check($this, 'L\xE4ngsta avst\xE5ndet', s.e4_1, 50.0, 2000.0, 'm');
}
function checkExtent($this, p) {
  var tmp$ret$0;
  $l$block_2: {
    // Inline function 'kotlin.collections.any' call
    var tmp;
    if (isInterface(p, Collection)) {
      tmp = p.g();
    } else {
      tmp = false;
    }
    if (tmp) {
      tmp$ret$0 = false;
      break $l$block_2;
    }
    var _iterator__ex2g4s = p.b();
    while (_iterator__ex2g4s.c()) {
      var element = _iterator__ex2g4s.d();
      // Inline function 'se.gridview.core.Planner.checkExtent.<anonymous>' call
      var tmp$ret$1;
      $l$block_1: {
        // Inline function 'kotlin.collections.any' call
        var tmp_0;
        if (isInterface(p, Collection)) {
          tmp_0 = p.g();
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          tmp$ret$1 = false;
          break $l$block_1;
        }
        var _iterator__ex2g4s_0 = p.b();
        while (_iterator__ex2g4s_0.c()) {
          var element_0 = _iterator__ex2g4s_0.d();
          // Inline function 'se.gridview.core.Planner.checkExtent.<anonymous>.<anonymous>' call
          if (element.f3(element_0).i3() > 2000.0) {
            tmp$ret$1 = true;
            break $l$block_1;
          }
        }
        tmp$ret$1 = false;
      }
      if (tmp$ret$1) {
        tmp$ret$0 = true;
        break $l$block_2;
      }
    }
    tmp$ret$0 = false;
  }
  if (tmp$ret$0)
    throw new PlanError('Uppdraget \xE4r st\xF6rre \xE4n ' + numberToInt(2000.0) + ' m tv\xE4rs \xF6ver. Dela upp det.');
}
function check($this, what, v, lo, hi, unit) {
  if (!isFinite(v) || v < lo || v > hi)
    throw new PlanError(what + ' m\xE5ste vara ' + numberToInt(lo) + ' till ' + numberToInt(hi) + ' ' + unit + '.');
}
function bestAngle($this, poly) {
  // Inline function 'kotlin.collections.map' call
  var this_0 = get_indices(poly);
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.k2_1;
  var last = this_0.l2_1;
  if (inductionVariable <= last)
    do {
      var item = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>' call
      var i = item;
      var d = poly.f((i + 1 | 0) % poly.e() | 0).f3(poly.f(i));
      var tmp0 = d.c3_1;
      // Inline function 'kotlin.math.atan2' call
      var x = d.d3_1;
      var tmp$ret$0 = Math.atan2(tmp0, x);
      var tmp$ret$1 = degrees(tmp$ret$0);
      destination.l(tmp$ret$1);
    }
     while (!(item === last));
  var tmp$ret$4;
  $l$block: {
    // Inline function 'kotlin.collections.minBy' call
    var iterator = destination.b();
    if (!iterator.c())
      throw NoSuchElementException_init_$Create$();
    var minElem = iterator.d();
    if (!iterator.c()) {
      tmp$ret$4 = minElem;
      break $l$block;
    }
    // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>' call
    var deg = minElem;
    var across = headingVec(deg + 90);
    // Inline function 'kotlin.collections.maxOf' call
    var iterator_0 = poly.b();
    if (!iterator_0.c())
      throw NoSuchElementException_init_$Create$();
    // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
    var maxValue = iterator_0.d().h3(across);
    while (iterator_0.c()) {
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var v = iterator_0.d().h3(across);
      // Inline function 'kotlin.comparisons.maxOf' call
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    var tmp = maxValue;
    // Inline function 'kotlin.collections.minOf' call
    var iterator_1 = poly.b();
    if (!iterator_1.c())
      throw NoSuchElementException_init_$Create$();
    // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
    var minValue = iterator_1.d().h3(across);
    while (iterator_1.c()) {
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var v_0 = iterator_1.d().h3(across);
      // Inline function 'kotlin.comparisons.minOf' call
      var a_0 = minValue;
      minValue = Math.min(a_0, v_0);
    }
    var minValue_0 = tmp - minValue;
    do {
      var e = iterator.d();
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>' call
      var across_0 = headingVec(e + 90);
      // Inline function 'kotlin.collections.maxOf' call
      var iterator_2 = poly.b();
      if (!iterator_2.c())
        throw NoSuchElementException_init_$Create$();
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var maxValue_0 = iterator_2.d().h3(across_0);
      while (iterator_2.c()) {
        // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
        var v_1 = iterator_2.d().h3(across_0);
        // Inline function 'kotlin.comparisons.maxOf' call
        var a_1 = maxValue_0;
        maxValue_0 = Math.max(a_1, v_1);
      }
      var tmp_0 = maxValue_0;
      // Inline function 'kotlin.collections.minOf' call
      var iterator_3 = poly.b();
      if (!iterator_3.c())
        throw NoSuchElementException_init_$Create$();
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var minValue_1 = iterator_3.d().h3(across_0);
      while (iterator_3.c()) {
        // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
        var v_2 = iterator_3.d().h3(across_0);
        // Inline function 'kotlin.comparisons.minOf' call
        var a_2 = minValue_1;
        minValue_1 = Math.min(a_2, v_2);
      }
      var v_3 = tmp_0 - minValue_1;
      if (compareTo(minValue_0, v_3) > 0) {
        minElem = e;
        minValue_0 = v_3;
      }
    }
     while (iterator.c());
    tmp$ret$4 = minElem;
  }
  return tmp$ret$4;
}
function pass($this, frame, poly, s, angle, front, side, gimbal, out, pass) {
  var oblique = gimbal > -60;
  var along = headingVec(angle);
  var across = headingVec(angle + 90);
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(poly, 10));
  var _iterator__ex2g4s = poly.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
    var tmp$ret$0 = new Vec(item.h3(across), item.h3(along));
    destination.l(tmp$ret$0);
  }
  var p = destination;
  var spacing = Mini3Camera_getInstance().s3(s.w3_1) * (1 - side);
  var photoSpacing = Mini3Camera_getInstance().t3(s.w3_1) * (1 - front);
  var tmp2 = s.a4_1;
  // Inline function 'kotlin.math.min' call
  var b = photoSpacing / s.b4_1;
  var speed = Math.min(tmp2, b);
  // Inline function 'kotlin.collections.minOf' call
  var iterator = p.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
  var minValue = iterator.d().c3_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
    var v = iterator.d().c3_1;
    // Inline function 'kotlin.comparisons.minOf' call
    var a = minValue;
    minValue = Math.min(a, v);
  }
  var x0 = minValue;
  // Inline function 'kotlin.collections.maxOf' call
  var iterator_0 = p.b();
  if (!iterator_0.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
  var maxValue = iterator_0.d().c3_1;
  while (iterator_0.c()) {
    // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
    var v_0 = iterator_0.d().c3_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a_0 = maxValue;
    maxValue = Math.max(a_0, v_0);
  }
  var x1 = maxValue;
  // Inline function 'kotlin.math.ceil' call
  var x = (x1 - x0) / spacing;
  var tmp$ret$12 = Math.ceil(x);
  var n = numberToInt(tmp$ret$12) + 1 | 0;
  if ((n + out.e() | 0) > 400)
    throw new PlanError('Uppdraget f\xE5r f\xF6r m\xE5nga str\xE5k. \xD6ka h\xF6jden eller dela upp omr\xE5det.');
  var lead = oblique ? s.w3_1 : photoSpacing;
  // Inline function 'kotlin.collections.mapNotNull' call
  var tmp0 = until(0, n);
  // Inline function 'kotlin.collections.mapNotNullTo' call
  var destination_0 = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.forEach' call
  var inductionVariable = tmp0.k2_1;
  var last = tmp0.l2_1;
  if (inductionVariable <= last)
    do {
      var element = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      // Inline function 'kotlin.collections.mapNotNullTo.<anonymous>' call
      // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
      var i = element;
      var x_0 = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1 | 0);
      var tmp0_safe_receiver = extent(Planner_instance, p, x_0 - spacing / 2, x_0 + spacing / 2);
      var tmp;
      if (tmp0_safe_receiver == null) {
        tmp = null;
      } else {
        // Inline function 'kotlin.let' call
        // Inline function 'se.gridview.core.Planner.pass.<anonymous>.<anonymous>' call
        tmp = new Triple(x_0, tmp0_safe_receiver.y2_1, tmp0_safe_receiver.z2_1);
      }
      var tmp0_safe_receiver_0 = tmp;
      if (tmp0_safe_receiver_0 == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        // Inline function 'kotlin.collections.mapNotNullTo.<anonymous>.<anonymous>' call
        destination_0.l(tmp0_safe_receiver_0);
      }
    }
     while (!(element === last));
  var spans = destination_0;
  var variants = listOf([pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, false, false), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, false, true), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, true, false), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, true, true)]);
  var tmp0_safe_receiver_1 = lastOrNull(out);
  var from = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.p4_1;
  var tmp_0;
  if (from == null) {
    tmp_0 = variants.f(0);
  } else {
    var tmp$ret$19;
    $l$block: {
      // Inline function 'kotlin.collections.minBy' call
      var iterator_1 = variants.b();
      if (!iterator_1.c())
        throw NoSuchElementException_init_$Create$();
      var minElem = iterator_1.d();
      if (!iterator_1.c()) {
        tmp$ret$19 = minElem;
        break $l$block;
      }
      // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
      var it = minElem;
      var minValue_0 = distance(from, first(it).o4_1);
      do {
        var e = iterator_1.d();
        // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
        var v_1 = distance(from, first(e).o4_1);
        if (compareTo(minValue_0, v_1) > 0) {
          minElem = e;
          minValue_0 = v_1;
        }
      }
       while (iterator_1.c());
      tmp$ret$19 = minElem;
    }
    tmp_0 = tmp$ret$19;
  }
  // Inline function 'kotlin.collections.plusAssign' call
  var elements = tmp_0;
  addAll(out, elements);
}
function extent($this, p, a, b) {
  // Inline function 'kotlin.collections.mutableListOf' call
  var ys = ArrayList_init_$Create$();
  var inductionVariable = 0;
  var last = p.e() - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var u = p.f(i);
      var v = p.f((i + 1 | 0) % p.e() | 0);
      var containsArg = u.c3_1;
      if (a <= containsArg ? containsArg <= b : false) {
        // Inline function 'kotlin.collections.plusAssign' call
        var element = u.d3_1;
        ys.l(element);
      }
      var _iterator__ex2g4s = listOf([a, b]).b();
      while (_iterator__ex2g4s.c()) {
        var x = _iterator__ex2g4s.d();
        if (!(u.c3_1 < x === v.c3_1 < x)) {
          // Inline function 'kotlin.collections.plusAssign' call
          var element_0 = u.d3_1 + (v.d3_1 - u.d3_1) * (x - u.c3_1) / (v.c3_1 - u.c3_1);
          ys.l(element_0);
        }
      }
    }
     while (inductionVariable <= last);
  return ys.g() ? null : to(min(ys), max(ys));
}
function selfIntersects($this, p) {
  var inductionVariable = 0;
  var last = p.e() - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var inductionVariable_0 = i + 1 | 0;
      var last_0 = p.e();
      if (inductionVariable_0 < last_0)
        $l$loop: do {
          var j = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          if (j === (i + 1 | 0) || (i === 0 && j === (p.e() - 1 | 0)))
            continue $l$loop;
          var a = p.f(i);
          var b = p.f((i + 1 | 0) % p.e() | 0);
          var c = p.f(j);
          var d = p.f((j + 1 | 0) % p.e() | 0);
          if (selfIntersects$side(a, b, c) * selfIntersects$side(a, b, d) < 0 && selfIntersects$side(c, d, a) * selfIntersects$side(c, d, b) < 0)
            return true;
        }
         while (inductionVariable_0 < last_0);
    }
     while (inductionVariable <= last);
  return false;
}
function pass$world($frame, across, along, x, y) {
  return $frame.p3(across.g3(x).e3(along.g3(y)));
}
function pass$build(spans, lead, photoSpacing, oblique, $angle, $gimbal, speed, $pass, $s, $frame, across, along, flipOrder, flipDir) {
  // Inline function 'kotlin.collections.mapIndexed' call
  var this_0 = flipOrder ? reversed(spans) : spans;
  // Inline function 'kotlin.collections.mapIndexedTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_0, 10));
  var index = 0;
  var _iterator__ex2g4s = this_0.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    // Inline function 'se.gridview.core.Planner.pass.build.<anonymous>' call
    var i = checkIndexOverflow(_unary__edvuaz);
    var x = item.v2();
    var lo = item.w2();
    var hi = item.x2();
    var forward = !((i % 2 | 0) === 0 === flipDir);
    var a = forward ? lo - lead : hi + lead;
    var b = forward ? hi + photoSpacing : lo - photoSpacing;
    var yaw = oblique && !forward ? $angle + 180 : $angle;
    var tmp$ret$0 = new PhotoLine(pass$world($frame, across, along, x, a), pass$world($frame, across, along, x, b), wrap180(yaw), $gimbal, photoSpacing, speed, $pass, $s.w3_1);
    destination.l(tmp$ret$0);
  }
  return destination;
}
function selfIntersects$side(a, b, c) {
  return (b.c3_1 - a.c3_1) * (c.d3_1 - a.d3_1) - (b.d3_1 - a.d3_1) * (c.c3_1 - a.c3_1);
}
function Planner() {
  this.g6_1 = -85.0;
  this.h6_1 = -45.0;
}
protoOf(Planner).i6 = function (area, s, terrain, home) {
  checkPlaces(this, area);
  if (area.e() < 3)
    throw new PlanError('Rita minst tre punkter.');
  check(this, 'H\xF6jden', s.w3_1, 15.0, 130.0, 'm');
  check(this, '\xD6verlappet l\xE4ngs str\xE5ken', s.x3_1 * 100, 50.0, 95.0, '%');
  check(this, '\xD6verlappet mellan str\xE5ken', s.y3_1 * 100, 50.0, 95.0, '%');
  checkFlight(this, s);
  check(this, 'Fotointervallet', s.b4_1, 2.0, 30.0, 's');
  var frame = new LocalFrame(area.f(0));
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(area, 10));
  var _iterator__ex2g4s = area.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'se.gridview.core.Planner.plan.stub_for_inlining' call
    var tmp$ret$0 = frame.o3(item);
    destination.l(tmp$ret$0);
  }
  var poly = destination;
  if (selfIntersects(this, poly))
    throw new PlanError('Omr\xE5dets kanter korsar varandra. Flytta en punkt.');
  checkExtent(this, poly);
  if (polygonArea(area) < 25)
    throw new PlanError('Omr\xE5det \xE4r f\xF6r litet.');
  var tmp0_elvis_lhs = s.z3_1;
  var angle = tmp0_elvis_lhs == null ? bestAngle(this, poly) : tmp0_elvis_lhs;
  // Inline function 'kotlin.collections.mutableListOf' call
  var lines = ArrayList_init_$Create$();
  switch (s.v3_1.p_1) {
    case 0:
      pass(this, frame, poly, s, angle, s.x3_1, s.y3_1, -85.0, lines, 0);
      break;
    case 1:
      // Inline function 'kotlin.math.max' call

      var b = s.x3_1 - 0.1;
      var tmp$ret$4 = Math.max(0.6, b);
      pass(this, frame, poly, s, angle, tmp$ret$4, 0.6, -85.0, lines, 0);
      pass(this, frame, poly, s, angle, s.x3_1, s.y3_1, -45.0, lines, 1);
      pass(this, frame, poly, s, angle + 90, s.x3_1, s.y3_1, -45.0, lines, 2);
      break;
    case 2:
      throw new PlanError('Rutten saknar punkter.');
    default:
      noWhenBranchMatchedException();
      break;
  }
  if (s.f4_1.equals(Follow_TAKEOFF_getInstance()))
    return new Plan(area, s, lines);
  if (terrain == null)
    throw new PlanError('H\xF6jddata saknas f\xF6r omr\xE5det.');
  if (s.f4_1.equals(Follow_TREES_getInstance()) && !terrain.t6())
    throw new PlanError('Tr\xE4dh\xF6jder saknas f\xF6r omr\xE5det.');
  var start = home == null ? area.f(0) : home;
  return new Plan(area, s, lines, terrain, terrain.u6(s.w3_1, s.f4_1), start);
};
protoOf(Planner).v6 = function (points, s) {
  if (points.e() < 2)
    throw new PlanError('S\xE4tt ut minst tv\xE5 punkter.');
  if (points.e() > 500)
    throw new PlanError('Rutten f\xE5r ha h\xF6gst 500 punkter.');
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(points, 10));
  var _iterator__ex2g4s = points.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
    var tmp$ret$0 = item.i4_1;
    destination.l(tmp$ret$0);
  }
  var places = destination;
  checkPlaces(this, places);
  checkFlight(this, s);
  var frame = new LocalFrame(places.f(0));
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination_0 = ArrayList_init_$Create$_0(collectionSizeOrDefault(places, 10));
  var _iterator__ex2g4s_0 = places.b();
  while (_iterator__ex2g4s_0.c()) {
    var item_0 = _iterator__ex2g4s_0.d();
    // Inline function 'se.gridview.core.Planner.route.stub_for_inlining' call
    var tmp$ret$3 = frame.o3(item_0);
    destination_0.l(tmp$ret$3);
  }
  checkExtent(this, destination_0);
  var course = 0.0;
  // Inline function 'kotlin.collections.mapIndexed' call
  // Inline function 'kotlin.collections.mapIndexedTo' call
  var destination_1 = ArrayList_init_$Create$_0(collectionSizeOrDefault(points, 10));
  var index = 0;
  var _iterator__ex2g4s_1 = points.b();
  while (_iterator__ex2g4s_1.c()) {
    var item_1 = _iterator__ex2g4s_1.d();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
    var i = checkIndexOverflow(_unary__edvuaz);
    var name = 'punkt ' + (i + 1 | 0);
    check(Planner_instance, 'H\xF6jden vid ' + name, item_1.j4_1, 5.0, 130.0, 'm');
    check(Planner_instance, 'Kameravinkeln vid ' + name, item_1.l4_1, -90.0, 0.0, 'grader');
    check(Planner_instance, 'V\xE4ntetiden vid ' + name, item_1.n4_1, 0.0, 60.0, 's');
    var tmp0_safe_receiver = item_1.k4_1;
    if ((tmp0_safe_receiver == null ? null : isFinite(tmp0_safe_receiver)) === false)
      throw new PlanError('Kursen vid ' + name + ' \xE4r ogiltig.');
    var leg = i === 0 ? frame.o3(places.f(1)) : frame.o3(item_1.i4_1).f3(frame.o3(places.f(i - 1 | 0)));
    if (leg.i3() > 0.5) {
      var tmp0 = leg.c3_1;
      // Inline function 'kotlin.math.atan2' call
      var x = leg.d3_1;
      var tmp$ret$6 = Math.atan2(tmp0, x);
      course = degrees(tmp$ret$6);
    }
    var tmp1_elvis_lhs = item_1.k4_1;
    var tmp$ret$7 = new PhotoLine(item_1.i4_1, item_1.i4_1, wrap180(tmp1_elvis_lhs == null ? course : tmp1_elvis_lhs), item_1.l4_1, 1.0, s.a4_1, 0, item_1.j4_1, item_1.m4_1, item_1.n4_1, true);
    destination_1.l(tmp$ret$7);
  }
  var lines = destination_1;
  var tmp = Mode_ROUTE_getInstance();
  // Inline function 'kotlin.collections.maxOf' call
  var iterator = points.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
  var maxValue = iterator.d().j4_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
    var v = iterator.d().j4_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a = maxValue;
    maxValue = Math.max(a, v);
  }
  var tmp$ret$13 = maxValue;
  return new Plan(places, s.h4(tmp, tmp$ret$13), lines);
};
var Planner_instance;
function Planner_getInstance() {
  return Planner_instance;
}
function Mode_ORTHO_getInstance() {
  Mode_initEntries();
  return Mode_ORTHO_instance;
}
function Mode_MODEL3D_getInstance() {
  Mode_initEntries();
  return Mode_MODEL3D_instance;
}
function Mode_ROUTE_getInstance() {
  Mode_initEntries();
  return Mode_ROUTE_instance;
}
function Finish_RETURN_HOME_getInstance() {
  Finish_initEntries();
  return Finish_RETURN_HOME_instance;
}
function Finish_HOVER_getInstance() {
  Finish_initEntries();
  return Finish_HOVER_instance;
}
var Follow_TAKEOFF_instance;
var Follow_GROUND_instance;
var Follow_TREES_instance;
var Follow_entriesInitialized;
function Follow_initEntries() {
  if (Follow_entriesInitialized)
    return Unit_instance;
  Follow_entriesInitialized = true;
  Follow_TAKEOFF_instance = new Follow('TAKEOFF', 0);
  Follow_GROUND_instance = new Follow('GROUND', 1);
  Follow_TREES_instance = new Follow('TREES', 2);
}
function Follow(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function surfaceAt($this, i) {
  var tmp = $this.p6_1[i];
  var tmp0_safe_receiver = $this.q6_1;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver[i];
  return (tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0) / 10.0;
}
function cell($this, p) {
  // Inline function 'kotlin.math.floor' call
  var x = (p.a3_1 - $this.j6_1) / $this.l6_1;
  var tmp$ret$0 = Math.floor(x);
  var tmp = coerceIn(numberToInt(tmp$ret$0), 0, $this.n6_1 - 2 | 0);
  // Inline function 'kotlin.math.floor' call
  var x_0 = (p.b3_1 - $this.k6_1) / $this.m6_1;
  var tmp$ret$1 = Math.floor(x_0);
  return new Pair(tmp, coerceIn(numberToInt(tmp$ret$1), 0, $this.o6_1 - 2 | 0));
}
function sample($this, p, v) {
  var _destruct__k2r9zo = cell($this, p);
  var r = _destruct__k2r9zo.v2();
  var c = _destruct__k2r9zo.w2();
  var y = coerceIn_0((p.a3_1 - $this.j6_1) / $this.l6_1 - r, 0.0, 1.0);
  var x = coerceIn_0((p.b3_1 - $this.k6_1) / $this.m6_1 - c, 0.0, 1.0);
  var i = imul(r, $this.o6_1) + c | 0;
  return (v(i) * (1 - x) + v(i + 1 | 0) * x) * (1 - y) + (v(i + $this.o6_1 | 0) * (1 - x) + v((i + $this.o6_1 | 0) + 1 | 0) * x) * y;
}
function flightHeights$pull(this$0, h, steepest, i, r, c, meters) {
  if ((0 <= r ? r < this$0.n6_1 : false) && (0 <= c ? c < this$0.o6_1 : false)) {
    var tmp0 = h[i];
    // Inline function 'kotlin.math.max' call
    var b = h[imul(r, this$0.o6_1) + c | 0] - steepest * meters;
    h[i] = Math.max(tmp0, b);
  }
}
function Terrain$ground$lambda(this$0) {
  return function (it) {
    return this$0.p6_1[it] / 10.0;
  };
}
function Terrain$flightHeights$lambda$lambda($h) {
  return function (it) {
    return $h[it];
  };
}
function Terrain$flightHeights$lambda(this$0, $h) {
  return function (p) {
    return sample(this$0, p, Terrain$flightHeights$lambda$lambda($h));
  };
}
function Terrain(lat0, lon0, dLat, dLon, rows, cols, groundDm, canopyDm) {
  this.j6_1 = lat0;
  this.k6_1 = lon0;
  this.l6_1 = dLat;
  this.m6_1 = dLon;
  this.n6_1 = rows;
  this.o6_1 = cols;
  this.p6_1 = groundDm;
  this.q6_1 = canopyDm;
  var tmp;
  var tmp_0;
  var tmp_1;
  var tmp_2;
  var containsArg = this.n6_1;
  if (2 <= containsArg ? containsArg <= 1000 : false) {
    var containsArg_0 = this.o6_1;
    tmp_2 = 2 <= containsArg_0 ? containsArg_0 <= 1000 : false;
  } else {
    tmp_2 = false;
  }
  if (tmp_2) {
    tmp_1 = imul(this.n6_1, this.o6_1) <= 60000;
  } else {
    tmp_1 = false;
  }
  if (tmp_1) {
    tmp_0 = this.p6_1.length === imul(this.n6_1, this.o6_1);
  } else {
    tmp_0 = false;
  }
  if (tmp_0) {
    tmp = this.q6_1 == null || this.q6_1.length === this.p6_1.length;
  } else {
    tmp = false;
  }
  var sizes = tmp;
  if (!sizes || !(this.l6_1 > 0) || !(this.m6_1 > 0) || !isFinite(this.j6_1) || !isFinite(this.k6_1))
    throw new PlanError('H\xF6jddatat g\xE5r inte att l\xE4sa.');
  var tmp_3;
  var tmp0 = this.p6_1;
  var tmp$ret$1;
  $l$block: {
    // Inline function 'kotlin.collections.any' call
    var inductionVariable = 0;
    var last = tmp0.length;
    while (inductionVariable < last) {
      var element = tmp0[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      // Inline function 'se.gridview.core.Terrain.<anonymous>' call
      if (!(-5000 <= element ? element <= 90000 : false)) {
        tmp$ret$1 = true;
        break $l$block;
      }
    }
    tmp$ret$1 = false;
  }
  if (tmp$ret$1) {
    tmp_3 = true;
  } else {
    var tmp0_safe_receiver = this.q6_1;
    var tmp_4;
    if (tmp0_safe_receiver == null) {
      tmp_4 = null;
    } else {
      var tmp$ret$3;
      $l$block_0: {
        // Inline function 'kotlin.collections.any' call
        var inductionVariable_0 = 0;
        var last_0 = tmp0_safe_receiver.length;
        while (inductionVariable_0 < last_0) {
          var element_0 = tmp0_safe_receiver[inductionVariable_0];
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          // Inline function 'se.gridview.core.Terrain.<anonymous>' call
          if (!(0 <= element_0 ? element_0 <= 1000 : false)) {
            tmp$ret$3 = true;
            break $l$block_0;
          }
        }
        tmp$ret$3 = false;
      }
      tmp_4 = tmp$ret$3;
    }
    tmp_3 = tmp_4 === true;
  }
  if (tmp_3)
    throw new PlanError('H\xF6jddatat har orimliga v\xE4rden.');
  this.r6_1 = this.l6_1 * 111132.0;
  this.s6_1 = this.m6_1 * Companion_instance.k3(this.j6_1 + this.l6_1 * this.n6_1 / 2);
}
protoOf(Terrain).t6 = function () {
  return !(this.q6_1 == null);
};
protoOf(Terrain).w6 = function (p) {
  var r = (p.a3_1 - this.j6_1) / this.l6_1;
  var c = (p.b3_1 - this.k6_1) / this.m6_1;
  return r >= 0 && c >= 0 && r <= (this.n6_1 - 1 | 0) && c <= (this.o6_1 - 1 | 0);
};
protoOf(Terrain).x6 = function (p) {
  return sample(this, p, Terrain$ground$lambda(this));
};
protoOf(Terrain).y6 = function (p) {
  var _destruct__k2r9zo = cell(this, p);
  var r = _destruct__k2r9zo.v2();
  var c = _destruct__k2r9zo.w2();
  var top = -1.0E9;
  var inductionVariable = r;
  var last = r + 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var inductionVariable_0 = c;
      var last_0 = c + 1 | 0;
      if (inductionVariable_0 <= last_0)
        do {
          var j = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          var tmp0 = top;
          // Inline function 'kotlin.math.max' call
          var b = surfaceAt(this, imul(i, this.o6_1) + j | 0);
          top = Math.max(tmp0, b);
        }
         while (!(j === last_0));
    }
     while (!(i === last));
  return top;
};
protoOf(Terrain).z6 = function (points) {
  // Inline function 'kotlin.collections.minOf' call
  var iterator = points.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
  var minValue = iterator.d().a3_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
    var v = iterator.d().a3_1;
    // Inline function 'kotlin.comparisons.minOf' call
    var a = minValue;
    minValue = Math.min(a, v);
  }
  var tmp = minValue;
  // Inline function 'kotlin.collections.minOf' call
  var iterator_0 = points.b();
  if (!iterator_0.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
  var minValue_0 = iterator_0.d().b3_1;
  while (iterator_0.c()) {
    // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
    var v_0 = iterator_0.d().b3_1;
    // Inline function 'kotlin.comparisons.minOf' call
    var a_0 = minValue_0;
    minValue_0 = Math.min(a_0, v_0);
  }
  var tmp$ret$7 = minValue_0;
  var a_1 = cell(this, new LatLon(tmp, tmp$ret$7));
  // Inline function 'kotlin.collections.maxOf' call
  var iterator_1 = points.b();
  if (!iterator_1.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
  var maxValue = iterator_1.d().a3_1;
  while (iterator_1.c()) {
    // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
    var v_1 = iterator_1.d().a3_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a_2 = maxValue;
    maxValue = Math.max(a_2, v_1);
  }
  var tmp_0 = maxValue;
  // Inline function 'kotlin.collections.maxOf' call
  var iterator_2 = points.b();
  if (!iterator_2.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
  var maxValue_0 = iterator_2.d().b3_1;
  while (iterator_2.c()) {
    // Inline function 'se.gridview.core.Terrain.highest.<anonymous>' call
    var v_2 = iterator_2.d().b3_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a_3 = maxValue_0;
    maxValue_0 = Math.max(a_3, v_2);
  }
  var tmp$ret$15 = maxValue_0;
  var b = cell(this, new LatLon(tmp_0, tmp$ret$15));
  var top = -1.0E9;
  var inductionVariable = a_1.y2_1;
  var last = b.y2_1 + 1 | 0;
  if (inductionVariable <= last)
    do {
      var r = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var inductionVariable_0 = a_1.z2_1;
      var last_0 = b.z2_1 + 1 | 0;
      if (inductionVariable_0 <= last_0)
        do {
          var c = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          var tmp12 = top;
          // Inline function 'kotlin.math.max' call
          var b_0 = surfaceAt(this, imul(r, this.o6_1) + c | 0);
          top = Math.max(tmp12, b_0);
        }
         while (!(c === last_0));
    }
     while (!(r === last));
  return top;
};
protoOf(Terrain).u6 = function (above, follow) {
  var trees = follow.equals(Follow_TREES_getInstance()) && !(this.q6_1 == null);
  var steepest = trees ? 0.3 : 0.5;
  var tmp = 0;
  var tmp_0 = imul(this.n6_1, this.o6_1);
  var tmp_1 = new Float64Array(tmp_0);
  while (tmp < tmp_0) {
    var tmp_2 = tmp;
    tmp_1[tmp_2] = trees ? surfaceAt(this, tmp_2) : this.p6_1[tmp_2] / 10.0;
    tmp = tmp + 1 | 0;
  }
  var base = tmp_1;
  var h = new Float64Array(base.length);
  var inductionVariable = 0;
  var last = this.n6_1;
  if (inductionVariable < last)
    do {
      var r = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var inductionVariable_0 = 0;
      var last_0 = this.o6_1;
      if (inductionVariable_0 < last_0)
        do {
          var c = inductionVariable_0;
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          var top = base[imul(r, this.o6_1) + c | 0];
          if (trees) {
            // Inline function 'kotlin.math.max' call
            var b = r - 1 | 0;
            var inductionVariable_1 = Math.max(0, b);
            var tmp2 = this.n6_1 - 1 | 0;
            // Inline function 'kotlin.math.min' call
            var b_0 = r + 1 | 0;
            var last_1 = Math.min(tmp2, b_0);
            if (inductionVariable_1 <= last_1)
              do {
                var i = inductionVariable_1;
                inductionVariable_1 = inductionVariable_1 + 1 | 0;
                // Inline function 'kotlin.math.max' call
                var b_1 = c - 1 | 0;
                var inductionVariable_2 = Math.max(0, b_1);
                var tmp6 = this.o6_1 - 1 | 0;
                // Inline function 'kotlin.math.min' call
                var b_2 = c + 1 | 0;
                var last_2 = Math.min(tmp6, b_2);
                if (inductionVariable_2 <= last_2)
                  do {
                    var j = inductionVariable_2;
                    inductionVariable_2 = inductionVariable_2 + 1 | 0;
                    var tmp8 = top;
                    // Inline function 'kotlin.math.max' call
                    var b_3 = base[imul(i, this.o6_1) + j | 0];
                    top = Math.max(tmp8, b_3);
                  }
                   while (!(j === last_2));
              }
               while (!(i === last_1));
          }
          h[imul(r, this.o6_1) + c | 0] = top + above;
        }
         while (inductionVariable_0 < last_0);
    }
     while (inductionVariable < last);
  var tmp10 = this.r6_1;
  // Inline function 'kotlin.math.hypot' call
  var y = this.s6_1;
  var diagonal = hypot(tmp10, y);
  var inductionVariable_3 = 0;
  var last_3 = this.n6_1;
  if (inductionVariable_3 < last_3)
    do {
      var r_0 = inductionVariable_3;
      inductionVariable_3 = inductionVariable_3 + 1 | 0;
      var inductionVariable_4 = 0;
      var last_4 = this.o6_1;
      if (inductionVariable_4 < last_4)
        do {
          var c_0 = inductionVariable_4;
          inductionVariable_4 = inductionVariable_4 + 1 | 0;
          var i_0 = imul(r_0, this.o6_1) + c_0 | 0;
          flightHeights$pull(this, h, steepest, i_0, r_0 - 1 | 0, c_0, this.r6_1);
          flightHeights$pull(this, h, steepest, i_0, r_0, c_0 - 1 | 0, this.s6_1);
          flightHeights$pull(this, h, steepest, i_0, r_0 - 1 | 0, c_0 - 1 | 0, diagonal);
          flightHeights$pull(this, h, steepest, i_0, r_0 - 1 | 0, c_0 + 1 | 0, diagonal);
        }
         while (inductionVariable_4 < last_4);
    }
     while (inductionVariable_3 < last_3);
  var inductionVariable_5 = this.n6_1 - 1 | 0;
  if (0 <= inductionVariable_5)
    do {
      var r_1 = inductionVariable_5;
      inductionVariable_5 = inductionVariable_5 + -1 | 0;
      var inductionVariable_6 = this.o6_1 - 1 | 0;
      if (0 <= inductionVariable_6)
        do {
          var c_1 = inductionVariable_6;
          inductionVariable_6 = inductionVariable_6 + -1 | 0;
          var i_1 = imul(r_1, this.o6_1) + c_1 | 0;
          flightHeights$pull(this, h, steepest, i_1, r_1 + 1 | 0, c_1, this.r6_1);
          flightHeights$pull(this, h, steepest, i_1, r_1, c_1 + 1 | 0, this.s6_1);
          flightHeights$pull(this, h, steepest, i_1, r_1 + 1 | 0, c_1 + 1 | 0, diagonal);
          flightHeights$pull(this, h, steepest, i_1, r_1 + 1 | 0, c_1 - 1 | 0, diagonal);
        }
         while (0 <= inductionVariable_6);
    }
     while (0 <= inductionVariable_5);
  return Terrain$flightHeights$lambda(this, h);
};
function ProfilePoint(distance, flight, ground, trees, line) {
  this.i5_1 = distance;
  this.j5_1 = flight;
  this.k5_1 = ground;
  this.l5_1 = trees;
  this.m5_1 = line;
}
protoOf(ProfilePoint).toString = function () {
  return 'ProfilePoint(distance=' + this.i5_1 + ', flight=' + this.j5_1 + ', ground=' + this.k5_1 + ', trees=' + this.l5_1 + ', line=' + this.m5_1 + ')';
};
protoOf(ProfilePoint).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof ProfilePoint))
    return false;
  var tmp0_other_with_cast = other instanceof ProfilePoint ? other : THROW_CCE();
  if (!equals(this.i5_1, tmp0_other_with_cast.i5_1))
    return false;
  if (!equals(this.j5_1, tmp0_other_with_cast.j5_1))
    return false;
  if (!equals(this.k5_1, tmp0_other_with_cast.k5_1))
    return false;
  if (!equals(this.l5_1, tmp0_other_with_cast.l5_1))
    return false;
  if (!(this.m5_1 === tmp0_other_with_cast.m5_1))
    return false;
  return true;
};
function Companion_0() {
  this.a7_1 = 5.0;
}
var Companion_instance_0;
function Companion_getInstance_0() {
  return Companion_instance_0;
}
function _init_$leg($terrain, out, walked, this$0, a, b, line) {
  var f = new LocalFrame(a);
  var d = f.o3(b);
  // Inline function 'kotlin.math.ceil' call
  var x = d.i3() / 5.0;
  var tmp$ret$0 = Math.ceil(x);
  // Inline function 'kotlin.math.max' call
  var b_0 = numberToInt(tmp$ret$0);
  var n = Math.max(1, b_0);
  var inductionVariable = 0;
  if (inductionVariable <= n)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var p = f.p3(d.g3(i / n));
      if (!$terrain.w6(p))
        throw new PlanError('H\xF6jddatat t\xE4cker inte hela uppdraget.');
      // Inline function 'kotlin.collections.plusAssign' call
      var element = new ProfilePoint(walked._v + d.i3() * i / n, this$0.a5_1(p) - this$0.b5_1, $terrain.x6(p) - this$0.b5_1, $terrain.y6(p) - this$0.b5_1, line);
      out.l(element);
    }
     while (!(i === n));
  walked._v = walked._v + d.i3();
}
function HeightPlan(terrain, heights, lines, home) {
  this.a5_1 = heights;
  this.b5_1 = terrain.x6(home);
  if (!terrain.w6(home))
    throw new PlanError('H\xF6jddatat t\xE4cker inte startplatsen.');
  var walked = {_v: 0.0};
  // Inline function 'kotlin.collections.mutableListOf' call
  var out = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.forEachIndexed' call
  var index = 0;
  var _iterator__ex2g4s = lines.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    // Inline function 'se.gridview.core.HeightPlan.<anonymous>' call
    var i = checkIndexOverflow(_unary__edvuaz);
    if (i > 0) {
      _init_$leg(terrain, out, walked, this, lines.f(i - 1 | 0).p4_1, item.o4_1, -1);
    }
    _init_$leg(terrain, out, walked, this, item.o4_1, item.p4_1, i);
  }
  this.c5_1 = out;
  var tmp = this;
  // Inline function 'kotlin.collections.maxOf' call
  var iterator = this.c5_1.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.HeightPlan.top.<anonymous>' call
  var maxValue = iterator.d().j5_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.HeightPlan.top.<anonymous>' call
    var v = iterator.d().j5_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a = maxValue;
    maxValue = Math.max(a, v);
  }
  tmp.d5_1 = maxValue;
  var tmp_0 = this;
  // Inline function 'kotlin.collections.minOf' call
  var iterator_0 = this.c5_1.b();
  if (!iterator_0.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.HeightPlan.leastAboveGround.<anonymous>' call
  var it = iterator_0.d();
  var minValue = it.j5_1 - it.k5_1;
  while (iterator_0.c()) {
    // Inline function 'se.gridview.core.HeightPlan.leastAboveGround.<anonymous>' call
    var it_0 = iterator_0.d();
    var v_0 = it_0.j5_1 - it_0.k5_1;
    // Inline function 'kotlin.comparisons.minOf' call
    var a_0 = minValue;
    minValue = Math.min(a_0, v_0);
  }
  tmp_0.e5_1 = minValue;
  var tmp_1 = this;
  // Inline function 'kotlin.collections.maxOf' call
  var iterator_1 = this.c5_1.b();
  if (!iterator_1.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.HeightPlan.mostAboveGround.<anonymous>' call
  var it_1 = iterator_1.d();
  var maxValue_0 = it_1.j5_1 - it_1.k5_1;
  while (iterator_1.c()) {
    // Inline function 'se.gridview.core.HeightPlan.mostAboveGround.<anonymous>' call
    var it_2 = iterator_1.d();
    var v_1 = it_2.j5_1 - it_2.k5_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a_1 = maxValue_0;
    maxValue_0 = Math.max(a_1, v_1);
  }
  tmp_1.f5_1 = maxValue_0;
  var tmp_2 = this;
  // Inline function 'kotlin.collections.minOf' call
  var iterator_2 = this.c5_1.b();
  if (!iterator_2.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.HeightPlan.leastAboveTrees.<anonymous>' call
  var it_3 = iterator_2.d();
  var minValue_0 = it_3.j5_1 - it_3.l5_1;
  while (iterator_2.c()) {
    // Inline function 'se.gridview.core.HeightPlan.leastAboveTrees.<anonymous>' call
    var it_4 = iterator_2.d();
    var v_2 = it_4.j5_1 - it_4.l5_1;
    // Inline function 'kotlin.comparisons.minOf' call
    var a_2 = minValue_0;
    minValue_0 = Math.min(a_2, v_2);
  }
  tmp_2.g5_1 = minValue_0;
  var tmp_3 = this;
  var tmp2 = this.d5_1;
  // Inline function 'kotlin.collections.flatMap' call
  // Inline function 'kotlin.collections.flatMapTo' call
  var destination = ArrayList_init_$Create$();
  var _iterator__ex2g4s_0 = lines.b();
  while (_iterator__ex2g4s_0.c()) {
    var element = _iterator__ex2g4s_0.d();
    // Inline function 'se.gridview.core.HeightPlan.returnHeight.<anonymous>' call
    var list = listOf([element.o4_1, element.p4_1]);
    addAll(destination, list);
  }
  // Inline function 'kotlin.math.max' call
  var b = terrain.z6(plus(destination, home)) - this.b5_1 + 15;
  tmp_3.h5_1 = Math.max(tmp2, b);
}
function Follow_TAKEOFF_getInstance() {
  Follow_initEntries();
  return Follow_TAKEOFF_instance;
}
function Follow_GROUND_getInstance() {
  Follow_initEntries();
  return Follow_GROUND_instance;
}
function Follow_TREES_getInstance() {
  Follow_initEntries();
  return Follow_TREES_instance;
}
var lastSource;
var last;
function planMission(mission) {
  var out = {};
  try {
    var j = mission.settings;
    var tmp = j.mode == '3d' ? Mode_MODEL3D_getInstance() : Mode_ORTHO_getInstance();
    var tmp_0 = planMission$num(j.altitude, 50.0);
    var tmp_1 = planMission$num(j.front, 80.0) / 100;
    var tmp_2 = planMission$num(j.side, 75.0) / 100;
    var tmp_3;
    if (j.angle == null) {
      tmp_3 = null;
    } else {
      // Inline function 'kotlin.js.unsafeCast' call
      tmp_3 = j.angle;
    }
    var tmp_4 = tmp_3;
    var tmp_5 = planMission$num(j.speed, 5.0);
    var tmp_6 = j.finish == 'hover' ? Finish_HOVER_getInstance() : Finish_RETURN_HOME_getInstance();
    var tmp_7 = numberToInt(planMission$num(j.battery, 30.0));
    var tmp_8 = planMission$num(j.distance, 500.0);
    var tmp0_subject = j.follow;
    var s = new Settings(tmp, tmp_0, tmp_1, tmp_2, tmp_4, tmp_5, VOID, tmp_6, tmp_7, tmp_8, tmp0_subject == 'ground' ? Follow_GROUND_getInstance() : tmp0_subject == 'trees' ? Follow_TREES_getInstance() : Follow_TAKEOFF_getInstance());
    var tmp_9;
    if (mission.type == 'route') {
      var tmp_10 = Planner_instance;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.collections.map' call
      var this_0 = mission.waypoints;
      // Inline function 'kotlin.collections.mapTo' call
      var destination = ArrayList_init_$Create$_0(this_0.length);
      var inductionVariable = 0;
      var last = this_0.length;
      while (inductionVariable < last) {
        var item = this_0[inductionVariable];
        inductionVariable = inductionVariable + 1 | 0;
        // Inline function 'planMission.<anonymous>' call
        // Inline function 'kotlin.js.unsafeCast' call
        var tmp_11 = item.lat;
        // Inline function 'kotlin.js.unsafeCast' call
        var tmp$ret$3 = item.lon;
        var tmp_12 = new LatLon(tmp_11, tmp$ret$3);
        // Inline function 'kotlin.js.unsafeCast' call
        var tmp_13 = item.alt;
        var tmp_14;
        if (item.heading == null) {
          tmp_14 = null;
        } else {
          // Inline function 'kotlin.js.unsafeCast' call
          tmp_14 = item.heading;
        }
        var tmp$ret$6 = new Waypoint(tmp_12, tmp_13, tmp_14, planMission$num(item.pitch, -45.0), item.photo != false, planMission$num(item.hover, 0.0));
        destination.l(tmp$ret$6);
      }
      tmp_9 = tmp_10.v6(destination, s);
    } else {
      var tmp_15 = Planner_instance;
      // Inline function 'kotlin.js.unsafeCast' call
      // Inline function 'kotlin.collections.map' call
      var this_1 = mission.area;
      // Inline function 'kotlin.collections.mapTo' call
      var destination_0 = ArrayList_init_$Create$_0(this_1.length);
      var inductionVariable_0 = 0;
      var last_0 = this_1.length;
      while (inductionVariable_0 < last_0) {
        var item_0 = this_1[inductionVariable_0];
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        // Inline function 'planMission.<anonymous>' call
        var tmp$ret$10 = new LatLon(item_0[0], item_0[1]);
        destination_0.l(tmp$ret$10);
      }
      var tmp_16 = destination_0;
      var tmp_17 = mission.terrain == null ? null : terrain(mission.terrain);
      var tmp_18;
      if (mission.home == null) {
        tmp_18 = null;
      } else {
        // Inline function 'kotlin.js.unsafeCast' call
        // Inline function 'kotlin.let' call
        // Inline function 'planMission.<anonymous>' call
        var it = mission.home;
        tmp_18 = new LatLon(it[0], it[1]);
      }
      tmp_9 = tmp_15.i6(tmp_16, s, tmp_17, tmp_18);
    }
    var p = tmp_9;
    // Inline function 'kotlin.collections.map' call
    var this_2 = p.p5_1;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_1 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_2, 10));
    var _iterator__ex2g4s = this_2.b();
    while (_iterator__ex2g4s.c()) {
      var item_1 = _iterator__ex2g4s.d();
      // Inline function 'planMission.<anonymous>' call
      var o = {};
      o.a = planMission$geo(item_1.o4_1);
      o.b = planMission$geo(item_1.p4_1);
      o.pass = item_1.u4_1;
      o.alt = item_1.v4_1;
      o.yaw = item_1.q4_1;
      o.pitch = item_1.r4_1;
      destination_1.l(o);
    }
    // Inline function 'kotlin.collections.toTypedArray' call
    out.lines = copyToArray(destination_1);
    out.photos = p.u5_1;
    out.seconds = p.b6_1;
    out.distance = p.v5_1;
    out.area = p.x5_1;
    out.batteries = p.c6_1;
    out.cm = p.d6_1;
    // Inline function 'kotlin.collections.maxOf' call
    var iterator = p.p5_1.b();
    if (!iterator.c())
      throw NoSuchElementException_init_$Create$();
    // Inline function 'planMission.<anonymous>' call
    var maxValue = iterator.d().t4_1;
    while (iterator.c()) {
      // Inline function 'planMission.<anonymous>' call
      var v = iterator.d().t4_1;
      // Inline function 'kotlin.comparisons.maxOf' call
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    out.speed = maxValue;
    out.top = p.y5_1;
    out.aboveGround = p.a6_1;
    out.warn120 = p.a6_1 > 120.0;
    var tmp1_safe_receiver = p.t5_1;
    if (tmp1_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      // Inline function 'planMission.<anonymous>' call
      out.follow = follow(tmp1_safe_receiver, ensureNotNull(p.q5_1).t6());
    }
  } catch ($p) {
    if ($p instanceof PlanError) {
      var e = $p;
      out.error = e.message;
    } else {
      throw $p;
    }
  }
  return out;
}
function terrain(t) {
  if (t === lastSource) {
    var tmp0_safe_receiver = last;
    if (tmp0_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      return tmp0_safe_receiver;
    }
  }
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp = t.lat0;
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp_0 = t.lon0;
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp_1 = t.dLat;
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp_2 = t.dLon;
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp_3 = t.rows;
  // Inline function 'kotlin.js.unsafeCast' call
  var tmp_4 = t.cols;
  var tmp1_elvis_lhs = terrain$ints(t.ground);
  var tmp_5;
  if (tmp1_elvis_lhs == null) {
    throw new PlanError('H\xF6jddatat g\xE5r inte att l\xE4sa.');
  } else {
    tmp_5 = tmp1_elvis_lhs;
  }
  var made = new Terrain(tmp, tmp_0, tmp_1, tmp_2, tmp_3, tmp_4, tmp_5, terrain$ints(t.canopy));
  lastSource = t;
  last = made;
  return made;
}
function follow(f, trees) {
  var o = {};
  o.least = f.e5_1;
  o.most = f.f5_1;
  o.trees = trees ? f.g5_1 : null;
  o.returnHeight = f.h5_1;
  // Inline function 'kotlin.collections.map' call
  var this_0 = f.c5_1;
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'follow.<anonymous>' call
    // Inline function 'kotlin.arrayOf' call
    // Inline function 'kotlin.js.unsafeCast' call
    // Inline function 'kotlin.js.asDynamic' call
    var tmp$ret$3 = [item.i5_1, item.j5_1, item.k5_1, item.l5_1, item.m5_1];
    destination.l(tmp$ret$3);
  }
  // Inline function 'kotlin.collections.toTypedArray' call
  o.profile = copyToArray(destination);
  return o;
}
function planMission$geo(p) {
  // Inline function 'kotlin.arrayOf' call
  // Inline function 'kotlin.js.unsafeCast' call
  // Inline function 'kotlin.js.asDynamic' call
  return [p.a3_1, p.b3_1];
}
function planMission$num(v, standard) {
  var tmp;
  if (v == null) {
    tmp = standard;
  } else {
    // Inline function 'kotlin.js.unsafeCast' call
    tmp = v;
  }
  return tmp;
}
function terrain$ints(a) {
  var tmp;
  if (a == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.js.unsafeCast' call
    tmp = toIntArray(a);
  }
  return tmp;
}
//region block: init
Companion_instance = new Companion();
Planner_instance = new Planner();
Companion_instance_0 = new Companion_0();
lastSource = null;
last = null;
//endregion
//region block: exports
export {
  planMission as planMission,
};
//endregion

