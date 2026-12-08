import type { Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";
import type { WeeklyHours } from "./lib/hours";
import { ensureSlugs } from "./lib/slugs";
import type { optionGroup } from "./schema";

const h = (hour: number) => hour * 60;
const everyDay = (open: number, close: number, closedDays: number[] = []): WeeklyHours =>
  [0, 1, 2, 3, 4, 5, 6]
    .filter((day) => !closedDays.includes(day))
    .map((day) => ({ day, open, close }));

const FRIDAY = 5;

const zones = [
  { name: "بركة السبع", kind: "city", deliveryFee: 15, polygon: [{ lat: 30.66198, lng: 31.083 }, { lat: 30.659925, lng: 31.095003 }, { lat: 30.654076, lng: 31.105176 }, { lat: 30.645321, lng: 31.111972 }, { lat: 30.634996, lng: 31.114356 }, { lat: 30.624672, lng: 31.111966 }, { lat: 30.615921, lng: 31.105168 }, { lat: 30.610074, lng: 31.094996 }, { lat: 30.60802, lng: 31.083 }, { lat: 30.610074, lng: 31.071004 }, { lat: 30.615921, lng: 31.060832 }, { lat: 30.624672, lng: 31.054034 }, { lat: 30.634996, lng: 31.051644 }, { lat: 30.645321, lng: 31.054028 }, { lat: 30.654076, lng: 31.060824 }, { lat: 30.659925, lng: 31.070997 }] },
  { name: "كفر عليم", kind: "village", deliveryFee: 30, polygon: [{ lat: 30.623591, lng: 31.055 }, { lat: 30.622632, lng: 31.060599 }, { lat: 30.619902, lng: 31.065345 }, { lat: 30.615817, lng: 31.068516 }, { lat: 30.610999, lng: 31.069629 }, { lat: 30.606181, lng: 31.068515 }, { lat: 30.602097, lng: 31.065343 }, { lat: 30.599368, lng: 31.060598 }, { lat: 30.598409, lng: 31.055 }, { lat: 30.599368, lng: 31.049402 }, { lat: 30.602097, lng: 31.044657 }, { lat: 30.606181, lng: 31.041485 }, { lat: 30.610999, lng: 31.040371 }, { lat: 30.615817, lng: 31.041484 }, { lat: 30.619902, lng: 31.044655 }, { lat: 30.622632, lng: 31.049401 }] },
  { name: "الروضة", kind: "village", deliveryFee: 35, polygon: [{ lat: 30.669691, lng: 31.095 }, { lat: 30.668801, lng: 31.100202 }, { lat: 30.666267, lng: 31.104611 }, { lat: 30.662473, lng: 31.107557 }, { lat: 30.657999, lng: 31.108591 }, { lat: 30.653525, lng: 31.107556 }, { lat: 30.649733, lng: 31.104609 }, { lat: 30.647199, lng: 31.1002 }, { lat: 30.646309, lng: 31.095 }, { lat: 30.647199, lng: 31.0898 }, { lat: 30.649733, lng: 31.085391 }, { lat: 30.653525, lng: 31.082444 }, { lat: 30.657999, lng: 31.081409 }, { lat: 30.662473, lng: 31.082443 }, { lat: 30.666267, lng: 31.085389 }, { lat: 30.668801, lng: 31.089798 }] },
  { name: "الغوري", kind: "village", deliveryFee: 35, polygon: [{ lat: 30.631691, lng: 31.05 }, { lat: 30.630801, lng: 31.0552 }, { lat: 30.628267, lng: 31.059607 }, { lat: 30.624473, lng: 31.062552 }, { lat: 30.619999, lng: 31.063585 }, { lat: 30.615525, lng: 31.062551 }, { lat: 30.611733, lng: 31.059606 }, { lat: 30.609199, lng: 31.055198 }, { lat: 30.608309, lng: 31.05 }, { lat: 30.609199, lng: 31.044802 }, { lat: 30.611733, lng: 31.040394 }, { lat: 30.615525, lng: 31.037449 }, { lat: 30.619999, lng: 31.036415 }, { lat: 30.624473, lng: 31.037448 }, { lat: 30.628267, lng: 31.040393 }, { lat: 30.630801, lng: 31.0448 }] },
  { name: "شنتنا الحجر", kind: "village", deliveryFee: 35, polygon: [{ lat: 30.654389, lng: 31.12 }, { lat: 30.653294, lng: 31.126401 }, { lat: 30.650174, lng: 31.131827 }, { lat: 30.645506, lng: 31.135452 }, { lat: 30.639999, lng: 31.136724 }, { lat: 30.634493, lng: 31.13545 }, { lat: 30.629825, lng: 31.131824 }, { lat: 30.626706, lng: 31.126399 }, { lat: 30.625611, lng: 31.12 }, { lat: 30.626706, lng: 31.113601 }, { lat: 30.629825, lng: 31.108176 }, { lat: 30.634493, lng: 31.10455 }, { lat: 30.639999, lng: 31.103276 }, { lat: 30.645506, lng: 31.104548 }, { lat: 30.650174, lng: 31.108173 }, { lat: 30.653294, lng: 31.113599 }] },
  { name: "الشهيد فكري", kind: "village", deliveryFee: 40, polygon: [{ lat: 30.663691, lng: 31.07 }, { lat: 30.662801, lng: 31.075201 }, { lat: 30.660267, lng: 31.07961 }, { lat: 30.656473, lng: 31.082556 }, { lat: 30.651999, lng: 31.08359 }, { lat: 30.647525, lng: 31.082555 }, { lat: 30.643733, lng: 31.079609 }, { lat: 30.641199, lng: 31.0752 }, { lat: 30.640309, lng: 31.07 }, { lat: 30.641199, lng: 31.0648 }, { lat: 30.643733, lng: 31.060391 }, { lat: 30.647525, lng: 31.057445 }, { lat: 30.651999, lng: 31.05641 }, { lat: 30.656473, lng: 31.057444 }, { lat: 30.660267, lng: 31.06039 }, { lat: 30.662801, lng: 31.064799 }] },
  { name: "هورين", kind: "village", deliveryFee: 40, polygon: [{ lat: 30.681691, lng: 31.06 }, { lat: 30.680801, lng: 31.065202 }, { lat: 30.678267, lng: 31.069612 }, { lat: 30.674473, lng: 31.072558 }, { lat: 30.669999, lng: 31.073593 }, { lat: 30.665525, lng: 31.072557 }, { lat: 30.661733, lng: 31.069611 }, { lat: 30.659199, lng: 31.065201 }, { lat: 30.658309, lng: 31.06 }, { lat: 30.659199, lng: 31.054799 }, { lat: 30.661733, lng: 31.050389 }, { lat: 30.665525, lng: 31.047443 }, { lat: 30.669999, lng: 31.046407 }, { lat: 30.674473, lng: 31.047442 }, { lat: 30.678267, lng: 31.050388 }, { lat: 30.680801, lng: 31.054798 }] },
  { name: "طوخ طنبشا", kind: "village", deliveryFee: 40, polygon: [{ lat: 30.629389, lng: 31.11 }, { lat: 30.628294, lng: 31.116399 }, { lat: 30.625174, lng: 31.121824 }, { lat: 30.620506, lng: 31.125448 }, { lat: 30.614999, lng: 31.12672 }, { lat: 30.609493, lng: 31.125446 }, { lat: 30.604825, lng: 31.121821 }, { lat: 30.601706, lng: 31.116397 }, { lat: 30.600611, lng: 31.11 }, { lat: 30.601706, lng: 31.103603 }, { lat: 30.604825, lng: 31.098179 }, { lat: 30.609493, lng: 31.094554 }, { lat: 30.614999, lng: 31.09328 }, { lat: 30.620506, lng: 31.094552 }, { lat: 30.625174, lng: 31.098176 }, { lat: 30.628294, lng: 31.103601 }] },
  { name: "عزبة راتب", kind: "village", deliveryFee: 40, polygon: [{ lat: 30.636691, lng: 31.13 }, { lat: 30.635801, lng: 31.1352 }, { lat: 30.633267, lng: 31.139608 }, { lat: 30.629473, lng: 31.142553 }, { lat: 30.624999, lng: 31.143586 }, { lat: 30.620525, lng: 31.142551 }, { lat: 30.616733, lng: 31.139606 }, { lat: 30.614199, lng: 31.135199 }, { lat: 30.613309, lng: 31.13 }, { lat: 30.614199, lng: 31.124801 }, { lat: 30.616733, lng: 31.120394 }, { lat: 30.620525, lng: 31.117449 }, { lat: 30.624999, lng: 31.116414 }, { lat: 30.629473, lng: 31.117447 }, { lat: 30.633267, lng: 31.120392 }, { lat: 30.635801, lng: 31.1248 }] },
  { name: "كفر هورين", kind: "village", deliveryFee: 40, polygon: [{ lat: 30.689691, lng: 31.052 }, { lat: 30.688801, lng: 31.057203 }, { lat: 30.686267, lng: 31.061613 }, { lat: 30.682473, lng: 31.064559 }, { lat: 30.677999, lng: 31.065594 }, { lat: 30.673525, lng: 31.064558 }, { lat: 30.669733, lng: 31.061611 }, { lat: 30.667199, lng: 31.057201 }, { lat: 30.666309, lng: 31.052 }, { lat: 30.667199, lng: 31.046799 }, { lat: 30.669733, lng: 31.042389 }, { lat: 30.673525, lng: 31.039442 }, { lat: 30.677999, lng: 31.038406 }, { lat: 30.682473, lng: 31.039441 }, { lat: 30.686267, lng: 31.042387 }, { lat: 30.688801, lng: 31.046797 }] },
  { name: "طنبشا", kind: "village", deliveryFee: 45, polygon: [{ lat: 30.62149, lng: 31.098 }, { lat: 30.620463, lng: 31.103999 }, { lat: 30.617538, lng: 31.109084 }, { lat: 30.613162, lng: 31.112481 }, { lat: 30.607999, lng: 31.113674 }, { lat: 30.602837, lng: 31.11248 }, { lat: 30.598461, lng: 31.109082 }, { lat: 30.595537, lng: 31.103997 }, { lat: 30.59451, lng: 31.098 }, { lat: 30.595537, lng: 31.092003 }, { lat: 30.598461, lng: 31.086918 }, { lat: 30.602837, lng: 31.08352 }, { lat: 30.607999, lng: 31.082326 }, { lat: 30.613162, lng: 31.083519 }, { lat: 30.617538, lng: 31.086916 }, { lat: 30.620463, lng: 31.092001 }] },
  { name: "الدبابيبة", kind: "village", deliveryFee: 45, polygon: [{ lat: 30.656691, lng: 31.045 }, { lat: 30.655801, lng: 31.050201 }, { lat: 30.653267, lng: 31.05461 }, { lat: 30.649473, lng: 31.057555 }, { lat: 30.644999, lng: 31.058589 }, { lat: 30.640525, lng: 31.057554 }, { lat: 30.636733, lng: 31.054608 }, { lat: 30.634199, lng: 31.0502 }, { lat: 30.633309, lng: 31.045 }, { lat: 30.634199, lng: 31.0398 }, { lat: 30.636733, lng: 31.035392 }, { lat: 30.640525, lng: 31.032446 }, { lat: 30.644999, lng: 31.031411 }, { lat: 30.649473, lng: 31.032445 }, { lat: 30.653267, lng: 31.03539 }, { lat: 30.655801, lng: 31.039799 }] },
  { name: "كفر الحمادية", kind: "village", deliveryFee: 45, polygon: [{ lat: 30.607591, lng: 31.075 }, { lat: 30.606632, lng: 31.080598 }, { lat: 30.603902, lng: 31.085344 }, { lat: 30.599817, lng: 31.088514 }, { lat: 30.594999, lng: 31.089627 }, { lat: 30.590181, lng: 31.088513 }, { lat: 30.586097, lng: 31.085342 }, { lat: 30.583368, lng: 31.080597 }, { lat: 30.582409, lng: 31.075 }, { lat: 30.583368, lng: 31.069403 }, { lat: 30.586097, lng: 31.064658 }, { lat: 30.590181, lng: 31.061487 }, { lat: 30.594999, lng: 31.060373 }, { lat: 30.599817, lng: 31.061486 }, { lat: 30.603902, lng: 31.064656 }, { lat: 30.606632, lng: 31.069402 }] },
  { name: "ميت أم صالح", kind: "village", deliveryFee: 45, polygon: [{ lat: 30.61349, lng: 31.12 }, { lat: 30.612463, lng: 31.125998 }, { lat: 30.609538, lng: 31.131083 }, { lat: 30.605162, lng: 31.13448 }, { lat: 30.599999, lng: 31.135672 }, { lat: 30.594837, lng: 31.134479 }, { lat: 30.590461, lng: 31.131081 }, { lat: 30.587537, lng: 31.125997 }, { lat: 30.58651, lng: 31.12 }, { lat: 30.587537, lng: 31.114003 }, { lat: 30.590461, lng: 31.108919 }, { lat: 30.594837, lng: 31.105521 }, { lat: 30.599999, lng: 31.104328 }, { lat: 30.605162, lng: 31.10552 }, { lat: 30.609538, lng: 31.108917 }, { lat: 30.612463, lng: 31.114002 }] },
  { name: "ميت فارس", kind: "village", deliveryFee: 45, polygon: [{ lat: 30.677591, lng: 31.115 }, { lat: 30.676632, lng: 31.120602 }, { lat: 30.673902, lng: 31.125351 }, { lat: 30.669817, lng: 31.128524 }, { lat: 30.664999, lng: 31.129637 }, { lat: 30.660181, lng: 31.128522 }, { lat: 30.656097, lng: 31.125349 }, { lat: 30.653368, lng: 31.120601 }, { lat: 30.652409, lng: 31.115 }, { lat: 30.653368, lng: 31.109399 }, { lat: 30.656097, lng: 31.104651 }, { lat: 30.660181, lng: 31.101478 }, { lat: 30.664999, lng: 31.100363 }, { lat: 30.669817, lng: 31.101476 }, { lat: 30.673902, lng: 31.104649 }, { lat: 30.676632, lng: 31.109398 }] },
  { name: "الحلامشة", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.596691, lng: 31.095 }, { lat: 30.595801, lng: 31.100198 }, { lat: 30.593267, lng: 31.104604 }, { lat: 30.589473, lng: 31.107547 }, { lat: 30.584999, lng: 31.108581 }, { lat: 30.580525, lng: 31.107546 }, { lat: 30.576733, lng: 31.104602 }, { lat: 30.574199, lng: 31.100196 }, { lat: 30.573309, lng: 31.095 }, { lat: 30.574199, lng: 31.089804 }, { lat: 30.576733, lng: 31.085398 }, { lat: 30.580525, lng: 31.082454 }, { lat: 30.584999, lng: 31.081419 }, { lat: 30.589473, lng: 31.082453 }, { lat: 30.593267, lng: 31.085396 }, { lat: 30.595801, lng: 31.089802 }] },
  { name: "الحاج داود", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.601691, lng: 31.055 }, { lat: 30.600801, lng: 31.060198 }, { lat: 30.598267, lng: 31.064604 }, { lat: 30.594473, lng: 31.067548 }, { lat: 30.589999, lng: 31.068581 }, { lat: 30.585525, lng: 31.067547 }, { lat: 30.581733, lng: 31.064603 }, { lat: 30.579199, lng: 31.060197 }, { lat: 30.578309, lng: 31.055 }, { lat: 30.579199, lng: 31.049803 }, { lat: 30.581733, lng: 31.045397 }, { lat: 30.585525, lng: 31.042453 }, { lat: 30.589999, lng: 31.041419 }, { lat: 30.594473, lng: 31.042452 }, { lat: 30.598267, lng: 31.045396 }, { lat: 30.600801, lng: 31.049802 }] },
  { name: "جنزور", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.704389, lng: 31.09 }, { lat: 30.703294, lng: 31.096404 }, { lat: 30.700174, lng: 31.101833 }, { lat: 30.695506, lng: 31.10546 }, { lat: 30.689999, lng: 31.106733 }, { lat: 30.684493, lng: 31.105458 }, { lat: 30.679825, lng: 31.101831 }, { lat: 30.676706, lng: 31.096402 }, { lat: 30.675611, lng: 31.09 }, { lat: 30.676706, lng: 31.083598 }, { lat: 30.679825, lng: 31.078169 }, { lat: 30.684493, lng: 31.074542 }, { lat: 30.689999, lng: 31.073267 }, { lat: 30.695506, lng: 31.07454 }, { lat: 30.700174, lng: 31.078167 }, { lat: 30.703294, lng: 31.083596 }] },
  { name: "أبو مشهور", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.587591, lng: 31.11 }, { lat: 30.586632, lng: 31.115597 }, { lat: 30.583902, lng: 31.120341 }, { lat: 30.579817, lng: 31.123511 }, { lat: 30.574999, lng: 31.124624 }, { lat: 30.570181, lng: 31.12351 }, { lat: 30.566097, lng: 31.12034 }, { lat: 30.563368, lng: 31.115596 }, { lat: 30.562409, lng: 31.11 }, { lat: 30.563368, lng: 31.104404 }, { lat: 30.566097, lng: 31.09966 }, { lat: 30.570181, lng: 31.09649 }, { lat: 30.574999, lng: 31.095376 }, { lat: 30.579817, lng: 31.096489 }, { lat: 30.583902, lng: 31.099659 }, { lat: 30.586632, lng: 31.104403 }] },
  { name: "كفر مليج", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.586691, lng: 31.065 }, { lat: 30.585801, lng: 31.070197 }, { lat: 30.583267, lng: 31.074603 }, { lat: 30.579473, lng: 31.077546 }, { lat: 30.574999, lng: 31.078579 }, { lat: 30.570525, lng: 31.077545 }, { lat: 30.566733, lng: 31.074601 }, { lat: 30.564199, lng: 31.070196 }, { lat: 30.563309, lng: 31.065 }, { lat: 30.564199, lng: 31.059804 }, { lat: 30.566733, lng: 31.055399 }, { lat: 30.570525, lng: 31.052455 }, { lat: 30.574999, lng: 31.051421 }, { lat: 30.579473, lng: 31.052454 }, { lat: 30.583267, lng: 31.055397 }, { lat: 30.585801, lng: 31.059803 }] },
  { name: "مليج", kind: "village", deliveryFee: 50, polygon: [{ lat: 30.58349, lng: 31.06 }, { lat: 30.582463, lng: 31.065996 }, { lat: 30.579538, lng: 31.07108 }, { lat: 30.575162, lng: 31.074476 }, { lat: 30.569999, lng: 31.075667 }, { lat: 30.564837, lng: 31.074474 }, { lat: 30.560461, lng: 31.071077 }, { lat: 30.557537, lng: 31.065995 }, { lat: 30.55651, lng: 31.06 }, { lat: 30.557537, lng: 31.054005 }, { lat: 30.560461, lng: 31.048923 }, { lat: 30.564837, lng: 31.045526 }, { lat: 30.569999, lng: 31.044333 }, { lat: 30.575162, lng: 31.045524 }, { lat: 30.579538, lng: 31.04892 }, { lat: 30.582463, lng: 31.054004 }] },
  { name: "كفر نفرة", kind: "village", deliveryFee: 60, polygon: [{ lat: 30.719389, lng: 31.07 }, { lat: 30.718294, lng: 31.076405 }, { lat: 30.715174, lng: 31.081835 }, { lat: 30.710506, lng: 31.085462 }, { lat: 30.704999, lng: 31.086735 }, { lat: 30.699493, lng: 31.085461 }, { lat: 30.694825, lng: 31.081832 }, { lat: 30.691706, lng: 31.076403 }, { lat: 30.690611, lng: 31.07 }, { lat: 30.691706, lng: 31.063597 }, { lat: 30.694825, lng: 31.058168 }, { lat: 30.699493, lng: 31.054539 }, { lat: 30.704999, lng: 31.053265 }, { lat: 30.710506, lng: 31.054538 }, { lat: 30.715174, lng: 31.058165 }, { lat: 30.718294, lng: 31.063595 }] },
  { name: "الرمالي", kind: "village", deliveryFee: 80, polygon: [{ lat: 30.574389, lng: 31.04 }, { lat: 30.573294, lng: 31.046396 }, { lat: 30.570174, lng: 31.051817 }, { lat: 30.565506, lng: 31.055439 }, { lat: 30.559999, lng: 31.05671 }, { lat: 30.554493, lng: 31.055437 }, { lat: 30.549825, lng: 31.051815 }, { lat: 30.546706, lng: 31.046394 }, { lat: 30.545611, lng: 31.04 }, { lat: 30.546706, lng: 31.033606 }, { lat: 30.549825, lng: 31.028185 }, { lat: 30.554493, lng: 31.024563 }, { lat: 30.559999, lng: 31.02329 }, { lat: 30.565506, lng: 31.024561 }, { lat: 30.570174, lng: 31.028183 }, { lat: 30.573294, lng: 31.033604 }] },
  { name: "الجعفرية", kind: "village", deliveryFee: 85, polygon: [{ lat: 30.556188, lng: 31.09 }, { lat: 30.554955, lng: 31.097194 }, { lat: 30.551446, lng: 31.103292 }, { lat: 30.546194, lng: 31.107366 }, { lat: 30.539999, lng: 31.108795 }, { lat: 30.533804, lng: 31.107363 }, { lat: 30.528553, lng: 31.103289 }, { lat: 30.525044, lng: 31.097191 }, { lat: 30.523812, lng: 31.09 }, { lat: 30.525044, lng: 31.082809 }, { lat: 30.528553, lng: 31.076711 }, { lat: 30.533804, lng: 31.072637 }, { lat: 30.539999, lng: 31.071205 }, { lat: 30.546194, lng: 31.072634 }, { lat: 30.551446, lng: 31.076708 }, { lat: 30.554955, lng: 31.082806 }] },
  { name: "مصطاي", kind: "village", deliveryFee: 85, polygon: [{ lat: 30.561188, lng: 31.13 }, { lat: 30.559955, lng: 31.137194 }, { lat: 30.556446, lng: 31.143292 }, { lat: 30.551194, lng: 31.147366 }, { lat: 30.544999, lng: 31.148796 }, { lat: 30.538804, lng: 31.147364 }, { lat: 30.533553, lng: 31.143289 }, { lat: 30.530044, lng: 31.137192 }, { lat: 30.528812, lng: 31.13 }, { lat: 30.530044, lng: 31.122808 }, { lat: 30.533553, lng: 31.116711 }, { lat: 30.538804, lng: 31.112636 }, { lat: 30.544999, lng: 31.111204 }, { lat: 30.551194, lng: 31.112634 }, { lat: 30.556446, lng: 31.116708 }, { lat: 30.559955, lng: 31.122806 }] },
  { name: "كفر هلال", kind: "village", deliveryFee: 90, polygon: [{ lat: 30.736188, lng: 31.04 }, { lat: 30.734955, lng: 31.047207 }, { lat: 30.731446, lng: 31.053317 }, { lat: 30.726194, lng: 31.057398 }, { lat: 30.719999, lng: 31.05883 }, { lat: 30.713804, lng: 31.057396 }, { lat: 30.708553, lng: 31.053313 }, { lat: 30.705044, lng: 31.047205 }, { lat: 30.703812, lng: 31.04 }, { lat: 30.705044, lng: 31.032795 }, { lat: 30.708553, lng: 31.026687 }, { lat: 30.713804, lng: 31.022604 }, { lat: 30.719999, lng: 31.02117 }, { lat: 30.726194, lng: 31.022602 }, { lat: 30.731446, lng: 31.026683 }, { lat: 30.734955, lng: 31.032793 }] },
  { name: "حنون", kind: "village", deliveryFee: 90, polygon: [{ lat: 30.726188, lng: 31.11 }, { lat: 30.724955, lng: 31.117206 }, { lat: 30.721446, lng: 31.123315 }, { lat: 30.716194, lng: 31.127396 }, { lat: 30.709999, lng: 31.128828 }, { lat: 30.703804, lng: 31.127394 }, { lat: 30.698553, lng: 31.123312 }, { lat: 30.695044, lng: 31.117204 }, { lat: 30.693812, lng: 31.11 }, { lat: 30.695044, lng: 31.102796 }, { lat: 30.698553, lng: 31.096688 }, { lat: 30.703804, lng: 31.092606 }, { lat: 30.709999, lng: 31.091172 }, { lat: 30.716194, lng: 31.092604 }, { lat: 30.721446, lng: 31.096685 }, { lat: 30.724955, lng: 31.102794 }] },
  { name: "قويسنا", kind: "city", deliveryFee: 100, polygon: [{ lat: 30.599973, lng: 31.157 }, { lat: 30.597234, lng: 31.172993 }, { lat: 30.589433, lng: 31.186549 }, { lat: 30.577761, lng: 31.195603 }, { lat: 30.563993, lng: 31.198777 }, { lat: 30.550228, lng: 31.195592 }, { lat: 30.53856, lng: 31.186533 }, { lat: 30.530764, lng: 31.172982 }, { lat: 30.528027, lng: 31.157 }, { lat: 30.530764, lng: 31.141018 }, { lat: 30.53856, lng: 31.127467 }, { lat: 30.550228, lng: 31.118408 }, { lat: 30.563993, lng: 31.115223 }, { lat: 30.577761, lng: 31.118397 }, { lat: 30.589433, lng: 31.127451 }, { lat: 30.597234, lng: 31.141007 }] },
  { name: "شبين الكوم", kind: "city", deliveryFee: 100, polygon: [{ lat: 30.594973, lng: 31.01 }, { lat: 30.592234, lng: 31.025992 }, { lat: 30.584433, lng: 31.039547 }, { lat: 30.572761, lng: 31.048601 }, { lat: 30.558993, lng: 31.051775 }, { lat: 30.545228, lng: 31.04859 }, { lat: 30.53356, lng: 31.039532 }, { lat: 30.525764, lng: 31.025981 }, { lat: 30.523027, lng: 31.01 }, { lat: 30.525764, lng: 30.994019 }, { lat: 30.53356, lng: 30.980468 }, { lat: 30.545228, lng: 30.97141 }, { lat: 30.558993, lng: 30.968225 }, { lat: 30.572761, lng: 30.971399 }, { lat: 30.584433, lng: 30.980453 }, { lat: 30.592234, lng: 30.994008 }] },
  { name: "طنطا", kind: "city", deliveryFee: 150, polygon: [{ lat: 30.830966, lng: 31 }, { lat: 30.827542, lng: 31.020039 }, { lat: 30.817791, lng: 31.037024 }, { lat: 30.803199, lng: 31.048366 }, { lat: 30.785989, lng: 31.052342 }, { lat: 30.768783, lng: 31.048349 }, { lat: 30.754199, lng: 31.036999 }, { lat: 30.744455, lng: 31.020022 }, { lat: 30.741034, lng: 31 }, { lat: 30.744455, lng: 30.979978 }, { lat: 30.754199, lng: 30.963001 }, { lat: 30.768783, lng: 30.951651 }, { lat: 30.785989, lng: 30.947658 }, { lat: 30.803199, lng: 30.951634 }, { lat: 30.817791, lng: 30.962976 }, { lat: 30.827542, lng: 30.979961 }] },
  { name: "بنها", kind: "city", deliveryFee: 100, polygon: [{ lat: 30.501973, lng: 31.185 }, { lat: 30.499234, lng: 31.200977 }, { lat: 30.491433, lng: 31.214519 }, { lat: 30.479761, lng: 31.223564 }, { lat: 30.465993, lng: 31.226735 }, { lat: 30.452228, lng: 31.223553 }, { lat: 30.44056, lng: 31.214504 }, { lat: 30.432764, lng: 31.200966 }, { lat: 30.430027, lng: 31.185 }, { lat: 30.432764, lng: 31.169034 }, { lat: 30.44056, lng: 31.155496 }, { lat: 30.452228, lng: 31.146447 }, { lat: 30.465993, lng: 31.143265 }, { lat: 30.479761, lng: 31.146436 }, { lat: 30.491433, lng: 31.155481 }, { lat: 30.499234, lng: 31.169023 }] }
] as const;

