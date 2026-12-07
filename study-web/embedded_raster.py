import io
import struct

from PIL import Image


def png_in_metafile(data):
    signature = b"\x89PNG\r\n\x1a\n"
    candidates = []
    offset = 0
    while True:
        start = data.find(signature, offset)
        if start < 0:
            break
        offset = start + len(signature)
        end = offset
        while end + 12 <= len(data):
            size = struct.unpack_from(">I", data, end)[0]
            kind = data[end + 4:end + 8]
            end += size + 12
            if end > len(data):
                break
            if kind == b"IEND":
                candidate = data[start:end]
                try:
                    with Image.open(io.BytesIO(candidate)) as image:
                        image.verify()
                    if candidate not in candidates:
                        candidates.append(candidate)
                except (OSError, ValueError, SyntaxError):
                    pass
                break
    if candidates:
        return candidates[0] if len(candidates) == 1 else None
    offset = 0
    while offset + 8 <= len(data):
        kind, size = struct.unpack_from("<II", data, offset)
        if size < 8 or offset + size > len(data):
            break
        if kind == 81 and size >= 80:
            header_offset, header_size, pixels_offset, pixels_size = struct.unpack_from("<IIII", data, offset + 48)
            if header_size >= 40 and pixels_size and 80 <= header_offset and header_offset + header_size <= pixels_offset and pixels_offset + pixels_size <= size:
                bitmap = data[offset + header_offset:offset + header_offset + header_size] + data[offset + pixels_offset:offset + pixels_offset + pixels_size]
                prefix = b"BM" + struct.pack("<IHHI", 14 + len(bitmap), 0, 0, 14 + header_size)
                try:
                    with Image.open(io.BytesIO(prefix + bitmap)) as image:
                        output = io.BytesIO()
                        image.save(output, format="PNG")
                    candidates.append(output.getvalue())
                except (OSError, ValueError, SyntaxError):
                    pass
        offset += size
    return candidates[0] if len(candidates) == 1 else None
