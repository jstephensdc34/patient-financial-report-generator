"""Source-only portability audit; does not contact a production service."""
import json,re
from pathlib import Path
root=Path(__file__).parents[1]
prohibited=[r'VITE_SUPABASE_PUBLISHABLE_KEY',r'VITE_SUPABASE_PROJECT_ID',r'functions\.invoke',r'/functions/v1/',r'benefit.?buddy',r'chirobenefits',r'chiropractic_specialists',r'brokeredPreviewStorage',r'ykmedhkgrwiadaixeaia']
violations=[]
for path in root.rglob('*'):
 if not path.is_file() or any(part in ('node_modules','dist','.git','__pycache__') for part in path.parts): continue
 if path.name.startswith('.env') or path.name=='config.toml':violations.append(str(path.relative_to(root)))
 if path.name=='release_audit.py':continue
 if path.suffix in ('.ts','.tsx','.json','.html','.css','.sql'):
  text=path.read_text()
  for pattern in prohibited:
   if re.search(pattern,text,re.I):violations.append(f'{path.relative_to(root)}: {pattern}')
package=json.loads((root/'package.json').read_text())
for name in {**package.get('dependencies',{}),**package.get('devDependencies',{})}:
 if 'lovable' in name or 'drizzle' in name:violations.append(name)
assert not (root/'supabase/functions').exists()
assert not violations,'\n'.join(violations)
readme=(root/'README.md').read_text()
expected_deploy_url='https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjstephensdc34%2Fpatient-financial-report-generator&env=VITE_SUPABASE_URL,VITE_SUPABASE_ANON_KEY&envDescription=Get%20these%20from%20your%20Supabase%20Project%20Settings%20-%20API.'
assert expected_deploy_url in readme,'README deploy button must use the approved repository and environment-variable prompt.'
marker='-- ===== '
installers=[(root/name).read_text() for name in ('setup_chiropractic.sql','setup_physical_therapy.sql')]
assert not (root/'setup.sql').exists(),'The single installer was replaced by the two clinic-type installers.'
shared=[text.split(marker)[0].split('\n',1)[1] for text in installers]
assert shared[0]==shared[1],'Both installers must share identical schema, access rules and storage setup.'
for text in installers:
 assert text.count('CREATE POLICY')==text.count('DROP POLICY IF EXISTS'),'Every policy needs DROP POLICY IF EXISTS.'
 seed=text.split(marker)[1]
 assert seed.count('INSERT INTO')==seed.count('ON CONFLICT'),'Every starter insert needs ON CONFLICT DO NOTHING.'
 assert "DEFAULT 'Your Clinic Name'" in text
print('Buyer source portability and deploy-button checks passed.')
