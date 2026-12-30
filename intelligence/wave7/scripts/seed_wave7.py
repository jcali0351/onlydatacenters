"""Idempotent Wave 7A study seed and separate, fail-closed primary source checks."""
from pathlib import Path
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.parse import urlsplit, urldefrag
import sqlite3, hashlib, json, argparse, sys, re, math

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migrations/007_wave7_legal_governance.sql"
# Closed catalog. No URL supplied by a visitor or by a candidate record is fetched.
SOURCES = {
    "va": "https://sustainability.dominionenergy.com/GS-5%20Large%20Load%20Rate%20Class%20Report.pdf#page=7",
    "nc": "https://news.duke-energy.com/releases/duke-energy-protects-customers-from-data-center-costs",
    "or": "https://www.pacificpower.net/content/dam/pcorp/documents/en/pacificpower/rates-regulation/oregon/filings/advice-26-020/Advice_26-020.pdf#page=18",
    "co": "https://s202.q4cdn.com/586283047/files/content_files/Xcel-Energy-Earnings-Presentation-Q3-2026.pdf#page=49",
    "tva": "https://static.epb.com/media/documents/EPB_LargeDataServiceRates_ScheduleDC_FINAL_111726.pdf#page=13",
    "oh": "https://www.aepohio.com/lib/docs/ratesandtariffs/Ohio/December_2026_Ohio_Power_Tariff_Book.pdf#page=116",
    "tx": "https://www.sos.texas.gov/sites/default/files/register/issue-edd7a0be-2026-10-02/html/October22026/Adopted%20Rules/16.ECONOMIC%20REGULATION.html",
    "la": "https://lpscpubvalence.lpsc.louisiana.gov/portal/PSC/ViewFile?fileId=YlvEWLb%2FAa0%3D#page=35",
    "in": "https://iurc.portal.in.gov/_entity/sharepointdocumentlocation/2b48cf93-d9ee-ef11-be20-001dd80b8c52/bb9c6bba-fd52-45ad-8e64-a444aef13c39?file=ord_46097_021925.pdf#page=69",
    "pa": "https://www.pplelectric.com/site/-/media/PPLElectric/At-Your-Service/Docs/Current-Electric-Tariff/2026/September/Pro-Forma-Retail-Tariff-Supplement---CPTR.pdf#page=30",
    "pge": "https://portlandgeneral.com/about/info/rates-and-regulatory/tariff",
    "ks": "https://www.kcc.ks.gov/news-11-6-25",
    "mo": "https://efis.psc.mo.gov/Document/Display/865219#page=1",
    "mn": "https://s202.q4cdn.com/586283047/files/content_files/Xcel-Energy-Earnings-Presentation-Q3-2026.pdf#page=49",
    "wi": "https://psc.wi.gov/Documents/PressReleases/04.24.2026PressRelease.PDF#page=3",
    "ky": "https://psc.ky.gov/pscecf/2025-00113/rick.lovekamp%40lge-ku.com/11252025033423/11-2025_PSC_DRPH_KU_Attach_to_Q14_-_KU_Clean_Stipulation_Tariff.pdf#page=35",
    "ga": "https://psc.ga.gov/site/assets/files/8617/media_advisory_data_centers_rule_1-23-2025.pdf#page=1",
    "fl": "https://www.floridapsc.com/library/Orders/2026/08006-2026.pdf#page=2",
    "disclosure": "https://www.cumberlandcounty.virginia.gov/DocumentCenter/View/139/Rezoning-Application-PDF#page=4",
    "noise": "https://www.fairfaxcounty.gov/topics/data-centers",
    "water": "https://www.phoenix.gov/content/dam/phoenix/pddsite/documents/planning-zoning-pud/z-29-a-14-1-n.pdf#page=19",
    "air": "https://www.epa.gov/stationary-engines/understanding-stationary-engines-rules",
    "grid": "https://www.govinfo.gov/content/pkg/BILLS-119hr2347enr/xhtml/BILLS-119hr2347enr.html",
    "tax": "https://codes.ohio.gov/ohio-revised-code/section-122.175",
    "roads": "https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B607A4193-0000-CE1E-B476-C87CA5CDDA69%7D#page=2",
    "heat": "https://eur-lex.europa.eu/eli/reco/2024/2395/oj/eng/pdf#page=16",
    "bond": "https://www.cumberlandcounty.virginia.gov/DocumentCenter/View/957/Energy-Facilities-Policy-Adopted-20240813#page=6",
    "ok": "https://piedmont-ok.gov/AgendaCenter/ViewFile/Agenda/_12072026-625#page=12",
    "ble": "https://piedmont-ok.gov/AgendaCenter/ViewFile/ArchivedAgenda/_12072026-393#page=8",
    "ferc": "https://www.govinfo.gov/content/pkg/FR-2026-08-07/html/2026-16175.htm",
    "me": "https://legislature.maine.gov/legis/bills/display_ps.asp?LD=307&snum=132",
    "az": "https://azleg.gov/legtext/57leg/2R/summary/S.1861-4168ATT_ASENACTED.DOCX.htm",
    "inTax": "https://www.iedc.in.gov/indiana-advantages/investments/data-center-sales-tax-exemption/overview",
    "vaTax": "https://law.lis.virginia.gov/vacode/title58.1/chapter6/section58.1-609.3/",
    "txTax": "https://comptroller.texas.gov/forms/ap-233.pdf#page=1",
    "eu": "https://eur-lex.europa.eu/eli/reg_del/2024/1364/2024-05-17/eng/pdf",
    "de": "https://www.gesetze-im-internet.de/enefg/__11.html",
    "sg": "https://www.imda.gov.sg/-/media/imda/files/news-and-events/media-room/media-releases/2022/07/annex-a---summary-of-pilot-dc-cfa-key-parameters-and-criteria.pdf#page=1",
    "ie": "https://www.cru.ie/about-us/news/the-cru-publishes-its-decision-on-new-electricity-connection-policy-for-data-centres/",
    "report": "https://op.europa.eu/o/opportal-service/download-handler?format=pdf&identifier=c8f853a8-b598-11f1-81de-01aa75ed71a1&language=en&productionSystem=cellar#page=1",
    "wrong": "https://data.consilium.europa.eu/doc/document/ST-5374-2026-INIT/en/pdf#page=2",
    "federal": "https://www.justice.gov/oip/freedom-information-act-5-usc-552",
    "uk": "https://www.legislation.gov.uk/uksi/2004/3391/contents/made",
    "environment": "https://eur-lex.europa.eu/eli/dir/2003/4/oj/eng/pdf",
    "ozone": "https://www.epa.gov/title-v-operating-permits/who-has-obtain-title-v-permit",
    "iso": "https://www.iso.org/standard/74047.html",
    "wisProject": "https://www.revenue.wi.gov/Pages/FAQS/ExemptionforQualifiedDataCenter.aspx",
    "mason": "https://codelibrary.amlegal.com/codes/mason/latest/mason_mi/0-0-0-523",
    "txCluster": "https://www.ercot.com/files/docs/2026/12/17/ERCOT_Batch_Zero_Verification_PUC_OM_2026-12-17.pdf#page=2",
    "us": "https://www.govinfo.gov/content/pkg/DCPD-2026ACTSAPPROVED/html/DCPD-2026ACTSAPPROVED.htm",
    "de3": "https://www.gesetze-im-internet.de/enefg/__3.html",
    "laOrder": "https://lpscpubvalence.lpsc.louisiana.gov/portal/PSC/DocketDetails?docketId=32728",
    "AL": "https://www.sos.alabama.gov/public-records-request",
    "AK": "https://www.law.alaska.gov/doclibrary/APRA.html",
    "AZ": "https://www.azleg.gov/ars/39/00121.htm",
    "AR": "https://dws.arkansas.gov/wp-content/uploads/foia_handbook_19th_edition.pdf#page=36",
    "CA": "https://cchcs.ca.gov/pra/",
    "CO": "https://content.leg.colorado.gov/sites/default/files/colorado-open-records-act-cora-colorado-law-summary-accessible.pdf#page=6",
    "CT": "https://portal.ct.gov/das/knowledge-base/articles/contact-us/foia-requests/foia-request-response-time",
    "DE": "https://delcode.delaware.gov/title29/c100/",
    "FL": "https://www.flsenate.gov/Laws/Statutes/2026/119.07",
    "GA": "https://law.georgia.gov/key-issues/open-government/faq-open-government",
    "HI": "https://ags.hawaii.gov/oip/uipa-rules/",
    "ID": "https://legislature.idaho.gov/statutesrules/idstat/Title74/T74CH1/SECT74-103/",
    "IL": "https://ilcc.illinois.gov/divisions/legal/freedom-of-information-act-requests.html",
    "IN": "https://secure.in.gov/pac/files/advisory/2000fc32.pdf#page=2",
    "IA": "https://ipib.iowa.gov/public-records/chapter-22-frequently-asked-questions-0",
    "KS": "https://www.ksrevisor.gov/docs/Brochure.pdf#page=1",
    "KY": "https://www.ag.ky.gov/Resources/orom/2025/25-ORD-073.pdf#page=1",
    "LA": "https://legis.la.gov/Legis/Law.aspx?d=99703",
    "ME": "https://legislature.maine.gov/statutes/1/title1sec408-A.html",
    "MD": "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=ggp&enactments=false&section=4-203",
    "MA": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleX/Chapter66/Section10",
    "MI": "https://www.michigan.gov/ag/resources/foia",
    "MN": "https://www.revisor.mn.gov/statutes/cite/13.03",
    "MS": "https://www.ethics.ms.gov/thepublicrecordact",
    "MO": "https://ago.mo.gov/get-help/programs-services-from-a-z/sunshine-law/sunshine-law-faqs/",
    "MT": "https://dli.mt.gov/_docs/Public-Requests-And-Responses/Record-Request-Policy.pdf#page=1",
    "NE": "https://nebraskalegislature.gov/laws/statutes.php?print=true&statute=84-712",
    "NV": "https://www.ag.nv.gov/siteassets/about/administration/http___www.leg.state.nv.us_nrs_nrs-239.pdf#page=7",
    "NH": "https://www.gc.nh.gov/rsa/html/VI/91-A/91-A-4.htm",
    "NJ": "https://nj.gov/grc/public/complaints/time.html",
    "NM": "https://www.workerscomp.nm.gov/wp-content/uploads/2025/04/IPRAGuide.pdf#page=56",
    "NY": "https://docs.dos.ny.gov/coog/ftext/F19879.pdf#page=5",
    "NC": "https://ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_132/GS_132-6.html",
    "ND": "https://attorneygeneral.nd.gov/the-north-dakota-attorney-general-issued-a-summary-opinion-to-morton-county/",
    "OH": "https://codes.ohio.gov/ohio-revised-code/section-149.43",
    "OK": "https://digitalprairie.ok.gov/digital/api/collection/stgovpub/id/708685/download#page=1",
    "OR": "https://www.oregon.gov/puc/Documents/Law-Book_2026.pdf#page=73",
    "PA": "https://www.pa.gov/services/pgc/submit-a-right-to-know-request",
    "RI": "https://ltgov.ri.gov/contact/apra",
    "SC": "https://www.scstatehouse.gov/code/t30c004",
    "SD": "https://sdlegislature.gov/api/Statutes/1-27-37.html",
    "TN": "https://revenue.support.tn.gov/hc/en-us/articles/360059486091-PRR-7-Department-Response-Time-to-Public-Records-Request",
    "TX": "https://www.texasattorneygeneral.gov/sites/default/files/files/divisions/open-government/PIA-Handbook-2026.pdf#page=244",
    "UT": "https://www.sjc.utah.gov/FormCenter/Public-Records-8/GRAMA-Request-Form-80",
    "VT": "https://legislature.vermont.gov/statutes/section/01/005/00318",
    "VA": "https://law.lis.virginia.gov/vacode/title2.2/chapter1/section2.2-3704/",
    "WA": "https://apps.leg.wa.gov/rcw/default.aspx?cite=42.56.520",
    "WV": "https://code.wvlegislature.gov/email/29b-1-3/",
    "WI": "https://dcf.wisconsin.gov/public-records",
    "WY": "https://wyoleg.gov/InterimCommittee/2026/07-202605213-01LSOFactSheet-PublicRecordsActMultistateComparison.pdf#page=1"
}
TARIFF, CLAUSE, DOCKET, REGIME = (
    'utility_large_load_tariffs','ordinance_covenant_clauses',
    'entity_docket_links','statutory_regimes')
