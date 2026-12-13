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
print('Buyer source portability and deploy-button checks passed.')