const categories = [
  { key: "مطاعم", name: "المطاعم", emoji: "🍔", tint: "#FDE7D9" },
  { key: "pharmacies", name: "الصيدليات", emoji: "💊", tint: "#E6F4F1" },
  { key: "groceries", name: "البقالة", emoji: "🛍️", tint: "#E3EEFB" },
  { key: "flowers", name: "الورود", emoji: "💐", tint: "#FCE7F1" },
  { key: "fruits", name: "الخضروات والفاكهة", emoji: "🥬", tint: "#E8F5E9" },
  { key: "bakery", name: "المخبوزات", emoji: "🍞", tint: "#FDF2E1" },
  { key: "sweets", name: "الحلويات", emoji: "🍰", tint: "#FCE8F1" },
  { key: "cafe", name: "الكافيه", emoji: "☕", tint: "#EFE9E1" },
] as const;

type CategoryKey = "مطاعم" | "pharmacies" | "groceries" | "flowers" | "fruits" | "bakery" | "sweets" | "cafe";
type OptionGroup = Infer<typeof optionGroup>;
type SeedProduct = {
  name: string;
  description: string;
  price: number;
  emoji: string;
  available?: boolean;
  optionGroups?: OptionGroup[];
  productCategory?: string;
};

const extras = (options: [key: string, name: string, priceDelta: number][]): OptionGroup => ({
  key: "extras",
  name: "إضافات",
  min: 0,
  max: options.length,
  options: options.map(([key, name, priceDelta]) => ({ key, name, priceDelta })),
});

// Pizza-style size picker: the base price is the medium size, the large adds the delta.
const sizes = (largeDelta: number): OptionGroup => ({
  key: "size",
  name: "الحجم",
  min: 1,
  max: 1,
  options: [
    { key: "m", name: "وسط M", priceDelta: 0 },
    { key: "l", name: "كبير L", priceDelta: largeDelta },
  ],
});

// Crepe variant picker: the base price is عادي, خضروات adds (or subtracts) the delta.
const vegVariant = (vegDelta: number): OptionGroup => ({
  key: "variant",
  name: "النوع",
  min: 1,
  max: 1,
  options: [
    { key: "plain", name: "عادي", priceDelta: 0 },
    { key: "veg", name: "خضروات", priceDelta: vegDelta },
  ],
});