TABLES = (TARIFF, CLAUSE, DOCKET, REGIME, 'legal_exhibit_ledger','staging_legal_candidates')
def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',',':'), allow_nan=False)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def source_check(url):
    parts = urlsplit(url)
    if (url not in SOURCES.values() or parts.scheme!='https' or not parts.hostname
            or parts.username or parts.port or any(c.isspace() for c in url)):
        raise ValueError('Unlisted primary source')
    stamp = datetime.now(timezone.utc).isoformat(timespec='seconds')
    result = dict(url=url, checked=stamp, status=None, sha256=None)
    try:
        req=Request(urldefrag(url).url, headers={'User-Agent':'ODC-Matrix/7A Public record citation check'})
        with build_opener(NoRedirect).open(req,timeout=14) as r:
            result['status']=r.status
            if r.status!=200:
                return result
            digest=hashlib.sha256()
            size=0
            first=r.read(16384)
            if not first or any(msg in first.lower() for msg in
                    (b'just a moment...',b'access denied',b'verify you are human',b'captcha challenge',b'page not found')):
                result['error']='Empty or challenge response'
                return result
            if urlsplit(url).path.lower().endswith('.pdf') and b'%PDF' not in first[:1024]:
                result['error']='Expected a document'
                return result
            block=first
            while block:
                size+=len(block)
                if size>48*1024*1024:
                    result['error']='Document exceeds 48 MiB limit'
                    return result
                digest.update(block)
                block=r.read(65536)
            result.update(sha256=digest.hexdigest(),size=size)
    except (OSError,ValueError) as exc:
        result.update(status=getattr(exc,'code',None),error=type(exc).__name__)
    return result

