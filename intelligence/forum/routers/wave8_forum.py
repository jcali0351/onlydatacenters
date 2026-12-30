"""Public, source-linked readings. Verified replies pass through a private review queue."""
import re,sqlite3,hashlib,json
from contextlib import closing
from html import escape
from conduit import engine
from fastapi import APIRouter,HTTPException,Query,Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from ..services import members
from ..services.entities import render as render_entities
from ..services.examples import NAMES,EXAMPLES
from fastapi.responses import HTMLResponse

router=APIRouter()
CHANNELS={'field-intel':'Field intel','grid-silicon':'Grid & silicon','law-civic':'Law & civic','careers-trades':'Careers & trades'}
# Stable slug, channel, anchor, question, reading prompt, first-party reference, companion exercise.
THREADS=[
 ('radar','field-intel','Sentinel-1','How would you verify a new building from orbit?',
  'Line up two passes over the same site. Record their dates, orbit and footprint. Before calling a brighter patch a new roof, look for another pass or a dated permit that could rule out changes in moisture or viewing angle.',
  'Copernicus Browser','https://browser.dataspace.copernicus.eu/','Locate a site','/intel/globe'),
 ('shake','field-intel','USGS','Did a nearby earthquake affect a campus?',
  'Pick an event and compare its epicenter with the nearest mapped facility. Look for a local intensity report. What would you need from the operator to establish whether service changed?',
  'USGS earthquake map','https://earthquake.usgs.gov/earthquakes/map/','Locate a site','/intel/globe'),
 ('sag','grid-silicon','Power quality','Can a longer buffer prevent a transfer?',
  'Pick a rack load and assume a short voltage dip. Estimate the energy needed to carry that load until voltage recovers. Which assumptions about losses or load changes would you test next?',
  'Power and energy reference','https://www.eia.gov/energyexplained/electricity/measuring-electricity.php','Estimate rack power','/tools/rack-lab'),
 ('thermal','grid-silicon','Rack cooling','What buys a rack more time after a pump trip?',
  'Start with a rack power estimate. Which temperatures, coolant volumes and flow measurements would you need before estimating how quickly a rack heats up after losing circulation?',
  'Rack power study','/tools/rack-lab','Explore hardware','/tech/hardware'),
 ('cost','law-civic','FERC · RM26-4','Who carries the cost of unused capacity?',
  'A developer contracts for power and then delays a hall. Compare the delivery and generation floors in the classroom contracts. Read the federal proceeding separately and mark which questions still require the signed agreement.',
  'FERC proceeding','https://ferc.gov/rm26-4','Review policies','/policy/moratoriums'),
 ('minutes','law-civic','Public records','Which records would settle a zoning dispute?',
  'Identify the body that voted, the parcel and the meeting date. Draft a narrow request for the adopted minutes and exhibits. Check the applicable local procedure before contacting the records officer. Federal FOIA covers federal agencies.',
  'FOIA.gov guide','https://www.foia.gov/how-to.html','Find a jurisdiction','/tools/civic-brief'),
 ('shift','careers-trades','Operations','How do you compare two shift offers?',
  'Pick two employer listings with a published range. Keep base pay, shift premium, overtime and on-call time separate. Write down one question for each employer where the posting leaves a gap.',
  'Direct employer listings','/jobs/','Explore openings','/jobs/'),
 ('training','careers-trades','Apprenticeships','What skills bridge a trade and a commissioning role?',
  'Compare a registered apprenticeship with a commissioning listing. Match each required task to a supervised training objective. Which qualifications does the employer explicitly require on day one?',
  'Apprenticeship.gov','https://www.apprenticeship.gov/','Find roles','/jobs/')]
KEYS='slug channel anchor question prompt source url action study'.split()

def search(query='',channel=''):
    if channel and channel not in CHANNELS:raise HTTPException(404)
    words=re.findall(r'\w+',query[:96])[:10]
    with closing(sqlite3.connect(':memory:')) as con:
        con.execute('CREATE VIRTUAL TABLE topics USING fts5(anchor,question,prompt)')
        con.executemany('INSERT INTO topics VALUES(?,?,?)',[r[2:5] for r in THREADS])
        ids=[row[0]-1 for row in con.execute('SELECT rowid FROM topics WHERE topics MATCH ? ORDER BY rank',
             (' AND '.join('"'+w+'"*' for w in words),))] if words else range(len(THREADS))
        if words and members.enabled():
            ids.extend(i for i,t in enumerate(THREADS) if i not in ids and members.visible(t[0],query))
        return [dict(zip(KEYS,THREADS[i])) for i in ids if not channel or THREADS[i][1]==channel]