// Stromboli variant picker: the base price is عادي, وش بيتزا adds the delta.
const toppedVariant = (toppedDelta: number): OptionGroup => ({
  key: "variant",
  name: "النوع",
  min: 1,
  max: 1,
  options: [
    { key: "plain", name: "عادي", priceDelta: 0 },
    { key: "topped", name: "وش بيتزا", priceDelta: toppedDelta },
  ],
});

// Chicken burger picker: سنجل is the base price, دبل adds the delta.
const patty = (doubleDelta: number): OptionGroup => ({
  key: "patty",
  name: "الحجم",
  min: 1,
  max: 1,
  options: [
    { key: "single", name: "سنجل", priceDelta: 0 },
    { key: "double", name: "دبل", priceDelta: doubleDelta },
  ],
});

// Beef burger picker: 100 جم is the base price, 250 جم adds the delta.
const weights = (largeDelta: number): OptionGroup => ({
  key: "size",
  name: "الحجم",
  min: 1,
  max: 1,
  options: [
    { key: "regular", name: "100 جم", priceDelta: 0 },
    { key: "large", name: "250 جم", priceDelta: largeDelta },
  ],
});

const shops: {
  category: CategoryKey;
  name: string;
  description: string;
  emoji: string;
  tint: string;
  kind?: string;
  imageUrl?: string;
  hours: WeeklyHours;
  paused?: boolean;
  minOrder: number;
  prepMinutes: number;
  rating: number;
  sortOrder: number;
  products: SeedProduct[];
}[] = [
  {
    category: "مطاعم",
    name: "جوهر",
    description: "مطعم جوهر المميز",
    emoji: "🍔",
    tint: "#FDE7D9",
    kind: "وجبات سريعة",
    imageUrl: "https://res.cloudinary.com/dofy7vd1y/image/upload/v1774471754/WhatsApp_Image_2026-03-16_at_11.51.55_vvlr31.jpg",
    hours: everyDay(h(12), h(2)),
    minOrder: 50,
    prepMinutes: 25,
    rating: 4.7,
    sortOrder: 1,
    products: [
      { name: "كلاسيك برجر", description: "لحم 150 جم، خس، طماطم، صوص الميدان", price: 85, emoji: "🍔", productCategory: "البرجر", optionGroups: [
        {
          key: "patty",
          name: "عدد القطع",
          min: 1,
          max: 1,
          options: [
            { key: "single", name: "سنجل", priceDelta: 0 },
            { key: "double", name: "دبل", priceDelta: 45 },
          ],
        },
        extras([
          ["cheese", "جبنة شيدر", 10],
          ["bacon", "بيف بيكون", 20],
          ["jalapeno", "هالبينو", 5],
        ]),
      ]},
    ],
  },
  {
    category: "مطاعم",
    name: "فولكانو",
    description: "فولكانو - برجر حار ومميز",
    emoji: "🌋",
    tint: "#FCE3E1",
    kind: "برجر",
    imageUrl: "https://res.cloudinary.com/dofy7vd1y/image/upload/v1774471271/download_1_zh5neh.jpg",
    hours: everyDay(h(10), h(24)),
    minOrder: 60,
    prepMinutes: 30,
    rating: 4.5,
    sortOrder: 2,
    products: [
      { name: "تشكن كلاسيك", description: "قطع فراخ مقرمشة، طماطم، خيار، كابوتشي", price: 110, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "تشيز بارتي", description: "قطع فراخ مقرمشة، شيدر، جبنة أمريكية، طماطم، خيار، كابوتشي", price: 115, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "تشكن تركي", description: "قطع فراخ مقرمشة، رومي مدخن، طماطم، خيار، صوص فولكانو، كابوتشي", price: 115, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "فولكانو دبل تشيز تشكن", description: "قطع فراخ رول محشوة جبنة", price: 190, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "فولكانو دبل السعادة", description: "نص بيف - نص تشكن - طماطم - بصل - صوصات - صوص مدخن", price: 190, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "برجر كلاسيك", description: "قطع لحم صافي، خس، طماطم، بصل", price: 110, emoji: "🍔", productCategory: "برجر لحمة" },
      { name: "تشيز برجر", description: "قطع لحم صافي، خس، طماطم، بصل، شيدر", price: 115, emoji: "🍔", productCategory: "برجر لحمة" },
      { name: "مشروم برجر", description: "قطع لحم صافي، مشروم، خس، طماطم، بصل، شيدر", price: 115, emoji: "🍔", productCategory: "برجر لحمة" },
      { name: "فولكانو دبل تشيز بيف", description: "قطعة برجر، خس، كابوتشي، طماطم، بصل، صوصات", price: 190, emoji: "🍔", productCategory: "برجر لحمة" },
      { name: "تشكن كرسبي", description: "قطع كرسبي، خضار، صوصات، موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "شاورما فراخ", description: "قطع شاورما، خضار، صوصات، موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "تشكن بيتزا", description: "قطع فراخ مقلية ومشوية، صوص الباربيكيو، شيدر، خضار، موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "جراند رول", description: "قطع فراخ رول محشوة جبنة، خضار، صوصات، موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "تشكن هالابينو", description: "قطع استريبس، قطع هالابينو، خضار، صوصات، موزاريلا", price: 110, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "سندوتش مكس شاورما", description: "", price: 110, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "سندوتش شيش", description: "", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "سندوتش مشوي صدور", description: "", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "سندوتش فاهيتا فراخ", description: "", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "شيش طاووق", description: "قطع شيش وراك", price: 200, emoji: "🍢", productCategory: "وجبات سريعة" },
      { name: "تشكن كرانشي", description: "قطع استريبس (حار أو بارد)", price: 200, emoji: "🍗", productCategory: "وجبات سريعة" },
      { name: "كوردن بلو", description: "قطع فراخ رول محشية جبنة", price: 200, emoji: "🍗", productCategory: "وجبات سريعة" },
      { name: "ميكس تشيكن جريل", description: "شرائح صدور، تشكن استريبس", price: 200, emoji: "🍗", productCategory: "وجبات سريعة" },
      { name: "ميكس جريل", description: "قطعة برجر، 2 أصابع كفتة، 2 شرائح صدور", price: 200, emoji: "🍖", productCategory: "وجبات سريعة" },
      { name: "مشوي صدور", description: "قطع فراخ مشوية من الصدور", price: 200, emoji: "🍗", productCategory: "وجبات سريعة" },
      { name: "نجرسكو", description: "(فراخ / لحمة) لقطع الدجاج المشوية أو لحمة مشوية، وايت صوص", price: 145, emoji: "🍝", productCategory: "باستا" },
      { name: "باستا كرانشي", description: "تشكن استريبس، وايت صوص، موزاريلا، زيتون", price: 145, emoji: "🍝", productCategory: "باستا" },
      { name: "باستا ميكس تشكن", description: "تشكن استريبس، شاورما فراخ، وايت صوص، موزاريلا، زيتون", price: 150, emoji: "🍝", productCategory: "باستا" },
      { name: "سندوتش كفتة مشوية", description: "", price: 90, emoji: "🥙", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش هوت دوج موزاريلا", description: "", price: 90, emoji: "🌭", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش شاورما لحمة", description: "", price: 105, emoji: "🥙", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش بطاطس موزاريلا", description: "", price: 65, emoji: "🍟", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش مكس لحوم", description: "", price: 110, emoji: "🥙", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش مكس شاورما لحمة", description: "", price: 110, emoji: "🥙", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش سجق", description: "", price: 90, emoji: "🌭", productCategory: "سندوتشات اللحمة" },
      { name: "سندوتش جمبري مشوي", description: "جمبري، كابوريا، مشروم، خضروات، جبنة، صوصات", price: 130, emoji: "🍤", productCategory: "سندوتشات اللحمة" },
      { name: "بطاطس كلاسيك", description: "", price: 30, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "بطاطس", description: "موزاريلا - شيدر", price: 40, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "بطاطس كرسبي", description: "موزاريلا - شيدر", price: 45, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "بطاطس هالابينو", description: "موزاريلا - شيدر", price: 45, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "باكت بطاطس هوت دوج موزاريلا", description: "", price: 45, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "تشكن فرايز", description: "صوص فولكانو، صوص الباربيكيو، صوص الشيدر مع هالابينو (متاح إضافة هالابينو مع أي صوص)", price: 100, emoji: "🍟", productCategory: "باكيت بطاطس" },
      { name: "مياه صغيرة", description: "", price: 10, emoji: "💧", productCategory: "الإضافات والمشروبات" },
      { name: "كولسلو", description: "", price: 25, emoji: "🥗", productCategory: "الإضافات والمشروبات" },
      { name: "شيدر", description: "", price: 10, emoji: "🧀", productCategory: "الإضافات والمشروبات" },
      { name: "ثومية", description: "", price: 10, emoji: "🧄", productCategory: "الإضافات والمشروبات" },
      { name: "صوصات", description: "رانش - باربيكيو - تشيلي - بيج تيستي", price: 10, emoji: "🥫", productCategory: "الإضافات والمشروبات" },
      { name: "MAXI COLA", description: "", price: 20, emoji: "🥤", productCategory: "الإضافات والمشروبات" },
      { name: "كومبو بطاطس + كانز", description: "", price: 50, emoji: "🍟", productCategory: "الإضافات والمشروبات" },
      { name: "إضافة وش جبنة الكريب", description: "", price: 20, emoji: "🧀", productCategory: "الإضافات والمشروبات" },
      { name: "إضافة لحوم / فراخ", description: "", price: 35, emoji: "🍖", productCategory: "الإضافات والمشروبات" },
      { name: "إضافة موزاريلا", description: "", price: 30, emoji: "🧀", productCategory: "الإضافات والمشروبات" },
      { name: "كريب نوتيلا", description: "", price: 85, emoji: "🍫", productCategory: "ديزيرت" },
      { name: "وافل نوتيلا", description: "", price: 85, emoji: "🧇", productCategory: "ديزيرت" },
      { name: "مرجريتا", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "خضروات / مشروم", description: "فلفل، طماطم، موزاريلا، زيتون، مشروم", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "رومي مدخن / ببيروني", description: "فلفل، طماطم، موزاريلا، زيتون، رومي مدخن، ببيروني", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "كواتر فورماج", description: "موزاريلا، زيتون، جبنة رومي، شيدر", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "لحم مفروم / سجق", description: "لحمة مفرومة أو سجق، فلفل، طماطم، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(10)] },
      { name: "بسطرمة", description: "فلفل، طماطم، بسطرمة، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "سوپر سوبريم", description: "بسطرمة، سوسيس، مفروم، زيتون، مشروم", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "مشكل لحوم", description: "هوت دوج، سلامي، سجق، بسطرمة، فلفل، طماطم، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "كرانشي", description: "استريبس، فلفل، طماطم، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "شاورما (فراخ / شيش)", description: "فلفل، طماطم، قطع شاورما / قطع شيش من الوراك، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "مشكل فراخ", description: "فلفل، طماطم، تشكن استريبس، شاورما فراخ، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن رانش", description: "فلفل، طماطم، تشكن استريبس، صوص رانش، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(40)] },
      { name: "بيتزا 4 سيزون", description: "4 أصناف من اختيارك", price: 200, emoji: "🍕", productCategory: "بيتزا" },
      { name: "فولكانو", description: "فلفل، طماطم، تشكن استريبس، بيبروني، سوسيس، سجق، بسطرمة، صوص باربيكيو، زيتون، موزاريلا", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(40)] },
      { name: "سوسيس", description: "فلفل، طماطم، سوسيس، موزاريلا، زيتون", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "شاورما لحمة", description: "فلفل، طماطم، شاورما لحمة، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن چوليانو", description: "فلفل، طماطم، شرائح فراخ، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن فونچي", description: "فلفل، طماطم، شرائح فراخ، مشروم، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن باربيكيو", description: "فلفل، طماطم، شرائح فراخ، مشروم، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(40)] },
      { name: "بيتزا الترند", description: "فلفل، طماطم، أي صنفين من اختيارك، موزاريلا، زيتون", price: 150, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(40)] },
      { name: "بيتزا جمبري", description: "", price: 180, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(40)] },
      { name: "أطراف محشوة موزاريلا", description: "", price: 30, emoji: "🧀", productCategory: "أطراف محشوة", optionGroups: [sizes(10)] },
      { name: "أطراف محشوة هوت دوج", description: "", price: 35, emoji: "🧀", productCategory: "أطراف محشوة", optionGroups: [sizes(5)] },
      { name: "أطراف محشوة بسطرمة", description: "", price: 35, emoji: "🧀", productCategory: "أطراف محشوة", optionGroups: [sizes(5)] },
      { name: "إضافة موزاريلا على وش البيتزا", description: "", price: 30, emoji: "🧀", productCategory: "أطراف محشوة" },
      { name: "سترامبولي دجاج", description: "شاورما أو شيش أو كرانشي، خضار، موزاريلا", price: 150, emoji: "🥖", productCategory: "سترامبولي" },
      { name: "سترامبولي هوت دوج / سجق / مفروم", description: "قطع من هوت دوج أو السجق أو المفروم، خضار، موزاريلا", price: 140, emoji: "🥖", productCategory: "سترامبولي" },
      { name: "سترامبولي ميكس تشكين", description: "تشكن استريبس، شاورما فراخ، خضار، موزاريلا", price: 150, emoji: "🥖", productCategory: "سترامبولي" },
      { name: "سترامبولي مشكل لحوم", description: "سوسيس، شاورما لحمة، مفروم، سلامي", price: 150, emoji: "🥖", productCategory: "سترامبولي" },
      { name: "سترامبولي جبن / خضراوات", description: "", price: 140, emoji: "🥖", productCategory: "سترامبولي" },
      { name: "ريزو دجاج شاورما / كرانشي", description: "", price: 140, emoji: "🍚", productCategory: "وجبات الريزو" },
      { name: "ريزو شاورما فراخ / لحمة", description: "", price: 140, emoji: "🍚", productCategory: "وجبات الريزو" },
      { name: "ريزو كفتة", description: "", price: 135, emoji: "🍚", productCategory: "وجبات الريزو" },
      { name: "ريزو مكس تشكن", description: "", price: 140, emoji: "🍚", productCategory: "وجبات الريزو" },
      { name: "كريبات بانيه (حار-بارد - مفروم فراخ)", description: "", price: 100, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب كرانشي", description: "تشكن استريبس", price: 110, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب زنجر (حار-بارد)", description: "سلامي + تشكن استريبس", price: 110, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب ناجتس (مفروم فراخ)", description: "", price: 100, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب كوردن بلو", description: "فراخ رول محشية جبن", price: 110, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب فراخ (شاورما / فاهيتا)", description: "", price: 110, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب فراي داي مشروم", description: "", price: 110, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب تشكين هالابينو", description: "تشكن استريبس - شاورما - قطع هالابينو", price: 120, emoji: "🌯", productCategory: "كريب فراخ" },
      { name: "كريب سوسيس", description: "", price: 90, emoji: "🥙", productCategory: "كريبات لحوم" },
      { name: "كريب سجق / كفتة / برجر", description: "", price: 90, emoji: "🥙", productCategory: "كريبات لحوم" },
      { name: "كريب شاورما لحمة / فاهيتا لحمة", description: "", price: 110, emoji: "🥙", productCategory: "كريبات لحوم" },
      { name: "كريب مكس لحوم", description: "", price: 110, emoji: "🥙", productCategory: "كريبات لحوم" },
      { name: "كريب مكس شاورما", description: "", price: 120, emoji: "🥙", productCategory: "كريبات لحوم" },
      { name: "كريب تشيز لافرز", description: "مكس جبن (موزاريلا - شيدر - كابوتشي - فلفل - زيتون)", price: 85, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "كريب بطاطس", description: "مشكل جبن (موزاريلا - شيدر - كابوتشي - فلفل - زيتون)", price: 80, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "ميني كريب - ناجتس / بانيه", description: "", price: 65, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "ميني كريب - شاورما فراخ", description: "", price: 75, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "ميني كريب - سوبر كرانشي", description: "", price: 75, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "ميني كريب", description: "سوسيس / كفتة / سجق", price: 65, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "ميني كريب إنفجار", description: "", price: 80, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "ميني كريب بطاطس", description: "", price: 40, emoji: "🌯", productCategory: "ميني كريب" },
      { name: "كريب فولكانو", description: "تشكن استريبس - تركي مدخن - بطاطس", price: 120, emoji: "🌋", productCategory: "مكس فولكانو" },
      { name: "كريب 1/2 كيلو", description: "تشكن استريبس - بانيه - وش جبنة", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب صاصا", description: "شاورما فراخ - تشكن استريبس - تركي مدخن - صوص مدخن - بطاطس", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب إنفجار", description: "بانيه - شاورما فراخ - استريبس", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب المفترى", description: "قطع شيش طاووق - سوسيس - تشكن استريبس - بطاطس", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب هيرو", description: "استريبس - شاورما - تركي مدخن", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب الترند", description: "3 أصناف من اختيارك", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب الكيلو", description: "استريبس - بانيه - شاورما - كفتة - سوسيس - بطاطس", price: 190, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب الجحيم", description: "كوردن بلو - استريبس - بانيه - بطاطس", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب مكس فراخ", description: "", price: 120, emoji: "🌯", productCategory: "مكس فولكانو" },
      { name: "كريب سي فود", description: "", price: 140, emoji: "🍤", productCategory: "مكس فولكانو" },
      { name: "توربيني فراخ رول", description: "بانيه، شاورما، استريبس، تركي مدخن، بطاطس", price: 140, emoji: "🌯", productCategory: "كريبات التوربيني رول" },
      { name: "توربيني لحمة رول", description: "سوسيس، كفتة، برجر، سلامي، سجق", price: 140, emoji: "🌯", productCategory: "كريبات التوربيني رول" },
      { name: "طبطبة رول", description: "سوسيس، استريبس، خضار، صوصات", price: 140, emoji: "🌯", productCategory: "كريبات التوربيني رول" },
    ],
  },
  {
    category: "مطاعم",
    name: "كاتشب",
    description: "كاتشب - وجبات سريعة ولذيذة",
    emoji: "🍟",
    tint: "#FFF1CC",
    kind: "وجبات سريعة",
    imageUrl: "https://res.cloudinary.com/dofy7vd1y/image/upload/v1774471622/download_2_nhxjwq.jpg",
    hours: everyDay(h(9), h(1)),
    minOrder: 30,
    prepMinutes: 15,
    rating: 4.6,
    sortOrder: 3,
    products: [
      { name: "برجر فراخ", description: "", price: 95, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "بانيه", description: "", price: 95, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "كرسبي", description: "", price: 95, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "شيش طاووق", description: "", price: 95, emoji: "🌯", productCategory: "كريبات الفراخ" },
      { name: "مشوي صدور", description: "", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "فاهيتا فراخ", description: "", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-25)] },
      { name: "شاورما فراخ", description: "", price: 95, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "زنجر", description: "فراخ حارة مقرمشة - جبنة شيدر أمريكان - موزاريلا", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "سوبر كرانشي", description: "فراخ حارة مقرمشة - شرائح رومي مدخن - موزاريلا", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "كوردن بلو", description: "فراخ مقرمشة - لحم مدخن - موزاريلا", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "إيطاليانو", description: "فراخ حارة مقرمشة - شرائح رومي مدخن - شيدر", price: 105, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "كريب كاتشب", description: "فراخ حارة مقرمشة - رومي مدخن - بطاطس - موزاريلا", price: 110, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "ميكس تشكن", description: "بانيه - كرسبي - فراخ مشوية - موزاريلا", price: 110, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "تشكن هالبينو", description: "دجاج حارة مقرمشة - شيدر صوص - شرائح هالبينو - موزاريلا", price: 105, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "جراند رولز", description: "فراخ مقرمشة محشية جبنة فلمنك", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "تشكن تكساس", description: "", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ", optionGroups: [vegVariant(-10)] },
      { name: "تشكن تندوري", description: "", price: 100, emoji: "🌯", productCategory: "كريبات الفراخ" },
      { name: "كريب سجق", description: "", price: 90, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "كريب هوت دوج", description: "", price: 80, emoji: "🌭", productCategory: "كريبات اللحوم" },
      { name: "كريب شاورما لحم", description: "", price: 100, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "كريب فاهيتا لحم", description: "", price: 110, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "كريب مشكل لحوم", description: "", price: 100, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "كفتة", description: "", price: 90, emoji: "🥩", productCategory: "كريبات اللحوم" },
      { name: "كريب دونر كباب", description: "", price: 100, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "كريب كفتة بالخضروات", description: "", price: 85, emoji: "🥙", productCategory: "كريبات اللحوم" },
      { name: "جمبري (مشوي أو مقلي)", description: "", price: 120, emoji: "🍤", productCategory: "كريبات سي فود" },
      { name: "سي فود (مشوي أو مقلي)", description: "", price: 125, emoji: "🍤", productCategory: "كريبات سي فود" },
      { name: "كريب مشكل جبن", description: "", price: 50, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "كريب بطاطس", description: "", price: 50, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "مشكل جبن بالبطاطس", description: "", price: 70, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "كريب مشروم", description: "", price: 70, emoji: "🧀", productCategory: "كريبات الجبن" },
      { name: "كريب نوتيلا", description: "", price: 55, emoji: "🍫", productCategory: "كريبات نوتيلا" },
      { name: "نوتيلا بالموز", description: "", price: 65, emoji: "🍫", productCategory: "كريبات نوتيلا" },
      { name: "نوتيلا كاتشب", description: "", price: 65, emoji: "🍫", productCategory: "كريبات نوتيلا" },
      { name: "مارجريتا", description: "صوص طماطم - جبنة موزاريلا فقط", price: 95, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "خضراوات", description: "", price: 100, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(35)] },
      { name: "مشروم", description: "", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "ميكس جبن", description: "جبنة - موزاريلا - رومي - شيدر", price: 110, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "لحم مفروم", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "هوت دوج", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "سجق", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "بسطرمة", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "بيبروني", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "دونر كباب", description: "شرائح شاورما لحم على الطريقة التركية", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "سوبر سوبريم", description: "لحم مفروم - هوت دوج - بيبروني - مشروم", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "مشكل لحوم", description: "هوت دوج - بيبروني - سجق - بسطرمة", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "فراخ", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "بيتزا شيش طاووق", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "بيتزا شاورما فراخ", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "فاهيتا", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(35)] },
      { name: "كرانشي", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "تشكن باربيكيو", description: "", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن سوبريم", description: "فراخ - مشروم - خضراوات", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "بيتزا ميكس تشكن", description: "قطع فراخ مشوية - كرانشي", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تشكن رانش", description: "صدور فراخ مشوية - صوص رانش اللذيذ", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "كرانشي باربيكيو", description: "صدور فراخ حارة مقرمشة - صوص باربيكيو", price: 145, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "بيتزا إيطاليانو", description: "فراخ مشوية - كرانشي - رومي", price: 145, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "بيتزا كاتشب", description: "رومي - شيدر - فراخ - خضراوات", price: 140, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "تو مكس", description: "أي صنفين من اختيارك", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "تونة", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "جمبري", description: "", price: 155, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(45)] },
      { name: "سي فود", description: "", price: 155, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(50)] },
      { name: "بيتزا رومي مدخن", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "بيتزا تشكن تندوري", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "حشو أطراف موزاريلا", description: "", price: 20, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(10)] },
      { name: "الأطراف هوت دوج", description: "", price: 35, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(15)] },
      { name: "الأطراف كيري", description: "", price: 25, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(15)] },
      { name: "الأطراف مشروم", description: "", price: 30, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(15)] },
      { name: "حشو أطراف بسطرمة", description: "", price: 30, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(15)] },
      { name: "حشو رومي مدخن", description: "", price: 35, emoji: "🧀", productCategory: "حشو أطراف", optionGroups: [sizes(15)] },
      { name: "ساندوتش بانيه", description: "", price: 90, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش كرسبي", description: "", price: 90, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش شيش طاووق", description: "", price: 90, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش مشوي صدور", description: "", price: 95, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش فاهيتا فراخ", description: "قطع فراخ مشوية - خضراوات - زيتون", price: 95, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش سوبر كرانشي", description: "قطع فراخ مقرمشة - رومي مدخن - موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش كوردن بلو", description: "فراخ مقرمشة - لحم مدخن - موزاريلا", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش زنجر", description: "فراخ حارة مقرمشة - شيدر صوص - موزاريلا", price: 100, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش جراند رولز", description: "فراخ مقرمشة محشية فلمنك", price: 95, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش شاورما فراخ", description: "قطع صدور شاورما - ثومية", price: 90, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش إيطاليانو", description: "قطع دجاج حارة مقرمشة - رومي مدخن - شيدر", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش تشكن هالبينو", description: "قطع دجاج حارة مقرمشة - شيدر صوص - شرائح هالبينو", price: 105, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش تندوري", description: "", price: 100, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش شاورما تندوري", description: "", price: 95, emoji: "🥪", productCategory: "سندوتشات الفراخ" },
      { name: "ساندوتش كفتة", description: "", price: 75, emoji: "🥙", productCategory: "سندوتشات اللحوم" },
      { name: "ساندوتش هوت دوج", description: "شرائح هوت دوج ورومي مدخن وموزاريلا", price: 65, emoji: "🌭", productCategory: "سندوتشات اللحوم" },
      { name: "كبدة إسكندراني", description: "", price: 60, emoji: "🥙", productCategory: "سندوتشات اللحوم" },
      { name: "سجق إسكندراني", description: "صابع كامل أو مقطع", price: 75, emoji: "🌭", productCategory: "سندوتشات اللحوم" },
      { name: "ساندوتش دونر كباب", description: "شرائح شاورما لحمة على الطريقة التركية", price: 85, emoji: "🥙", productCategory: "سندوتشات اللحوم" },
      { name: "شاورما لحم كيزر", description: "", price: 45, emoji: "🥙", productCategory: "سندوتشات اللحوم" },
      { name: "شاورما لحم فرنساوي", description: "شاورما لحمة - بطاطس - طحينة", price: 90, emoji: "🥙", productCategory: "سندوتشات اللحوم" },
      { name: "برجر مشروم", description: "", price: 85, emoji: "🍔", productCategory: "سندوتشات اللحوم" },
      { name: "ساندوتش بطاطس سوري", description: "بطاطس فارم فريش وتومية وكاتشب وخيار مخلل", price: 30, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش شاورما فراخ سوري", description: "شرائح شاورما دجاج وتومية وخيار مخلل", price: 90, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش استريس سوري", description: "قطع استريس حارة مقرمشة وخس كابوتشي ومايونيز وكاتشب وخيار مخلل", price: 90, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش شيش طاووق سوري", description: "قطع شيش مشوية وبصل وفلفل ألوان وطماطم مربعات وطحينة وخيار مخلل", price: 90, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش شاورما لحمة سوري", description: "شرائح شاورما لحم - بقدونس - بصل - طماطم - خيار مخلل وطحينة", price: 100, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش كفتة سوري", description: "صوابع كفتة - بقدونس - بصل - طماطم - طحينة - خيار مخلل", price: 80, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش شيش تندوري", description: "", price: 95, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش شاورما تندوري سوري", description: "", price: 95, emoji: "🌯", productCategory: "سندوتشات السوري" },
      { name: "ساندوتش جمبري (مشوي أو مقلي)", description: "", price: 120, emoji: "🍤", productCategory: "سندوتشات سي فوود" },
      { name: "ساندوتش سي فود (مشوي أو مقلي)", description: "", price: 125, emoji: "🍤", productCategory: "سندوتشات سي فوود" },
      { name: "مشكل جبن", description: "", price: 110, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(40)] },
      { name: "فطير سجق شرقي", description: "", price: 120, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(45)] },
      { name: "فطير سجق بلدي", description: "", price: 135, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(55)] },
      { name: "فطير بسطرمة", description: "", price: 120, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(50)] },
      { name: "فطير مشكل لحوم", description: "", price: 130, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(50)] },
      { name: "فراخ بسطرمة كيري", description: "", price: 140, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(60)] },
      { name: "فطير فراخ", description: "", price: 125, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(50)] },
      { name: "فطير تشكن رانش", description: "", price: 135, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(55)] },
      { name: "فطير فراخ كرانشي", description: "", price: 125, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(60)] },
      { name: "فطير مشكل فراخ", description: "", price: 135, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(55)] },
      { name: "فطير جمبري", description: "", price: 150, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(55)] },
      { name: "فطير سي فود", description: "", price: 140, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(60)] },
      { name: "شيش", description: "", price: 125, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(50)] },
      { name: "تو سيزون", description: "", price: 130, emoji: "🥧", productCategory: "فطير حادق", optionGroups: [sizes(40)] },
      { name: "مشكل جبن بالخضروات", description: "", price: 75, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ سجق شرقي", description: "", price: 90, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ سجق بلدي", description: "", price: 115, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ بسطرمة", description: "", price: 90, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ مشكل لحوم", description: "", price: 105, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ فراخ", description: "", price: 120, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ تشكن رانش", description: "", price: 130, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ فراخ كرانشي", description: "", price: 120, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ مشكل فراخ", description: "", price: 130, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "صاروخ جمبري", description: "", price: 135, emoji: "🌯", productCategory: "فطير صاروخ" },
      { name: "بغاشة", description: "", price: 40, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(30)] },
      { name: "كاستر", description: "", price: 50, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(25)] },
      { name: "نوتيلا", description: "", price: 85, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(40)] },
      { name: "شوكولاتة بيضاء", description: "", price: 90, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(35)] },
      { name: "مكس شوكولاتة", description: "", price: 90, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(40)] },
      { name: "لوتس أو بيستاشيو", description: "", price: 100, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(60)] },
      { name: "بلح", description: "", price: 60, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(30)] },
      { name: "فور سيزون", description: "", price: 100, emoji: "🍫", productCategory: "فطير حلو", optionGroups: [sizes(65)] },
      { name: "وجبة شيش طاووق", description: "", price: 140, emoji: "🍗", productCategory: "الوجبات" },
      { name: "وجبة مشوي صدور", description: "", price: 140, emoji: "🍗", productCategory: "الوجبات" },
      { name: "استربس (حار أو بارد)", description: "", price: 140, emoji: "🍗", productCategory: "الوجبات" },
      { name: "وجبة كفتة", description: "", price: 130, emoji: "🍖", productCategory: "الوجبات" },
      { name: "وجبة كرانشي", description: "", price: 150, emoji: "🍗", productCategory: "الوجبات" },
      { name: "ميكس جريل", description: "", price: 150, emoji: "🍖", productCategory: "الوجبات" },
      { name: "وجبة ميكس تشكن", description: "", price: 150, emoji: "🍗", productCategory: "الوجبات" },
      { name: "شيش تندوري", description: "", price: 110, emoji: "🍗", productCategory: "الوجبات" },
      { name: "ريزو فاهيتا", description: "", price: 80, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(20)] },
      { name: "ريزو كرانشي", description: "", price: 80, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(20)] },
      { name: "ريزو كبدة", description: "", price: 70, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(15)] },
      { name: "ريزو شاورما فراخ", description: "", price: 80, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(20)] },
      { name: "ريزو بانيه", description: "", price: 80, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(20)] },
      { name: "ريزو سادة", description: "", price: 25, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(10)] },
      { name: "ريزو دونر كباب", description: "", price: 80, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(20)] },
      { name: "ريزو جمبري مقلي", description: "", price: 95, emoji: "🍚", productCategory: "ريزو", optionGroups: [sizes(25)] },
      { name: "سناك بوكس", description: "2 قطعة دجاج + بطاطس + خبز + صوص", price: 105, emoji: "🍗", productCategory: "البروستد" },
      { name: "دينر بوكس", description: "3 قطعة دجاج + بطاطس + خبز + كول سلو", price: 150, emoji: "🍗", productCategory: "البروستد" },
      { name: "سوبر دينر بوكس", description: "3 قطعة دجاج + بطاطس + خبز + كول سلو + أرز + كانز بيبسي", price: 180, emoji: "🍗", productCategory: "البروستد" },
      { name: "سمارت بوكس", description: "2 قطعة دجاج + 2 قطعة استريبس + أرز + بطاطس + خبز + كول سلو + كانز بيبسي", price: 190, emoji: "🍗", productCategory: "البروستد" },
      { name: "مكس بوكس", description: "2 قطعة دجاج + 4 قطع استريبس + أرز كبير + بطاطس كبير + 2 خبز + كول سلو + كانز بيبسي", price: 275, emoji: "🍗", productCategory: "البروستد" },
      { name: "وجبة التوفير", description: "12 قطعة دجاج + أرز كبير + بطاطس كبير + كول سلو + 4 خبز", price: 550, emoji: "🍗", productCategory: "البروستد" },
      { name: "قطعة بروست", description: "قطعة بروست", price: 40, emoji: "🍗", productCategory: "البروستد" },
      { name: "الوجبة العائلية", description: "15 قطعة دجاج + أرز كبير + بطاطس كبير + كول سلو + 5 خبز", price: 585, emoji: "🍗", productCategory: "البروستد" },
      { name: "الوجبة الإقتصادية", description: "9 قطع بروست - 1 كول سلو - 1 باكت بطاطس لارج - 4 قطع خبز", price: 450, emoji: "🍗", productCategory: "البروستد" },
      { name: "بولونيز", description: "مكرونة قلم - صوص أحمر - لحم مفروم", price: 95, emoji: "🍝", productCategory: "المكرونات" },
      { name: "نجرسكو", description: "مكرونة قلم - صوص أبيض - فراخ - موزاريلا", price: 115, emoji: "🍝", productCategory: "المكرونات" },
      { name: "تشكن الفريدو", description: "مكرونة قلم - صوص أبيض - فراخ - مشروم - موزاريلا - رومي", price: 115, emoji: "🍝", productCategory: "المكرونات" },
      { name: "باستا كرانشي", description: "مكرونة قلم - صوص أبيض - فراخ كرانشي حارة - موزاريلا - رومي", price: 115, emoji: "🍝", productCategory: "المكرونات" },
      { name: "باستا مكس تشكن", description: "مكرونة قلم - صوص أبيض - فراخ كرانشي حارة - فاهيتا فراخ مشوية - موزاريلا", price: 115, emoji: "🍝", productCategory: "المكرونات" },
      { name: "باستا أرابيتا", description: "مكرونة قلم - صوص أبيض - لحم مفروم - موزاريلا", price: 110, emoji: "🍝", productCategory: "المكرونات" },
      { name: "باستا جمبري", description: "مكرونة قلم - صوص أبيض أو أحمر - جمبري - موزاريلا", price: 125, emoji: "🍝", productCategory: "المكرونات" },
      { name: "باستا سي فود", description: "مكرونة قلم - صوص أبيض أو أحمر - جمبري - كابوريا - موزاريلا", price: 135, emoji: "🍝", productCategory: "المكرونات" },
      { name: "مكرونة صوص أحمر عادي", description: "", price: 40, emoji: "🍝", productCategory: "المكرونات" },
      { name: "مكرونة صوص أبيض عادي", description: "", price: 50, emoji: "🍝", productCategory: "المكرونات" },
      { name: "سترومبولي مشكل جبن بالخضراوات", description: "", price: 60, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي سجق", description: "", price: 80, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي لحم مفروم", description: "", price: 85, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي مشكل لحوم", description: "", price: 90, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي هوت دوج", description: "", price: 75, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي مشكل فراخ", description: "", price: 110, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي شيش طاووق", description: "", price: 100, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي كرانشي", description: "", price: 100, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي فاهيتا فراخ", description: "", price: 110, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي جمبري", description: "", price: 130, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي دونر كباب", description: "", price: 100, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي سي فود", description: "", price: 130, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "سترومبولي شاورما فراخ", description: "", price: 95, emoji: "🥖", productCategory: "سترومبولي كالزوني", optionGroups: [toppedVariant(10)] },
      { name: "برجر فراخ مشوي", description: "شرائح برجر فراخ مشوية، خس كابوتشا + مايونيز", price: 75, emoji: "🍔", productCategory: "برجر فراخ", optionGroups: [patty(65)] },
      { name: "جراند تشكن", description: "صوابع صدور الدجاج الحارة المقرمشة - صوص شيدر، شرائح رومي مدخن - خس كابوتشا", price: 100, emoji: "🍔", productCategory: "برجر فراخ", optionGroups: [patty(95)] },
      { name: "ماك تشكن", description: "شريحة برجر فراخ مقلية مقرمشة - شريحة شيدر أمريكان، مايونيز - خس كابوتشا", price: 80, emoji: "🍔", productCategory: "برجر فراخ", optionGroups: [patty(70)] },
      { name: "جريل تشيز تشكن", description: "شرائح صدور الدجاج المشوية، شرائح رومي مدخن، شرائح طماطم - عيش كيزر أو فرنساوى", price: 105, emoji: "🍔", productCategory: "برجر فراخ" },
      { name: "تشكن ميجا", description: "صدور دجاجة كامل مقلي بخلطة كرانشي كاتشب المميزة مع المايونيز وخس الكابوتشا وصوص الشيدر", price: 120, emoji: "🍔", productCategory: "برجر فراخ", optionGroups: [patty(100)] },
      { name: "برجر كلاسيك", description: "", price: 65, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(30)] },
      { name: "برجر جبنة", description: "", price: 75, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(30)] },
      { name: "برجر بيج تيستي", description: "", price: 75, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(30)] },
      { name: "برجر مشروم لحم", description: "مشروم - جبنة شيدر أمريكان", price: 75, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(35)] },
      { name: "برجر كاتشب", description: "لحم مدخن - شيدر صوص - شرائح هالبينو", price: 95, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(20)] },
      { name: "باربيكيو برجر", description: "شريحة لحم مدخن - باربيكيو صوص - شرائح بصل - جبنة شيدر أمريكان", price: 85, emoji: "🍔", productCategory: "برجر لحم", optionGroups: [weights(25)] },
      { name: "برجر دبل", description: "", price: 120, emoji: "🍔", productCategory: "برجر لحم" },
      { name: "قنبلة برجر", description: "", price: 130, emoji: "🍔", productCategory: "برجر لحم" },
      { name: "اسبريسو", description: "", price: 15, emoji: "☕", productCategory: "المشروبات" },
      { name: "دبل اسبريسو", description: "", price: 20, emoji: "☕", productCategory: "المشروبات" },
      { name: "اسبريسو مكاتو", description: "", price: 25, emoji: "☕", productCategory: "المشروبات" },
      { name: "لونجو", description: "", price: 15, emoji: "☕", productCategory: "المشروبات" },
      { name: "فلات وايت", description: "", price: 30, emoji: "☕", productCategory: "المشروبات" },
      { name: "لاتيه ميكاتو", description: "", price: 30, emoji: "☕", productCategory: "المشروبات" },
      { name: "كابتشينو", description: "", price: 30, emoji: "☕", productCategory: "المشروبات" },
      { name: "نسكافيه كراميل", description: "", price: 25, emoji: "☕", productCategory: "المشروبات" },
      { name: "موكا", description: "", price: 30, emoji: "☕", productCategory: "المشروبات" },
      { name: "هوت شوكليت", description: "", price: 30, emoji: "☕", productCategory: "المشروبات" },
      { name: "كول سلو", description: "", price: 35, emoji: "🥗", productCategory: "أصناف جانبية" },
      { name: "بطاطس فارم", description: "", price: 20, emoji: "🍟", productCategory: "أصناف جانبية", optionGroups: [sizes(10)] },
      { name: "بطاطس بالشيدر", description: "", price: 25, emoji: "🍟", productCategory: "أصناف جانبية", optionGroups: [sizes(15)] },
      { name: "بطاطس بالموزاريلا", description: "", price: 25, emoji: "🍟", productCategory: "أصناف جانبية", optionGroups: [sizes(15)] },
      { name: "بطاطس فرسكس", description: "", price: 25, emoji: "🍟", productCategory: "أصناف جانبية", optionGroups: [sizes(15)] },
      { name: "صوصات", description: "ثومية - تكساس - شيدر - رانش - ألف جزيرة - باربيكيو", price: 5, emoji: "🥫", productCategory: "أصناف جانبية" },
      { name: "مخلل", description: "", price: 7, emoji: "🥒", productCategory: "أصناف جانبية", optionGroups: [sizes(8)] },
      { name: "ساندوتش بطاطس", description: "", price: 25, emoji: "🥪", productCategory: "أصناف جانبية" },
      { name: "ساندوتش رومي نار", description: "", price: 30, emoji: "🥪", productCategory: "أصناف جانبية" },
      { name: "مياه", description: "", price: 7, emoji: "💧", productCategory: "أصناف جانبية" },
      { name: "كانز", description: "", price: 20, emoji: "🥤", productCategory: "أصناف جانبية" },
      { name: "لتر بيبسي", description: "", price: 30, emoji: "🥤", productCategory: "أصناف جانبية" },
      { name: "مشروب V", description: "", price: 30, emoji: "🥤", productCategory: "أصناف جانبية" },
      { name: "مكسي كولا", description: "", price: 20, emoji: "🥤", productCategory: "أصناف جانبية" },
      { name: "نوتيلا بالفواكه", description: "", price: 65, emoji: "🧇", productCategory: "الوافل" },
      { name: "لوتس", description: "", price: 80, emoji: "🧇", productCategory: "الوافل" },
      { name: "بيستاكيو", description: "", price: 75, emoji: "🧇", productCategory: "الوافل" },
      { name: "وافل فور سيزون", description: "أربعة صوص من اختيارك", price: 75, emoji: "🧇", productCategory: "الوافل" },
    ],
  },
  {
    category: "مطاعم",
    name: "مكسيكانو",
    description: "مكسيكانو - نكهات مكسيكية",
    emoji: "🌮",
    tint: "#F6E6D6",
    kind: "مكسيكي",
    imageUrl: "https://scontent.faly1-2.fna.fbcdn.net/v/t39.30808-6/657856989_1342281547921183_8981128263191348942_n.jpg?stp=dst-jpg_tt6&cstp=mx960x960&ctp=s960x960&_nc_cat=110&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=6ee11a&_nc_eui2=AeFG-v9VRNLi1uV7G5bJOLNcgddT9LSd4MGB11P0tJ3gwa4YksMhijCKPSNICgZeoOkR_w0SqgfaN_d3qgybYSvh&_nc_ohc=8YQxiKbGvqAQ7kNvwHniIBH&_nc_oc=AdpXPbPH4MDo34mzAzaSTihhyYtjoDhQokJy-kXJ52swvmjv-cMir4QftHNGcQR-OC0&_nc_zt=23&_nc_ht=scontent.faly1-2.fna&_nc_gid=AhmuxkEcuUNALkOlbxe2yg&_nc_ss=7b2a8&oh=00_AQRboprTe_fshP-ydOP8vHFuP8hW24uIonDXnKWXP1o51Q&oe=6AF7B970",
    hours: everyDay(h(13), h(23), [FRIDAY]),
    minOrder: 100,
    prepMinutes: 40,
    rating: 4.8,
    sortOrder: 4,
    products: [
      { name: "كفتة", description: "", price: 40, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "ساندوتش سجق", description: "", price: 40, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "بطاطس", description: "", price: 25, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "بطاطس جبنة", description: "", price: 35, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "كرسبي", description: "", price: 40, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "بانيه", description: "", price: 40, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "ساندوتش شاورما فراخ", description: "", price: 70, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "استريبس", description: "", price: 70, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "ساندوتش جمبري", description: "", price: 85, emoji: "🥙", productCategory: "ساندوتش سوري" },
      { name: "برجر بيج تيست", description: "قطعة برجر + بيج تيست + شرائح طماطم + كابوتش + باربيكيو", price: 95, emoji: "🍔", productCategory: "قسم البرجر" },
      { name: "تشيز برجر", description: "قطعة برجر + شيدر + رانش صوص + كابوتش + طماطم", price: 115, emoji: "🍔", productCategory: "قسم البرجر" },
      { name: "برجر دبل لحمة", description: "قطعة برجر لحم + بيج تيست + شيدر + شرائح طماطم + كابوتش (2)", price: 150, emoji: "🍔", productCategory: "قسم البرجر" },
      { name: "اتشكن هالبينو", description: "دجاج حار + فلفل هالبينو + شيدر + رانش + تركي مدخن + شرائح طماطم + كابوتش", price: 125, emoji: "🍔", productCategory: "قسم البرجر" },
      { name: "قنبلة مكسيكانو", description: "برجر لحم + مفروم + جبنة موزاريلا + صوصات + خضار", price: 130, emoji: "🍔", productCategory: "قسم البرجر" },
      { name: "مارجريتا", description: "", price: 105, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(10)] },
      { name: "هوت دوج", description: "", price: 115, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(15)] },
      { name: "ميكس جبن", description: "", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(15)] },
      { name: "ميكس لحوم", description: "", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "لحم مفروم", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(10)] },
      { name: "سجق", description: "", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(15)] },
      { name: "بيتزا 2 مكس", description: "", price: 170, emoji: "🍕", productCategory: "بيتزا" },
      { name: "ميكس دجاج", description: "", price: 120, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "سوبر كرانشي", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "تشيكين باربيكيو", description: "", price: 130, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "شيش طاووق", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(30)] },
      { name: "فاهيتا دجاج", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "رانش فاهيتا فراخ", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "شاورما فراخ", description: "", price: 125, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "رانش اتشكن", description: "", price: 135, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "سي فوود", description: "", price: 195, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(25)] },
      { name: "جمبري", description: "", price: 175, emoji: "🍕", productCategory: "بيتزا", optionGroups: [sizes(20)] },
      { name: "كالزوني سجق", description: "", price: 120, emoji: "🥖", productCategory: "كالزوني" },
      { name: "كالزوني سي فوود", description: "", price: 195, emoji: "🥖", productCategory: "كالزوني" },
      { name: "كالزوني ميكس دجاج", description: "", price: 140, emoji: "🥖", productCategory: "كالزوني" },
      { name: "كالزوني ميكس لحوم", description: "", price: 140, emoji: "🥖", productCategory: "كالزوني" },
      { name: "بطاطس فارم", description: "", price: 25, emoji: "🍟", productCategory: "المقبلات" },
      { name: "طبق مكسيكانو", description: "", price: 55, emoji: "🍟", productCategory: "المقبلات" },
      { name: "فرايز تكساس", description: "", price: 35, emoji: "🍟", productCategory: "المقبلات" },
      { name: "فرايز شيدر", description: "", price: 35, emoji: "🍟", productCategory: "المقبلات" },
      { name: "فرايز هالبينو", description: "", price: 40, emoji: "🍟", productCategory: "المقبلات" },
      { name: "بانيه حار - بارد (مفروم فراخ)", description: "", price: 70, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب سوبر كرانشي", description: "", price: 85, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب زنجر", description: "", price: 95, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "زنجر سوبريم", description: "", price: 100, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كوردن بلو", description: "", price: 95, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب شاورما فراخ", description: "", price: 95, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب شيش طاووق", description: "", price: 95, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب فاهيتا دجاج", description: "", price: 95, emoji: "🌯", productCategory: "كريب دجاج" },
      { name: "كريب هوت دوج", description: "", price: 85, emoji: "🥙", productCategory: "كريب لحوم" },
      { name: "كريب سجق", description: "", price: 85, emoji: "🥙", productCategory: "كريب لحوم" },
      { name: "برجر", description: "", price: 85, emoji: "🥙", productCategory: "كريب لحوم" },
      { name: "كريب كفتة", description: "", price: 85, emoji: "🥙", productCategory: "كريب لحوم" },
      { name: "كريب بطاطس", description: "", price: 40, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب بطاطس مكس جبن", description: "", price: 50, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب بطاطس مع بانيه أو كرسبي", description: "", price: 55, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب بطاطس مع إستربس", description: "", price: 70, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب بطاطس مع هوت دوج", description: "", price: 55, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب مكس جبن", description: "", price: 50, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كريب مكس جبن كونو", description: "", price: 60, emoji: "🍟", productCategory: "كريب بطاطس" },
      { name: "كوكتيل دجاج", description: "شيش - بانيه - استريبس", price: 95, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "كوكتيل لحوم", description: "كفتة - برجر - سوسيس - شاورما", price: 95, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "العالمي", description: "دجاج كريسبي - سوسيس مدخن - استريبس", price: 90, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "شنغهاي", description: "شيش - فراخ متبلة - استريبس - رومي", price: 90, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "مكسيكانو", description: "استريبس - دجاج كريسبي - شيش طاووق - تركي مدخن - وش كونو", price: 110, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "تايجر كرسبي", description: "استريبس - فراخ كريسبي - بطاطس", price: 95, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "الضربة القاضية", description: "استريبس - بانيه - تركي مدخن - جبنة شيدر - بطاطس", price: 100, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "اللهمجي", description: "استريبس حار - قطع شيش - هوت دوج - بطاطس", price: 110, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "ديناميت", description: "شاورما لحم - كفتة - هوت دوج - سجق", price: 100, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "ميكس هالبيينو", description: "استريبس حار - شيش - صوص هالبيينو حار", price: 100, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "استربس على سوسيس", description: "", price: 100, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "استربس على شاورما", description: "", price: 105, emoji: "🌯", productCategory: "كريب الميكس" },
      { name: "ميكس العملاق (وش كونو)", description: "استربس - شيش طاووق - بانيه - كرسبي - تركي مدخن - سوسيس - بطاطس", price: 140, emoji: "🌯", productCategory: "ميكس العملاق" },
      { name: "جمبري بانيه", description: "", price: 145, emoji: "🍤", productCategory: "كريب سي فود" },
      { name: "جمبري مشوي", description: "", price: 145, emoji: "🍤", productCategory: "كريب سي فود" },
      { name: "كريب سي فوود", description: "", price: 155, emoji: "🍤", productCategory: "كريب سي فود" },
      { name: "سي فود بلس", description: "", price: 170, emoji: "🍤", productCategory: "كريب سي فود" },
      { name: "وجبة عربي", description: "شاورما فراخ أو لحم - بطاطس - مخلل - ثومية", price: 120, emoji: "🍱", productCategory: "الوجبات" },
      { name: "دبل ميكس", description: "شاورما فراخ - لحم - بطاطس - مخلل - ثومية", price: 170, emoji: "🍱", productCategory: "الوجبات" },
      { name: "وجبة شيش طاووق", description: "شيش - بطاطس - خس - مخلل - ثومية - عيش", price: 120, emoji: "🍱", productCategory: "الوجبات" },
      { name: "إضافة صوص رانش", description: "", price: 15, emoji: "🥫", productCategory: "إضافات الكريب" },
      { name: "إضافة صوص شيدر", description: "", price: 15, emoji: "🥫", productCategory: "إضافات الكريب" },
      { name: "إضافة تركي مدخن", description: "", price: 15, emoji: "🧀", productCategory: "إضافات الكريب" },
      { name: "إضافة جبنة رومي", description: "", price: 15, emoji: "🧀", productCategory: "إضافات الكريب" },
      { name: "إضافة جبنة موزاريلا", description: "", price: 15, emoji: "🧀", productCategory: "إضافات الكريب" },
      { name: "إضافة خضروات", description: "", price: 15, emoji: "🥗", productCategory: "إضافات الكريب" },
      { name: "إضافة بانيه", description: "", price: 30, emoji: "🍗", productCategory: "إضافات الكريب" },
      { name: "إضافة كرسبي", description: "", price: 30, emoji: "🍗", productCategory: "إضافات الكريب" },
      { name: "إضافة شيش", description: "", price: 40, emoji: "🍢", productCategory: "إضافات الكريب" },
      { name: "إضافة استربس", description: "", price: 40, emoji: "🍗", productCategory: "إضافات الكريب" },
      { name: "إضافة كوردن بلو", description: "", price: 30, emoji: "🍗", productCategory: "إضافات الكريب" },
      { name: "إضافة صوص تكساس", description: "", price: 15, emoji: "🥫", productCategory: "إضافات الكريب" },
    ],
  },
  {
    category: "مطاعم",
    name: "الأصلى",
    description: "الأصلى - أكل بيتي أصيل",
    emoji: "🍲",
    tint: "#E3EEFB",
    kind: "أكل بيتي",
    imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdolUeSraRvA_n5Bn3XdfSun6c4D7nNu6ePE4Hj4ud2g&s=10",
    hours: everyDay(h(10), h(23)),
    paused: true,
    minOrder: 50,
    prepMinutes: 20,
    rating: 4.4,
    sortOrder: 5,
    products: [
      { name: "مقلوبة", description: "أرز ولحمة وخضار", price: 85, emoji: "🍚", productCategory: "الأطباق الرئيسية" },
    ],
  },
  {
    category: "مطاعم",
    name: "ابو يارا",
    description: "ابو يارا - مشويات ومشروبات",
    emoji: "🍢",
    tint: "#DDF3EA",
    kind: "مشويات",
    imageUrl: "https://api.mat3am.net/assets/2021/12/19/png/ac7ed4db-91cb-4f4a-af8d-1c3037507e72.png",
    hours: everyDay(h(8), h(2)),
    minOrder: 25,
    prepMinutes: 10,
    rating: 4.3,
    sortOrder: 6,
    products: [
      { name: "شيش طاووق", description: "صدور دجاج مشوية", price: 80, emoji: "🍢", productCategory: "المشويات" },
    ],
  },
  {
    category: "مطاعم",
    name: "البرنس",
    description: "البرنس - بيتزا وفطائر",
    emoji: "🐟",
    tint: "#FBE4EE",
    kind: "أسماك",
    hours: everyDay(h(10), h(23)),
    minOrder: 50,
    prepMinutes: 25,
    rating: 4.5,
    sortOrder: 7,
    products: [
      { name: "بيتزا مارجريتا", description: "جبنة وصلصة طماطم", price: 70, emoji: "🍕", productCategory: "البيتزا" },
    ],
  },
  {
    category: "مطاعم",
    name: "قرمشة",
    description: "قرمشة - وجبات مقرمشة",
    emoji: "🥪",
    tint: "#FDE7D9",
    kind: "سندوتشات",
    imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTMw8ZNLOh10ITTWdXf7Q5byJ14KAxmLj1Xtob8pDckpg&s=10",
    hours: everyDay(h(12), h(2)),
    minOrder: 50,
    prepMinutes: 25,
    rating: 4.7,
    sortOrder: 8,
    products: [
      { name: "باكت بطاطس قرمشة", description: "", price: 30, emoji: "🍟", productCategory: "باكت البطاطس" },
      { name: "باكت بطاطس كلاسيك", description: "", price: 20, emoji: "🍟", productCategory: "باكت البطاطس" },
      { name: "باكت بطاطس استريبس", description: "", price: 40, emoji: "🍟", productCategory: "باكت البطاطس" },
      { name: "باكت بطاطس شاورما", description: "", price: 40, emoji: "🍟", productCategory: "باكت البطاطس" },
      { name: "كريب زينجر", description: "", price: 90, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب تشيكن هالبينو", description: "", price: 95, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب تشيكن تكساس", description: "", price: 95, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب إيطاليانو", description: "", price: 95, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب مكس تشيكن", description: "", price: 100, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب شاورما لحمة VIP", description: "", price: 95, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب مكس لحوم", description: "", price: 100, emoji: "🌯", productCategory: "كريبات VIP" },
      { name: "كريب قرمشة", description: "", price: 85, emoji: "🌯", productCategory: "ركن كريبات عادية" },
      { name: "كريب بطاطس", description: "", price: 40, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(10)] },
      { name: "كريب بانيه", description: "", price: 50, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(20)] },
      { name: "كريب استريبس", description: "", price: 65, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(20)] },
      { name: "كريب شاورما فراخ", description: "", price: 65, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(20)] },
      { name: "كريب استريبس ع شاورما", description: "", price: 70, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(20)] },
      { name: "كريب شاورما لحمة", description: "", price: 65, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(20)] },
      { name: "كريب سجق", description: "", price: 55, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(25)] },
      { name: "كريب كبدة", description: "", price: 55, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(25)] },
      { name: "كريب برجر", description: "", price: 55, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(25)] },
      { name: "كريب كفتة", description: "", price: 55, emoji: "🌯", productCategory: "ركن كريبات عادية", optionGroups: [sizes(25)] },
      { name: "برجر كلاسيك", description: "", price: 75, emoji: "🍔", productCategory: "برجر" },
      { name: "برجر تشيز", description: "", price: 85, emoji: "🍔", productCategory: "برجر" },
      { name: "برجر بيج تيستي", description: "", price: 85, emoji: "🍔", productCategory: "برجر" },
      { name: "برجر فاير", description: "", price: 90, emoji: "🍔", productCategory: "برجر" },
      { name: "برجر قرمشة", description: "قطع استريبس مقرمش مع صوص شيدر ومايونيز", price: 80, emoji: "🍔", productCategory: "برجر" },
      { name: "حواوشي", description: "", price: 30, emoji: "🥙", productCategory: "ركن الحواوشي", optionGroups: [sizes(5)] },
      { name: "حواوشي موتزاريلا", description: "", price: 35, emoji: "🥙", productCategory: "ركن الحواوشي", optionGroups: [sizes(5)] },
      { name: "حواوشي مكس جبن", description: "", price: 45, emoji: "🥙", productCategory: "ركن الحواوشي", optionGroups: [sizes(5)] },
      { name: "بطاطس سوري", description: "", price: 25, emoji: "🍟", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "بطاطس جبن", description: "", price: 40, emoji: "🍟", productCategory: "الركن السوري", optionGroups: [sizes(5)] },
      { name: "بانيه", description: "", price: 40, emoji: "🍗", productCategory: "الركن السوري", optionGroups: [sizes(5)] },
      { name: "استريبس", description: "", price: 45, emoji: "🍗", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "استريبس جبن", description: "", price: 50, emoji: "🍗", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "شاورما فراخ", description: "", price: 50, emoji: "🌯", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "شاورما لحمة", description: "", price: 50, emoji: "🌯", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "كفتة", description: "", price: 40, emoji: "🥩", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "كبدة", description: "", price: 40, emoji: "🥩", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "سجق", description: "", price: 40, emoji: "🌭", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "برجر", description: "", price: 40, emoji: "🍔", productCategory: "الركن السوري", optionGroups: [sizes(10)] },
      { name: "ميكس جبن", description: "", price: 35, emoji: "🧀", productCategory: "الركن السوري", optionGroups: [sizes(5)] },
      { name: "ساندوتش كبدة كيزر", description: "", price: 25, emoji: "🥪", productCategory: "ركن ساندوتشات عيش كيزر" },
      { name: "ساندوتش شاورما لحم كيزر", description: "", price: 30, emoji: "🥪", productCategory: "ركن ساندوتشات عيش كيزر" },
      { name: "تومية", description: "", price: 10, emoji: "🧄", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "تومية حارة", description: "", price: 10, emoji: "🧄", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "شطة", description: "", price: 10, emoji: "🌶️", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "كاتشب", description: "", price: 10, emoji: "🍅", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "صوص شيدر", description: "", price: 10, emoji: "🧀", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "صوص ألفا جيزة", description: "", price: 10, emoji: "🥫", productCategory: "ركن الإضافات", optionGroups: [sizes(10)] },
      { name: "علبة مخلل", description: "", price: 10, emoji: "🥒", productCategory: "ركن الإضافات" },
    ],
  },
  {
    category: "مطاعم",
    name: "سعيد السورى",
    description: "سعيد السورى - شاورما ومشاوي",
    emoji: "🌯",
    tint: "#E6F4F1",
    kind: "شاورما",
    hours: everyDay(h(9), h(3)),
    minOrder: 0,
    prepMinutes: 15,
    rating: 4.9,
    sortOrder: 9,
    products: [
      { name: "شاورما فراخ", description: "مع ثومية ومخلل", price: 40, emoji: "🌯", productCategory: "الشاورما" },
    ],
  },
  {
    category: "pharmacies",
    name: "صيدلية الشفاء",
    description: "أدوية ومستلزمات طبية",
    emoji: "💊",
    tint: "#E6F4F1",
    kind: "صيدلية",
    hours: everyDay(h(9), h(3)),
    minOrder: 0,
    prepMinutes: 15,
    rating: 4.9,
    sortOrder: 17,
    products: [
      { name: "باراسيتامول 500 مجم", description: "شريط 20 قرص", price: 25, emoji: "💊", productCategory: "الأدوية" },
      { name: "كمامات طبية", description: "علبة 50 قطعة", price: 45, emoji: "😷", productCategory: "المستلزمات" },
    ],
  },
  {
    category: "مطاعم",
    name: "شاورما الشام",
    description: "شاورما الشام - شاورما وفلافل",
    emoji: "🥙",
    tint: "#FCE3E1",
    kind: "شاورما",
    imageUrl: "https://scontent.faly1-2.fna.fbcdn.net/v/t39.30808-1/742381621_984814701235422_5385788468906646427_n.jpg?stp=dst-jpg_tt6&cstp=mx1080x1073&ctp=s200x200&_nc_cat=107&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=2d3e12&_nc_eui2=AeEEeRxAt9veLsjoJI7KQ0-0px8Ep0CjJaOnHwSnQKMlo6pXiHO4w7ZumRrYxNqVRdxVmiX8GHBj1zHIb_dyfK5h&_nc_ohc=aGxVr87WUEQQ7kNvwFStTVN&_nc_oc=Ado-W8MePHWHWGCKOGbr36P21kPXhgjjI0Vk8QRyoxF27H-Ow4PtIkTGVHePFMj39zQ&_nc_zt=24&_nc_ht=scontent.faly1-2.fna&_nc_gid=g7k9GPXUWBiE7eNBdlT-jw&_nc_ss=7b2a8&oh=00_AQSU6c15kSUVOu2zs-h7K9pGCEcxJ689rDnfDZDGkf6hGw&oe=6AF7CBE8",
    hours: everyDay(h(9), h(3)),
    minOrder: 30,
    prepMinutes: 15,
    rating: 4.8,
    sortOrder: 18,
    products: [
      { name: "شاورما دجاج", description: "مع ثومية ومخلل", price: 35, emoji: "🥙", productCategory: "الشاورما" },
      { name: "فلافل", description: "فلافل طازج", price: 15, emoji: "🧆", productCategory: "المقبلات" },
    ],
  },
];