def check_catalog():
    urls=sorted(set(SOURCES.values()))
    with ThreadPoolExecutor(max_workers=5) as pool:
        results=dict(zip(urls,pool.map(source_check,urls)))
    return {k:results[url] for k,url in SOURCES.items()}


# Every term below is a study input pending individual tariff review. Null means
# unpriced or undetermined. A source can verify a filing without proving an order.
def tariffs():
    def row(key,name,zone,schedule,docket,size,summary,legal,*,gt=False,mva=False,
            td=None,gen=None,years=None,ramp=None,lf=None,fee=None,exempt=None,security=None,
            nonig=None,months=None,exit_rule=None,cap=None,charge=None,peak=None,bess=None,
            ups=None,effective=None,traps=()):
        return dict(slug=key,utility=name,jurisdiction=zone,schedule=schedule,docket=docket,
            effective_on=effective,trigger_basis='meter_mva' if mva else 'meter_mw',
            trigger_operator='>' if gt else '>=',min_trigger=size,min_load_factor=lf,
            min_demand_ratchet_td=td,min_demand_ratchet_gen=gen,term_years=years,ramp_years=ramp,
            ratchet_resets_on_peak=peak,allows_bess_1cp_shave=bess,upfront_fee_per_mw_usd=fee,
            upfront_fee_exempt_mw=exempt,collateral_per_mw_usd=security,
            non_ig_collateral_per_mw_usd=nonig,collateral_months=months,exit_fee_rule=exit_rule,
            exit_fee_cap_months=cap,fixed_kw_mo_charge_usd=charge,requires_ups_ridethrough=ups,
            baaja_sec229_compliant=None,ratepayer_shield_grade=None,contract_traps_json=canonical(traps),
            summary_public=summary,summary_counsel=legal,source_url=SOURCES[key])
    return [
      row('va','Dominion Energy Virginia','VA','GS-5','PUR-2025-00058',25,
          'Generation and delivery can have different minimum bills.',
          'Review the load-factor test, four-year ramp and security in the signed service agreement.',
          td=.85,gen=.6,years=14,ramp=4,lf=.75,exit_rule='full_remaining_term',
          effective='2027-01-01',traps=['security','exit','dual_floor']),
      row('nc','Duke Energy','NC','Schedule DC','E-7 Sub 1329 / E-2 Sub 1380',50,
          'A slower build may leave a long commitment.','Review the signed order, letter of credit and treatment of interconnection costs. The 15-year case assumes demand above 100 MW.',
          td=.75,gen=.75,effective='2027-01-01',traps=['ciac','security','stranded_generation']),
      row('or','Pacific Power','OR','Schedule 401','UE 463',20,
          'Separate project costs from charges based on electricity used.',
          'Review HB 3546 eligibility and the filed direct-assignment method. Test the proposed surcharge separately.',
          years=10,effective='2027-01-01',traps=['ciac','surcharge']),
      row('co','Xcel Energy Colorado','CO','Large load','26AL-0137E',25,
          'Test the cost of reserving more power than the campus uses.',
          'The investor filing predates the proposed later decision. Confirm classification, exit and rates against the final commission order.',
          gen=.8,years=15,charge=20.78,exit_rule='full_remaining_term',effective='2027-01-08',traps=['exit','annual_floor']),
      row('tva','Tennessee Valley Authority','TVA','Schedule DC','Capacity Commitment Charge',5,
          'The modeled charge excludes the first 5 MW of a new contract.',
          'Check the cohort and any prior effective power contract. A local distributor can impose separate terms.',
          gt=True,fee=1521000,exempt=5,effective='2026-10-01',traps=['nonrefundable','cohort']),
      row('oh','AEP Ohio','OH','Schedule DCT','24-0508-EL-ATA',25,
          'Minimum demand depends on the size of the contracted load and recent peaks.',
          'Review aggregation and the stepped post-ramp minimum. Check exit eligibility and credit exceptions before applying the security scenario.',
          gt=True,td=.85,gen=.85,years=12,ramp=4,months=72,exit_rule='capped_months',
          cap=36,peak=1,bess=0,effective='2025-07-23',traps=['battery','peak','security','exit']),
      row('tx','ERCOT / PUCT','TX','Large load interconnection','58481',75,
          'Study fees and posted security serve different purposes.',
          'Check the higher project-specific amount, milestones, forfeiture terms and interconnection exceptions. The per-MW amount is one security input.',
          security=50000,ups=1,effective='2026-10-08',traps=['study','forfeiture','ride_through']),
      row('la','Entergy Louisiana','LA','LLHLFPS-L','U-37882',70,
          'A project guarantee can cover costs if construction stops.',
          'Project-specific filing. Review parent support, downgrade events and load factor separately from generally available service.',
          years=20,lf=.8,traps=['guarantee','downgrade']),
      row('in','Indiana Michigan Power','IN','Large load','46097',70,
          'Exit charges may have a time limit.','Check related loads and the contracted minimum. The model caps exit months at the remaining term.',
          exit_rule='capped_months',cap=60,traps=['exit','aggregation']),
      row('pa','PPL Electric','PA','LP-6','LP-6 retail tariff supplement',50,
          'Nearby related projects may be evaluated together.','Review the 75 MW group test within ten miles and the second five-year billing period.',
          td=.8,gen=.8,years=10,traps=['aggregation','step_down']),
      row('pge','Portland General Electric','OR','Schedule 96','Data Center Standard Service',20,
          'Contract length depends on reserved capacity.','Verify the delivery and generation minimums and the term for loads of at least 220 MW.',
          td=.9,gen=.9,years=10,traps=['term']),
      row('ks','Evergy','KS','LLPS','Kansas large load service plan',75,
          'Test an extended minimum payment even if equipment arrives late.',
          'Use the Kansas order for this study. Missouri applicability requires its own tariff.',
          td=.8,gen=.8,years=12,traps=['minimum']),
      row('mo','Ameren Missouri','MO','Large load','ET-2025-0184',75,
          'Construction payments may be due before delivery.',
          'Confirm which upgrades receive direct cost assignment and when construction payments become due.',traps=['ciac']),
      row('mn','Xcel Energy Minnesota','MN','Very large customer','M-25-289',100,
          'Long commitments can outlast a generation of hardware.',
          'Check the approved contract term and minimum charge with the commission before relying on the investor summary.',
          years=15,exit_rule='full_remaining_term',traps=['exit']),
      row('wi','We Energies','WI','Large customer','6630-TE-113',100,
          'Credit standing affects the amount pledged before service.',
          'Verify the credit threshold and parent support against the executed service agreement.',years=15,traps=['credit']),
      row('ky','Kentucky Utilities','KY','Large load','2025-00113',50,
          'Power factor changes the size of the electrical connection.',
          'Use apparent power in MVA and verify the signed threshold against the filed schedule.',mva=True,gt=True,traps=['mva']),
      row('ga','Georgia Power','GA','Large load','55378',100,
          'Review who pays for upgrades if the project is delayed.',
          'Match the commission rule to the individual service contract before selecting minimums.',traps=['security']),
      row('fl','Tampa Electric','FL','Large load petition','20260146-EI',50,
          'The credit scenario changes the size of the deposit.',
          'Pending scenario. The linked procedural order does not approve the proposed price or threshold.',
          years=20,security=1000000,nonig=2000000,charge=26.09,gen=1,
          traps=['proposal','credit','term'])
    ]