@router.get('/api/v1/forum/topics')
def topics(q:str=Query('',max_length=96),channel:str=''):
    return dict(author='ODC Matrix',posting=members.enabled(),
        topics=[dict(row,replies=members.visible(row['slug'])) for row in search(q,channel)])

ICONS={
 '':'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 'field-intel':'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l8-8M19 4h1v1',
 'grid-silicon':'M14 2L4 14h7l-1 8 10-12h-7z',
 'law-civic':'M2 9l10-6 10 6H2zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
 'careers-trades':'M3 7h18v14H3zM8 7V4h8v3M3 12l9 3 9-3M12 13v3'}
def icon(c):
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+ICONS[c]+'"/></svg>'

def card(row):
    sig=hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    fields={k:escape(v,quote=True) for k,v in row.items()}
    fields['prompt']=render_entities(row['prompt'])
    sample='<details class="sample"><summary>Sample conversation · fictional profiles</summary>'+''.join(
        '<div class="exchange"><span aria-hidden="true" class="avatar a'+str(i)+'">'+NAMES[i][0]+NAMES[i].split()[1][0]+
        '</span><div><strong>'+escape(NAMES[i])+'</strong> <small>Example</small><p>'+render_entities(message)+'</p></div></div>'
        for i,message in EXAMPLES[row['slug']])+'</details>'
    live=members.visible(row['slug'])
    replies=''.join('<blockquote><small>'+escape(r['handle'])+' · '+escape(r['posted'])+' UTC</small><p>'+
        render_entities(r['body'])+'</p><div class="stamp">SHA-256 '+escape(r['digest'])+'</div></blockquote>'
        for r in live)
    action='<button type="button" data-post>Verify &amp; submit for review</button>' if members.enabled() else ''
    count=f"{len(live)} {'reply' if len(live)==1 else 'replies'}" if live else 'Open topic'
    return ('''<article id="{slug}" class="topic {channel}"><details class="discussion">
      <summary><span class="identity">{icon}</span><span class="subject"><small>'''+escape(CHANNELS[row['channel']])+''' <i></i> {anchor}</small>
      <strong>{question}</strong></span><span class="view">{count}</span>
      <svg class="expand" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="thread"><p>{prompt}</p>
      <footer><a href="{url}">{source} ↗</a><a href="{study}">{action} →</a></footer>
      {sample}{replies}<details><summary>Write a response</summary><label>Draft · 12 to 2,500 characters
        <textarea maxlength="2500" rows="5" autocomplete="off" aria-describedby="{slug}-links"></textarea></label>
      <details class="forum-help" id="{slug}-links"><summary>Link equipment, a facility or a simulator</summary>
        <p>Use the ID from a public record. These examples become links when a reply is published.</p>
        <code>[[sku:vertiv-xdu-1350]]</code> <code>[[facility:meta-hyperion]]</code> <code>[[sim:800v-sst]]</code>
      </details>
      <button type="button" data-save>Save on device</button> <button type="button" data-clear>Clear</button>
      {reply_button}<output aria-live="polite"></output></details>
      <div class="stamp">SHA-256 '''+sig+'''</div></div></details></article>''').format(**fields,sample=sample,replies=replies,reply_button=action,icon=icon(row['channel']),count=count)

