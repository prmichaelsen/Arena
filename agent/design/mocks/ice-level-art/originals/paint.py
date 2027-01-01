# @scry.entry
# id: code.arena-ice-level-art-painter~6af56cba
# kind: code
# status: active
# weight: 0.4
# tags: ["topic:arena", "arena", "topic:concept-art", "concept-art", "topic:replicate", "replicate", "ice-level"]
# summary: >
#   Paints the concept art of ArenaCraft's ice level on Replicate: the prompts,
#   three looks and a half-and-half one, seven places, a cap over all runs,
#   and the overview picture as a reference so that one look stays one look.
#   Also: nano-banana-pro, nano-banana-2, spent.json, shrink.py, image_input,
#   price per picture.
# rationale: >
#   The prompts are needed to paint another place in the look that is picked.
# applies: >
#   painting more pictures of the ice level, making concept art for another level
# seeded_questions:
#   - "Which prompts made the ice level's concept art?"
#   - "replicate concept art script with a spend cap"
# @scry.entry.end
# Concept art for the planned ice level, from Replicate. Every picture passes the spend guard, and all of them together stop at CAP dollars.
# Run from anywhere:  REFLECT_ROOT=<the reflect checkout> reflect secret exec TOK=replicate.api_token -- python3 paint.py <name> ...      `python3 paint.py` lists the names
import base64, json, os, re, sys, time, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE); LOG = HERE + '/spent.json'
sys.path.insert(0, os.environ.get('REFLECT_ROOT', ''))  # where agent.lib.spend_guard is
CAP = 3.0
MODELS = {'pro': ('google/nano-banana-pro', 0.15, '2K'), 'two': ('google/nano-banana-2', 0.101, '2K')}  # dollars a picture at this size

GAME = ('Environment concept art for a fast multiplayer arena shooter, painted as the finished game would look: clear readable shapes, '
  'solid walkable floors, strong light and dark, crisp detail. A few tiny armoured soldiers give the scale. No text, no letters, no labels, no logo, no interface, no frame. ')
LOOK = {
  'half': ('The left half is a living glacier and nothing built by anyone, as in the first attached picture: deep blue and turquoise ice with snow on the ledges. Towards the right half a nest of alien insects has taken the ice over, as in the second attached picture: '
    'thick dark branching veins that carry a glowing amber fluid, ribbed resin over archways, clusters of pale eggs. The veins thin out and end around the cavern in the middle. No creatures in sight. Take only colours, light and materials from the attached pictures, not their layout. '),
  'glacier': ('The look is a living glacier and nothing built by anyone: deep blue and turquoise ice with rounded, wind-carved walls, white snow on the ledges, '
    'cold daylight falling in from above and glowing through thin ice, pale mist in the depths. '),
  'station': ('The look is a human drilling station frozen into a glacier: dark blue ice, with worn orange and grey steel walkways, struts, cables, pipes and ladders bolted into it, '
    'warm orange floodlights against the cold ice, dusk sky. '),
  'hive': ('The look is an ice cave taken over by a nest of alien insects: cold blue-white ice shot through with thick dark branching veins that carry a glowing amber fluid, '
    'ribbed resin growing over edges and archways, clusters of pale translucent eggs, amber light from inside the ice. No creatures in sight. '),
}
WHOLE = ('The whole level seen from high above at an angle, as one piece of glacier cut open at the front so that its inside shows. It is wider than deep and its two halves differ. '
  'On top, two long, broad winding canyons, each about a third as wide as the cavern, run from the left end to the right end, one along the back and one along the front, crossed high up by arched ice bridges, two of which are closed tunnels of ice. '
  'In the middle a huge round cavern opens. One broad bridge crosses it from left to right, and well below that a second bridge, whole and unbroken, crosses it from the front wall to the back wall, at a right angle to the first, so that from above the two make a cross. Two tiny ledges stick out of the cavern wall. The cavern has no floor, only darkness. '
  'Under the front canyon the cut shows a labyrinth of low tunnels. In some places the ice is so thin that soldiers show through it as blurred shapes. A team base stands at the left end in the open, another at the right end inside a hall of ice. ')