# The commissioning choices and deltas are original illustrative terms.
# The linked records are subject references, not quotations or enacted language.
PILLARS=[
 ('disclosure','Cumberland County, VA','Rezoning application and ownership disclosure',
 'Identify who controls the applicant and when ownership changes.',
 'The applicant should identify the record owner and the person authorized to sign before the hearing. Staff may accept a signed update at the hearing.',
 'If a hearing is scheduled, the applicant shall file the record owner, controlling entities and contact for service thirty days before the hearing, unless counsel documents a statutory exception.',
 'The applicant shall disclose the ownership chain and controlling interests thirty days before each hearing and report changes within ten days. No confidentiality agreement may restrict a disclosure required by law. Counsel shall log statutory redactions.',
 2500,.01,2),
 ('noise','Fairfax County, VA','Data center noise studies and zoning standards',
 'Measure low-frequency sound as well as overall sound at neighbors’ properties.',
 'Before startup the operator should submit a sound study for the nearest occupied parcel and identify a contact to investigate complaints during operation.',
 'Where a residence adjoins the site, the operator shall document baseline and full-load A- and C-weighted sound and 63 and 125 Hz octave levels at that lot line. A documented equivalent survey may be approved.',
 'The operator shall provide calibrated boundary sensors, report hourly A- and C-weighted results and 63 and 125 Hz octave levels monthly, and retest after expansion. Exceedances of adopted limits require a corrective plan within ten business days.',
 44000,.15,3),
 ('water','Phoenix, AZ','Planning and zoning water provisions',
 'Track cooling withdrawals and what will happen during drought.',
 'The operator should estimate annual withdrawal by source and offer a conservation plan before the first building receives an occupancy permit.',
 'If reclaimed water is available, the operator shall connect or document infeasibility. File metered monthly water use, IT energy and a tiered drought response annually.',
 'The operator shall meter every source and maintain annual site water use at or below 0.15 liters per IT kWh. Use reclaimed water first where permitted. Curtail nonessential potable cooling at each declared drought stage and publish quarterly totals.',
 125000,.25,5),
 ('air','US EPA','Stationary compression ignition engine rules',
 'Keep generator tests predictable and disclose how long the engines run.',
 'The operator should maintain a generator inventory, log test hours separately from emergencies and publish a daytime maintenance calendar.',
 'For sites within hearing distance of homes, routine testing shall occur weekdays between 9 am and 5 pm. The authority may approve another window for documented safety needs. No demand response may violate the permit.',
 'The operator shall specify Tier 4 Final engines with selective catalytic reduction or a permitted equivalent, test on weekdays between 9 am and 5 pm, and prohibit nonemergency peak shaving. Publish monthly engine hours by purpose. Emergency duties and permit restrictions prevail.',
 172000,.52,6),
 ('noise','Fairfax County, VA','Data center setbacks and site design',
 'Separate equipment from homes and contain light at the property line.',
 'The site plan should show a 300-foot separation between outdoor equipment and residential lots and shield fixtures facing the boundary.',
 'If residential lots are adjacent, provide a 500-foot separation and a landscaped berm unless a public engineering review approves equivalent screening. Aim all perimeter lighting downward.',
 'Maintain 1,000 feet between industrial equipment and residential boundaries. Install a vegetated earthen berm and fully shielded lighting before commissioning. Certify setbacks by survey and submit a nighttime photometric test.',
 87000,.08,5),
 ('grid','United States','H.R. 2347 enrolled text, section 2107',
 'Confirm electric service before reserving development rights.',
 'The developer should submit a utility study request with phased demand estimates, an energization target and an explanation of any alternate backup source.',
 'Before equipment installation, the developer shall show utility service milestones and protective settings unless the utility confirms the study is still open. Staff shall review extensions annually.',
 'Before construction provide a utility will-serve letter, funded upgrade plan and approved ride-through test procedure. File witnessed results before energization. This approval expires after 36 months without substantial commencement, subject to applicable extension rights.',
 58000,.12,7),
 ('tax','Ohio','Ohio Revised Code § 122.175, incentive agreements',
 'Compare promised payments with actual investment and service costs.',
 'The parties should publish a nonbinding schedule of tax or substitute payments and report actual investment and permanent payroll annually.',
 'If a tax incentive is approved, set a minimum assessed value in the agreement and reconcile promised jobs and investment annually. Permit a single written cure period before proportional recapture.',
 'Condition each annual benefit on the signed assessment floor and measurable performance milestones. Recover 100% of the pro-rata unearned benefit, calculated from the documented shortfall, after notice and a hearing. Publish the reconciliation and preserve statutory appeal rights.',
 9000,.45,4),
 ('roads','New York','Department of Public Service public road-use filing',
 'Document road damage, construction hours and apprenticeship participation.',
 'The contractor should list haul routes and daytime hours and offer apprenticeship placements. Record pavement condition before heavy deliveries begin.',
 'When deliveries exceed posted limits, obtain a road-use agreement, film each route before and after hauling and secure repair costs. Target 15% apprentice labor hours where permitted, subject to documented availability.',
 'Before hauling, post a bond equal to the engineer’s repair estimate and record both directions of each approved road. Limit routine work to weekdays from 7 am to 6 pm. Report quarterly against a 25% apprentice-hour target where lawful. Release the bond after repairs pass inspection.',
 32000,.14,3),
 ('heat','European Union','Commission Recommendation (EU) 2024/2395 on heating and cooling',
 'Check whether a nearby building can use recovered heat.',
 'The applicant should estimate annual recoverable heat and identify district heating operators or industrial users within a practicable piping distance.',
 'For facilities exceeding 1 MW of rated thermal input, reserve space for a heat exchanger if a nearby user expresses interest. A feasibility report may justify a waiver.',
 'For projects above 1 MW of rated thermal input, provide isolated tie-in flanges for a 45°C loop, meter deliverable heat and reserve a surveyed pipe easement. Execute access and maintenance terms before supplying any third party.',
 68000,.18,4),
 ('bond','Cumberland County, VA','Energy facilities policy on end-of-life obligations',
 'Provide funds to restore the site if the operator leaves.',
 'The owner should submit a removal and recycling plan with estimated restoration costs and review the plan before each expansion.',
 'When a phase begins operation, secure 100% of independently estimated restoration cost unless a public finding approves equivalent financial assurance. Reprice every three years.',
 'Before disturbing land, deliver renewable surety covering 125% of independently estimated removal, recycling and restoration cost. Reprice every two years. Maintain coverage through inspection and written acceptance. Give the authority notice and cure rights before cancellation.',
 16000,.23,2)
]

