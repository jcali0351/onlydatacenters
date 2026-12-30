"""CONTACT-002: exact reversible additive bridge for the current busbar loader."""
import sys

MARKER=b"  // CONTACT-002: fill Contact Us in older native menu shells."
ANCHOR=b"  const ownFooter = one('footer.tc-footer') || (all('footer').length === 1 ? one('footer') : null);"
BLOCK=b"""  // CONTACT-002: fill Contact Us in older native menu shells.
  const contactPath = '/contact.html';
  const mapMenuLink = one('#odc-bay-05 .odc-bank a[href="/sitemap.html"]');
  const contactBank = mapMenuLink?.closest('.odc-bank');
  if (contactBank && !all('a[href]',contactBank).some(link => link.pathname === contactPath && link.origin === location.origin)) {
    const contactLink = make('a');
    contactLink.href = contactPath;
    contactLink.dataset.previewMode = 'optics';
    contactLink.dataset.population = '';
    contactLink.dataset.public = 'Send feedback, corrections or partnership inquiries.';
    contactLink.dataset.engineer = 'Include a public source and site page for data corrections.';
    if (location.pathname === contactPath) contactLink.setAttribute('aria-current','page');
    const arrow = make('i','\\u2192');
    arrow.setAttribute('aria-hidden','true');
    contactLink.append(make('span','Contact Us'),arrow);
    mapMenuLink.before(contactLink);
  }
"""

def _block_for(data):
    return BLOCK.replace(b'\n',b'\r\n') if b'\r\n' in data else BLOCK

def patch(data):
    """Add exactly the block after the existing Site Map bridge; fail closed."""
    block=_block_for(data)
    if data.count(ANCHOR)!=1 or b"// SITEMAP-001:" not in data:
        raise ValueError('Unexpected busbar baseline; do not replace it wholesale')
    if MARKER in data:
        if data.count(block)!=1:
            raise ValueError('Unexpected CONTACT-002 bridge; investigate')
        return data
    return data.replace(ANCHOR,block+ANCHOR,1)

def reverse(data):
    block=_block_for(data)
    if data.count(block)!=1:
        raise ValueError('No unique exact CONTACT-002 bridge')
    return data.replace(block,b'',1)

if __name__=="__main__":
    source=sys.stdin.buffer.read()
    sys.stdout.buffer.write(reverse(source) if '--reverse' in sys.argv else patch(source))
