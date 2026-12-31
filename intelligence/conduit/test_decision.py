"""DECISION-001: page contract and calculation fixtures."""
import subprocess
from pathlib import Path
from .decision_page import render, PATH
ROOT = Path(__file__).resolve().parents[2]

def test_page_links_and_assets():
    page = render().decode('utf8')
    assert PATH == '/decision-lab.html' and '@@' not in page
    assert 'rel="canonical" href="https://odcmatrix.com/decision-lab.html"' in page
    assert page.count('<h1') == 1 and page.count('<main') == 1 and 'odc-premium-footer' in page
    for name in ['css/odc-decision-lab.css', 'js/odc-decision-engine.js', 'js/odc-decision-dossier.js', 'js/odc-decision-lab.js']:
        assert '/static/' + name + '?v=1' in page and (ROOT / 'static' / name).is_file()
    assert (ROOT / 'static/js/jspdf-2.5.2.umd.min.js').is_file() and (ROOT / 'static/fonts/archivo-variable.woff2').is_file()

def test_calculation_fixtures():
    done = subprocess.run(['node', 'tools/decision-lab.test.cjs'], cwd=ROOT, capture_output=True, text=True, encoding='utf8')
    assert done.returncode == 0 and '12 fixtures passed' in done.stdout, done.stdout + done.stderr
