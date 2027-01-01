// Total Demolition · the rack, chassis and GPU kit: what each part measures, and how the parts snap together.
// Written by tools/td_kit.py from the numbers it models with. Do not edit by hand: change the tool and build again.
// Owner: Fable (visual direction). Looks only. Nothing here is read by movement, aiming, damage, scoring or saves.
//
// Lengths in KIT are millimetres; a loaded model is in metres, +Y up, front facing +Z. Every part carries snap anchors: empty nodes
// named snap_*. A rack has one for each unit (snap_u01 ... or snap_ou01 ...), a chassis has snap_mount and one for each GPU position,
// a GPU has snap_mount. Two parts join by putting one anchor exactly on another.
export const KIT_VERSION="KIT-001";
export const KIT={"version":"KIT-001","units":"millimetres here; the models are in metres","frame":"in a loaded model +X is right, +Y is up and the front faces +Z, so depth d behind a front plane is z = -d","sources":{"EIA-310":"EIA-310-D / IEC 60297-3-100: 1U = 44.45 mm; holes 15.875, 15.875, 12.7 mm apart; hole centres 465.1 mm; panel 482.6 mm; opening at least 450 mm","ORv3":"Open Compute Project, Open Rack V3 base specification, and vendor sheets for ORv3 frames (600 x 1068 mm, 2286 mm tall, 44 OU, one 48 V busbar at the rear centre); 1 OU = 48 mm","PCIe":"PCI Express Card Electromechanical specification: full-height card 111.15 mm, full-length limit 312 mm, slot pitch 20.32 mm","modelled":"a representative size chosen for this kit; not taken from a standard"},"parts":{"rack-eia":{"file":"kit-rack-eia.glb","root":"kit_rack_eia","kind":"rack","standard":"EIA-310","origin":"floor, centre of the footprint","width":600.0,"depth":1200.0,"height":2000.0,"units":42,"unit":44.45,"first_unit_z":66.55,"rail_face_depth":100.0,"rail_depth":736.6,"opening":450.85,"hole_centres":465.12,"panel":482.6,"hole":9.5,"hole_offsets":[6.35,22.225,38.1],"mount":"square-hole rails front and rear; gear bolts on by its ears and rides on slide rails"},"rack-orv3":{"file":"kit-rack-orv3.glb","root":"kit_rack_orv3","kind":"rack","standard":"ORv3","origin":"floor, centre of the footprint","width":600.0,"depth":1068.0,"height":2286.0,"units":44,"unit":48.0,"first_unit_z":87.0,"bay":538.0,"slot":[13.0,24.0],"busbar_depth":800.0,"busbar_bars":[4.0,14.0],"mount":"no cage nuts: gear rests on ledges, latches into a post slot every 48 mm, and takes 48 V from the busbar at the rear centre"},"chassis-4u-eia":{"file":"kit-chassis-4u-eia.glb","root":"kit_chassis_4u_eia","kind":"chassis","standard":"EIA-310","origin":"the mount anchor: centre, bottom of its four units, on the plane where its ears meet the rack rails","units":4,"pitch":177.8,"panel":[482.6,177.0],"body":[438.0,174.0,800.0],"wall":1.2,"inner":[435.6,171.6,797.6],"body_z":1.9,"front":-2.0,"ear_holes":[6.35,38.1,139.7,171.45],"ear_hole":7.0,"rail_depth":736.6,"gpu_slots":8,"gpu_pitch":40.64,"gpu_first_x":-188.68,"gpu_seat_z":53.0,"gpu_bay_min":312.0,"power":"four AC supplies at the rear, 73.5 x 40 x 185 mm each","mount":"ears with four holes a side, bolted to the front rails, and a pair of slide rails that reach the rear rails"},"chassis-4u-orv3":{"file":"kit-chassis-4u-orv3.glb","root":"kit_chassis_4u_orv3","kind":"chassis","standard":"ORv3","origin":"the mount anchor: centre, bottom of its four units, on the front plane of the rack posts","units":4,"pitch":192.0,"body":[533.4,174.0,770.0],"wall":1.2,"inner":[531.0,171.6,767.6],"body_z":1.9,"front":0.0,"busbar_depth":800.0,"latch_z":24.0,"gpu_slots":8,"gpu_pitch":40.64,"gpu_first_x":-228.38,"gpu_seat_z":53.0,"gpu_bay_min":312.0,"power":"48 V from the rack busbar through a clip at the rear centre; no supplies of its own","mount":"no ears: two ledges fixed to the rack carry it, a latch each side hooks a post slot, and the busbar clip mates as it slides home"},"gpu-fhfl":{"file":"kit-gpu-fhfl.glb","root":"kit_gpu_fhfl","kind":"gpu","standard":"PCIe","origin":"the mount anchor: centre of its two slots, outer face of its bracket, bottom edge of the board above the contacts","length":267.0,"height":111.15,"contacts":8.25,"bracket":120.0,"tab":11.43,"slots":2,"pitch":40.64,"thickness":39.0,"mount":"seats in a slot connector and bolts by its bracket to the rear panel"}}};
export const MM=.001;
// the part a loaded file holds: its root node, which carries the part's numbers in userData
export function partOf(scene){let r=null;scene.traverse(o=>{if(!r&&o.userData&&o.userData.kit_kind)r=o});if(!r)throw new Error("not a kit part");return r}
// a part's own anchors, by name without the snap_ prefix (not those of whatever is mounted in it)
export function anchors(root){const a={};for(const o of root.children)if(o.name.startsWith("snap_"))a[o.name.slice(5)]=o;return a}
const unit=(rack,n)=>(rack.userData.kit_standard==="ORv3"?"ou":"u")+String(n).padStart(2,"0");
// Put `child` so that its anchor sits on the parent's anchor, same place and same turn. The child becomes a child of that anchor.
export function snap(THREE,parentAnchor,child,childAnchor){
  child.position.set(0,0,0);child.quaternion.identity();child.scale.set(1,1,1);child.updateMatrixWorld(true);
  const m=new THREE.Matrix4().copy(child.matrixWorld).invert().multiply(childAnchor.matrixWorld).invert();
  parentAnchor.add(child);m.decompose(child.position,child.quaternion,child.scale);child.updateMatrixWorld(true);return child}
// Why a chassis cannot go in a rack at a unit, or "" if it can. The two mountings do not mix: ears and slide rails need square-hole
// rails, and a busbar clip needs a busbar.
export function refusal(rack,chassis,n){const r=rack.userData,c=chassis.userData;
  if(r.kit_kind!=="rack"||c.kit_kind!=="chassis")return"a chassis goes in a rack";
  if(r.kit_standard!==c.kit_standard)return`${c.kit_standard} gear does not mount in an ${r.kit_standard} rack`;
  if(!Number.isInteger(n)||n<1||n+c.kit_units-1>r.kit_units)return`units ${n} to ${n+c.kit_units-1} are not all in a ${r.kit_units} unit rack`;
  return""}
// Mount a chassis with its lowest unit at n (1 is the bottom). Throws with the reason if it cannot go there.
export function mount(THREE,rack,chassis,n){const why=refusal(rack,chassis,n);if(why)throw new Error(why);
  return snap(THREE,anchors(rack)[unit(rack,n)],chassis,anchors(chassis).mount)}
// Seat a GPU in a chassis position, 1 to the number of positions.
export function seat(THREE,chassis,gpu,k){const a=anchors(chassis)["gpu"+k];if(!a||gpu.userData.kit_kind!=="gpu")throw new Error("no GPU position "+k);
  return snap(THREE,a,gpu,anchors(gpu).mount)}
