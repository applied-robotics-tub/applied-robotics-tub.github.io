"""SO-101-URDF -> eine GLB-Datei mit Gelenkbaum und vereinfachten Meshes.

Knotenstruktur:  link:<L>  ->  ursprung:<J> (feste Lage)  ->  gelenk:<J> (Drehung um lokale z, im Browser gesetzt)  ->  link:<Kind>
Teile:           link:<L>  ->  teil:<L>:<i> (Lage des Meshes im Glied)
Aufruf: python export_glb.py <urdf> <ausgabe.glb> <ziel_dreiecke_pro_teil>
"""
import sys, os, json
import numpy as np, trimesh, fast_simplification
import xml.etree.ElementTree as ET
from trimesh.transformations import euler_matrix, translation_matrix

urdf, ausgabe, ziel = sys.argv[1], sys.argv[2], int(sys.argv[3])
basis = os.path.dirname(urdf)
wurzel = ET.parse(urdf).getroot()

def ursprung(el):
    o = el.find("origin")
    xyz = [float(v) for v in (o.get("xyz", "0 0 0").split() if o is not None else [0, 0, 0])]
    rpy = [float(v) for v in (o.get("rpy", "0 0 0").split() if o is not None else [0, 0, 0])]
    return translation_matrix(xyz) @ euler_matrix(*rpy, "sxyz")

FARBEN = {"3d_printed": [255, 209, 31, 255], "sts3215": [26, 26, 26, 255]}
geometrien, statistik = {}, {}

def lade(datei, material):
    schluessel = os.path.basename(datei).replace(".stl", "")
    if schluessel in geometrien: return schluessel
    m = trimesh.load(os.path.join(basis, datei), force="mesh")
    vorher = len(m.faces)
    if vorher > ziel:
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_reduction=1 - ziel / vorher)
        m = trimesh.Trimesh(v, f, process=True)
    m.merge_vertices()
    farbe = FARBEN.get(material, [200, 200, 200, 255])
    mat = trimesh.visual.material.PBRMaterial(name=material or "teil", baseColorFactor=farbe, metallicFactor=0.0, roughnessFactor=0.8)
    m.visual = trimesh.visual.TextureVisuals(material=mat)
    geometrien[schluessel] = m
    statistik[schluessel] = (vorher, len(m.faces))
    return schluessel

szene = trimesh.Scene(base_frame="welt")
szene.graph.update(frame_from="welt", frame_to="link__base_link", matrix=np.eye(4))

for link in wurzel.findall("link"):
    name = link.get("name")
    for i, vis in enumerate(link.findall("visual")):
        mesh = vis.find("geometry/mesh")
        mat = vis.find("material")
        g = lade(mesh.get("filename"), mat.get("name") if mat is not None else None)
        if g not in szene.geometry: szene.geometry[g] = geometrien[g]
        szene.graph.update(frame_from=f"link__{name}", frame_to=f"teil__{name}__{i}", matrix=ursprung(vis), geometry=g)

gelenke = []
for j in wurzel.findall("joint"):
    n, eltern, kind = j.get("name"), j.find("parent").get("link"), j.find("child").get("link")
    szene.graph.update(frame_from=f"link__{eltern}", frame_to=f"ursprung__{n}", matrix=ursprung(j))
    szene.graph.update(frame_from=f"ursprung__{n}", frame_to=f"gelenk__{n}", matrix=np.eye(4))
    szene.graph.update(frame_from=f"gelenk__{n}", frame_to=f"link__{kind}", matrix=np.eye(4))
    lim = j.find("limit")
    gelenke.append({"name": n, "typ": j.get("type"), "eltern": eltern, "kind": kind,
                    "grenzen": [float(lim.get("lower")), float(lim.get("upper"))] if lim is not None else None})

daten = szene.export(file_type="glb", include_normals=True)
open(ausgabe, "wb").write(daten)
json.dump(gelenke, open(ausgabe.replace(".glb", "-gelenke.json"), "w"), indent=1)
gesamt_v = sum(v for v, n in statistik.values()); gesamt_n = sum(n for v, n in statistik.values())
for k, (v, n) in sorted(statistik.items()): print(f"{k:40s} {v:7d} -> {n:6d}")
print(f"Dreiecke (einmalig je Teil): {gesamt_v} -> {gesamt_n};  GLB: {len(daten)/1024:.0f} KB")
