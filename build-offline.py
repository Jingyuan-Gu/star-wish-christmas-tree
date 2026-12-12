"""Package the web page as a single HTML file for local use."""
import base64, json, re
from pathlib import Path
d = Path(__file__).resolve().parent
vision = d
def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')
page=(d/'tree.html').read_text().replace('<link rel="icon" href="/favicon.svg">','')
page=page.replace('url("script.woff2")','url("data:font/woff2;base64,'+encoded(d/'script.woff2')+'")')
page=re.sub(r'<a id="download".*?</a>', '', page)
licenses='\n'.join(p.read_text() for p in [d/'font-license.txt',vision/'vision-NOTICE.txt',vision/'vision-LICENSE.txt'])
assets={f:encoded(vision/f) for f in ('lite.wasm','palm.bin','hand.bin')}
page=page.replace('const packaged=null;', 'const packaged='+json.dumps(assets)+';')
page=page.replace('<script>','<script type="text/plain" id="licenses">'+licenses+'</script>\n<script>\n'+(vision/'lite.js').read_text()+'\n</script>\n<script>',1)
(d/'noel.html').write_text(page)
