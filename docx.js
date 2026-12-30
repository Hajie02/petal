// Turns a narrative on the screen into a Word file. A .docx is a zip with a few XML files and the photos in it.
const NS = 'http://schemas.openxmlformats.org/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const INCH = 914400; // Word's picture unit
const xml = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

export const bytesOf = dataUrl => Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), c => c.charCodeAt(0));

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0); return n; });
function crc32(bytes) {
  let crc = -1;
  for (const b of bytes) crc = (crc >>> 8) ^ CRC[(crc ^ b) & 255];
  return ~crc >>> 0;
}
// `files` is a list of [name, text or bytes]. Nothing is compressed: photos are JPEG already.
function zip(files) {
  const parts = [], index = [];
  let offset = 0, indexSize = 0;
  for (const [path, content] of files) {
    const name = new TextEncoder().encode(path), data = typeof content === 'string' ? new TextEncoder().encode(content) : content;
    const shared = new DataView(new ArrayBuffer(26)); // the fields that both headers have
    [[0, 20], [2, 0x800], [4, 0], [6, 0], [8, 0x21]].forEach(([at, v]) => shared.setUint16(at, v, true));
    shared.setUint32(10, crc32(data), true);
    shared.setUint32(14, data.length, true);
    shared.setUint32(18, data.length, true);
    shared.setUint16(22, name.length, true);
    const place = new DataView(new ArrayBuffer(14));
    place.setUint32(10, offset, true);
    parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), shared, name, data);
    index.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), shared, place, name);
    offset += 30 + name.length + data.length;
    indexSize += 46 + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, indexSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...index, end], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

