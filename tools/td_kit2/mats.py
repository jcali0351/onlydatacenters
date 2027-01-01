"""KIT-002 · the materials every part of the server kit is painted with.

One short list for the whole kit, so parts match each other and the game can find a surface by its name (k2_steel, k2_pcb, ...).
A material is a colour and two numbers, as glTF's metallic-roughness model wants them: no pictures. The only pictures in the kit
are the labels, which labels.py draws.

Colours are linear. The metals use the measured reflectance of the metal itself; the rest are chosen by eye and marked so.

Owner: Fable (visual direction). Looks only.
"""
import bpy

#            name             colour (linear)            metal rough   what it is
MATS = {
    "steel":          ((0.60, 0.62, 0.64), 1.0, 0.42),   # zinc-plated sheet steel: chassis, cages, brackets
    "steel_dark":     ((0.16, 0.165, 0.17), 1.0, 0.48),  # black-passivated steel: screws, springs, rack hardware
    "paint_black":    ((0.013, 0.013, 0.015), 0.0, 0.46),  # black powder coat on steel
    "paint_grey":     ((0.21, 0.22, 0.23), 0.0, 0.50),   # grey powder coat
    "alu":            ((0.82, 0.83, 0.84), 1.0, 0.36),   # bare or clear-anodised aluminium: fins, carriers
    "alu_dark":       ((0.10, 0.10, 0.11), 1.0, 0.44),   # black-anodised aluminium: card shrouds, heat spreaders
    "copper":         ((0.955, 0.638, 0.538), 1.0, 0.30),  # bare copper: busbars, cold plates
    "nickel":         ((0.66, 0.61, 0.53), 1.0, 0.26),   # nickel plate: heat pipes, plated cold plates, connector shells
    "gold":           ((1.00, 0.766, 0.336), 1.0, 0.28),  # gold contacts
    "tin":            ((0.72, 0.73, 0.74), 1.0, 0.34),   # tinned pins, solder, shield cans
    "pcb":            ((0.008, 0.075, 0.030), 0.0, 0.30),  # green solder mask
    "pcb_black":      ((0.010, 0.011, 0.012), 0.0, 0.32),  # black solder mask
    "pcb_edge":       ((0.30, 0.25, 0.12), 0.0, 0.60),   # the laminate where a board is cut
    "chip":           ((0.017, 0.017, 0.019), 0.0, 0.40),  # a chip's moulded package
    "ceramic":        ((0.38, 0.27, 0.16), 0.0, 0.45),   # the tan body of a small capacitor
    "ferrite":        ((0.045, 0.045, 0.050), 0.0, 0.65),  # chokes and inductors
    "plastic":        ((0.016, 0.016, 0.018), 0.0, 0.52),  # black moulded plastic: fan frames, connectors, latches
    "plastic_grey":   ((0.17, 0.17, 0.18), 0.0, 0.55),
    "plastic_white":  ((0.70, 0.69, 0.65), 0.0, 0.50),   # natural nylon: connector bodies, clips
    "plastic_blue":   ((0.012, 0.105, 0.50), 0.0, 0.45),   # the blue of a cold-swap touch point, and of a supply line
    "plastic_red":    ((0.48, 0.022, 0.018), 0.0, 0.45),   # a return line, a warning
    "touch":          ((0.62, 0.16, 0.035), 0.0, 0.48),  # the terracotta of a hot-swap touch point
    "rubber":         ((0.012, 0.012, 0.012), 0.0, 0.80),  # cable jackets, hoses, grommets
    "cable_blue":     ((0.010, 0.085, 0.42), 0.0, 0.60),
    "cable_aqua":     ((0.020, 0.42, 0.50), 0.0, 0.58),   # multimode fibre
    "cable_yellow":   ((0.80, 0.55, 0.010), 0.0, 0.58),   # single-mode fibre
    "cable_grey":     ((0.30, 0.30, 0.31), 0.0, 0.62),
    "lens":           ((0.55, 0.60, 0.62), 0.0, 0.18),   # a light pipe or a status window, unlit
    "led_green":      ((0.02, 0.35, 0.05), 0.0, 0.30, (0.05, 1.00, 0.18)),
    "led_amber":      ((0.40, 0.18, 0.01), 0.0, 0.30, (1.00, 0.42, 0.02)),
    "led_blue":       ((0.02, 0.10, 0.45), 0.0, 0.30, (0.08, 0.35, 1.00)),
    "vent":           ((0.006, 0.006, 0.007), 0.0, 0.90),  # the dark behind a grille, where a far level leaves the holes out
    "label":          ((1.0, 1.0, 1.0), 0.0, 0.55),      # a printed label: its colour comes from its picture
}


def short(name): return "k2_" + name.replace(":", "_")


def gltf(name, textures=None):
    """The glTF material for a name. A label's name is "label:<picture>"; textures maps picture -> texture number."""
    key, _, pic = name.partition(":"); base, metal, rough, *glow = MATS[key]
    m = {"name": short(name), "pbrMetallicRoughness": {"baseColorFactor": [round(c, 4) for c in base] + [1.0], "metallicFactor": metal, "roughnessFactor": rough}}
    if pic: m["pbrMetallicRoughness"]["baseColorTexture"] = {"index": textures[pic]}
    if glow: m["emissiveFactor"] = [round(c, 4) for c in glow[0]]
    return m


def blender(name, pics=None):
    """The same material in Blender, for the source file and the renders."""
    key, _, pic = name.partition(":"); base, metal, rough, *glow = MATS[key]
    m = bpy.data.materials.get(short(name))
    if m: return m
    m = bpy.data.materials.new(short(name)); m.use_nodes = True; m.use_backface_culling = True
    nodes, links = m.node_tree.nodes, m.node_tree.links; bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base, 1.0); bsdf.inputs["Metallic"].default_value = metal; bsdf.inputs["Roughness"].default_value = rough
    if glow: bsdf.inputs["Emission Color"].default_value = (*glow[0], 1.0); bsdf.inputs["Emission Strength"].default_value = 1.0
    if pic and pics and pic in pics:
        tex = nodes.new("ShaderNodeTexImage"); tex.image = pics[pic]; tex.interpolation = "Linear"; links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return m
