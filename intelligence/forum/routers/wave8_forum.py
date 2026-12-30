"""Public, source-linked readings. Verified replies pass through a private review queue."""
import re,sqlite3,hashlib,json
from contextlib import closing
from html import escape
from fastapi import APIRouter,HTTPException,Query,Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from ..services import members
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

def card(row):
    sig=hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    fields={k:escape(v,quote=True) for k,v in row.items()}
    sample='<details class="sample"><summary>Sample conversation · fictional profiles</summary>'+''.join(
        '<div class="exchange"><span aria-hidden="true" class="avatar a'+str(i)+'">'+NAMES[i][0]+NAMES[i].split()[1][0]+
        '</span><div><strong>'+NAMES[i]+'</strong> <small>Example</small><p>'+escape(message)+'</p></div></div>'
        for i,message in EXAMPLES[row['slug']])+'</details>'
    if row['slug'] in ('radar','sag','cost','shift'):sample=sample.replace('<details ','<details open ')
    replies=''.join('<blockquote><small>'+escape(r['handle'])+' · '+r['posted']+' UTC</small><p>'+
        escape(r['body'])+'</p><div class="stamp">SHA-256 '+r['digest']+'</div></blockquote>'
        for r in members.visible(row['slug']))
    action='<button type="button" data-post>Verify &amp; submit for review</button>' if members.enabled() else ''
    return ('''<article id="{slug}"><small>'''+escape(CHANNELS[row['channel']])+''' &nbsp; / &nbsp; {anchor}</small>
      <h2><a href="#{slug}">{question}</a></h2><p>{prompt}</p>
      <footer><a href="{url}">{source} ↗</a><a href="{study}">{action} →</a></footer>
      {sample}{replies}<details><summary>Write a response</summary><label>Draft · 12 to 2,500 characters
        <textarea maxlength="2500" rows="5" autocomplete="off"></textarea></label>
      <button type="button" data-save>Save on device</button> <button type="button" data-clear>Clear</button>
      {reply_button}<output aria-live="polite"></output></details>
      <div class="stamp">SHA-256 '''+sig+'''</div></article>''').format(**fields,sample=sample,replies=replies,reply_button=action)

def forum(channel='',q:str=Query('',max_length=96)):
    rows=search(q,channel)
    links=''.join('<a '+('aria-current="page" ' if c==channel else '')+'href="/forum'+('/'+c if c else '')+'">'+escape(title)+'</a>'
        for c,title in {'':'All topics',**CHANNELS}.items())
    signup='''<aside><button type="button" id="join">Create a passkey</button>
    <div><strong>Join the discussion.</strong> Sign each reply with your passkey. A moderator reviews it before publication.
    <details><summary>Posting rules and privacy</summary>
    Cite your sources. Leave out personal details and sales pitches. We publish replies under a generated reader name.
    Saved drafts stay in this browser until cleared. We store your public credential, submitted text and review history.
    Losing your passkey means starting a new identity.</details>
    <output id="member" aria-live="polite"></output></div></aside>''' if members.enabled() else '<p>Public replies are closed. Drafts stay on this device.</p>'
    cards=''.join(map(card,rows)) or '<p>No topics matched. Try a shorter phrase or <a href="/forum">clear the filters</a>.</p>'
    return HTMLResponse(f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Evidence forum | ODC Matrix</title>
    <meta name="description" content="Discuss data center engineering, planning records, operations and careers. Read the evidence, search four channels and contribute a moderated reply.">
    <link rel="canonical" href="https://odcmatrix.com/forum{'/'+channel if channel else ''}">
    <link rel="icon" href="/wave3/odc-still.png"><link rel="stylesheet" href="/forum-assets/forum.css">
    <script defer src="/forum-assets/forum.js"></script></head><body>
    <header><a href="/"><img src="/wave3/odc-still.png" alt="ODC Matrix" width="192" height="30"></a>
    <a href="/">Home</a><a href="/tools.html#library">Tools</a><a href="/intel/globe">Atlas</a><a href="/jobs/">Careers</a><a href="/contact.html">Contact</a></header>
    <main><div class="lead"><small>ODC Matrix &nbsp; / &nbsp; Community</small>
    <h1>Evidence forum</h1><p>Check a source, compare notes and ask a better question. Sample conversations use fictional profiles.</p>
    <svg viewBox="0 0 300 160" aria-hidden="true"><path d="M0 16H74L139 80H300M0 144H74L139 80M0 80H166L224 22H300M166 80L224 138H300"/>
    <circle cx="139" cy="80" r="13"/><circle cx="224" cy="22" r="5"/><circle cx="74" cy="144" r="5"/></svg></div>
    {signup}<form role="search"><input name="q" type="search" maxlength="96" aria-label="Search this channel" placeholder="Search this channel" value="{escape(q,quote=True)}"><button>Search</button></form>
    <nav aria-label="Channels">{links}</nav><div class="bar"><span><b>{len(rows)}</b> {'topic' if len(rows)==1 else 'topics'}</span><button id="print">Print archive</button></div>
    <section>{cards}</section>
    <details id="moderation"><summary>Moderator access</summary>
      <p><strong>Tenshi · Moderator</strong> — Sign in with your passkey to review submissions.</p>
      <button id="review">Open review queue</button>
      <details id="setup"><summary>First-time setup</summary>
      <label>Private moderator invitation <input type="file" id="invite" accept=".txt"></label>
      <button id="enroll">Create passkey for Tenshi</button></details>
      <output id="review-note" aria-live="polite"></output><div id="queue"></div>
    </details><div class="copyright"><a href="https://tenshisystems.com">© 2027 · Design by Tenshi Systems</a></div></main></body></html>''',headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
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