def clauses():
    for i,(source,place,precedent,plain,a,b,c,cost,opex,weeks) in enumerate(PILLARS,1):
        for posture,level,body,scale in [('expedited','advisory',a,-.5),
                                         ('balanced','conditional',b,0),
                                         ('protective','mandatory',c,1)]:
            yield dict(slug=f'{i}-{posture}',pillar=i,posture=posture,binding_level=level,
                model_legal_text=body,plain_english_brief=plain,capex_delta_per_mw_usd=cost*scale,
                opex_delta_pct=opex*scale,schedule_weeks_delta=weeks*scale,precedent_jurisdiction=place,
                precedent_citation=precedent,source_url=SOURCES[source])

RECORDS = [["AL","AL","Ala. Code §§ 36-12-40 through 46","Please acknowledge within 10 business days and provide a standard response within 15 business days after acknowledgment, subject to applicable extensions. Check Alabama citizenship."],
           ["AK","AK","Alaska Stat. § 40.25.110, 2 AAC 96.325","Please respond within ten working days under the state agency rule or identify the extension."],
           ["AZ","AZ","A.R.S. §§ 39-121 and 39-121.01","Please provide prompt access during office hours and identify any delay."],
           ["AR","AR","Ark. Code § 25-19-105","Please provide access during business hours. For records in active use or storage, identify a time within three working days."],
           ["CA","CA","Gov. Code § 7922.535","Please determine disclosability within ten calendar days or give written notice of any applicable fourteen-day extension."],
           ["CO","CO","C.R.S. § 24-72-203","Please respond within three working days or explain the extenuating circumstances and the additional time required."],
           ["CT","CT","Conn. Gen. Stat. §§ 1-210, 1-212 and 1-206","Please provide prompt access. A failure to comply within four business days can be treated as a denial for appeal purposes."],
           ["DE","DE","29 Del. C. § 10003","Please respond within fifteen business days or state the reason and expected completion date. Confirm any citizenship limitation."],
           ["FL","FL","Fla. Stat. § 119.07","Please acknowledge promptly and respond in good faith within a reasonable time."],
           ["GA","GA","O.C.G.A. § 50-18-71","Please provide records within three business days or identify available records, grounds for denial and a production schedule."],
           ["HI","HI","HRS ch. 92F, HAR § 2-71-13","Please provide access within ten business days or issue the applicable notice under the UIPA rules."],
           ["ID","ID","Idaho Code § 74-103","Please respond within three working days, or give timely notice of the applicable extended period."],
           ["IL","IL","5 ILCS 140/3","Please respond within five business days for an ordinary noncommercial request or identify the statutory extension."],
           ["IN","IN","Ind. Code § 5-14-3-9","Please acknowledge a written request within seven days. The twenty-four-hour rule concerns in-person and telephone requests."],
           ["IA","IA","Iowa Code ch. 22","Please provide prompt access and state the reason for any delay, including any need for legal review."],
           ["KS","KS","K.S.A. § 45-218","Please act by the end of the third business day after receipt and explain any additional time."],
           ["KY","KY","KRS § 61.880","Please issue a written determination within five business days. Confirm any applicable residency requirement."],
           ["LA","LA","La. R.S. §§ 44:32, 44:33, 44:35","Please provide access promptly. Failure to decide within five qualifying days may permit judicial review."],
           ["ME","ME","1 M.R.S. § 408-A","Please acknowledge within five working days and provide an estimate for production."],
           ["MD","MD","Md. General Provisions § 4-203","Please grant or deny promptly within thirty days. If production will take more than ten working days, provide the required notice."],
           ["MA","MA","Mass. Gen. Laws ch. 66, § 10","Please respond within ten business days and specify any additional production period."],
           ["MI","MI","MCL § 15.235","Please respond within five business days of statutory receipt or give notice of an extension of up to ten business days."],
           ["MN","MN","Minn. Stat. § 13.03","Please respond promptly within a reasonable time under the general public data rule."],
           ["MS","MS","Miss. Code § 25-61-5","Please identify any adopted procedures for production within seven working days and explain delays in writing."],
           ["MO","MO","Mo. Rev. Stat. § 610.023","Please act within three business days or explain the delay and earliest production date."],
           ["MT","MT","MCA § 2-6-1006","Please acknowledge the request and give a production estimate within the period applicable to this office. Identify any clarification required."],
           ["NE","NE","Neb. Rev. Stat. § 84-712","Please respond within four business days or give the statutory explanation, estimate and completion date."],
           ["NV","NV","NRS § 239.0107","Please provide the required response by the end of the fifth business day following receipt."],
           ["NH","NH","RSA 91-A:4","If immediate inspection is impracticable, please respond within five business days with access, denial or a time estimate."],
           ["NJ","NJ","N.J.S.A. 47:1A-5","Please respond within seven business days for an ordinary request or identify the applicable exception or extension."],
           ["NM","NM","NMSA § 14-2-8","If inspection is unavailable within three business days, please give written notice. The ordinary production period is fifteen days."],
           ["NY","NY","Public Officers Law § 89(3)","Please grant, deny or acknowledge receipt within five business days and provide an approximate determination date."],
           ["NC","NC","N.C.G.S. § 132-6","Please permit inspection at reasonable times and provide copies as promptly as possible."],
           ["ND","ND","N.D.C.C. § 44-04-18","Please provide access or an explanation within a reasonable time."],
           ["OH","OH","Ohio Rev. Code § 149.43","Please make inspection available promptly and provide copies within a reasonable period."],
           ["OK","OK","51 O.S. § 24A.5","Please provide prompt and reasonable access during regular business hours."],
           ["OR","OR","ORS §§ 192.324, 192.329","Please acknowledge within five business days and complete or provide a schedule within the next ten business days, subject to statutory pauses."],
           ["PA","PA","65 P.S. §§ 67.901–902","Please respond within five business days or send the applicable extension notice."],
           ["RI","RI","R.I. Gen. Laws § 38-2-3","Please respond within ten business days or explain any lawful extension in writing."],
           ["SC","SC","S.C. Code § 30-4-30","Please determine availability within ten qualifying business days, or twenty for records over twenty-four months old. Identify the separate production date."],
           ["SD","SD","SDCL § 1-27-37","Please respond within ten business days or give the applicable written estimate."],
           ["TN","TN","Tenn. Code § 10-7-503","If immediate access is impracticable, please respond within seven business days. Check Tennessee citizenship."],
           ["TX","TX","Tex. Gov. Code §§ 552.221 and 552.301","Please provide prompt access. A request for a new Attorney General ruling is generally due within ten business days. This is a ruling deadline, not a production deadline."],
           ["UT","UT","Utah Code § 63G-2-204","Please respond within ten business days for an ordinary request or identify extraordinary circumstances."],
           ["VT","VT","1 V.S.A. § 318","Please respond promptly, ordinarily within three business days, or identify an applicable extension."],
           ["VA","VA","Va. Code § 2.2-3704","Please respond within five working days or identify the statutory extension. Confirm requester eligibility."],
           ["WA","WA","RCW § 42.56.520","Please respond within five business days with records, a link, an acknowledgment and estimate, clarification or denial."],
           ["WV","WV","W.Va. Code § 29B-1-3","Please respond within five days excluding weekends and legal holidays."],
           ["WI","WI","Wis. Stat. § 19.35","Please respond as soon as practicable and without delay."],
           ["WY","WY","Wyo. Stat. § 16-4-202","Please provide records within thirty days or explain the good cause requiring more time."],
           ["FED","federal","5 U.S.C. § 552(a)(4), (6) and (b)","Please make a determination within twenty working days of proper receipt, subject to lawful tolling or extension."],
           ["EU","environment","Directive 2003/4/EC, Articles 3–5, as implemented nationally","Please respond as soon as possible within one month or notify me within that month if complexity or volume requires up to two months."],
           ["UK","uk","Environmental Information Regulations 2004, regulations 5, 7, 8 and 12","Please respond within twenty working days or explain a complexity or volume extension up to forty working days. Confirm the separate Scottish regime where relevant."]]