const drivers = [
  { name: "محمود حسن", phone: "01001234567" },
  { name: "أحمد سعيد", phone: "01112345678" },
];

// Product categories per shop (keyed by shop name)
const productCategories: Record<string, { name: string; emoji: string; tint: string; sortOrder: number }[]> = {
  "جوهر": [
    { name: "البرجر", emoji: "🍔", tint: "#FDE7D9", sortOrder: 0 },
    { name: "الإضافات", emoji: "🧀", tint: "#FFF1CC", sortOrder: 1 },
  ],
  "فولكانو": [
    { name: "برجر فراخ", emoji: "🍔", tint: "#FCE3E1", sortOrder: 0 },
    { name: "برجر لحمة", emoji: "🍔", tint: "#FCE3E1", sortOrder: 1 },
    { name: "سندوتشات الفراخ", emoji: "🥪", tint: "#FCE3E1", sortOrder: 2 },
    { name: "وجبات سريعة", emoji: "🍗", tint: "#FCE3E1", sortOrder: 3 },
    { name: "باستا", emoji: "🍝", tint: "#FCE3E1", sortOrder: 4 },
    { name: "سندوتشات اللحمة", emoji: "🥙", tint: "#FCE3E1", sortOrder: 5 },
    { name: "باكيت بطاطس", emoji: "🍟", tint: "#FCE3E1", sortOrder: 6 },
    { name: "الإضافات والمشروبات", emoji: "🥤", tint: "#FCE3E1", sortOrder: 7 },
    { name: "ديزيرت", emoji: "🧇", tint: "#FCE3E1", sortOrder: 8 },
    { name: "بيتزا", emoji: "🍕", tint: "#FCE3E1", sortOrder: 9 },
    { name: "أطراف محشوة", emoji: "🧀", tint: "#FCE3E1", sortOrder: 10 },
    { name: "سترامبولي", emoji: "🥖", tint: "#FCE3E1", sortOrder: 11 },
    { name: "وجبات الريزو", emoji: "🍚", tint: "#FCE3E1", sortOrder: 12 },
    { name: "كريب فراخ", emoji: "🌯", tint: "#FCE3E1", sortOrder: 13 },
    { name: "كريبات لحوم", emoji: "🥙", tint: "#FCE3E1", sortOrder: 14 },
    { name: "كريبات الجبن", emoji: "🧀", tint: "#FCE3E1", sortOrder: 15 },
    { name: "ميني كريب", emoji: "🌯", tint: "#FCE3E1", sortOrder: 16 },
    { name: "مكس فولكانو", emoji: "🌋", tint: "#FCE3E1", sortOrder: 17 },
    { name: "كريبات التوربيني رول", emoji: "🌯", tint: "#FCE3E1", sortOrder: 18 },
  ],
  "كاتشب": [
    { name: "كريبات الفراخ", emoji: "🌯", tint: "#FFF1CC", sortOrder: 0 },
    { name: "كريبات اللحوم", emoji: "🥙", tint: "#FFF1CC", sortOrder: 1 },
    { name: "كريبات سي فود", emoji: "🍤", tint: "#FFF1CC", sortOrder: 2 },
    { name: "كريبات الجبن", emoji: "🧀", tint: "#FFF1CC", sortOrder: 3 },
    { name: "كريبات نوتيلا", emoji: "🍫", tint: "#FFF1CC", sortOrder: 4 },
    { name: "بيتزا", emoji: "🍕", tint: "#FFF1CC", sortOrder: 5 },
    { name: "حشو أطراف", emoji: "🧀", tint: "#FFF1CC", sortOrder: 6 },
    { name: "سندوتشات الفراخ", emoji: "🥪", tint: "#FFF1CC", sortOrder: 7 },
    { name: "سندوتشات اللحوم", emoji: "🥙", tint: "#FFF1CC", sortOrder: 8 },
    { name: "سندوتشات السوري", emoji: "🌯", tint: "#FFF1CC", sortOrder: 9 },
    { name: "سندوتشات سي فوود", emoji: "🍤", tint: "#FFF1CC", sortOrder: 10 },
    { name: "فطير حادق", emoji: "🥧", tint: "#FFF1CC", sortOrder: 11 },
    { name: "فطير صاروخ", emoji: "🌯", tint: "#FFF1CC", sortOrder: 12 },
    { name: "فطير حلو", emoji: "🍫", tint: "#FFF1CC", sortOrder: 13 },
    { name: "الوجبات", emoji: "🍗", tint: "#FFF1CC", sortOrder: 14 },
    { name: "ريزو", emoji: "🍚", tint: "#FFF1CC", sortOrder: 15 },
    { name: "البروستد", emoji: "🍗", tint: "#FFF1CC", sortOrder: 16 },
    { name: "المكرونات", emoji: "🍝", tint: "#FFF1CC", sortOrder: 17 },
    { name: "سترومبولي كالزوني", emoji: "🥖", tint: "#FFF1CC", sortOrder: 18 },
    { name: "برجر فراخ", emoji: "🍔", tint: "#FFF1CC", sortOrder: 19 },
    { name: "برجر لحم", emoji: "🍔", tint: "#FFF1CC", sortOrder: 20 },
    { name: "المشروبات", emoji: "☕", tint: "#FFF1CC", sortOrder: 21 },
    { name: "أصناف جانبية", emoji: "🍟", tint: "#FFF1CC", sortOrder: 22 },
    { name: "الوافل", emoji: "🧇", tint: "#FFF1CC", sortOrder: 23 },
  ],
  "مكسيكانو": [
    { name: "ساندوتش سوري", emoji: "🥙", tint: "#F6E6D6", sortOrder: 0 },
    { name: "قسم البرجر", emoji: "🍔", tint: "#F6E6D6", sortOrder: 1 },
    { name: "بيتزا", emoji: "🍕", tint: "#F6E6D6", sortOrder: 2 },
    { name: "كالزوني", emoji: "🥖", tint: "#F6E6D6", sortOrder: 3 },
    { name: "المقبلات", emoji: "🍟", tint: "#F6E6D6", sortOrder: 4 },
    { name: "كريب دجاج", emoji: "🌯", tint: "#F6E6D6", sortOrder: 5 },
    { name: "كريب لحوم", emoji: "🥙", tint: "#F6E6D6", sortOrder: 6 },
    { name: "كريب بطاطس", emoji: "🍟", tint: "#F6E6D6", sortOrder: 7 },
    { name: "كريب الميكس", emoji: "🌯", tint: "#F6E6D6", sortOrder: 8 },
    { name: "ميكس العملاق", emoji: "🌯", tint: "#F6E6D6", sortOrder: 9 },
    { name: "كريب سي فود", emoji: "🍤", tint: "#F6E6D6", sortOrder: 10 },
    { name: "الوجبات", emoji: "🍱", tint: "#F6E6D6", sortOrder: 11 },
    { name: "إضافات الكريب", emoji: "🥫", tint: "#F6E6D6", sortOrder: 12 },
  ],
  "الأصلى": [
    { name: "الأطباق الرئيسية", emoji: "🍲", tint: "#E3EEFB", sortOrder: 0 },
  ],
  "ابو يارا": [
    { name: "المشويات", emoji: "🍢", tint: "#DDF3EA", sortOrder: 0 },
  ],
  "البرنس": [
    { name: "البيتزا", emoji: "🍕", tint: "#FBE4EE", sortOrder: 0 },
  ],
  "قرمشة": [
    { name: "باكت البطاطس", emoji: "🍟", tint: "#FDE7D9", sortOrder: 0 },
    { name: "كريبات VIP", emoji: "🌯", tint: "#FDE7D9", sortOrder: 1 },
    { name: "ركن كريبات عادية", emoji: "🌯", tint: "#FDE7D9", sortOrder: 2 },
    { name: "برجر", emoji: "🍔", tint: "#FDE7D9", sortOrder: 3 },
    { name: "ركن الحواوشي", emoji: "🥙", tint: "#FDE7D9", sortOrder: 4 },
    { name: "الركن السوري", emoji: "🌯", tint: "#FDE7D9", sortOrder: 5 },
    { name: "ركن ساندوتشات عيش كيزر", emoji: "🥪", tint: "#FDE7D9", sortOrder: 6 },
    { name: "ركن الإضافات", emoji: "🥫", tint: "#FDE7D9", sortOrder: 7 },
  ],
  "سعيد السورى": [
    { name: "الشاورما", emoji: "🌯", tint: "#E6F4F1", sortOrder: 0 },
  ],
  "صيدلية الشفاء": [
    { name: "الأدوية", emoji: "💊", tint: "#E6F4F1", sortOrder: 0 },
    { name: "المستلزمات", emoji: "😷", tint: "#E6F4F1", sortOrder: 1 },
  ],
  "شاورما الشام": [
    { name: "الشاورما", emoji: "🥙", tint: "#FCE3E1", sortOrder: 0 },
    { name: "المقبلات", emoji: "🧆", tint: "#FCE3E1", sortOrder: 1 },
  ],
};

