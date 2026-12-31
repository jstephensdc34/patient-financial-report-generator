"""Regression suite for an isolated local PostgreSQL + PostgREST test fixture.
Never point this at a live clinic database. See tests/README.md for prerequisites.
"""
import base64, concurrent.futures, hashlib, hmac, json, os, subprocess, time, unittest, uuid
from pathlib import Path
from urllib.parse import urlparse
import requests

API = os.environ.get('PFRG_TEST_API', 'http://127.0.0.1:55440')
DSN = os.environ.get('PFRG_TEST_DSN', 'postgresql://nobody@127.0.0.1:55439/postgres?sslmode=disable')
SECRET = os.environ.get('PFRG_TEST_JWT_SECRET', '')
if urlparse(API).hostname not in ('localhost', '127.0.0.1') or urlparse(DSN).hostname not in ('localhost', '127.0.0.1'):
    raise RuntimeError('This fixture must only target an isolated local test database')
A = '11111111-1111-4111-8111-111111111111'
B = '22222222-2222-4222-8222-222222222222'
VA = '33333333-3333-4333-8333-333333333333'
VB = '44444444-4444-4444-8444-444444444444'
DA = '55555555-5555-4555-8555-555555555555'

def sql(query):
    p = subprocess.run(['psql', DSN, '-v', 'ON_ERROR_STOP=1', '-At', '-c', query], text=True, capture_output=True)
    if p.returncode: raise RuntimeError(p.stderr)
    return p.stdout.strip()

def jwt(user):
    if not SECRET: raise RuntimeError('Set PFRG_TEST_JWT_SECRET for the local API')
    enc = lambda value: base64.urlsafe_b64encode(json.dumps(value,separators=(',',':')).encode()).decode().rstrip('=')
    msg = enc({'alg':'HS256','typ':'JWT'})+'.'+enc({'role':'authenticated','sub':user,'exp':int(time.time())+3600})
    return msg+'.'+base64.urlsafe_b64encode(hmac.new(SECRET.encode(),msg.encode(),hashlib.sha256).digest()).decode().rstrip('=')

def request(method, path, user=None, token=None, body=None, representation=True):
    headers = {'Content-Type':'application/json'}
    if user: headers['Authorization']='Bearer '+jwt(user)
    if token: headers['x-patient-token']=token
    if representation: headers['Prefer']='return=representation'
    return requests.request(method,API+'/'+path,headers=headers,json=body,timeout=10)

def seed():
    sql(f"INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES ('{A}','staff-a@example.test','{{}}'),('{B}','staff-b@example.test','{{}}') ON CONFLICT DO NOTHING;")
    sql(f"INSERT INTO public.verifications(id,user_id,patient_name,coinsurance_percentage,copay_amount) VALUES ('{VA}','{A}','Synthetic Patient A',80,25),('{VB}','{B}','Synthetic Patient B',80,25) ON CONFLICT DO NOTHING;")
    sql(f"INSERT INTO public.disclosures(id,title,content) VALUES ('{DA}','Estimate acknowledgement','This is an estimate, not a guarantee of payment.') ON CONFLICT DO NOTHING;")