def forum(channel='',q:str=Query('',max_length=96)):
    rows=search(q,channel)
    links=''.join('<a '+('aria-current="page" ' if c==channel else '')+'href="/forum'+('/'+c if c else '')+'">'+icon(c)+escape(title)+'</a>'
        for c,title in {'':'All topics',**CHANNELS}.items())
    signup='<a class="join" href="#join-guide">Join the forum</a>' if members.enabled() else ''
    cards=''.join(map(card,rows)) or '<p>No topics matched. Try a shorter phrase or <a href="/forum">clear the filters</a>.</p>'
    return HTMLResponse(engine(f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Evidence forum | ODC Matrix</title>
    <meta name="description" content="Discuss data center engineering, planning records, operations and careers. Read the evidence, search four channels and contribute a moderated reply.">
    <link rel="canonical" href="https://odcmatrix.com/forum{'/'+channel if channel else ''}">
    <link rel="icon" href="/wave3/odc-still.png"><link rel="stylesheet" href="/forum-assets/forum.css?v=entities1">
    <script defer src="/forum-assets/forum.js?v=discussions2"></script></head><body>
    @@BUSBAR@@
    <main>
    <div class="lead odc-forum-film">
    <video muted loop playsinline preload="none" poster="/brand/hall-wide.webp" aria-hidden="true"></video>
    <button type="button" class="odc-play" hidden>Play</button>
    <div class="width">{signup}<small>ODC Matrix &nbsp; / &nbsp; Community</small>
    <h1>Data center forum</h1><p>Discuss site plans, power, cooling and careers.</p></div></div>
    <div class="width layout"><div class="side">
    <nav aria-label="Channels"><h2>Channels</h2>{links}</nav>
    <aside id="join-guide"><h2>Join the conversation</h2>
    <p>Read freely. Create a passkey to reply under a public screen name. Tenshi reviews submissions before publication.</p>
    <button type="button" id="join">Create a passkey</button><output id="member" aria-live="polite"></output>
    <details><summary>Posting rules and privacy</summary><p>Cite sources. Leave out personal details and sales pitches. Saved drafts stay in this browser. We store your public credential, submitted text and review history. Keep your passkey to retain your identity.</p></details>
    <a class="modlink" href="#moderation">Moderator access ↗</a></aside>
    </div>
    <div class="feed"><div class="bar"><h2>{escape(CHANNELS.get(channel,'All topics'))} <b>{len(rows)}</b></h2>
    <form role="search"><input name="q" type="search" maxlength="96" aria-label="Search this channel" placeholder="Search topics" value="{escape(q,quote=True)}"><button aria-label="Search"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg></button></form></div>
    <section>{cards}</section>
    <div class="endbar"><p>Opening questions by ODC Matrix. Sample conversations use fictional profiles.</p><button id="print">Print archive</button></div>
    </div></div>
    <div class="width"><details id="moderation"><summary>Moderator access</summary>
      <p><strong>Tenshi · Moderator</strong> — Sign in with your passkey to review submissions.</p>
      <button id="review">Open review queue</button>
      <details id="setup"><summary>First-time setup</summary>
      <label>Private moderator invitation <input type="file" id="invite" accept=".txt"></label>
      <button id="enroll">Create passkey for Tenshi</button></details>
      <output id="review-note" aria-live="polite"></output><div id="queue"></div>
    </details></div><div class="copyright"><a href="https://tenshisystems.com">© 2027 · Design by Tenshi Systems</a></div></main></body></html>''','/forum'+('/'+channel if channel else '')),headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"})

router.add_api_route('/forum',forum,methods=['GET'],response_class=HTMLResponse)
router.add_api_route('/forum/{channel}',forum,methods=['GET'],response_class=HTMLResponse)

async def handle(request,action):
    from ..services.boundary import accept,message
    if not members.enabled():raise HTTPException(403)
    if request.headers.get('origin')!=members.identity()[1]:raise HTTPException(403)
    accept(request,6 if action=='register' else 15)
    try:
        data=await message(request)
        if not isinstance(data,dict):raise ValueError()
        if action=='options':answer=await run_in_threadpool(members.issue,data)
        else:answer=await run_in_threadpool(members.verify,data,action)
        return JSONResponse(answer,headers={'Cache-Control':'no-store'})
    except (ValueError,UnicodeError,RecursionError):raise HTTPException(400,'Invalid request.')
    except sqlite3.IntegrityError:raise HTTPException(409,'This item has already been received.')

@router.post('/api/v1/forum/options')
async def options(request:Request):return await handle(request,'options')

@router.post('/api/v1/forum/register')
async def register(request:Request):return await handle(request,'register')

@router.post('/api/v1/forum/post')
async def submit(request:Request):return await handle(request,'reply')

@router.post('/api/v1/forum/moderate')
async def moderate(request:Request):return await handle(request,'moderate')
