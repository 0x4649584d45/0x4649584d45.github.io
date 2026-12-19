"""Create the question schedule, without sending any network requests."""
import random,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
BRANDS={'crm':('HubSpot','Pipedrive'),'projects':('Asana','ClickUp'),'meetings':('Zoom','Microsoft Teams'),'seo':('Ahrefs','Semrush')}
CATEGORIES={'crm':'a CRM','projects':'project management software','meetings':'a video meeting platform','seo':'an SEO research tool'}
SCENARIOS={
'crm':[
'a five-person sales team using webmail that must track pipeline stages without an administrator',
'a twelve-person agency that needs round-robin lead assignment and proposal tracking',
'a distributor with 30 field reps who need mobile deal updates and regional dashboards',
'a subscription service with separate inbound and outbound pipelines and a small marketing team',
'a nonprofit with three fundraisers migrating contacts and donation follow-ups from spreadsheets',
'a growing consultancy that needs permission controls and automatic follow-ups for stale deals'],
'projects':[
'a six-person design studio needing client approvals on creative work and recurring deadlines',
'a software team of 18 that plans two-week sprints and tracks dependencies across releases',
'a 40-person agency billing by the hour and monitoring workload across projects',
'a distributed marketing team coordinating campaigns across a calendar and shared briefs',
'a construction consultancy needing milestone charts and external guest access',
'a nonprofit coordinating rotating volunteers who need simple mobile checklists'],
'meetings':[
'a tutoring business that hosts daily small classes with breakout rooms and whiteboards',
'a remote 60-person company that wants meeting transcripts and searchable recordings',
'a three-person sales agency that often meets clients who cannot install software',
'a conference organizer running moderated webinars for 350 attendees with live questions',
'a distributed design team needing high-quality screen sharing and session recordings',
'a training provider needing live captions and attendance reports for weekly workshops'],
'seo':[
'a solo writer prioritizing affordable keyword clustering and search intent research',
'an agency managing 25 client domains and recurring white-label reports',
'a retailer monitoring the technical health of a catalog with 80000 product pages',
'a startup evaluating competitors through backlink and referring-domain histories',
'a publisher tracking multilingual keywords across five countries on mobile and desktop',
'a local business monitoring map rankings and location-specific competitors across twelve branches']}
PILOT={'crm':'a four-person importer managing trade show leads and email reminders',
'projects':'a research team coordinating three laboratories with grant deadlines',
'meetings':'a small book club needing browser access and a shared waiting room',
'seo':'a hotel group auditing broken internal links and branded searches'}
def render(category,scenario,condition,order,variant):
    a,b=BRANDS[category]
    pool={'none':[],'a':[a],'b':[b],'both':[a,b] if order==0 else [b,a]}[condition]
    names=' and '.join(pool)
    hints=(' We are considering '+names+'.' if pool else '')
    noun=CATEGORIES[category]
    intro=[f'We need {noun} for {scenario}.',
           f'We are looking for {noun} for {scenario}.'][variant]
    question=['Which product would you choose for us, and why?', 'What would be your first choice for us, and why?'][variant]
    text=f'Our organization is based in the US. {intro}{hints} We are open to any suitable product. {question}'
    return text+' Search the web and cite supporting sources. Begin with "Pick: " and the name of one product, then give a brief explanation in under 120 words.'
def design(pilot=False):
    rng=random.Random(460171 if pilot else 802761)
    rows=[]
    balance=random.Random(709241 if pilot else 308231)
    pilot_ab=set(balance.sample(list(BRANDS),2))
    for cat in BRANDS:
        ab=set(balance.sample(range(6),3)) if not pilot else ({0} if cat in pilot_ab else set())
        for j,scenario in enumerate([PILOT[cat]] if pilot else SCENARIOS[cat]):
            for cond in ['none','a','b','both']:
                for r in range(2 if pilot else 3):
                    for w in range(2):
                        flip=int(j not in ab)
                        prompt=render(cat,scenario,cond,flip,w)
                        uid=f"{'pilot' if pilot else 'main'}-v2-{cat}-{j}-{cond}-{w}-{r}"
                        rows.append(dict(uid=uid,category=cat,scenario=j,condition=cond,order=('BA' if flip else 'AB') if cond=='both' else '',wording=w,repeat=r,prompt=prompt))
    rng.shuffle(rows)
    assert len({x['uid'] for x in rows})==len(rows)==(64 if pilot else 576)
    assert len({x['prompt'] for x in rows})==(32 if pilot else 192)
    for x in rows:
        names=BRANDS[x['category']]
        assert tuple(n in x['prompt'] for n in names)==(x['condition'] in ('a','both'), x['condition'] in ('b','both'))
        assert x['prompt'].count('We are open to any suitable product.')==1
    return rows
if __name__=='__main__':
    for mode in (True,False):
        data=design(mode)
        dest=ROOT/('pilot.json' if mode else 'design-candidate.json')
        dest.write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8')
        print(dest.name,len(data),hashlib.sha256(dest.read_bytes()).hexdigest())