// TEST MODE: when true, every shop is seeded with a fixed test menu —
// 4 product categories, each holding 4 items — instead of the authored menu.
// Flip back to false to restore the real seed data.
const TEST_MODE = false;
const TEST_CATEGORIES_PER_SHOP = 4;
const TEST_ITEMS_PER_CATEGORY = 4;

function testProductCategories(): { name: string; emoji: string; tint: string; sortOrder: number }[] {
  const emojis = ["🍽️", "🥗", "🍲", "🧁"];
  const tints = ["#FDE7D9", "#E6F4F1", "#E3EEFB", "#FCE7F1"];
  return Array.from({ length: TEST_CATEGORIES_PER_SHOP }, (_, i) => ({
    name: `القسم ${i + 1}`,
    emoji: emojis[i % emojis.length],
    tint: tints[i % tints.length],
    sortOrder: i,
  }));
}

async function seedProductCategories(ctx: MutationCtx, shopId: Id<"shops">): Promise<Map<string, Id<"productCategories">>> {
  const shop = await ctx.db.get(shopId);
  if (!shop) return new Map();

  const categories = TEST_MODE ? testProductCategories() : productCategories[shop.name];
  if (!categories) return new Map();
  
  // Delete existing product categories for this shop
  const existing = await ctx.db.query("productCategories").withIndex("by_shop", (q) => q.eq("shopId", shopId)).collect();
  for (const cat of existing) {
    await ctx.db.delete(cat._id);
  }
  
  const result = new Map<string, Id<"productCategories">>();
  for (const cat of categories) {
    const id = await ctx.db.insert("productCategories", {
      shopId,
      name: cat.name,
      emoji: cat.emoji,
      tint: cat.tint,
      sortOrder: cat.sortOrder,
      slug: cat.name,
    });
    result.set(cat.name, id);
  }
  return result;
}

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Upsert zones without clearing existing data
    for (const [sortOrder, zone] of zones.entries()) {
      const existing = await ctx.db.query("zones").filter((q) => q.eq(q.field("name"), zone.name)).collect();
      const keeperZone = existing.sort((a, b) => a._creationTime - b._creationTime)[0];
      const zoneData = {
        ...zone,
        active: true,
        sortOrder,
        polygon: zone.polygon.map((p) => ({ lat: p.lat, lng: p.lng })),
      };
      if (keeperZone !== undefined) {
        await ctx.db.patch(keeperZone._id, zoneData);
      } else {
        await ctx.db.insert("zones", zoneData);
      }
    }
    await dedupeZonesByName(ctx);
    const wantedZones = new Set(zones.map((z) => z.name as string));
    for (const zoneRow of await ctx.db.query("zones").collect()) {
      if (!wantedZones.has(zoneRow.name) && zoneRow.active) {
        await ctx.db.patch(zoneRow._id, { active: false });
      }
    }
    const categoryIds: Map<CategoryKey, Id<"categories">> = await canonicalCategories(ctx);
    for (const { category, paused = false, products: menuProducts, ...shop } of shops) {
      const categoryId = categoryIds.get(category);
      if (!categoryId) throw new Error(`unknown category ${category}`);
      const existingShop = await ctx.db.query("shops").filter((q) => q.eq(q.field("name"), shop.name)).collect();
      // Patch the row the dedupe keeps (the oldest, since plain scans return rows in
      // ascending creation order) so the fields aren't lost when duplicates collapse.
      const keeperShop = existingShop.sort((a, b) => a._creationTime - b._creationTime)[0];
      let shopId: Id<"shops">;
      if (keeperShop !== undefined) {
        shopId = keeperShop._id;
        await ctx.db.patch(shopId, { ...shop, categoryId, paused, sortOrder: shop.sortOrder });
      } else {
        shopId = await ctx.db.insert("shops", { ...shop, categoryId, paused, sortOrder: shop.sortOrder });
      }
      // Create product categories for this shop
      const productCategoryIds = await seedProductCategories(ctx, shopId);
      if (TEST_MODE) {
        // Remove any existing products for this shop, then seed the fixed test menu.
        for (const existingProduct of await ctx.db
          .query("products")
          .withIndex("by_shop", (q) => q.eq("shopId", shopId))
          .collect()) {
          await ctx.db.delete(existingProduct._id);
        }
        let itemNumber = 1;
        for (const categoryName of productCategoryIds.keys()) {
          const categoryId = productCategoryIds.get(categoryName)!;
          for (let i = 0; i < TEST_ITEMS_PER_CATEGORY; i++) {
            await ctx.db.insert("products", {
              shopId,
              name: `صنف ${itemNumber}`,
              description: "صنف تجريبي",
              price: 20 + itemNumber * 5,
              emoji: "🍽️",
              available: true,
              optionGroups: [],
              categoryId,
            });
            itemNumber += 1;
          }
        }
        // Two extra test items on the first shop to exercise both menu flows:
        // one with choices (opens the product page) and one plain (adds directly).
        if (shop.name === "جوهر") {
          const firstCategoryId = productCategoryIds.values().next().value!;
          await ctx.db.insert("products", {
            shopId,
            name: "برجر تجريبي بالخيارات",
            description: "اختر الحجم والصوص — صنف تجريبي",
            price: 50,
            emoji: "🍔",
            available: true,
            optionGroups: [
              {
                key: "size",
                name: "الحجم",
                min: 1,
                max: 1,
                options: [
                  { key: "small", name: "صغير", priceDelta: 0 },
                  { key: "medium", name: "وسط", priceDelta: 10 },
                  { key: "large", name: "كبير", priceDelta: 20 },
                ],
              },
              {
                key: "sauce",
                name: "الصوص",
                min: 1,
                max: 1,
                options: [
                  { key: "tomato", name: "طماطم", priceDelta: 0 },
                  { key: "cheese", name: "جبنة", priceDelta: 5 },
                  { key: "spicy", name: "حار", priceDelta: 5 },
                ],
              },
            ],
            categoryId: firstCategoryId,
          });
          await ctx.db.insert("products", {
            shopId,
            name: "صنف تجريبي بسيط",
            description: "يضاف إلى السلة مباشرة — صنف تجريبي",
            price: 30,
            emoji: "🥤",
            available: true,
            optionGroups: [],
            categoryId: firstCategoryId,
          });
        }
        continue;
      }
for (const existingProduct of await ctx.db
        .query("products")
        .withIndex("by_shop", (q) => q.eq("shopId", shopId))
        .collect()) {
        await ctx.db.delete(existingProduct._id);
      }
      const seenNames = new Set<string>();
      for (const { available = true, optionGroups = [], productCategory, ...product } of menuProducts) {
        // The shop's products were just deleted above, so a DB lookup here could
        // only find a row inserted earlier in this same loop. Tracking names in
        // memory avoids re-reading the whole shop menu once per item.
        if (seenNames.has(product.name)) continue;
        seenNames.add(product.name);
        await ctx.db.insert("products", { ...product, shopId, available, optionGroups, categoryId: productCategory ? productCategoryIds.get(productCategory) : undefined });
      }
    }
    for (const driver of drivers) {
      const existingDriver = await ctx.db.query("drivers").filter((q) => q.eq(q.field("name"), driver.name)).collect();
      const keeperDriver = existingDriver.sort((a, b) => a._creationTime - b._creationTime)[0];
      if (keeperDriver !== undefined) {
        await ctx.db.patch(keeperDriver._id, { ...driver, active: true });
      } else {
        await ctx.db.insert("drivers", { ...driver, active: true });
      }
    }
    // Collapse anything that slipped through as a duplicate (e.g. a previous seed run
    // inserted the same name under a re-created deployment).
    await dedupeShopsByName(ctx);
    await dedupeDriversByName(ctx);
    await dedupeMenu(ctx);
    // Shops pruned from the seed list above are gone from the deployment as well.
    await pruneRemovedSeedShops(ctx);
    // Categories/shops must always carry a slug: the UI routes by it.
    await ensureSlugs(ctx);
    await seedShopCategories(ctx);
    // The home grid mirrors the seed list: anything that isn't one of the eight sections
    // below is removed here, so an old or manual category can't linger on the site.
    await pruneStrayCategories(ctx);
    return "seeded";
  },
});

