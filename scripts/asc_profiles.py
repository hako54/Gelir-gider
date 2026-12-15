"""App Store Connect API ile imzalama durumunu gösterir ve eski CI geliştirme sertifikalarını iptal eder.

Uygulama kimliklerinin (bundle ID) yeteneklerini (App Groups vb.) ve profillerini yazdırır. Ortam: ASC_KEY_ID, ASC_ISSUER_ID, KEY_PATH.
Kullanım: python3 scripts/asc_profiles.py com.kasadefteri.app com.kasadefteri.app.MonetaWidget
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

import jwt  # PyJWT (cryptography ile)

API = 'https://api.appstoreconnect.apple.com/v1'


def token():
    key = open(os.environ['KEY_PATH']).read()
    now = int(time.time())
    return jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 600, 'aud': 'appstoreconnect-v1'},
                      key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})


TOKEN = token()


def call(method, path, params=None):
    url = (path if path.startswith('http') else API + path) + ('?' + urllib.parse.urlencode(params) if params else '')
    req = urllib.request.Request(url, method=method, headers={'Authorization': 'Bearer ' + TOKEN})
    try:
        with urllib.request.urlopen(req) as r:
            body = r.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        print(f'  ! {method} {path}: HTTP {e.code} {e.read()[:300]!r}')
        return None


for ident in sys.argv[1:]:
    res = call('GET', '/bundleIds', {'filter[identifier]': ident, 'include': 'bundleIdCapabilities', 'limit': 5})
    items = [b for b in (res or {}).get('data', []) if b['attributes']['identifier'] == ident]
    if not items:
        print(f'{ident}: Apple hesabında kayıtlı değil (Xcode ilk derlemede oluşturur)')
        continue
    b = items[0]
    inc = (res or {}).get('included', [])
    caps = [i['attributes'].get('capabilityType') for i in inc if i['type'] == 'bundleIdCapabilities'
            and i['id'].startswith(b['id'])]
    print(f'{ident}: yetenekler = {", ".join(sorted(c for c in caps if c)) or "(yok)"}')
    if 'APP_GROUPS' not in caps:
        print(f'::warning::{ident} kimliğinde App Groups açık değil')
    for p in (call('GET', f'/bundleIds/{b["id"]}/profiles', {'limit': 50}) or {}).get('data', []):
        a = p['attributes']
        print(f'  profil: {a.get("name")} [{a.get("profileType")}, {a.get("profileState")}]')

# Her CI makinesi yeni bir geliştirme sertifikası ister; öncekinin özel anahtarı o makineyle
# birlikte silindiği için Xcode onu kullanamaz ve iptal edilmesini ister. Uygulama yalnızca bu
# iş akışında derlendiği için eski GELİŞTİRME sertifikaları iptal edilir. Dağıtım sertifikalarına,
# TestFlight / App Store derlemelerine dokunulmaz.
for c in (call('GET', '/certificates', {'filter[certificateType]': 'DEVELOPMENT,IOS_DEVELOPMENT', 'limit': 50}) or {}).get('data', []):
    a = c['attributes']
    print(f'geliştirme sertifikası: {a.get("name")} ({a.get("certificateType")}, {a.get("expirationDate", "")[:10]}) → iptal')
    call('DELETE', f'/certificates/{c["id"]}')