def regimes():
    references=[
      ('US-FED','grid','Public Law 119–155, § 2107','Federal transmission policy and cost allocation. Review the implementing orders for eligible loads. No statutory MW floor is assumed.'),
      ('US-ME','me','132nd Legislature, LD 307','Veto sustained on April 29, 2026. This measure supplies no operative statewide restriction.'),
      ('US-AZ','az','Arizona 57th Legislature, computer data center incentive amendments','Review the certification intake restriction for July 2026 through June 2029. Existing certificates require separate review.'),
      ('US-VA','vaTax','Va. Code § 58.1-609.3(18)','Data center purchase exemption. Check the qualifying agreement before entering savings.'),
      ('US-TX','txTax','Tex. Tax Code § 151.359','Qualifying data center certification for state sales tax. Confirm the qualifying purchase and date.'),
      ('US-OH','tax','Ohio Rev. Code § 122.175','The tax credit authority agreement controls the benefit and performance measures.'),
      ('US-IN','inTax','Ind. Code ch. 6-2.5-15','Verify the exemption agreement and eligible equipment with the development agency.'),
      ('EU','eu','Delegated Regulation (EU) 2024/1364','The reporting size screen uses installed IT demand. Use the annexes for energy, water and reuse boundaries.'),
      ('EU-HEAT','heat','Directive (EU) 2023/1791, art. 26 and Recommendation 2024/2395','Review rated input, feasibility and exemptions for waste heat separately from installed IT power.'),
      ('DE','de','EnEfG § 11','Use commissioning cohorts and annual averages. Review § 3 scope and the § 11 heat recovery exceptions.'),
      ('SG','sg','Singapore DC-CFA pilot criteria','Compare with the applicable call for applications. Pilot criteria are not a universal permitting rule.'),
      ('IE','ie','CRU data centre electricity connection policy','Review the relevant network operator criteria and generation requirements.'),
      ('EU-REPORT','report','COM(2026) 500 final','Energy efficiency of data centres in the EU. A reported group average is not a regulatory performance grade.')]
    for code,key,law,note in references:
        yield dict(slug='policy-'+code,jurisdiction=code,regime_kind='policy',citation=law,
                   summary=note,source_url=SOURCES[key])
    for code,key,law,deadline in RECORDS:
        fee='I request a waiver or reduction where authorized. Please itemize charges and obtain approval before incurring fees.'
        disclosure='If any part is treated as confidential, please identify the applicable exemption and explain how it applies to that portion.'
        if code=='FED':
            fee='Please consider a public interest fee waiver under § 552(a)(4)(A)(iii). Please request supporting details and provide an estimate before charging fees.'
            disclosure='Please identify any applicable § 552(b) exemption, including any commercial confidentiality claim, and apply the foreseeable harm rule where required.'
        if code=='TX':
            disclosure='For any claimed exception, please identify the statutory grounds and provide the ruling request notice under § 552.301 where required.'
        if code=='EU':
            disclosure='Please consider the public interest and the Article 4(2) restrictions on withholding information about emissions under the applicable national law.'
        if code=='UK':
            disclosure='Please apply regulations 12(1), 12(2) and 12(9), including the emissions rule for the specified exceptions.'
        yield dict(slug='records-'+code,jurisdiction=code,regime_kind='records',citation=law,
            summary='Ordinary records request. Verify local eligibility, agency scope, holidays, extensions and fees before sending.',
            response_rule=deadline,fee_rule=fee,disclosure_rule=disclosure,source_url=SOURCES[key])