// Seed shop categories for the shops page (separate from home-page sections).
async function seedShopCategories(ctx: MutationCtx): Promise<void> {
  const restaurants = await ctx.db.query("categories").filter((q) => q.eq(q.field("name"), "المطاعم")).first();
  if (!restaurants) return;

  const gohar = await ctx.db.query("shops").filter((q) => q.eq(q.field("name"), "جوهر")).first();
  const volcano = await ctx.db.query("shops").filter((q) => q.eq(q.field("name"), "فولكانو")).first();
  if (!gohar || !volcano) return;

  // Delete all existing shop categories in المطاعم section
  const existingCategories = await ctx.db
    .query("shopCategories")
    .withIndex("by_section", (q) => q.eq("sectionId", restaurants._id))
    .collect();
  
  for (const cat of existingCategories) {
    // Delete associated shop links
    const links = await ctx.db
      .query("shopCategoryShops")
      .withIndex("by_category", (q) => q.eq("shopCategoryId", cat._id))
      .collect();
    for (const link of links) {
      await ctx.db.delete(link._id);
    }
    // Delete the category
    await ctx.db.delete(cat._id);
  }

  // Create Pizza category
  const pizzaId = await ctx.db.insert("shopCategories", {
    name: "Pizza",
    emoji: "🍕",
    tint: "#C0392B",
    sectionId: restaurants._id,
    sortOrder: 0,
    slug: "pizza",
  });

  await ctx.db.insert("shopCategoryShops", { shopCategoryId: pizzaId, shopId: gohar._id });
  await ctx.db.insert("shopCategoryShops", { shopCategoryId: pizzaId, shopId: volcano._id });
}

