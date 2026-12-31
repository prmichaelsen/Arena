# Run: reflect secret exec MESHY=meshy.api_key -- python3 gen.py <id>
# Makes one gun with Meshy: python gen.py <id>
import json,os,sys,time,urllib.request as u
K=os.environ['MESHY']; H={'Authorization':'Bearer '+K,'Content-Type':'application/json'}; B='https://api.meshy.ai/openapi/v2/text-to-3d'
TAIL=', single weapon only, no hands, no person, no stand, compact chunky silhouette, brushed gunmetal and dark grey armor plating with fine mechanical detail, neutral grey colours, stylized sci-fi arena shooter game weapon, Halo inspired'
P={
'bloom':'futuristic wide-beam energy projector gun, six thick armored metal blades at the front opening outward like flower petals around a pointed emitter spike, three ring coils around a short barrel behind the blades, round power cell canister slung under the barrel, angular armored rear body, one pistol grip, no magazine, no scope',
'dish':'futuristic handheld cone beam emitter cannon, wide round flared dish muzzle made of overlapping armored petals with a crystal emitter rod in the center, thick coil rings stepping down in size behind it, chunky angular armored body, cylindrical battery under the barrel, one pistol grip, no magazine, no scope',
'claw':'alien-tech heat ray projector weapon, short and heavy, six curved claw blades spread open in a circle at the front around a glowing-lens emitter, ribbed heat sink barrel, exposed cables and coils, big angular armored rear housing with a power cell underneath, one pistol grip, no magazine, no scope',
}
def call(p,d=None):
    try: return json.load(u.urlopen(u.Request(B+p,json.dumps(d).encode() if d else None,H),timeout=60))
    except u.HTTPError as e: print('HTTP',e.code,e.read().decode()[:600]); sys.exit(1)
k=sys.argv[1]
i=call('',{'prompt':P[k]+TAIL,'ai_model':'meshy-t2.5','target_polycount':4000,'texture_model':'meshy-7'})['result']; print(k,i,flush=True)
while 1:
    t=call('/'+i)
    if t['status'] in('SUCCEEDED','FAILED','CANCELED'): break
    time.sleep(5)
json.dump(t,open(k+'.json','w'),indent=1); print(k,t['status'],t.get('task_error'),flush=True)
if t['status']=='SUCCEEDED':
    u.urlretrieve(t['model_urls']['glb'],k+'.glb'); u.urlretrieve(t['thumbnail_url'],k+'.png'); print(k,'saved',os.path.getsize(k+'.glb'),flush=True)