def dockets():
    # A filing confirms its own existence only. Project association requires independent evidence.
    entries=[
     ('ok','PZ 2026-007','Piedmont rezoning','OK','rezoning_pud','Cimarron ProjectCo LLC','Piedmont council agenda addresses a master design statement.'),
     ('ble','PZ 2026-003','Piedmont development plan','OK','rezoning_pud','BLE Landholdings, LLC','Piedmont planning record on a separate planned development.'),
     ('la','U-37882','Project Evest','LA','utility_esa','Entergy Louisiana','The public filing discusses project-specific costs and security. No parent attribution inferred.'),
     ('tx','58481','Large load interconnection','TX','interconnection','Public Utility Commission of Texas','State rule docket, independent of any particular campus.'),
     ('wi','6630-TE-113','Large customer service','WI','tariff_order','We Energies','The commission notice concerns a customer class. It does not establish a project owner.'),
     ('va','PUR-2025-00058','Large load service','VA','tariff_order','Dominion Energy Virginia','Utility summary of GS-5. Consult the commission record for final terms.'),
     ('az','HB 4168','Computer data center incentive review','AZ','tax_abatement',None,'Use the enacted summary and verify the companion measure number.'),
     ('ferc','EL26-67-000','PJM transmission inquiry','US-FED','tariff_order','PJM Interconnection','Federal docket notice. A procedural notice does not establish a final price.'),
     ('report','COM(2026) 500','Energy efficiency of data centres','EU','report','European Commission','Commission report with data centre performance statistics.'),
     ('mason','Charter § 7.12','City of Mason petition procedure','MI','referendum',None,'Charter provision only. No certified referendum or applicant inferred.'),
     ('wrong','COM(2026) 5','Interbus agreement','EU','report',None,'Passenger transport document excluded from data centre calculations.')]
    for key,docket,name,zone,kind,applicant,note in entries:
        yield dict(slug='filing-'+key,docket_id=docket,jurisdiction=zone,docket_type=kind,
            project=name,applicant=applicant,county=None,parent_operator=None,evidence_note=note,
            confidence_tier='unverified_applicant' if key in ('mason','az') else 'confirmed_filing',
            source_url=SOURCES[key])