// The seed list is the source of truth for the home sections too: every category that isn't
// one of the canonical eight is deleted along with its shop-page categories and links, so the
// home grid can only ever show the sections seeded here.
async function pruneStrayCategories(ctx: MutationCtx): Promise<number> {
  const wanted = new Set<string>(categories.map((category) => category.name));
  let removed = 0;
  for (const category of await ctx.db.query("categories").collect()) {
    if (wanted.has(category.name)) continue;
    for (const shopCategory of await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", category._id))
      .collect()) {
      for (const link of await ctx.db
        .query("shopCategoryShops")
        .withIndex("by_category", (q) => q.eq("shopCategoryId", shopCategory._id))
        .collect()) {
        await ctx.db.delete(link._id);
      }
      await ctx.db.delete(shopCategory._id);
    }
    // Defensive: a shop left under a removed section would be unreachable, so it goes too.
    // Seed shops are always re-pointed at a canonical section above, so this only catches
    // shops that were never part of the seed.
    for (const shop of await ctx.db
      .query("shops")
      .withIndex("by_category", (q) => q.eq("categoryId", category._id))
      .collect()) {
      for (const product of await ctx.db
        .query("products")
        .withIndex("by_shop", (q) => q.eq("shopId", shop._id))
        .collect()) {
        await ctx.db.delete(product._id);
      }
      await ctx.db.delete(shop._id);
    }
    await ctx.db.delete(category._id);
    removed += 1;
  }
  return removed;
}

