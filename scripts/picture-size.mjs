// Width and height from the first bytes of a WebP, PNG or JPEG file. Null for anything else.
export const pictureSize = (b) => {
  if (b.length < 32) return null;
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1]; }
    return null;
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.readUInt16BE(0) !== 0xffd8) return null;
  let turned = false;
  for (let at = 2; at + 9 < b.length;) {
    if (b[at] !== 0xff) return null;
    const mark = b[at + 1], length = b.readUInt16BE(at + 2);
    if (mark === 0xe1 && b.toString('latin1', at + 4, at + 8) === 'Exif') {
      // A phone photo may be stored on its side
      const start = at + 10, little = b.toString('latin1', start, start + 2) === 'II', u16 = (o) => (little ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (little ? b.readUInt32LE(o) : b.readUInt32BE(o));
      const list = start + u32(start + 4);
      for (let i = 0; list + 14 + i * 12 <= b.length && i < u16(list); i += 1) if (u16(list + 2 + i * 12) === 0x0112) turned = u16(list + 10 + i * 12) >= 5;
    }
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) { const size = [b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)]; return turned ? size.reverse() : size; }
    at += 2 + length;
  }
  return null;
};