PLACE = {
  'canyon': 'Standing on the floor of a winding ice canyon 22 metres wide with walls 14 metres high. It bends out of sight ahead. An arched ice bridge crosses it high above. In the left wall a wide pane of thin translucent ice shows the blurred dark shapes of two soldiers on the other side. Blocks of fallen ice give cover. ',
  'tunnel-bridge': 'A bridge that is a closed tunnel of ice, hanging 12 metres up across a winding ice canyon 22 metres wide, seen from the canyon floor below and to the side. Its walls are so thin that the blurred dark shapes of two soldiers running inside show through. One round opening at each end leads into the canyon walls. ',
  'labyrinth': 'The way down into a labyrinth under the map: a ramp of ice leads from the daylight of a canyon into a dark junction where four low tunnels, 4 metres wide and 3.5 metres high, lead off. Overhead a pane of thin translucent ice is the floor of the canyon above, and the blurred dark shape of a soldier stands on it. ',
  'cavern': 'Inside a huge cavern of ice 60 metres across. A broad, level bridge runs whole and unbroken from the left wall all the way to the right wall, joined to the ice at both ends. Ten metres below it a second, narrower bridge, also whole, crosses it at a right angle, running away from us to an archway in the far wall, so that the two make a cross. Under both there is only a bottomless dark drop. Two small crow\'s nest ledges, each just big enough for two people, jut from the sheer walls with nothing leading to them, and one soldier is in the middle of a running leap from the upper bridge towards one. ',
  'crouch-tunnel': 'A very small tunnel at the foot of an ice wall, a low square hole only 1.3 metres high and as wide as one person. One armoured soldier crouches low to go in, and beside it another stands at full height, far taller than the hole. Light from the far end shows through it. ',
  'base-west': 'A team base on a raised shelf of ice at the head of a canyon, under the open sky: a flag stand in the middle of a broad floor, low walls of ice for cover, a ramp down into the canyon ahead, and a stair up to a ledge along the wall. Magenta lights mark the team. ',
  'base-east': 'A team base inside a wide hall hollowed out of the ice, with a high vaulted ceiling: a flag stand in the middle of a broad floor, pillars of ice for cover, and three ways out, a wide arch ahead to a canyon, a ramp going down and a stair going up. Cyan lights mark the team. ',
}
WHICH = {'canyon': ['glacier', 'hive'], 'tunnel-bridge': ['glacier', 'station'], 'labyrinth': ['station', 'hive'], 'cavern': ['glacier', 'hive'],
  'crouch-tunnel': ['station', 'hive'], 'base-west': ['station'], 'base-east': ['glacier']}
JOBS = {f'whole-{k}': ('pro', WHOLE + LOOK[k] + GAME, ['whole-glacier', 'whole-hive'] if k == 'half' else None) for k in ['glacier', 'station', 'hive', 'half']}
JOBS |= {f'{p}-{k}': ('two', PLACE[p] + LOOK[k] + GAME + 'The attached picture shows the whole level: take its colours, light and materials, not its viewpoint.', [f'whole-{k}']) for p, ks in WHICH.items() for k in ks}

spent = lambda: json.load(open(LOG)) if os.path.exists(LOG) else []
def ask(url, body=None):
    r = u.Request(url, json.dumps(body).encode() if body else None, {'Authorization': 'Bearer ' + os.environ['TOK'], 'Content-Type': 'application/json', 'User-Agent': 'curl/8.5.0', 'Prefer': 'wait'})
    return json.loads(re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', u.urlopen(r, timeout=120).read().decode()))
def paint(name):
    from agent.lib import spend_guard
    kind, prompt, like = JOBS[name]; model, price, size = MODELS[kind]
    total = sum(s['usd'] for s in spent())
    if total + price > CAP: sys.exit(f'{name}: {total:.2f} spent, {price} more would pass {CAP}')
    pictures = ['data:image/jpeg;base64,' + base64.b64encode(open(f'{OUT}/{n}.jpg', 'rb').read()).decode() for n in like or []] # made by shrink.py
    grant = spend_guard.authorize('replicate', price, what=f'ice level concept art: {name}')
    body = {'prompt': prompt, 'aspect_ratio': '16:9', 'resolution': size, 'output_format': 'jpg'}
    if like: body['image_input'] = pictures
    try:
        d = ask(f'https://api.replicate.com/v1/models/{model}/predictions', {'input': body})
        while d['status'] in ('starting', 'processing'): time.sleep(4); d = ask(d['urls']['get'])
    except Exception as e:
        spend_guard.settle(grant.call_id, 0 if getattr(e, 'code', 0) in (402, 422) else price); sys.exit(f'{name}: {e} {getattr(e, "read", lambda: b"")()[:300]}')
    ok = d['status'] == 'succeeded'; usd = price if ok else 0
    spend_guard.settle(grant.call_id, usd)
    json.dump(spent() + [{'name': name, 'model': model, 'usd': usd, 'id': d['id']}], open(LOG, 'w'), indent=1)
    if not ok: sys.exit(f'{name}: {d["status"]} {d.get("error")}')
    out = d['output']; out = out[0] if isinstance(out, list) else out
    open(f'{HERE}/{name}.full.jpg', 'wb').write(u.urlopen(u.Request(out, headers={'User-Agent': 'curl/8.5.0'}), timeout=120).read())
    print(name, usd, 'all so far', round(sum(s['usd'] for s in spent()), 3), flush=True)
if __name__ == '__main__':
    if len(sys.argv) < 2: print('\n'.join(JOBS))
    for n in sys.argv[1:]: paint(n)