// Old spellings that earlier seed generations stored under different names; every one of
// them must be merged onto the canonical row so re-seeding cannot stack duplicates.
const CATEGORY_ALIASES: Record<string, string[]> = {
  المطاعم: ["مطاعم", "طعام", "الطعام"],
  الصيدليات: ["صيدليات", "صيدلية", "صيديليات"],
  البقالة: ["بقالة", "بقاليات"],
  الورود: ["زهور", "زهورات"],
  "الخضروات والفاكهة": ["خضروات وفاكهة", "خضار وفاكهة", "الفاكهة", "الخضروات", "فواكه", "خضروات"],
  المخبوزات: ["مخبوزات", "مخبز", "المخابز"],
  الحلويات: ["حلويات"],
  الكافيه: ["كافيه", "كافيهات", "قهوة"],
};

// One row per canonical category, with its fields synced and every alias (or exact-name
// duplicate) merged into it. Shops pointing at a merged row are re-pointed at the keeper
// before the row is deleted, keeping every `categoryId` valid.
async function canonicalCategories(ctx: MutationCtx): Promise<Map<CategoryKey, Id<"categories">>> {
  const categoryIds = new Map<CategoryKey, Id<"categories">>();
  for (const [sortOrder, { key, ...category }] of categories.entries()) {
    const aliases = CATEGORY_ALIASES[category.name] ?? [];
    const matches = (await ctx.db.query("categories").collect()).filter(
      (row) => row.name === category.name || aliases.includes(row.name),
    );
    if (matches.length === 0) {
      categoryIds.set(key, await ctx.db.insert("categories", { ...category, slug: key, sortOrder }));
      continue;
    }
    // Prefer a row that already carries the canonical name, oldest wins on ties.
    const keeper = matches.find((row) => row.name === category.name) ?? matches[0];
    await ctx.db.patch(keeper._id, { ...category, slug: key, sortOrder });
    for (const row of matches) {
      if (row._id === keeper._id) continue;
      for (const shop of await ctx.db
        .query("shops")
        .withIndex("by_category", (q) => q.eq("categoryId", row._id))
        .collect()) {
        await ctx.db.patch(shop._id, { categoryId: keeper._id });
      }
      await ctx.db.delete(row._id);
    }
    categoryIds.set(key, keeper._id);
  }
  return categoryIds;
}

// Collapses shops that share a name onto their oldest row: products are
// migrated onto the keeper, orders are re-pointed, and the duplicate shop row is deleted.
async function dedupeShopsByName(ctx: MutationCtx): Promise<number> {
  const shops = await ctx.db.query("shops").collect();
  const keepers = new Map<string, Doc<"shops">>();
  let removed = 0;
  for (const shop of shops) {
    // The plain scan returns rows in ascending creation order, so the first row per name wins.
    const keeper = keepers.get(shop.name);
    if (keeper === undefined) {
      keepers.set(shop.name, shop);
      continue;
    }
    for (const product of await ctx.db
      .query("products")
      .withIndex("by_shop", (q) => q.eq("shopId", shop._id))
      .collect()) {
      await ctx.db.patch(product._id, { shopId: keeper._id });
    }
    for (const order of (await ctx.db.query("orders").collect()).filter((o) => o.shopId === shop._id)) {
      await ctx.db.patch(order._id, { shopId: keeper._id });
    }
    await ctx.db.delete(shop._id);
    removed += 1;
  }
  return removed;
}

// Same treatment for zones: addresses pointing at a merged zone are re-pointed first.
async function dedupeZonesByName(ctx: MutationCtx): Promise<number> {
  const zones = await ctx.db.query("zones").collect();
  const keepers = new Map<string, Doc<"zones">>();
  let removed = 0;
  for (const zone of zones) {
    const keeper = keepers.get(zone.name);
    if (keeper === undefined) {
      keepers.set(zone.name, zone);
      continue;
    }
    for (const address of (await ctx.db.query("addresses").collect()).filter((a) => a.zoneId === zone._id)) {
      await ctx.db.patch(address._id, { zoneId: keeper._id });
    }
    await ctx.db.delete(zone._id);
    removed += 1;
  }
  return removed;
}

async function dedupeDriversByName(ctx: MutationCtx): Promise<number> {
  const drivers = await ctx.db.query("drivers").collect();
  const seen = new Set<string>();
  let removed = 0;
  for (const driver of drivers) {
    if (seen.has(driver.name)) {
      await ctx.db.delete(driver._id);
      removed += 1;
    } else {
      seen.add(driver.name);
    }
  }
  return removed;
}

// The seed list is the source of truth for the catalog: a shop pruned from it is deleted here
// together with its products, so removing an entry from `shops` also removes it from the site.
// Orders are kept untouched — they store their own snapshots (shopName and item lines) and the
// UI already renders a missing shop as "not available".
async function pruneRemovedSeedShops(ctx: MutationCtx): Promise<number> {
  const wanted = new Set(shops.map((shop) => shop.name));
  const orphans = (await ctx.db.query("shops").collect()).filter((shop) => !wanted.has(shop.name));
  for (const shop of orphans) {
    for (const product of await ctx.db
      .query("products")
      .withIndex("by_shop", (q) => q.eq("shopId", shop._id))
      .collect()) {
      await ctx.db.delete(product._id);
    }
    await ctx.db.delete(shop._id);
  }
  return orphans.length;
}

// Deletes shops that are no longer part of the seed list (with their menus). Run it after
// pruning `shops` in this file to make the removal reach the site immediately.
export const pruneRemovedShops = internalMutation({
  args: {},
  handler: async (ctx) => {
    const removed = await pruneRemovedSeedShops(ctx);
    return { removed };
  },
});

// Merges duplicate products left inside one shop by repeated seed runs:
// each (shop, name) pair keeps its oldest row, and only truly duplicate product rows are deleted.
async function dedupeMenu(ctx: MutationCtx): Promise<{ products: number }> {
  let removedProducts = 0;
  const products = await ctx.db.query("products").collect();
  const keeperProducts = new Map<string, Doc<"products">>();
  for (const product of products) {
    const key = `${product.shopId}|${product.name}`;
    const keeper = keeperProducts.get(key);
    if (keeper === undefined) {
      keeperProducts.set(key, product);
      continue;
    }
    await ctx.db.delete(product._id);
    removedProducts += 1;
  }
  return { products: removedProducts };
}

// Fixes seed data that was inserted more than once: merges duplicate/aliased categories,
// zones, shops and drivers back onto their canonical rows without dropping any reference.
export const cleanupDuplicates = internalMutation({
  args: {},
  handler: async (ctx) => {
    await canonicalCategories(ctx);
    const removedZones = await dedupeZonesByName(ctx);
    const removedShops = await dedupeShopsByName(ctx);
    const removedDrivers = await dedupeDriversByName(ctx);
    const menu = await dedupeMenu(ctx);
    return { removedZones, removedShops, removedDrivers, menu };
  },
});

// Ensures the seed categories exist (matched by canonical name or an old alias). Inserts missing
// ones, updates emoji/tint/slug/sortOrder for existing ones, and merges duplicates — without
// deleting shops or other data.
export const upsertCategories = internalMutation({
  args: {},
  handler: async (ctx) => {
    const ids = await canonicalCategories(ctx);
    return { categories: Array.from(ids.entries()) };
  },
});

// Backward-compatible alias.
export const syncCategories = internalMutation({
  args: {},
  handler: async (ctx) => Array.from((await canonicalCategories(ctx)).entries()),
});

export const resetDeliveryZones = internalMutation({
  args: {},
  handler: async (ctx) => {
    const wanted = new Set(zones.map((z) => z.name as string));
    for (const [sortOrder, zone] of zones.entries()) {
      const existing = await ctx.db.query("zones").filter((q) => q.eq(q.field("name"), zone.name)).collect();
      const keeper = existing.sort((a, b) => a._creationTime - b._creationTime)[0];
      const zoneData = {
        ...zone,
        active: true,
        sortOrder,
        polygon: zone.polygon.map((p) => ({ lat: p.lat, lng: p.lng })),
      };
      if (keeper !== undefined) {
        await ctx.db.patch(keeper._id, zoneData);
      } else {
        await ctx.db.insert("zones", zoneData);
      }
    }
    await dedupeZonesByName(ctx);
    for (const row of await ctx.db.query("zones").collect()) {
      if (!wanted.has(row.name)) {
        await ctx.db.patch(row._id, { active: false });
      }
    }
    return { active: (await ctx.db.query("zones").collect()).filter((z) => z.active).length };
  },
});