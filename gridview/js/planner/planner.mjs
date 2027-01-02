import {
  protoOf180f3jzyo7rfj as protoOf,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  equals2au1ep9vhcato as equals,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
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
  copyToArray2j022khrow2yi as copyToArray,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var hypot = Math.hypot;
//endregion
//region block: pre-declaration
initMetadataForClass(LatLon, 'LatLon');
initMetadataForClass(Vec, 'Vec');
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
//endregion
function radians(deg) {
  return deg / 180.0 * 3.141592653589793;
}
function degrees(rad) {
  return rad * 180.0 / 3.141592653589793;
}
function LatLon(lat, lon) {
  this.u2_1 = lat;
  this.v2_1 = lon;
}
protoOf(LatLon).toString = function () {
  return 'LatLon(lat=' + this.u2_1 + ', lon=' + this.v2_1 + ')';
};
protoOf(LatLon).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LatLon))
    return false;
  var tmp0_other_with_cast = other instanceof LatLon ? other : THROW_CCE();
  if (!equals(this.u2_1, tmp0_other_with_cast.u2_1))
    return false;
  if (!equals(this.v2_1, tmp0_other_with_cast.v2_1))
    return false;
  return true;
};
function Vec(x, y) {
  this.w2_1 = x;
  this.x2_1 = y;
}
protoOf(Vec).y2 = function (o) {
  return new Vec(this.w2_1 + o.w2_1, this.x2_1 + o.x2_1);
};
protoOf(Vec).z2 = function (o) {
  return new Vec(this.w2_1 - o.w2_1, this.x2_1 - o.x2_1);
};
protoOf(Vec).a3 = function (k) {
  return new Vec(this.w2_1 * k, this.x2_1 * k);
};
protoOf(Vec).b3 = function (o) {
  return this.w2_1 * o.w2_1 + this.x2_1 * o.x2_1;
};
protoOf(Vec).c3 = function () {
  var tmp0 = this.w2_1;
  // Inline function 'kotlin.math.hypot' call
  var y = this.x2_1;
  return hypot(tmp0, y);
};
protoOf(Vec).toString = function () {
  return 'Vec(x=' + this.w2_1 + ', y=' + this.x2_1 + ')';
};
protoOf(Vec).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Vec))
    return false;
  var tmp0_other_with_cast = other instanceof Vec ? other : THROW_CCE();
  if (!equals(this.w2_1, tmp0_other_with_cast.w2_1))
    return false;
  if (!equals(this.x2_1, tmp0_other_with_cast.x2_1))
    return false;
  return true;
};
function LocalFrame(origin) {
  this.d3_1 = origin;
  this.e3_1 = 111132.0;
  var tmp = this;
  // Inline function 'kotlin.math.cos' call
  var x = radians(this.d3_1.u2_1);
  tmp.f3_1 = 111320.0 * Math.cos(x);
}
protoOf(LocalFrame).g3 = function (p) {
  return new Vec((p.v2_1 - this.d3_1.v2_1) * this.f3_1, (p.u2_1 - this.d3_1.u2_1) * this.e3_1);
};
protoOf(LocalFrame).h3 = function (v) {
  return new LatLon(this.d3_1.u2_1 + v.x2_1 / this.e3_1, this.d3_1.v2_1 + v.w2_1 / this.f3_1);
};
function distance(a, b) {
  return (new LocalFrame(a)).g3(b).c3();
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
  this.i3_1 = 4000;
  var tmp = this;
  // Inline function 'kotlin.math.tan' call
  var x = radians(82.1 / 2);
  tmp.j3_1 = Math.tan(x);
}
protoOf(Mini3Camera).k3 = function (altitude) {
  return 2 * altitude * this.j3_1 * 0.8;
};
protoOf(Mini3Camera).l3 = function (altitude) {
  return 2 * altitude * this.j3_1 * 0.6;
};
protoOf(Mini3Camera).m3 = function (altitude) {
  return this.k3(altitude) / 4000 * 100;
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
function Settings(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance) {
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
  this.n3_1 = mode;
  this.o3_1 = altitude;
  this.p3_1 = frontOverlap;
  this.q3_1 = sideOverlap;
  this.r3_1 = angle;
  this.s3_1 = maxSpeed;
  this.t3_1 = photoInterval;
  this.u3_1 = finish;
  this.v3_1 = returnBattery;
  this.w3_1 = maxDistance;
}
protoOf(Settings).x3 = function (mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance) {
  return new Settings(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance);
};
protoOf(Settings).y3 = function (mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance, $super) {
  mode = mode === VOID ? this.n3_1 : mode;
  altitude = altitude === VOID ? this.o3_1 : altitude;
  frontOverlap = frontOverlap === VOID ? this.p3_1 : frontOverlap;
  sideOverlap = sideOverlap === VOID ? this.q3_1 : sideOverlap;
  angle = angle === VOID ? this.r3_1 : angle;
  maxSpeed = maxSpeed === VOID ? this.s3_1 : maxSpeed;
  photoInterval = photoInterval === VOID ? this.t3_1 : photoInterval;
  finish = finish === VOID ? this.u3_1 : finish;
  returnBattery = returnBattery === VOID ? this.v3_1 : returnBattery;
  maxDistance = maxDistance === VOID ? this.w3_1 : maxDistance;
  return $super === VOID ? this.x3(mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance) : $super.x3.call(this, mode, altitude, frontOverlap, sideOverlap, angle, maxSpeed, photoInterval, finish, returnBattery, maxDistance);
};
protoOf(Settings).toString = function () {
  return 'Settings(mode=' + this.n3_1.toString() + ', altitude=' + this.o3_1 + ', frontOverlap=' + this.p3_1 + ', sideOverlap=' + this.q3_1 + ', angle=' + this.r3_1 + ', maxSpeed=' + this.s3_1 + ', photoInterval=' + this.t3_1 + ', finish=' + this.u3_1.toString() + ', returnBattery=' + this.v3_1 + ', maxDistance=' + this.w3_1 + ')';
};
protoOf(Settings).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Settings))
    return false;
  var tmp0_other_with_cast = other instanceof Settings ? other : THROW_CCE();
  if (!this.n3_1.equals(tmp0_other_with_cast.n3_1))
    return false;
  if (!equals(this.o3_1, tmp0_other_with_cast.o3_1))
    return false;
  if (!equals(this.p3_1, tmp0_other_with_cast.p3_1))
    return false;
  if (!equals(this.q3_1, tmp0_other_with_cast.q3_1))
    return false;
  if (!equals(this.r3_1, tmp0_other_with_cast.r3_1))
    return false;
  if (!equals(this.s3_1, tmp0_other_with_cast.s3_1))
    return false;
  if (!equals(this.t3_1, tmp0_other_with_cast.t3_1))
    return false;
  if (!this.u3_1.equals(tmp0_other_with_cast.u3_1))
    return false;
  if (!(this.v3_1 === tmp0_other_with_cast.v3_1))
    return false;
  if (!equals(this.w3_1, tmp0_other_with_cast.w3_1))
    return false;
  return true;
};
function Waypoint(at, altitude, heading, pitch, photo, hover) {
  heading = heading === VOID ? null : heading;
  pitch = pitch === VOID ? -45.0 : pitch;
  photo = photo === VOID ? true : photo;
  hover = hover === VOID ? 0.0 : hover;
  this.z3_1 = at;
  this.a4_1 = altitude;
  this.b4_1 = heading;
  this.c4_1 = pitch;
  this.d4_1 = photo;
  this.e4_1 = hover;
}
protoOf(Waypoint).toString = function () {
  return 'Waypoint(at=' + this.z3_1.toString() + ', altitude=' + this.a4_1 + ', heading=' + this.b4_1 + ', pitch=' + this.c4_1 + ', photo=' + this.d4_1 + ', hover=' + this.e4_1 + ')';
};
protoOf(Waypoint).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Waypoint))
    return false;
  var tmp0_other_with_cast = other instanceof Waypoint ? other : THROW_CCE();
  if (!this.z3_1.equals(tmp0_other_with_cast.z3_1))
    return false;
  if (!equals(this.a4_1, tmp0_other_with_cast.a4_1))
    return false;
  if (!equals(this.b4_1, tmp0_other_with_cast.b4_1))
    return false;
  if (!equals(this.c4_1, tmp0_other_with_cast.c4_1))
    return false;
  if (!(this.d4_1 === tmp0_other_with_cast.d4_1))
    return false;
  if (!equals(this.e4_1, tmp0_other_with_cast.e4_1))
    return false;
  return true;
};
function PhotoLine(start, end, yaw, gimbalPitch, photoSpacing, speed, pass, altitude, photo, hover, isPoint) {
  photo = photo === VOID ? true : photo;
  hover = hover === VOID ? 0.0 : hover;
  isPoint = isPoint === VOID ? false : isPoint;
  this.f4_1 = start;
  this.g4_1 = end;
  this.h4_1 = yaw;
  this.i4_1 = gimbalPitch;
  this.j4_1 = photoSpacing;
  this.k4_1 = speed;
  this.l4_1 = pass;
  this.m4_1 = altitude;
  this.n4_1 = photo;
  this.o4_1 = hover;
  this.p4_1 = isPoint;
}
protoOf(PhotoLine).c3 = function () {
  return distance(this.f4_1, this.g4_1);
};
protoOf(PhotoLine).q4 = function () {
  var tmp;
  if (!this.n4_1) {
    tmp = 0;
  } else if (this.p4_1) {
    tmp = 1;
  } else {
    // Inline function 'kotlin.math.floor' call
    var x = this.c3() / this.j4_1 + 1.0E-6;
    var tmp$ret$0 = Math.floor(x);
    tmp = numberToInt(tmp$ret$0) + 1 | 0;
  }
  return tmp;
};
protoOf(PhotoLine).toString = function () {
  return 'PhotoLine(start=' + this.f4_1.toString() + ', end=' + this.g4_1.toString() + ', yaw=' + this.h4_1 + ', gimbalPitch=' + this.i4_1 + ', photoSpacing=' + this.j4_1 + ', speed=' + this.k4_1 + ', pass=' + this.l4_1 + ', altitude=' + this.m4_1 + ', photo=' + this.n4_1 + ', hover=' + this.o4_1 + ', isPoint=' + this.p4_1 + ')';
};
protoOf(PhotoLine).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof PhotoLine))
    return false;
  var tmp0_other_with_cast = other instanceof PhotoLine ? other : THROW_CCE();
  if (!this.f4_1.equals(tmp0_other_with_cast.f4_1))
    return false;
  if (!this.g4_1.equals(tmp0_other_with_cast.g4_1))
    return false;
  if (!equals(this.h4_1, tmp0_other_with_cast.h4_1))
    return false;
  if (!equals(this.i4_1, tmp0_other_with_cast.i4_1))
    return false;
  if (!equals(this.j4_1, tmp0_other_with_cast.j4_1))
    return false;
  if (!equals(this.k4_1, tmp0_other_with_cast.k4_1))
    return false;
  if (!(this.l4_1 === tmp0_other_with_cast.l4_1))
    return false;
  if (!equals(this.m4_1, tmp0_other_with_cast.m4_1))
    return false;
  if (!(this.n4_1 === tmp0_other_with_cast.n4_1))
    return false;
  if (!equals(this.o4_1, tmp0_other_with_cast.o4_1))
    return false;
  if (!(this.p4_1 === tmp0_other_with_cast.p4_1))
    return false;
  return true;
};
function Plan(area, settings, lines) {
  this.r4_1 = area;
  this.s4_1 = settings;
  this.t4_1 = lines;
  var tmp = this;
  // Inline function 'kotlin.collections.sumOf' call
  var sum_0 = 0;
  var _iterator__ex2g4s = this.t4_1.b();
  while (_iterator__ex2g4s.c()) {
    var element = _iterator__ex2g4s.d();
    var tmp_0 = sum_0;
    // Inline function 'se.gridview.core.Plan.photos.<anonymous>' call
    sum_0 = tmp_0 + element.q4() | 0;
  }
  tmp.u4_1 = sum_0;
  var tmp_1 = this;
  // Inline function 'kotlin.collections.sumOf' call
  var sum_1 = 0;
  var _iterator__ex2g4s_0 = this.t4_1.b();
  while (_iterator__ex2g4s_0.c()) {
    var element_0 = _iterator__ex2g4s_0.d();
    var tmp_2 = sum_1;
    // Inline function 'se.gridview.core.Plan.distance.<anonymous>' call
    sum_1 = tmp_2 + element_0.c3();
  }
  var tmp_3 = sum_1;
  var tmp2 = this.t4_1;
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
      var tmp$ret$6 = distance(a.g4_1, next.f4_1);
      result.h(tmp$ret$6);
      current = next;
    }
    tmp$ret$4 = result;
  }
  tmp_1.v4_1 = tmp_3 + sum(tmp$ret$4);
  this.w4_1 = this.s4_1.n3_1.equals(Mode_ROUTE_getInstance());
  this.x4_1 = this.w4_1 ? 0.0 : polygonArea(this.r4_1);
  var tmp_4 = this;
  // Inline function 'kotlin.collections.maxOf' call
  var iterator_0 = this.t4_1.b();
  if (!iterator_0.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Plan.top.<anonymous>' call
  var maxValue = iterator_0.d().m4_1;
  while (iterator_0.c()) {
    // Inline function 'se.gridview.core.Plan.top.<anonymous>' call
    var v = iterator_0.d().m4_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a_0 = maxValue;
    maxValue = Math.max(a_0, v);
  }
  tmp_4.y4_1 = maxValue;
  var tmp_5 = this;
  // Inline function 'kotlin.collections.sumOf' call
  var sum_2 = 0;
  var _iterator__ex2g4s_1 = this.t4_1.b();
  while (_iterator__ex2g4s_1.c()) {
    var element_1 = _iterator__ex2g4s_1.d();
    var tmp_6 = sum_2;
    // Inline function 'se.gridview.core.Plan.seconds.<anonymous>' call
    sum_2 = tmp_6 + (element_1.c3() / element_1.k4_1 + element_1.o4_1 + (element_1.p4_1 && !element_1.n4_1 && element_1.o4_1 === 0.0 ? 1.0 : 6.0));
  }
  var tmp_7 = sum_2;
  var tmp2_0 = this.t4_1;
  var tmp$ret$13;
  $l$block_0: {
    // Inline function 'kotlin.collections.zipWithNext' call
    var iterator_1 = tmp2_0.b();
    if (!iterator_1.c()) {
      tmp$ret$13 = emptyList();
      break $l$block_0;
    }
    // Inline function 'kotlin.collections.mutableListOf' call
    var result_0 = ArrayList_init_$Create$();
    var current_0 = iterator_1.d();
    while (iterator_1.c()) {
      var next_0 = iterator_1.d();
      // Inline function 'se.gridview.core.Plan.seconds.<anonymous>' call
      var a_1 = current_0;
      var tmp1 = distance(a_1.g4_1, next_0.f4_1) / this.c5(next_0);
      // Inline function 'kotlin.math.abs' call
      var x = a_1.m4_1 - next_0.m4_1;
      // Inline function 'kotlin.math.max' call
      var b = Math.abs(x) / 1.5;
      var tmp$ret$17 = Math.max(tmp1, b);
      result_0.h(tmp$ret$17);
      current_0 = next_0;
    }
    tmp$ret$13 = result_0;
  }
  tmp_5.z4_1 = tmp_7 + sum(tmp$ret$13) + 2 * this.y4_1 / 2.0 + 60.0;
  var tmp_8 = this;
  // Inline function 'kotlin.math.ceil' call
  var x_0 = this.z4_1 / 1200.0;
  var tmp$ret$18 = Math.ceil(x_0);
  tmp_8.a5_1 = numberToInt(tmp$ret$18);
  this.b5_1 = Mini3Camera_getInstance().m3(this.s4_1.o3_1);
}
protoOf(Plan).c5 = function (l) {
  return l.p4_1 ? l.k4_1 : 6.0;
};
protoOf(Plan).toString = function () {
  return 'Plan(area=' + toString(this.r4_1) + ', settings=' + this.s4_1.toString() + ', lines=' + toString(this.t4_1) + ')';
};
protoOf(Plan).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Plan))
    return false;
  var tmp0_other_with_cast = other instanceof Plan ? other : THROW_CCE();
  if (!equals(this.r4_1, tmp0_other_with_cast.r4_1))
    return false;
  if (!this.s4_1.equals(tmp0_other_with_cast.s4_1))
    return false;
  if (!equals(this.t4_1, tmp0_other_with_cast.t4_1))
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
    var tmp$ret$0 = f.g3(item);
    destination.h(tmp$ret$0);
  }
  var p = destination;
  // Inline function 'kotlin.collections.sumOf' call
  var sum = 0;
  var progression = get_indices(p);
  var inductionVariable = progression.e2_1;
  var last = progression.f2_1;
  if (inductionVariable <= last)
    do {
      var element = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp = sum;
      // Inline function 'se.gridview.core.polygonArea.<anonymous>' call
      var i = element;
      var a = p.f(i);
      var b = p.f((i + 1 | 0) % p.e() | 0);
      sum = tmp + (a.w2_1 * b.x2_1 - b.w2_1 * a.x2_1);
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
      if (!isFinite(element.u2_1) || !isFinite(element.v2_1)) {
        tmp_1 = true;
      } else {
        // Inline function 'kotlin.math.abs' call
        var x = element.u2_1;
        tmp_1 = Math.abs(x) > 85;
      }
      if (tmp_1) {
        tmp_0 = true;
      } else {
        // Inline function 'kotlin.math.abs' call
        var x_0 = element.v2_1;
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
  check($this, 'Farten', s.s3_1, 1.0, 10.0, 'm/s');
  check($this, 'Batterigr\xE4nsen', s.v3_1, 20.0, 80.0, '%');
  check($this, 'L\xE4ngsta avst\xE5ndet', s.w3_1, 50.0, 2000.0, 'm');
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
          if (element.z2(element_0).c3() > 2000.0) {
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
  var inductionVariable = this_0.e2_1;
  var last = this_0.f2_1;
  if (inductionVariable <= last)
    do {
      var item = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>' call
      var i = item;
      var d = poly.f((i + 1 | 0) % poly.e() | 0).z2(poly.f(i));
      var tmp0 = d.w2_1;
      // Inline function 'kotlin.math.atan2' call
      var x = d.x2_1;
      var tmp$ret$0 = Math.atan2(tmp0, x);
      var tmp$ret$1 = degrees(tmp$ret$0);
      destination.h(tmp$ret$1);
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
    var maxValue = iterator_0.d().b3(across);
    while (iterator_0.c()) {
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var v = iterator_0.d().b3(across);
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
    var minValue = iterator_1.d().b3(across);
    while (iterator_1.c()) {
      // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
      var v_0 = iterator_1.d().b3(across);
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
      var maxValue_0 = iterator_2.d().b3(across_0);
      while (iterator_2.c()) {
        // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
        var v_1 = iterator_2.d().b3(across_0);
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
      var minValue_1 = iterator_3.d().b3(across_0);
      while (iterator_3.c()) {
        // Inline function 'se.gridview.core.Planner.bestAngle.<anonymous>.<anonymous>' call
        var v_2 = iterator_3.d().b3(across_0);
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
    var tmp$ret$0 = new Vec(item.b3(across), item.b3(along));
    destination.h(tmp$ret$0);
  }
  var p = destination;
  var spacing = Mini3Camera_getInstance().k3(s.o3_1) * (1 - side);
  var photoSpacing = Mini3Camera_getInstance().l3(s.o3_1) * (1 - front);
  var tmp2 = s.s3_1;
  // Inline function 'kotlin.math.min' call
  var b = photoSpacing / s.t3_1;
  var speed = Math.min(tmp2, b);
  // Inline function 'kotlin.collections.minOf' call
  var iterator = p.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
  var minValue = iterator.d().w2_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
    var v = iterator.d().w2_1;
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
  var maxValue = iterator_0.d().w2_1;
  while (iterator_0.c()) {
    // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
    var v_0 = iterator_0.d().w2_1;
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
  var lead = oblique ? s.o3_1 : photoSpacing;
  // Inline function 'kotlin.collections.mapNotNull' call
  var tmp0 = until(0, n);
  // Inline function 'kotlin.collections.mapNotNullTo' call
  var destination_0 = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.forEach' call
  var inductionVariable = tmp0.e2_1;
  var last = tmp0.f2_1;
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
        tmp = new Triple(x_0, tmp0_safe_receiver.s2_1, tmp0_safe_receiver.t2_1);
      }
      var tmp0_safe_receiver_0 = tmp;
      if (tmp0_safe_receiver_0 == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        // Inline function 'kotlin.collections.mapNotNullTo.<anonymous>.<anonymous>' call
        destination_0.h(tmp0_safe_receiver_0);
      }
    }
     while (!(element === last));
  var spans = destination_0;
  var variants = listOf([pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, false, false), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, false, true), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, true, false), pass$build(spans, lead, photoSpacing, oblique, angle, gimbal, speed, pass, s, frame, across, along, true, true)]);
  var tmp0_safe_receiver_1 = lastOrNull(out);
  var from = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.g4_1;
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
      var minValue_0 = distance(from, first(it).f4_1);
      do {
        var e = iterator_1.d();
        // Inline function 'se.gridview.core.Planner.pass.<anonymous>' call
        var v_1 = distance(from, first(e).f4_1);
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
      var containsArg = u.w2_1;
      if (a <= containsArg ? containsArg <= b : false) {
        // Inline function 'kotlin.collections.plusAssign' call
        var element = u.x2_1;
        ys.h(element);
      }
      var _iterator__ex2g4s = listOf([a, b]).b();
      while (_iterator__ex2g4s.c()) {
        var x = _iterator__ex2g4s.d();
        if (!(u.w2_1 < x === v.w2_1 < x)) {
          // Inline function 'kotlin.collections.plusAssign' call
          var element_0 = u.x2_1 + (v.x2_1 - u.x2_1) * (x - u.w2_1) / (v.w2_1 - u.w2_1);
          ys.h(element_0);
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
  return $frame.h3(across.a3(x).y2(along.a3(y)));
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
    var x = item.p2();
    var lo = item.q2();
    var hi = item.r2();
    var forward = !((i % 2 | 0) === 0 === flipDir);
    var a = forward ? lo - lead : hi + lead;
    var b = forward ? hi + photoSpacing : lo - photoSpacing;
    var yaw = oblique && !forward ? $angle + 180 : $angle;
    var tmp$ret$0 = new PhotoLine(pass$world($frame, across, along, x, a), pass$world($frame, across, along, x, b), wrap180(yaw), $gimbal, photoSpacing, speed, $pass, $s.o3_1);
    destination.h(tmp$ret$0);
  }
  return destination;
}
function selfIntersects$side(a, b, c) {
  return (b.w2_1 - a.w2_1) * (c.x2_1 - a.x2_1) - (b.x2_1 - a.x2_1) * (c.w2_1 - a.w2_1);
}
function Planner() {
  this.d5_1 = -85.0;
  this.e5_1 = -45.0;
}
protoOf(Planner).f5 = function (area, s) {
  checkPlaces(this, area);
  if (area.e() < 3)
    throw new PlanError('Rita minst tre punkter.');
  check(this, 'H\xF6jden', s.o3_1, 15.0, 130.0, 'm');
  check(this, '\xD6verlappet l\xE4ngs str\xE5ken', s.p3_1 * 100, 50.0, 95.0, '%');
  check(this, '\xD6verlappet mellan str\xE5ken', s.q3_1 * 100, 50.0, 95.0, '%');
  checkFlight(this, s);
  check(this, 'Fotointervallet', s.t3_1, 2.0, 30.0, 's');
  var frame = new LocalFrame(area.f(0));
  // Inline function 'kotlin.collections.map' call
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(area, 10));
  var _iterator__ex2g4s = area.b();
  while (_iterator__ex2g4s.c()) {
    var item = _iterator__ex2g4s.d();
    // Inline function 'se.gridview.core.Planner.plan.stub_for_inlining' call
    var tmp$ret$0 = frame.g3(item);
    destination.h(tmp$ret$0);
  }
  var poly = destination;
  if (selfIntersects(this, poly))
    throw new PlanError('Omr\xE5dets kanter korsar varandra. Flytta en punkt.');
  checkExtent(this, poly);
  if (polygonArea(area) < 25)
    throw new PlanError('Omr\xE5det \xE4r f\xF6r litet.');
  var tmp0_elvis_lhs = s.r3_1;
  var angle = tmp0_elvis_lhs == null ? bestAngle(this, poly) : tmp0_elvis_lhs;
  // Inline function 'kotlin.collections.mutableListOf' call
  var lines = ArrayList_init_$Create$();
  switch (s.n3_1.k_1) {
    case 0:
      pass(this, frame, poly, s, angle, s.p3_1, s.q3_1, -85.0, lines, 0);
      break;
    case 1:
      // Inline function 'kotlin.math.max' call

      var b = s.p3_1 - 0.1;
      var tmp$ret$4 = Math.max(0.6, b);
      pass(this, frame, poly, s, angle, tmp$ret$4, 0.6, -85.0, lines, 0);
      pass(this, frame, poly, s, angle, s.p3_1, s.q3_1, -45.0, lines, 1);
      pass(this, frame, poly, s, angle + 90, s.p3_1, s.q3_1, -45.0, lines, 2);
      break;
    case 2:
      throw new PlanError('Rutten saknar punkter.');
    default:
      noWhenBranchMatchedException();
      break;
  }
  return new Plan(area, s, lines);
};
protoOf(Planner).g5 = function (points, s) {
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
    var tmp$ret$0 = item.z3_1;
    destination.h(tmp$ret$0);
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
    var tmp$ret$3 = frame.g3(item_0);
    destination_0.h(tmp$ret$3);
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
    check(Planner_instance, 'H\xF6jden vid ' + name, item_1.a4_1, 5.0, 130.0, 'm');
    check(Planner_instance, 'Kameravinkeln vid ' + name, item_1.c4_1, -90.0, 0.0, 'grader');
    check(Planner_instance, 'V\xE4ntetiden vid ' + name, item_1.e4_1, 0.0, 60.0, 's');
    var tmp0_safe_receiver = item_1.b4_1;
    if ((tmp0_safe_receiver == null ? null : isFinite(tmp0_safe_receiver)) === false)
      throw new PlanError('Kursen vid ' + name + ' \xE4r ogiltig.');
    var leg = i === 0 ? frame.g3(places.f(1)) : frame.g3(item_1.z3_1).z2(frame.g3(places.f(i - 1 | 0)));
    if (leg.c3() > 0.5) {
      var tmp0 = leg.w2_1;
      // Inline function 'kotlin.math.atan2' call
      var x = leg.x2_1;
      var tmp$ret$6 = Math.atan2(tmp0, x);
      course = degrees(tmp$ret$6);
    }
    var tmp1_elvis_lhs = item_1.b4_1;
    var tmp$ret$7 = new PhotoLine(item_1.z3_1, item_1.z3_1, wrap180(tmp1_elvis_lhs == null ? course : tmp1_elvis_lhs), item_1.c4_1, 1.0, s.s3_1, 0, item_1.a4_1, item_1.d4_1, item_1.e4_1, true);
    destination_1.h(tmp$ret$7);
  }
  var lines = destination_1;
  var tmp = Mode_ROUTE_getInstance();
  // Inline function 'kotlin.collections.maxOf' call
  var iterator = points.b();
  if (!iterator.c())
    throw NoSuchElementException_init_$Create$();
  // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
  var maxValue = iterator.d().a4_1;
  while (iterator.c()) {
    // Inline function 'se.gridview.core.Planner.route.<anonymous>' call
    var v = iterator.d().a4_1;
    // Inline function 'kotlin.comparisons.maxOf' call
    var a = maxValue;
    maxValue = Math.max(a, v);
  }
  var tmp$ret$13 = maxValue;
  return new Plan(places, s.y3(tmp, tmp$ret$13), lines);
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
    var s = new Settings(tmp, tmp_0, tmp_1, tmp_2, tmp_3, planMission$num(j.speed, 5.0), VOID, j.finish == 'hover' ? Finish_HOVER_getInstance() : Finish_RETURN_HOME_getInstance(), numberToInt(planMission$num(j.battery, 30.0)), planMission$num(j.distance, 500.0));
    var tmp_4;
    if (mission.type == 'route') {
      var tmp_5 = Planner_instance;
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
        var tmp_6 = item.lat;
        // Inline function 'kotlin.js.unsafeCast' call
        var tmp$ret$3 = item.lon;
        var tmp_7 = new LatLon(tmp_6, tmp$ret$3);
        // Inline function 'kotlin.js.unsafeCast' call
        var tmp_8 = item.alt;
        var tmp_9;
        if (item.heading == null) {
          tmp_9 = null;
        } else {
          // Inline function 'kotlin.js.unsafeCast' call
          tmp_9 = item.heading;
        }
        var tmp$ret$6 = new Waypoint(tmp_7, tmp_8, tmp_9, planMission$num(item.pitch, -45.0), item.photo != false, planMission$num(item.hover, 0.0));
        destination.h(tmp$ret$6);
      }
      tmp_4 = tmp_5.g5(destination, s);
    } else {
      var tmp_10 = Planner_instance;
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
        destination_0.h(tmp$ret$10);
      }
      tmp_4 = tmp_10.f5(destination_0, s);
    }
    var p = tmp_4;
    // Inline function 'kotlin.collections.map' call
    var this_2 = p.t4_1;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_1 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_2, 10));
    var _iterator__ex2g4s = this_2.b();
    while (_iterator__ex2g4s.c()) {
      var item_1 = _iterator__ex2g4s.d();
      // Inline function 'planMission.<anonymous>' call
      var o = {};
      o.a = planMission$geo(item_1.f4_1);
      o.b = planMission$geo(item_1.g4_1);
      o.pass = item_1.l4_1;
      o.alt = item_1.m4_1;
      o.yaw = item_1.h4_1;
      o.pitch = item_1.i4_1;
      destination_1.h(o);
    }
    // Inline function 'kotlin.collections.toTypedArray' call
    out.lines = copyToArray(destination_1);
    out.photos = p.u4_1;
    out.seconds = p.z4_1;
    out.distance = p.v4_1;
    out.area = p.x4_1;
    out.batteries = p.a5_1;
    out.cm = p.b5_1;
    // Inline function 'kotlin.collections.maxOf' call
    var iterator = p.t4_1.b();
    if (!iterator.c())
      throw NoSuchElementException_init_$Create$();
    // Inline function 'planMission.<anonymous>' call
    var maxValue = iterator.d().k4_1;
    while (iterator.c()) {
      // Inline function 'planMission.<anonymous>' call
      var v = iterator.d().k4_1;
      // Inline function 'kotlin.comparisons.maxOf' call
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    out.speed = maxValue;
    out.top = p.y4_1;
    out.warn120 = p.y4_1 > 120.0;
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
function planMission$geo(p) {
  // Inline function 'kotlin.arrayOf' call
  // Inline function 'kotlin.js.unsafeCast' call
  // Inline function 'kotlin.js.asDynamic' call
  return [p.u2_1, p.v2_1];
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
//region block: init
Planner_instance = new Planner();
//endregion
//region block: exports
export {
  planMission as planMission,
};
//endregion

