# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Kropotkina: Modell + Rig fuer "Horn & Zorn", komplett per Skript.

Aufruf:  blender -b -P kropotkina.py -- AUSGABEORDNER      (Blender ab 5.x)
   oder: python3 kropotkina.py AUSGABEORDNER                (mit pip-Paket bpy)
Koordinaten im Entwurf: x = vorn, y = oben, z = rechts (wie im Spiel, Meter).
"""
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:] or ['.'])[0]
H = .0098                                   # Voxelgroesse
LO, HI = np.array([-.40, -.03, -.76]), np.array([.62, 2.30, .76])
b2s = lambda v: (v[0], -v[2], v[1])          # Entwurf -> Blender

# ------------------------------------------------------------------ Knochen
J = {  # Name: (Elternknochen, Gelenk, Ende)
    'hips': (None, (0, 1.0, 0), (0, 1.12, 0)), 'spine': ('hips', (0, 1.12, 0), (0, 1.21, 0)), 'spine2': ('spine', (0, 1.21, 0), (0, 1.30, 0)),
    'chest': ('spine2', (0, 1.30, 0), (.01, 1.56, 0)), 'neck': ('chest', (.02, 1.60, 0), (.075, 1.735, 0)), 'neck2': ('neck', (.075, 1.735, 0), (.13, 1.87, 0)),
    'head': ('neck2', (.13, 1.87, 0), (.30, 1.90, 0)), 'jaw': ('head', (.19, 1.865, 0), (.42, 1.745, 0)),
}
for s, z in (('R', 1), ('L', -1)):
    J.update({
        'ear' + s: ('head', (.098, 2.0, .064 * z), (.08, 2.15, .097 * z)),
        'clav' + s: ('chest', (.02, 1.555, .045 * z), (0, 1.53, .225 * z)),
        'uaT' + s: ('clav' + s, (0, 1.53, .245 * z), (-.015, 1.40, .333 * z)), 'ua' + s: ('uaT' + s, (0, 1.53, .245 * z), (-.03, 1.27, .42 * z)),
        'fa' + s: ('ua' + s, (-.03, 1.27, .42 * z), (0, 1.15, .505 * z)), 'faT' + s: ('fa' + s, (0, 1.15, .505 * z), (.03, 1.03, .59 * z)),
        'hn' + s: ('faT' + s, (.03, 1.03, .59 * z), (.036, .96, .637 * z)),
        'thT' + s: ('hips', (0, .96, .125 * z), (.06, .79, .137 * z)), 'th' + s: ('thT' + s, (0, .96, .125 * z), (.13, .60, .15 * z)),
        'sh' + s: ('th' + s, (.13, .60, .15 * z), (-.10, .33, .16 * z)), 'ft' + s: ('sh' + s, (-.10, .33, .16 * z), (0, .06, .165 * z)),
    })

# ------------------------------------------------------------------ Volumenmodell
n = np.ceil((HI - LO) / H).astype(int)
AX = [LO[i] + np.arange(n[i]) * H for i in range(3)]
smin = lambda a, d, k: (lambda h: a + (d - a) * h - k * h * (1 - h))(np.clip(.5 + .5 * (a - d) / k, 0, 1))
smax = lambda a, d, k: -smin(-a, -d, k)

def d_cap(X, Y, Z, a, b, ra, rb):
    a, b = np.array(a), np.array(b); u = b - a
    h = np.clip(((X - a[0]) * u[0] + (Y - a[1]) * u[1] + (Z - a[2]) * u[2]) / (u @ u), 0, 1)
    return np.sqrt((X - a[0] - u[0] * h) ** 2 + (Y - a[1] - u[1] * h) ** 2 + (Z - a[2] - u[2] * h) ** 2) - (ra + (rb - ra) * h)
def d_ell(X, Y, Z, c, r):
    x, y, z = X - c[0], Y - c[1], Z - c[2]
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
    return np.where(k1 < 1e-6, -min(r), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
def box(lo, hi, m):
    s = np.maximum(0, np.floor((np.array(lo) - m - LO) / H).astype(int)); e = np.minimum(n, np.ceil((np.array(hi) + m - LO) / H).astype(int) + 1)
    sl = tuple(slice(a, b) for a, b in zip(s, e)); return sl, np.meshgrid(*[AX[i][sl[i]] for i in range(3)], indexing='ij', sparse=True)
class Vol:
    def __init__(self): self.d = np.full(n, .2, np.float32)
    def _put(self, sl, d, k, neg): self.d[sl] = smax(self.d[sl], -d, k) if neg else smin(self.d[sl], d, k)
    def cap(self, a, b, ra, rb, k=.03, neg=False):
        r = max(ra, rb); sl, G = box(np.minimum(a, b) - r, np.maximum(a, b) + r, k + 4 * H); self._put(sl, d_cap(*G, a, b, ra, rb), k, neg)
    def ell(self, c, r, k=.03, neg=False):
        sl, G = box(np.array(c) - r, np.array(c) + r, k + 4 * H); self._put(sl, d_ell(*G, c, r), k, neg)

mouth_y = lambda x: 1.7765 + (.49 - x) * .135   # Maulspalte
MX = .318                                        # Maulwinkel
B = Vol()
B.ell((0, 1.0, 0), (.132, .13, .160), .06); B.ell((.0, 1.17, 0), (.108, .17, .128), .06); B.ell((-.005, 1.41, 0), (.150, .20, .198), .07)
for z in (1, -1):
    Z = lambda p: (p[0], p[1], p[2] * z)
    B.ell(Z((.104, 1.462, .090)), (.060, .072, .098), .022)                     # Brust
    B.ell(Z((-.095, 1.44, .10)), (.062, .125, .088), .04); B.ell(Z((-.05, 1.33, .145)), (.075, .13, .05), .035)   # Ruecken, Latissimus
    for i in range(4): B.ell(Z((.097 - i * .004, 1.305 - i * .066, .040)), (.024, .030, .035), .012)             # Bauch
    for i in range(3): B.ell(Z((.070, 1.33 - i * .055, .118 - i * .006)), (.035, .020, .030), .014)              # Saegemuskel
    B.cap(Z((-.03, 1.65, .055)), Z((-.012, 1.575, .19)), .070, .055, .05); B.cap(Z((.075, 1.575, .025)), Z((.045, 1.572, .185)), .018, .020, .022)   # Trapez, Schluesselbein
    B.ell(Z((.0, 1.522, .262)), (.082, .092, .080), .035); B.ell(Z((.035, 1.505, .262)), (.052, .075, .062), .022)                       # Schulter
    B.cap(Z((0, 1.50, .27)), Z((-.03, 1.28, .42)), .060, .047, .025)
    B.ell(Z((.030, 1.395, .337)), (.043, .068, .043), .02); B.ell(Z((-.052, 1.41, .325)), (.040, .078, .042), .02)                      # Bizeps, Trizeps
    B.cap(Z((-.03, 1.27, .42)), Z((.02, 1.075, .557)), .050, .036, .025); B.ell(Z((-.004, 1.215, .452)), (.045, .068, .044), .02); B.ell(Z((-.042, 1.21, .468)), (.034, .066, .038), .02)
    B.cap(Z((.022, 1.075, .558)), Z((.030, 1.035, .586)), .041, .053, .025)
    B.ell(Z((-.088, .985, .083)), (.100, .110, .090), .04)                      # Gesaess
    B.cap(Z((0, .93, .115)), Z((.12, .62, .148)), .113, .070, .045); B.ell(Z((.092, .79, .120)), (.068, .14, .060), .03); B.ell(Z((.070, .78, .185)), (.060, .135, .050), .03); B.ell(Z((-.020, .77, .140)), (.062, .13, .060), .03)
    B.ell(Z((.150, .612, .150)), (.045, .050, .050), .025)                      # Knie
    B.cap(Z((.12, .60, .15)), Z((-.09, .345, .16)), .066, .041, .03); B.ell(Z((-.030, .525, .135)), (.050, .085, .040), .025); B.ell(Z((-.022, .515, .180)), (.050, .080, .038), .025)
    B.cap(Z((-.060, .47, .16)), Z((-.118, .35, .16)), .020, .024, .025)          # Achillessehne
    B.cap(Z((-.10, .335, .16)), Z((-.015, .135, .165)), .046, .038, .025); B.cap(Z((-.02, .15, .165)), Z((.0, .085, .165)), .042, .078, .03)
B.cap((-.02, 1.58, 0), (.11, 1.86, 0), .116, .084, .07); B.cap((.05, 1.56, 0), (.13, 1.78, 0), .080, .064, .05)
for z in (1, -1): B.cap((.02, 1.80, .075 * z), (.085, 1.60, .030 * z), .022, .026, .03)   # Halsmuskel
# Kopf
B.ell((.155, 1.935, 0), (.103, .096, .084), .045); B.cap((.19, 1.925, 0), (.41, 1.815, 0), .074, .049, .045); B.ell((.28, 1.915, 0), (.10, .026, .030), .04)
B.ell((.445, 1.812, 0), (.050, .042, .054), .025); B.ell((.462, 1.792, 0), (.034, .020, .046), .014)
B.cap((.18, 1.862, 0), (.385, 1.760, 0), .058, .034, .022); B.ell((.425, 1.757, 0), (.036, .023, .038), .015); B.ell((.40, 1.738, 0), (.030, .020, .028), .015)
for z in (1, -1):
    B.ell((.175, 1.870, .050 * z), (.078, .072, .038), .025); B.cap((.205, 1.905, .080 * z), (.335, 1.862, .054 * z), .015, .012, .028)   # Ganasche, Jochbein
    B.cap((.190, 1.996, .052 * z), (.270, 1.988, .050 * z), .021, .012, .018); B.cap((.215, 1.905, .080 * z), (.288, 1.912, .070 * z), .013, .011, .014)     # Brauen, Unterlid
    B.ell((.258, 1.946, .092 * z), (.040, .030, .030), .012, True)                                                                      # Augenhoehle
    B.ell((.462, 1.822, .038 * z), (.028, .021, .017), .022); B.ell((.482, 1.822, .045 * z), (.018, .0125, .011), .007, True)            # Nuestern
    B.cap((.10, 1.99, .062 * z), (.075, 2.085, .088 * z), .032, .038, .018); B.cap((.075, 2.085, .088 * z), (.083, 2.185, .100 * z), .038, .006, .02)
    B.cap((.122, 2.035, .083 * z), (.114, 2.145, .099 * z), .021, .006, .012, True)
# Maul: Spalt + Hoehle
closed = B.d.copy()
sl, G = box((MX - .01, 1.70, -.08), (.53, 1.86, .08), .03)
slit = np.maximum(np.abs(G[1] - mouth_y(G[0])) - .0042, MX - G[0]) + 0 * G[2]; B._put(sl, slit, .006, True)
B.ell((.392, mouth_y(.392) + .001, 0), (.068, .024, .034), .008, True)
body = B.d

# ------------------------------------------------------------------ Kleidung als eigene Koerper um den Leib herum
X, Y, Zz = np.meshgrid(*AX, indexing='ij', sparse=True); aZ = np.abs(Zz)
def garment(region, inner, outer, k=.007): return smax(body - outer, -region, k)   # Vollkoerper, der Rest steckt in der Haut
armhole = np.sqrt((X + .0) ** 2 + (Y - 1.500) ** 2 * .72 + (aZ - .275) ** 2) - .118
vest_f = np.minimum.reduce(np.broadcast_arrays(Y - 1.105 - .02 * np.cos(X * 16), 1.632 - Y + .35 * np.minimum(X, 0) - .42 * np.maximum(X, 0), .245 - aZ, armhole, np.where(X > 0, aZ - .042 - .20 * np.maximum(0, Y - 1.36), 1.)))
vest = garment(vest_f, .003, .017)
sl, G = box((-.2, 1.5, -.2), (.2, 1.75, .2), .03); ck = np.sqrt((G[0] - .012) ** 2 / .82 + G[2] ** 2) - (.128 + .35 * (G[1] - 1.61)); cy = 1.625 - .34 * G[0]   # Kragen
collar = np.maximum(np.sqrt(np.maximum(np.abs(ck - .006) - .002, 0) ** 2 + np.maximum(np.abs(G[1] - cy) - .024, 0) ** 2) - .0105, np.where(G[0] > 0, .052 - np.abs(G[2]), -1.)); vest[sl] = smin(vest[sl], collar, .012)
pants_f = np.minimum(1.072 - Y, Y - .455 - .012 * np.sin(X * 60 + Zz * 55)); pants_f = np.minimum(pants_f, .40 - aZ)
fold = .0035 * np.sin(Y * 115 + X * 42) * np.exp(-((Y - .60) / .07) ** 2) + .003 * np.sin(Y * 80 - X * 60) * np.exp(-((Y - .90) / .08) ** 2)
pants = garment(pants_f, .003, .016 + fold)
belt = smax(smax(np.abs(Y - 1.062) - .021 + 0 * X, body - .025, .006), aZ - .3 + 0 * X, .001)

def surface_nets(d):
    """Glattes Vierecksnetz auf der Nullflaeche eines Abstandsfeldes"""
    S = d < 0; c = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; at = lambda A, o: A[o[0]:A.shape[0] - 1 + o[0], o[1]:A.shape[1] - 1 + o[1], o[2]:A.shape[2] - 1 + o[2]]
    cnt = sum(at(S, o).astype(np.int8) for o in c); cell = np.argwhere((cnt > 0) & (cnt < 8)); ix = np.full(cnt.shape, -1); ix[tuple(cell.T)] = np.arange(len(cell))
    g = {o: d[tuple((cell + o).T)] for o in c}; acc = np.zeros((len(cell), 3)); num = np.zeros(len(cell))
    for a in c:
        for ax in range(3):
            if a[ax]: continue
            b = tuple(v + (i == ax) for i, v in enumerate(a)); m = (g[a] < 0) != (g[b] < 0); t = np.where(m, g[a] / np.where(m, g[a] - g[b], 1), 0); e = np.array(a, float)[None].repeat(len(cell), 0); e[:, ax] = t; acc += e * m[:, None]; num += m
    P = cell + acc / num[:, None]; Q = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; A = np.moveaxis(S, ax, 0); e = np.argwhere(A[:-1] != A[1:]); inside = A[:-1][tuple(e.T)]; r = np.zeros_like(e); o = [i for i in range(3) if i != ax]; r[:, ax] = e[:, 0]; r[:, o[0]] = e[:, 1]; r[:, o[1]] = e[:, 2]
        r = r[(r[:, u] > 0) & (r[:, v] > 0) & (r < np.array(cnt.shape)).all(1)]; ins = S[tuple(r.T)]
        def cid(du, dv): w = r.copy(); w[:, u] -= du; w[:, v] -= dv; return ix[tuple(w.T)]
        f = np.stack([cid(1, 1), cid(0, 1), cid(0, 0), cid(1, 0)], 1); f[~ins] = f[~ins][:, ::-1]; Q.append(f[(f >= 0).all(1)])
    return P, np.concatenate(Q)
def mesh_of(d, iso=0.):
    p, q = surface_nets(np.asarray(d, np.float64) - iso); p = LO + p * H
    f = lambda P: samp(d, P)
    for _ in range(2):
        gr = grad(d, p); p = p - gr * np.clip(f(p), -H, H)[:, None] * .7
    v1, v2 = p[q[:, 1]] - p[q[:, 0]], p[q[:, 2]] - p[q[:, 0]]
    if np.mean(np.sum(np.cross(v1, v2) * grad(d, p[q[:, 0]]), 1)) < 0: q = q[:, ::-1]
    return p, q
def samp(d, P):
    t = np.clip((P - LO) / H, 0, n - 1.001); i = t.astype(int); f = t - i; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + d[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def grad(d, P, e=H * .8):
    g = np.stack([samp(d, P + np.eye(3)[a] * e) - samp(d, P - np.eye(3)[a] * e) for a in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

# ------------------------------------------------------------------ Szene
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; scene.render.fps = 60
def link(name, data): o = bpy.data.objects.new(name, data); scene.collection.objects.link(o); return o
def to_mesh(name, p, q): m = bpy.data.meshes.new(name); m.from_pydata([b2s(v) for v in p], [], q.tolist()); m.shade_smooth(); return link(name, m)
arm = bpy.data.armatures.new('Rig'); rig = link('Rig', arm); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for k, (pa, h, t) in J.items():
    e = arm.edit_bones.new(k); e.head, e.tail = b2s(h), b2s(t); e.parent = arm.edit_bones.get(pa) if pa else None
bpy.ops.object.mode_set(mode='OBJECT'); arm.display_type = 'STICK'; rig.show_in_front = True

p, q = mesh_of(body)
# unter der Kleidung verborgene Haut entfernen
hid = (samp(np.broadcast_to(vest_f, n), p) > .022) | (samp(np.broadcast_to(pants_f, n), p) > .022)
q = q[~hid[q].all(1)]; used = np.unique(q); mp = np.full(len(p), -1); mp[used] = np.arange(len(used)); BP, BQ = p[used], mp[q]
skin = to_mesh('Fell', p, mesh_of(body)[1])            # vollstaendiger Koerper fuer die Gewichte
bpy.ops.object.select_all(action='DESELECT'); skin.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')        # Blenders Heat-Weighting
names = list(J); W = np.zeros((len(p), len(names))); gi = {g.index: names.index(g.name) for g in skin.vertex_groups}
for v in skin.data.vertices:
    for g in v.groups: W[v.index, gi[g.group]] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
I = names.index; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# Maul: saubere Trennung Ober-/Unterkiefer
def jawfix(P, W):
    s = P[:, 1] - mouth_y(P[:, 0]); wid = .0025 + np.maximum(0, MX - P[:, 0]) * .42; j = 1 - ss(-wid, wid, s); j *= ss(.13, .27, P[:, 0]) ; hd = W[:, I('head')] + W[:, I('jaw')]
    m = (P[:, 0] > .13) & (P[:, 1] > 1.68) & (P[:, 1] < 2.0); W[m, I('jaw')] = hd[m] * j[m]; W[m, I('head')] = hd[m] * (1 - j[m]); return W
W = jawfix(p, W)
# Drehknochen: obere Haelfte folgt gedaempft, untere voll
for s in 'RL':
    for a, b in (('uaT', 'ua'), ('thT', 'th')):
        h, t = np.array(J[b + s][1]), np.array(J[b + s][2]); u = np.clip((p - h) @ (t - h) / ((t - h) @ (t - h)), 0, 1); w = W[:, I(a + s)] + W[:, I(b + s)]; f = ss(.12, .75, u); W[:, I(a + s)] = w * (1 - f); W[:, I(b + s)] = w * f
W[W < .02] = 0
def top4(W): o = np.argsort(-W, 1)[:, 4:]; W = W.copy(); np.put_along_axis(W, o, 0, 1); return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
W = top4(W); skinbvh = BVHTree.FromPolygons([Vector(v) for v in p], mesh_of(body)[1].tolist())
sq = mesh_of(body)[1]
def weights_at(P):   # Gewichte der naechsten Hautstelle uebernehmen
    R = np.zeros((len(P), len(names)))
    for i, v in enumerate(P):
        co, _, f, _ = skinbvh.find_nearest(Vector(v)); c = sq[f]; w = 1 / (np.linalg.norm(p[c] - v, axis=1) + 1e-4); R[i] = (W[c] * w[:, None]).sum(0) / w.sum()
    return R

# ------------------------------------------------------------------ alles zu einem Netz: Region + Toenung
parts = []   # (P, Q, W, reg(4), tint(ao, Maul, Zahn, Ohr))
muz = (BP[:, 0] - .355) + (1.84 - BP[:, 1]) * .25; muz[(BP[:, 1] < 1.68)] = -1
inner = np.clip((.0 - samp(body, BP)) * 0, 0, 1); t = np.zeros((len(BP), 4)); t[:, 0] = 1
gr = grad(body, BP); t[:, 1] = ss(-.0035, -.009, samp(closed, BP)) * (BP[:, 0] > MX - .012) * (np.abs(BP[:, 1] - mouth_y(BP[:, 0])) < .035)
t[:, 3] = np.exp(-(((BP[:, 0] - .118) / .022) ** 2 + ((BP[:, 1] - 2.09) / .05) ** 2 + ((np.abs(BP[:, 2]) - .093) / .018) ** 2)) * (gr[:, 0] > .2)
parts.append((BP, BQ, W[used], np.stack([muz, -np.ones_like(muz), -np.ones_like(muz), -np.ones_like(muz)], 1), t))
def add(P, Q, w, reg, tint=(1, 0, 0, 0)): parts.append((P, Q, w, np.tile(reg, (len(P), 1)).astype(float), np.tile(tint, (len(P), 1)).astype(float)))
def shell(d, f, lim):   # unsichtbare Innenseite weglassen
    P, Q = mesh_of(d); bad = samp(body, P) < lim; Q = Q[~bad[Q].any(1)]; u = np.unique(Q); m = np.zeros(len(P), int); m[u] = np.arange(len(u)); return P[u], m[Q]
P, Q = shell(vest, vest_f, -.012); add(P, Q, weights_at(P), (-1, 1, -1, -1)); P, Q = shell(pants, pants_f, -.012); add(P, Q, weights_at(P), (-1, -1, 1, -1)); P, Q = shell(belt, belt, -.012); add(P, Q, weights_at(P), (-1, .5, -1, -1))
one = lambda b, k: np.tile(np.eye(len(names))[I(b)], (k, 1))
def prim(kind, loc, scale, rz=0, ry=0, **kw):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(**kw); o = bpy.context.object
    if kind == 'cube': m = o.modifiers.new('b', 'BEVEL'); m.width = .35; m.segments = 3; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    else: me = o.data.copy()
    P = np.array([v.co for v in me.vertices]) * scale; c, s = math.cos(ry), math.sin(ry); P = np.stack([P[:, 0] * c + P[:, 2] * s, P[:, 1], -P[:, 0] * s + P[:, 2] * c], 1); c, s = math.cos(rz), math.sin(rz); P = np.stack([P[:, 0] * c - P[:, 1] * s, P[:, 0] * s + P[:, 1] * c, P[:, 2]], 1) + np.array(loc)
    me.calc_loop_triangles(); Q = np.array([list(t.vertices) for t in me.loop_triangles]); v = P[Q]; vol = np.sum(np.cross(v[:, 0] - P.mean(0), v[:, 1] - P.mean(0)) * (v[:, 2] - P.mean(0)))
    if vol < 0: Q = Q[:, ::-1]
    bpy.data.objects.remove(o); return P, Q
for up in (1, 0):      # Zaehne: grosse Pferdezaehne im Bogen
    for i in range(8):
        a = (i - 3.5) / 3.5 * 1.32; r = .034 - (0 if up else .003); x = .418 + math.cos(a) * .040 - (0 if up else .006); z = math.sin(a) * r; y = mouth_y(x) + (.0085 if up else -.0085)
        P, Q = prim('cube', (x, y, z), (.0056, .0125, .0071), ry=-a, size=2); add(P, Q, one('head' if up else 'jaw', len(P)), (-1,) * 4, (1, 0, 1, 0))
P, Q = prim('uv_sphere', (.385, mouth_y(.385) - .012, 0), (.050, .0085, .021), rz=-.13, segments=20, ring_count=12); add(P, Q, one('jaw', len(P)), (-1,) * 4, (1, 1, 0, 0))
off = 0; P_, Q_, W_, R_, T_ = [], [], [], [], []
for P, Q, w, r, t in parts:
    if Q.shape[1] == 4: Q = [tuple(f) for f in (Q + off)]
    else: Q = [tuple(f) for f in (Q + off)]
    P_.append(P); Q_ += Q; W_.append(w); R_.append(r); T_.append(t); off += len(P)
P, W, REG, TINT = map(np.concatenate, (P_, W_, R_, T_)); W = top4(W)
me = bpy.data.meshes.new('Kropotkina'); me.from_pydata([b2s(v) for v in P], [], [tuple(map(int, f)) for f in Q_]); me.shade_smooth(); ob = link('Kropotkina', me)
bpy.data.objects.remove(skin)

# ------------------------------------------------------------------ Umgebungsschatten in die Punkte backen
bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()); rng = np.random.default_rng(7); K = 40
u, v = rng.random(K), rng.random(K); ray = np.stack([np.sqrt(u) * np.cos(6.283 * v), np.sqrt(u) * np.sin(6.283 * v), np.sqrt(1 - u)], 1)
N = np.array([v.normal for v in me.vertices]); V = np.array([v.co for v in me.vertices]); ao = np.zeros(len(V))
for i in range(len(V)):
    nn = N[i]; a = np.array([1, 0, 0]) if abs(nn[0]) < .8 else np.array([0, 1, 0]); tx = np.cross(nn, a); tx /= np.linalg.norm(tx); ty = np.cross(nn, tx); o = Vector(V[i] + nn * .004); c = 0
    for d in ray[:, :1] * tx + ray[:, 1:2] * ty + ray[:, 2:] * nn:
        h = bvh.ray_cast(o, Vector(d), .32); c += 1 if h[0] is None else min(1, h[3] / .32) * .55
    ao[i] = c / K
TINT[:, 0] = np.clip(ao ** 1.25 * 1.08, 0, 1)
for nm, A in (('_REG', REG), ('_TINT', TINT)):
    at = me.attributes.new(nm, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', A.astype(np.float32).ravel())

# ------------------------------------------------------------------ Gewichte + Formschluessel
for i, nm in enumerate(names):
    g = ob.vertex_groups.new(name=nm)
    for k in np.nonzero(W[:, i] > 0)[0]: g.add([int(k)], float(W[k, i]), 'REPLACE')
ob.parent = rig; ob.modifiers.new('Rig', 'ARMATURE').object = rig
Nd = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); ob.shape_key_add(name='Basis'); teeth = TINT[:, 2] > .5
def gau(c, s, sym=True): c = np.array(c); d = np.minimum(np.linalg.norm((P - c) / s, axis=1), np.linalg.norm((P - c * [1, 1, -1]) / s, axis=1)) if sym else np.linalg.norm((P - c) / s, axis=1); return np.exp(-d ** 2)[:, None] * (~teeth)[:, None]
sg = np.sign(P[:, 2])[:, None]; out = lambda x, y, z: np.concatenate([np.full((len(P), 1), x), np.full((len(P), 1), y), sg * z], 1)
KEYS = {
    'wut': gau((.275, 1.985, .064), .030) * out(.010, -.017, -.004) + gau((.200, 2.0, .058), .026) * out(0, .007, 0) + gau((.435, 1.806, .046), .026) * out(-.004, .013, .004) + gau((.480, 1.822, .046), .018) * out(0, .004, .009) + gau((.35, 1.845, .05), .03) * out(0, .007, .004) + gau((MX + .01, 1.795, .055), .022) * out(0, -.008, .003),
    'schmerz': gau((.280, 1.980, .060), .028) * out(-.004, .014, -.004) + gau((.200, 1.995, .06), .028) * out(0, -.012, 0) + gau((.250, 1.905, .080), .028) * out(0, .012, 0) + gau((MX + .01, 1.795, .055), .026) * out(-.016, -.010, .008),
    'grinsen': gau((MX + .008, 1.797, .055), .026) * out(-.020, .021, .009) + gau((.37, 1.80, .055), .030) * out(-.004, .009, .006) + gau((.250, 1.905, .080), .026) * out(0, .008, .003),
    'atmen': gau((.09, 1.44, .06), .13) * Nd * .011 + gau((.08, 1.24, 0), .10) * Nd * .006,
}
for s, z in (('R', 1), ('L', -1)):
    KEYS['bizeps' + s] = gau((.045, 1.385, .345 * z), .052, False) * Nd * .026 + gau((-.02, 1.21, .455 * z), .05, False) * Nd * .009
    KEYS['schenkel' + s] = gau((.125, .77, .15 * z), .085, False) * Nd * .020 + gau((-.06, .52, .16 * z), .06, False) * Nd * .014
for nm, D in KEYS.items():
    k = ob.shape_key_add(name=nm); k.data.foreach_set('co', np.array([b2s(v) for v in P + D], np.float32).ravel()); k.slider_max = 1.5

# Vorschaufarben fuer Blender
cols = [('Fell', (.60, .56, .66, 1), .7), ('Leder', (.012, .01, .015, 1), .35), ('Karo', (.38, .01, .035, 1), .8), ('Maul', (.45, .06, .08, 1), .3), ('Zahn', (.9, .85, .72, 1), .2)]
for nm, c, r in cols: m = bpy.data.materials.new(nm); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = r; m.diffuse_color = c; me.materials.append(m)
mi = np.where(TINT[:, 2] > .5, 4, np.where(TINT[:, 1] > .5, 3, np.where(REG[:, 1] > 0, 1, np.where(REG[:, 2] > 0, 2, 0))))
me.polygons.foreach_set('material_index', [int(mi[f.vertices[0]]) for f in me.polygons])
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{OUT}/kropotkina.blend'), compress=True)
# Fuer das Spiel: ein Material, ein Netz
me.materials.clear(); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/kropotkina.glb', export_format='GLB', use_selection=True, export_attributes=True, export_materials='NONE', export_animations=False, export_morph_normal=False, export_try_sparse_sk=True, export_texcoords=False, export_def_bones=False)
print('FERTIG Punkte', len(P), 'Flaechen', len(Q_), 'Knochen', len(names), 'Formen', len(KEYS), 'ohne Gewicht', int((W.sum(1) < .5).sum()), 'AO', ao.min().round(2), ao.mean().round(2), 'KB', os.path.getsize(f'{OUT}/kropotkina.glb') // 1024)
