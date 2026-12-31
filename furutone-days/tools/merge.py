import json,glob,html,re,collections,sys
W={};R={};N={}
for f in glob.glob('/tmp/claude-tool-results/*/*'):
    try: d=json.load(open(f))
    except Exception: continue
    if 'rawHtml' not in d or 'overpass' not in d['metadata'].get('url',''): continue
    r=html.unescape(re.sub(r'<[^<>]*>','',d['rawHtml'])) if d['rawHtml'].lstrip().startswith('<') else d['rawHtml']
    try: j=json.loads(r[r.index('{'):r.rindex('}')+1])
    except Exception as e: print('bad',f[-40:],e,r[:200]); continue
    if 'remark' in j: print('REMARK',j['remark'])
    for e in j['elements']:
        if e['type']=='way' and 'geometry' in e: W[e['id']]=e
        elif e['type']=='relation' and 'members' in e: R[e['id']]=e
        elif e['type']=='node' and 'lat' in e: N[e['id']]=e
# REL2WAY: buildings mapped as multipolygons -> outer rings
nr=0
for r in R.values():
    t=r.get('tags',{})
    if 'building' not in t or 'ヨーカドー' in t.get('name',''): continue   # that store was demolished after closing in 2024
    segs=[m['geometry'] for m in r['members'] if m.get('role')!='inner' and m.get('geometry')]
    k=lambda p:(p['lat'],p['lon'])
    while segs:
        g=list(segs.pop())
        while k(g[0])!=k(g[-1]):
            for i,q in enumerate(segs):
                if k(q[0])==k(g[-1]): g+=q[1:];segs.pop(i);break
                if k(q[-1])==k(g[-1]): g+=q[::-1][1:];segs.pop(i);break
            else: break
        if len(g)>3 and k(g[0])==k(g[-1]): nr+=1;W[-r['id']*10-len(segs)]=dict(type='way',id=-r['id']*10-len(segs),tags=t,geometry=g)
print('buildings from relations',nr)
json.dump(dict(w=list(W.values()),r=list(R.values()),n=list(N.values())),open('osm.json','w'),ensure_ascii=False)
print(len(W),len(R),len(N))
C=collections.Counter
b=[w for w in W.values() if 'building' in w.get('tags',{})]
print('bld',len(b),C(w['tags']['building'] for w in b).most_common(25))
print('levels',C(w['tags'].get('building:levels') for w in b).most_common(18))
print('roof',C(w['tags'].get('roof:shape') for w in b).most_common(6),sum('height' in w['tags'] for w in b))
for k in ['highway','railway','waterway','natural','landuse','leisure','amenity','barrier','man_made']:
    print(k,C(w['tags'][k] for w in W.values() if k in w.get('tags',{}) and 'building' not in w['tags']).most_common(22))
    print('   node',C(w['tags'][k] for w in N.values() if k in w.get('tags',{})).most_common(12))
for r in R.values(): print('rel',{k:v for k,v in r['tags'].items() if k!='type'},len(r['members']))
print(C(w['tags'].get('bridge') for w in W.values() if 'highway' in w.get('tags',{})or'railway' in w.get('tags',{})), C(w['tags'].get('name') for w in W.values() if 'waterway' in w.get('tags',{})).most_common(14))
