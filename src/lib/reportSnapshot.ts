// Capture only the rendered report, with its current theme, not staff controls.
export async function captureReportHtml(element: HTMLElement): Promise<string> {
  const clone = element.cloneNode(true) as HTMLElement;
  const originals = [element, ...element.querySelectorAll<HTMLElement>('*')];
  const copies = [clone, ...clone.querySelectorAll<HTMLElement>('*')];
  const properties = ['display', 'position', 'box-sizing', 'width', 'max-width', 'height', 'min-height', 'margin', 'padding', 'gap', 'grid-template-columns', 'align-items', 'justify-content', 'flex-direction', 'flex-wrap', 'flex-shrink', 'color', 'background-color', 'border', 'border-top', 'border-bottom', 'border-radius', 'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'white-space', 'overflow', 'list-style-type'];
  originals.forEach((original, i) => {
    const copy = copies[i];
    if (!copy) return;
    const style = getComputedStyle(original);
    properties.forEach(property => copy.style.setProperty(property, style.getPropertyValue(property)));
    // Layout widths from the staff viewport must not freeze the shared page.
    if (!['IMG', 'svg', 'path', 'circle', 'line', 'polyline'].includes(copy.tagName)) {
      copy.style.width = 'auto';
      copy.style.minWidth = '0';
      if (copy.textContent?.trim() || copy.children.length > 0) copy.style.height = 'auto';
    }
    if (style.display === 'grid') {
      const columns = style.gridTemplateColumns.split(' ').length;
      copy.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      copy.dataset.reportGrid = String(columns);
    }
    copy.style.overflowWrap = 'anywhere';
    copy.removeAttribute('id');
    copy.removeAttribute('class');
    for (const attribute of [...copy.attributes]) if (attribute.name.startsWith('on')) copy.removeAttribute(attribute.name);
  });
  clone.querySelectorAll('script, iframe, input, button').forEach(el => el.remove());
  for (const image of clone.querySelectorAll('img')) {
    const source = new URL(image.src, window.location.origin);
    if (source.protocol === 'data:') continue;
    if (!['http:', 'https:'].includes(source.protocol)) { image.remove(); continue; }
    let response: Response;
    try { response = await fetch(source, { credentials: 'omit', referrerPolicy: 'no-referrer' }); }
    catch { image.src = source.href; image.referrerPolicy = 'no-referrer'; continue; }
    if (!response.ok) throw new Error('Unable to include the report logo.');
    const blob = await response.blob();
    image.src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to include image'));
      reader.onerror = () => reject(new Error('Unable to include image'));
      reader.readAsDataURL(blob);
    });
  }
  const title = element.querySelector('h1')?.textContent || 'Patient Benefits Report';
  const escapedTitle = title.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; base-uri 'none'; form-action 'none'"><title>${escapedTitle}</title><style>body{margin:0;padding:16px}body>div{width:100%!important;margin:0 auto!important;box-sizing:border-box}img{max-width:100%}table{width:100%!important;border-collapse:collapse}svg{width:20px;height:20px}@media(max-width:600px){body{padding:8px}body>div{padding:12px!important}h1{font-size:22px!important}table{font-size:10px!important}td,th{padding:4px!important;font-size:10px!important;white-space:normal!important}[data-report-grid="4"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media print{@page{size:letter;margin:.35in}body{padding:0}body>div{border:0!important;padding:0!important;box-shadow:none!important}}</style></head><body>${clone.outerHTML}</body></html>`;
}