class Security(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        seed()
    def signing(self, verification=None, disclosures=True):
        verification = verification or str(uuid.uuid4())
        if verification not in (VA,VB):
            r=request('POST','verifications',A,body={'id':verification,'user_id':A,'patient_name':'Synthetic Signing Patient'});self.assertEqual(r.status_code,201,r.text)
        token=os.urandom(32).hex()
        payload={'html':'<h1>Synthetic report</h1>','clinic':{},'disclosures':[{'id':DA,'title':'Estimate','content':'Estimate only'}] if disclosures else []}
        r=request('POST','verification_signatures',A,body={'verification_id':verification,'token_hash':hashlib.sha256(token.encode()).hexdigest(),'signing_payload':payload,'token_expires_at':'2099-01-01T00:00:00Z'})
        self.assertEqual(r.status_code,201,r.text)
        return token,r.json()[0]
    def snapshot(self, plan=None):
        token=os.urandom(32).hex()
        r=request('POST','shared_report_snapshots',A,body={'user_id':A,'verification_id':VA,'treatment_plan_id':plan,'report_type':'estimate' if plan else 'verification','token_hash':hashlib.sha256(token.encode()).hexdigest(),'html':'<h1>Synthetic patient snapshot</h1>','expires_at':'2099-01-01T00:00:00Z'})
        self.assertEqual(r.status_code,201,r.text)
        return token,r.json()[0]
    def submission(self): return {'signature_data':'data:image/png;base64,'+'A'*200,'disclosure_initials':{DA:'AB'},'signer_user_agent':'Local regression test'}
    def test_01_staff_share_patients_and_anonymous_sees_none(self):
        for user in (A,B):
            r=request('GET','verifications',user);self.assertEqual(r.status_code,200,r.text);ids={x['id'] for x in r.json()};self.assertTrue({VA,VB}<=ids)
        self.assertEqual(request('GET','verifications',token='a'*64).status_code,401)
        self.assertEqual(request('POST','verifications',B,body={'user_id':A,'patient_name':'Forged creator'}).status_code,403)
    def test_02_all_staff_edit_branding(self):
        for user in (A,B):self.assertEqual(request('PATCH','practice_settings?id=eq.true',user,body={'practice_name':'Synthetic Test Clinic'}).status_code,200)
        self.assertEqual(request('PATCH','practice_settings?id=eq.true',body={'practice_name':'Intruder'}).status_code,401)
    def test_03_missing_and_wrong_token_cannot_list_signatures(self):
        token,row=self.signing()
        for supplied in (None,'a'*64,'bad'):
            r=request('GET','verification_signatures?select=id,signing_payload,status',token=supplied);self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json(),[])
        r=request('GET','verification_signatures?select=id,signing_payload,status',token=token);self.assertEqual(len(r.json()),1);self.assertEqual(r.json()[0]['id'],row['id'])
        self.assertEqual(request('GET','verification_signatures?select=token_hash',token=token).status_code,401)
    def test_04_signing_expiry_is_48_hours_not_browser_value(self):
        _,row=self.signing()
        hours=float(sql(f"SELECT extract(epoch FROM token_expires_at-created_at)/3600 FROM public.verification_signatures WHERE id='{row['id']}'"));self.assertAlmostEqual(hours,48,places=3)
    def test_05_signature_requires_initials(self):
        token,row=self.signing();body=self.submission();body['disclosure_initials']={DA:'A'}
        r=request('PATCH',f"verification_signatures?id=eq.{row['id']}",token=token,body=body,representation=False);self.assertEqual(r.status_code,400,r.text)
    def test_06_signature_protected_columns(self):
        token,row=self.signing()
        for field,value in [('token_expires_at','2099-01-01'),('signed_at','2000-01-01'),('verification_id',VB),('signing_payload',{})]:
            body=self.submission();body[field]=value;r=request('PATCH',f"verification_signatures?id=eq.{row['id']}",token=token,body=body,representation=False);self.assertEqual(r.status_code,401,r.text)
    def test_07_signature_saves_and_replay_is_rejected(self):
        token,row=self.signing();path=f"verification_signatures?id=eq.{row['id']}"
        r=request('PATCH',path,token=token,body=self.submission(),representation=False);self.assertEqual(r.status_code,204,r.text)
        saved=request('GET',path,A).json()[0];self.assertEqual(saved['status'],'signed');self.assertIsNotNone(saved['signed_at']);self.assertEqual(saved['disclosure_initials'][DA],'AB');self.assertIsNone(saved['signer_ip_address'])
        request('PATCH',path,token=token,body={**self.submission(),'signer_user_agent':'Replay'},representation=False)
        self.assertEqual(request('GET',path,A).json()[0]['signer_user_agent'],'Local regression test')
    def test_08_no_cross_record_signing(self):
        token,row=self.signing();_,other=self.signing()
        r=request('PATCH',f"verification_signatures?id=eq.{other['id']}",token=token,body=self.submission(),representation=False);self.assertEqual(r.status_code,204)
        self.assertEqual(request('GET',f"verification_signatures?id=eq.{other['id']}",A).json()[0]['status'],'pending')
    def test_09_expired_signature_is_unreadable(self):
        token,row=self.signing()
        sql(f"ALTER TABLE public.verification_signatures DISABLE TRIGGER validate_signing; UPDATE public.verification_signatures SET token_expires_at=now()-interval '1 second' WHERE id='{row['id']}'; ALTER TABLE public.verification_signatures ENABLE TRIGGER validate_signing;")
        self.assertEqual(request('GET','verification_signatures?select=id',token=token).json(),[])
    def test_10_snapshot_expiry_is_90_days(self):
        _,row=self.snapshot();days=float(sql(f"SELECT extract(epoch FROM expires_at-created_at)/86400 FROM public.shared_report_snapshots WHERE id='{row['id']}'"));self.assertEqual(days,90)
    def test_11_snapshot_exact_token_without_filters(self):
        token,row=self.snapshot()
        for supplied in (None,'b'*64):self.assertEqual(request('GET','shared_report_snapshots?select=html',token=supplied).json(),[])
        self.assertEqual(request('GET','shared_report_snapshots?select=html',token=token).json(),[{'html':row['html']}])
        self.assertEqual(request('GET','shared_report_snapshots?select=token_hash',token=token).status_code,401)
    def test_12_snapshot_revocation_and_immutability(self):
        token,row=self.snapshot();path=f"shared_report_snapshots?id=eq.{row['id']}"
        self.assertEqual(request('PATCH',path,A,body={'html':'Forged'}).status_code,400)
        self.assertEqual(request('PATCH',path,A,body={'revoked_at':'2099-01-01'}).status_code,200)
        self.assertEqual(request('GET','shared_report_snapshots?select=html',token=token).json(),[])
        self.assertEqual(request('PATCH',path,A,body={'revoked_at':None}).status_code,400)
    def test_13_no_anonymous_snapshot_writes(self):
        token,row=self.snapshot();self.assertEqual(request('PATCH',f"shared_report_snapshots?id=eq.{row['id']}",token=token,body={'html':'Forged'}).status_code,401)
    def test_14_any_staff_can_share_but_not_as_someone_else(self):
        r=request('POST','shared_report_snapshots',B,body={'user_id':A,'verification_id':VA,'report_type':'verification','token_hash':os.urandom(32).hex(),'html':'Forged creator'});self.assertEqual(r.status_code,403)
        r=request('POST','shared_report_snapshots',B,body={'user_id':B,'verification_id':VA,'report_type':'verification','token_hash':os.urandom(32).hex(),'html':'Shared by a colleague'});self.assertEqual(r.status_code,201,r.text)
        self.assertEqual(request('PATCH',f"shared_report_snapshots?id=eq.{r.json()[0]['id']}",A,body={'revoked_at':'2099-01-01'}).status_code,200)
    def test_15_estimate_must_match_verification(self):
        plan=request('POST','treatment_plans',A,body={'user_id':A,'verification_id':VA}).json()[0]
        token,row=self.snapshot(plan['id']);self.assertEqual(row['treatment_plan_id'],plan['id'])
        other=request('POST','treatment_plans',B,body={'user_id':B,'verification_id':VB}).json()[0]
        r=request('POST','shared_report_snapshots',A,body={'user_id':A,'verification_id':VA,'treatment_plan_id':other['id'],'report_type':'estimate','token_hash':'d'*64,'html':'Forged plan'});self.assertEqual(r.status_code,403)
    def test_16_expired_snapshot_is_unreadable(self):
        token,row=self.snapshot();sql(f"ALTER TABLE public.shared_report_snapshots DISABLE TRIGGER validate_snapshot; UPDATE public.shared_report_snapshots SET expires_at=now()-interval '1 second' WHERE id='{row['id']}'; ALTER TABLE public.shared_report_snapshots ENABLE TRIGGER validate_snapshot;")
        self.assertEqual(request('GET','shared_report_snapshots?select=html',token=token).json(),[])
    def test_17_installer_rerun_preserves_rows(self):
        before=sql('SELECT count(*) FROM public.verifications;')
        result=subprocess.run(['psql',DSN,'-v','ON_ERROR_STOP=1','-f',str(Path(__file__).parents[1]/os.environ.get('PFRG_TEST_SETUP_FILE','setup_chiropractic.sql'))],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stderr);self.assertEqual(sql('SELECT count(*) FROM public.verifications;'),before)
        self.assertEqual(sql("SELECT practice_name FROM public.practice_settings"),'Synthetic Test Clinic')
    def test_18_concurrent_signatures_save_once(self):
        token,row=self.signing();path=f"verification_signatures?id=eq.{row['id']}"
        def run(i):return request('PATCH',path,token=token,body={**self.submission(),'signer_user_agent':f'Concurrent {i}'},representation=False)
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool: replies=list(pool.map(run,[1,2]))
        saved=request('GET',path,A).json()[0];self.assertEqual(saved['status'],'signed');self.assertIn(saved['signer_user_agent'],['Concurrent 1','Concurrent 2'])
        self.assertTrue(any(r.status_code==204 for r in replies))
    def test_19_staff_logo_policies(self):
        for user in (A,B):
            name='synthetic-'+user+'.png'
            sql(f"SET ROLE authenticated; SET request.jwt.claims='{{\"sub\":\"{user}\"}}'; DELETE FROM storage.objects WHERE name='{name}'; INSERT INTO storage.objects(bucket_id,name) VALUES ('practice-logos','{name}');")
            count=sql(f"SET ROLE authenticated; SET request.jwt.claims='{{\"sub\":\"{user}\"}}'; SELECT count(*) FROM storage.objects WHERE name='{name}';")
            self.assertTrue(count.endswith('1'))
    def test_20_any_staff_purges_signed_records_with_their_links(self):
        verification=str(uuid.uuid4());token,row=self.signing(verification)
        plan=request('POST','treatment_plans',A,body={'user_id':A,'verification_id':verification}).json()[0]
        self.assertEqual(request('POST','shared_report_snapshots',A,body={'user_id':A,'verification_id':verification,'report_type':'verification','token_hash':os.urandom(32).hex(),'html':'Purge me'}).status_code,201)
        self.assertEqual(request('PATCH',f"verification_signatures?id=eq.{row['id']}",token=token,body=self.submission(),representation=False).status_code,204)
        found=request('GET','verification_signatures?select=verification_id&status=eq.signed&signed_at=lt.2099-01-01T00:00:00Z',B).json()
        self.assertIn(verification,[x['verification_id'] for x in found])
        r=request('DELETE',f'verifications?id=in.({verification})',B);self.assertEqual(r.status_code,200,r.text);self.assertEqual(len(r.json()),1)
        for table,column in (('verification_signatures','verification_id'),('shared_report_snapshots','verification_id'),('treatment_plans','id')):
            value=plan['id'] if table=='treatment_plans' else verification
            self.assertEqual(sql(f"SELECT count(*) FROM public.{table} WHERE {column}='{value}'"),'0')
    def test_21_anonymous_cannot_purge(self):
        self.assertEqual(request('DELETE',f'verifications?id=eq.{VA}',token='a'*64).status_code,401)
        self.assertEqual(sql(f"SELECT count(*) FROM public.verifications WHERE id='{VA}'"),'1')
    def test_22_privacy_and_retention_settings(self):
        self.assertEqual(request('PATCH','practice_settings?id=eq.true',A,body={'retention_days':45}).status_code,400)
        r=request('PATCH','practice_settings?id=eq.true',B,body={'retention_days':60,'privacy_mode':True});self.assertEqual(r.status_code,200,r.text)
        self.assertEqual((r.json()[0]['retention_days'],r.json()[0]['privacy_mode']),(60,True))
        self.assertTrue(request('GET','practice_settings?select=privacy_mode').json()[0]['privacy_mode'])
        request('PATCH','practice_settings?id=eq.true',A,body={'retention_days':0,'privacy_mode':False})
    def test_23_patients_can_load_logos_only(self):
        sql("DELETE FROM storage.objects WHERE name IN ('public-logo.png','private.png'); INSERT INTO storage.objects(bucket_id,name) VALUES ('practice-logos','public-logo.png'),('other-bucket','private.png');")
        names=sql("SET ROLE anon; SELECT string_agg(name,',') FROM storage.objects;").split('\n')[-1].split(',')
        self.assertIn('public-logo.png',names);self.assertNotIn('private.png',names)
        self.assertEqual(sql("SELECT count(*) FROM storage.objects WHERE name='private.png'"),'1')
    def test_24_per_login_policies_are_gone(self):
        self.assertEqual(sql("SELECT count(*) FROM pg_policies WHERE schemaname='public' AND policyname LIKE 'Own %' AND tablename<>'profiles'"),'0')

    def test_25_covered_services_staff_crud_and_anon_denied(self):
        slug='synthetic_'+uuid.uuid4().hex
        r=request('POST','covered_services',A,body={'slug':slug,'name':'Synthetic Therapy','sort_order':99});self.assertEqual(r.status_code,201,r.text)
        row=r.json()[0];path=f"covered_services?id=eq.{row['id']}"
        self.assertEqual(request('PATCH',path,B,body={'name':'Renamed Therapy','is_active':False}).status_code,200)
        self.assertEqual(request('GET',path,B).json()[0]['is_active'],False)
        self.assertEqual(request('GET','covered_services').status_code,401)
        self.assertEqual(request('PATCH',path,body={'name':'Intruder'}).status_code,401)
        self.assertEqual(request('DELETE',path,B).status_code,200)
    def test_26_catalog_edits_preserve_verification_and_captured_evidence(self):
        slug='historical_'+uuid.uuid4().hex
        r=request('POST','covered_services',A,body={'slug':slug,'name':'Original Therapy'});self.assertEqual(r.status_code,201,r.text)
        service=r.json()[0]
        snapshot=[{'slug':slug,'name':'Original Therapy','covered':None}]
        verification=str(uuid.uuid4())
        token,row=self.signing(verification)
        self.assertEqual(request('PATCH',f'verifications?id=eq.{verification}',A,body={'covered_services_snapshot':snapshot}).status_code,200)
        for method,body in [('PATCH',{'name':'Renamed Therapy','is_active':False}),('DELETE',None)]:
            self.assertEqual(request(method,f"covered_services?id=eq.{service['id']}",B,body=body).status_code,200)
            self.assertEqual(request('GET',f'verifications?id=eq.{verification}',B).json()[0]['covered_services_snapshot'],snapshot)
            self.assertEqual(request('GET','verification_signatures?select=signing_payload',token=token).json()[0]['signing_payload'],row['signing_payload'])
    def test_27_installer_preserves_custom_defaults_and_catalog(self):
        slug='preserve_'+uuid.uuid4().hex
        service=request('POST','covered_services',A,body={'slug':slug,'name':'Keep My Name','sort_order':45,'is_active':False}).json()[0]
        payer=request('POST','insurance_companies',A,body={'name':'Synthetic Payer '+slug,'default_covered_services':{slug:True}}).json()[0]
        result=subprocess.run(['psql',DSN,'-v','ON_ERROR_STOP=1','-f',str(Path(__file__).parents[1]/os.environ.get('PFRG_TEST_SETUP_FILE','setup_chiropractic.sql'))],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stderr)
        saved=request('GET',f"covered_services?id=eq.{service['id']}",B).json()[0]
        self.assertEqual((saved['name'],saved['sort_order'],saved['is_active']),('Keep My Name',45,False))
        self.assertEqual(request('GET',f"insurance_companies?id=eq.{payer['id']}",B).json()[0]['default_covered_services'],{slug:True})

    def test_28_clinic_starter_service_defaults(self):
        pt=os.environ.get('PFRG_TEST_SETUP_FILE','setup_chiropractic.sql')=='setup_physical_therapy.sql'
        slugs=['pt_evaluations','therapeutic_exercise','manual_therapy','neuromuscular_reed','modalities','dry_needling','massage'] if pt else ['exams','xrays','adjustments','extremity_adjustments','therapies','massage','acupuncture']
        present={row['slug'] for row in request('GET','covered_services',A).json()}
        self.assertTrue(set(slugs)<=present)
        covered=set(slugs[:5]) if pt else {'exams','xrays','adjustments','therapies'}
        expected={slug:slug in covered for slug in slugs}
        for name in ['Blue Cross Blue Shield (BCBS)','UnitedHealthcare (UHC)','Cigna','Humana']:
            rows=request('GET','insurance_companies',A).json()
            self.assertEqual(next(row['default_covered_services'] for row in rows if row['name']==name),expected)
        rows=request('GET','insurance_companies',A).json()
        medicare=expected if pt else {slug:slug=='adjustments' for slug in slugs}
        self.assertEqual(next(row['default_covered_services'] for row in rows if row['name']=='Medicare (Part B)'),medicare)
        self.assertEqual(next(row['default_covered_services'] for row in rows if row['name']=='Self-Pay / Uninsured'),{slug:False for slug in slugs})
    def test_29_new_install_starter_prices_are_blank(self):
        self.assertEqual(sql('SELECT count(*) FROM public.procedures WHERE baseline_cost IS NOT NULL'),'0')
        self.assertEqual(sql('SELECT count(*) FROM public.fee_schedules WHERE fee_amount IS NOT NULL'),'0')

if __name__=='__main__': unittest.main(verbosity=2)