function picture(img, photos, stored, look) {
  const data = stored.get(img.dataset.photo);
  if (!data) return '';
  photos.push(data);
  const id = photos.length, ratio = (img.getAttribute('height') || img.naturalHeight || 3) / (img.getAttribute('width') || img.naturalWidth || 4);
  const wide = Math.min((look.wide - 2) * parseFloat(img.style.width) / 100, (look.tall - 2.8) / ratio); // the margins take 2 inches, and a caption should fit under a tall photo
  const size = `cx="${Math.round(wide * INCH)}" cy="${Math.round(wide * ratio * INCH)}"`;
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ${size}/><wp:docPr id="${id}" name="Photo ${id}"/>
<a:graphic xmlns:a="${NS}drawingml/2006/main"><a:graphicData uri="${NS}drawingml/2006/picture"><pic:pic xmlns:pic="${NS}drawingml/2006/picture">
<pic:nvPicPr><pic:cNvPr id="${id}" name="Photo ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="photo${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

// Words only, with a line around each cell. The first row comes back on every page.
const table = (t, wide) => `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${
  [...t.rows[0].cells].map((_, i, all) => `<w:gridCol w:w="${Math.round(wide * 1440 / all.length)}"/>`).join('')}</w:tblGrid>${[...t.rows].map((row, i) => `<w:tr><w:trPr><w:cantSplit/>${i ? '' : '<w:tblHeader/>'}</w:trPr>${
  [...row.cells].map(c => `<w:tc><w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr><w:r>${c.tagName === 'TH' ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${xml(c.textContent)}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;

function paragraphs(page, photos, stored, look) {
  const out = [], numbered = [...page.querySelectorAll('ol')];
  let figures = 0;
  let runs = [];
  const flush = block => {
    if (!runs.length) return;
    if (runs.at(-1) === '<w:r><w:br/></w:r>') runs.pop(); // the browser's way to keep an empty line open
    const at = block.closest('h1, h2, h3, li'), kind = at && page.contains(at) ? at.tagName : '', body = runs.join(''), list = numbered.indexOf(at?.parentElement), side = /center|right|justify/.exec(getComputedStyle(block).textAlign)?.[0];
    // With a photo the line spacing is single, or Word adds half the photo's height above it. keepNext holds the caption on the same page.
    out.push(`<w:p><w:pPr>${kind[0] === 'H' ? '<w:pStyle w:val="Heading1"/>' : block.matches('.caption') ? '<w:pStyle w:val="Caption"/>' : ''}${body.includes('<w:drawing>') ? '<w:keepNext/>' : ''}${kind === 'LI' ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + (list + 2) + '"/></w:numPr>' : ''}${
      body.includes('<w:drawing>') ? '<w:spacing w:line="240" w:lineRule="auto"/>' : ''}${side ? `<w:jc w:val="${side === 'justify' ? 'both' : side}"/>` : ''}</w:pPr>${body}</w:p>`);
    runs = [];
  };
  const walk = (node, block) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        const text = child.data.replace(/[\t\n\r ]+/g, ' '), el = child.parentElement;
        if (!text || (text === ' ' && !runs.length)) continue;
        const style = `${el.closest('b, strong') ? '<w:b/>' : ''}${el.closest('i, em') ? '<w:i/>' : ''}${/^rgb\(255, 241, 118\)$/.test(el.closest('[style*=background-color]')?.style.backgroundColor) ? '<w:highlight w:val="yellow"/>' : ''}${el.closest('u') ? '<w:u w:val="single"/>' : ''}`;
        runs.push(`<w:r>${style && `<w:rPr>${style}</w:rPr>`}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>`);
      } else if (child.nodeName === 'BR') runs.push('<w:r><w:br/></w:r>');
      else if (child.nodeName === 'IMG') runs.push(picture(child, photos, stored, look));
      else if (child.nodeName === 'TABLE') { flush(block); out.push(table(child, look.wide - 2)); }
      else if (/^(P|DIV|H\d|UL|OL|LI|BLOCKQUOTE)$/.test(child.nodeName)) {
        flush(block);
        if (child.matches('.caption')) runs.push(`<w:r><w:t xml:space="preserve">Figure </w:t></w:r><w:fldSimple w:instr=" SEQ Figure \\* ARABIC "><w:r><w:t>${++figures}</w:t></w:r></w:fldSimple><w:r><w:t xml:space="preserve">. </w:t></w:r>`);
        walk(child, child);
        flush(child);
      } else if (child.nodeType === 1) walk(child, block);
    }
  };
  walk(page, page);
  flush(page);
  return out.join('\n');
}

const style = (id, name, look, para = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${para}</w:pPr><w:rPr>${look}</w:rPr></w:style>`;
const rels = list => `${HEAD}<Relationships xmlns="${NS}package/2006/relationships">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${NS}officeDocument/2006/relationships/${type}" Target="${target}"/>`).join('')}</Relationships>`;

// `stored` has the JPEG bytes of each photo by its id. `look` is the paper in inches, the line spacing and the font: { wide, tall, gap, font }.
export function docx(title, page, stored, look) {
  const photos = [], body = paragraphs(page, photos, stored, look), lists = page.querySelectorAll('ol').length, W = `xmlns:w="${NS}wordprocessingml/2006/main"`, part = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>
<Override PartName="/word/document.xml" ContentType="${part}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${part}styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${part}numbering+xml"/></Types>`],
    ['_rels/.rels', rels([['main', 'officeDocument', 'word/document.xml']])],
    ['word/document.xml', `${HEAD}<w:document ${W} xmlns:r="${NS}officeDocument/2006/relationships" xmlns:wp="${NS}drawingml/2006/wordprocessingDrawing"><w:body>
${title ? `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t xml:space="preserve">${xml(title)}</w:t></w:r></w:p>` : ''}${body}
<w:sectPr><w:pgSz w:w="${Math.round(look.wide * 1440)}" w:h="${Math.round(look.tall * 1440)}"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/_rels/document.xml.rels', rels([['styles', 'styles', 'styles.xml'], ['numbering', 'numbering', 'numbering.xml'], ...photos.map((_, i) => [`photo${i + 1}`, 'image', `media/photo${i + 1}.jpg`])])],
    ['word/styles.xml', `${HEAD}<w:styles ${W}><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120" w:line="${look.gap * 240}" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="${look.font}" w:hAnsi="${look.font}" w:cs="${look.font}"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
${style('Title', 'Title', '<w:b/><w:sz w:val="36"/>', '<w:spacing w:after="240" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>')}${style('Heading1', 'heading 1', '<w:b/><w:sz w:val="28"/>', '<w:keepNext/><w:spacing w:before="240"/><w:outlineLvl w:val="0"/>')}${style('Caption', 'caption', '<w:i/><w:sz w:val="22"/>', '<w:spacing w:line="240" w:lineRule="auto"/>')}</w:styles>`],
    ['word/numbering.xml', `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${
      Array.from({ length: lists }, (_, i) => `<w:num w:numId="${i + 2}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`],
    ...photos.map((bytes, i) => [`word/media/photo${i + 1}.jpg`, bytes]),
  ]);
}