def records():
    for table,values in zip(TABLES,(tariffs(),clauses(),dockets(),regimes())):
        for item in values:
            yield table,item

def preflight(db):
    reference=sqlite3.connect(':memory:')
    reference.executescript(MIGRATION.read_text(encoding='utf8'))
    existing=dict(db.execute("SELECT name,sql FROM sqlite_master WHERE type IN ('table','view','index')"))
    for name,sql in reference.execute("SELECT name,sql FROM sqlite_master WHERE sql IS NOT NULL"):
        if name in existing and existing[name]!=sql:
            raise ValueError('Schema collision at '+name)
    reference.close()

def add_row(db,table,row):
    if table not in TABLES[:4]:
        raise ValueError('Unknown record type')
    columns={r[1] for r in db.execute('PRAGMA table_info('+table+')')}
    if set(row)-columns or row['source_url'] not in SOURCES.values():
        raise ValueError('Unreviewed column or publisher')
    names=','.join(sorted(row))
    marks=','.join('?' for k in row)
    db.execute(f'INSERT INTO {table} ({names}) VALUES ({marks}) ON CONFLICT(slug) DO NOTHING',
        [row[k] for k in sorted(row)])

def prepare(db,study=False):
    preflight(db)
    if study:
        foreign=set(r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'"))-set(TABLES)
        if foreign:
            raise ValueError("Use a new isolated study database")
    db.executescript(MIGRATION.read_text(encoding='utf8'))
    with db:
        for table,row in records():
            payload=canonical(row)
            key=table+':'+row['slug']
            db.execute("""INSERT INTO staging_legal_candidates
                        (candidate_id,target_table,payload_json,source_url,review_note)
                        VALUES (?,?,?,?,?) ON CONFLICT(candidate_id) DO NOTHING""",
                (key,table,payload,row['source_url'],'Check the primary text, legal status and effective dates. Study parameters are not approved terms.'))
            if db.execute('SELECT payload_json FROM staging_legal_candidates WHERE candidate_id=?',(key,)).fetchone()[0]!=payload:
                raise ValueError('Review changed candidate '+key)
            if study:
                add_row(db,table,dict(row,record_status='study',verified_at=None))
        # Store unresolved associations separately. Do not imply that a tariff
        # petition proves ownership, or that a charter is a certified petition.
        for key,description in [('ok','Project Open Sky association'),('tx','Stargate Abilene association'),
                ('wi','Project Fairwater site association'),('la','Parent operator for Project Evest'),
                ('mason','Mason certified petition and Laidley LLC association')]:
            db.execute("""INSERT INTO staging_legal_candidates
                (candidate_id,target_table,payload_json,source_url,review_note)
                VALUES(?,?,?,?,?) ON CONFLICT(candidate_id) DO NOTHING""",
                ('unresolved:'+key,DOCKET,canonical({'question':description}),SOURCES[key],
                 'Require a separate dated project filing before linking any entity.'))
    assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'

def check_candidates(db):
    findings=check_catalog()
    by_url={v['url']:v for v in findings.values()}
    with db:
        for url,r in by_url.items():
            db.execute("""UPDATE staging_legal_candidates SET state=?,http_status=?,fetched_at=?,document_sha256=?
                WHERE source_url=? AND state NOT IN ('promoted','rejected') AND candidate_id NOT LIKE 'unresolved:%'""",
                ('checked' if r['sha256'] and r['status']==200 else 'pending',r['status'],r['checked'],r['sha256'],url))
    return findings

def promote(db,candidate_id,approved_payload_sha256,approved_document_sha256):
    """A trusted offline reviewer must bind approval to both the data and the document."""
    candidate=db.execute("""SELECT target_table,payload_json,source_url,document_sha256 FROM staging_legal_candidates
        WHERE candidate_id=? AND state='checked' AND http_status=200""",(candidate_id,)).fetchone()
    if not candidate:
        raise ValueError('Unverified candidate')
    table,payload,url,doc=candidate
    row=json.loads(payload)
    if (row['source_url']!=url or doc!=approved_document_sha256 or
            hashlib.sha256(payload.encode('utf8')).hexdigest()!=approved_payload_sha256):
        raise ValueError('Record changed')
    if candidate_id in {'entity_docket_links:filing-wrong','entity_docket_links:filing-mason'}:
        raise ValueError('Excluded cross-reference')
    fresh=source_check(url)
    if fresh['status']!=200 or not doc or fresh['sha256']!=doc:
        raise ValueError('Document changed or unavailable')
    with db:
        changed=db.execute("""UPDATE staging_legal_candidates SET state='promoted',fetched_at=?
             WHERE candidate_id=? AND payload_json=? AND state='checked' AND document_sha256=? AND source_url=?""",
             (fresh['checked'],candidate_id,payload,doc,url)).rowcount
        if changed!=1:
            raise ValueError('Concurrent review')
        if db.execute(f'SELECT 1 FROM {option_table(table)} WHERE slug=?',(row['slug'],)).fetchone():
            raise ValueError('Refuse to replace a study or existing record')
        add_row(db,table,dict(row,record_status='reviewed',verified_at=fresh['checked']))

def option_table(name):
    if name not in TABLES[:4]:
        raise ValueError('Unsupported table')
    return name

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('database',type=Path)
    parser.add_argument('--study',action='store_true',help='Also load nonpublic examples into a dedicated study database')
    parser.add_argument('--check-sources',action='store_true',help='Run HTTPS availability checks without approving records')
    args=parser.parse_args()
    with sqlite3.connect(args.database,timeout=15) as db:
        prepare(db,args.study)
        if args.check_sources:
            findings=check_candidates(db)
            print('Source checks',sum(bool(r["sha256"]) for r in findings.values()),'of',len(findings))
        for table in TABLES:
            print(table,db.execute('SELECT count(*) FROM '+table).fetchone()[0])
