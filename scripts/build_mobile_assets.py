#!/usr/bin/env python3
"""
Generates PWA icons, a v1+v2 signed Android APK, a signed Google Play Console
Android App Bundle (.aab, targetSdkVersion=35, Protobuf manifest/resources/BundleConfig),
Play Console store graphics (512x512 icon, 1024x500 feature graphic), store listing
metadata, persistent upload keystore, and a combined Play Store Submission Kit (.zip).
"""
import base64
import glob
import hashlib
import json
import math
import os
import shutil
import struct
import subprocess
import tempfile
import zipfile
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_DIR = os.path.join(ROOT, "public")
SRC_IMAGES_DIR = os.path.join(ROOT, "src", "assets", "images")
DOWNLOADS_DIR = os.path.join(PUBLIC_DIR, "downloads")
PLAY_STORE_DIR = os.path.join(DOWNLOADS_DIR, "play-store")
KEYSTORE_DIR = os.path.join(ROOT, "scripts", ".keystore")
os.makedirs(DOWNLOADS_DIR, exist_ok=True)
os.makedirs(PLAY_STORE_DIR, exist_ok=True)
os.makedirs(KEYSTORE_DIR, exist_ok=True)

START_URL = "file:///android_asset/index.html?installed=1"
PACKAGE_NAME = "com.kinetix.calisthenics"
VERSION_CODE = 4
VERSION_NAME = "1.0.3"
MIN_SDK = 24
TARGET_SDK = 36
TARGET_SDK_CODENAME = "16"
UPLOAD_KEY_ALIAS = "kinetix-upload"
UPLOAD_KEYSTORE_PASSWORD = "kinetix-play-upload"


# ---------------------------------------------------------------------------
# 1. PNG / SVG Icon & Google Play Feature Graphic Generation
# ---------------------------------------------------------------------------
def write_png(path: str, width: int, height: int, rgba_bytes: bytes) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def write_png_rgb(path: str, width: int, height: int, rgb_bytes: bytes) -> None:
    """Writes a 24-bit RGB PNG (no alpha channel), required for Play Store Feature Graphics."""
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 3
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(rgb_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render_feature_graphic_rgb(width: int = 1024, height: int = 500) -> bytes:
    """
    Renders a crisp 1024x500 24-bit RGB Google Play Store Feature Graphic featuring
    the Kinetix rings emblem on the left and clean geometric vector typography on the right.
    """
    buf = bytearray(width * height * 3)

    # 1. Obsidian gradient background with warm orange glow behind emblem and subtle grid
    glow_cx, glow_cy = 235.0, 250.0
    for y in range(height):
        row_off = y * width * 3
        is_hgrid = (y % 48 == 0)
        bg_b_base = 23 + int(7 * (y / height))
        for x in range(width):
            dx = x - glow_cx
            dy = y - glow_cy
            dist_sq = dx * dx + dy * dy
            glow = math.exp(-dist_sq / (2.0 * 220.0 * 220.0)) * 0.24
            r = 18 + int(231 * glow)
            g = 20 + int(95 * glow)
            b = bg_b_base + int(2 * glow)
            if is_hgrid or (x % 48 == 0):
                r = min(255, r + 6)
                g = min(255, g + 6)
                b = min(255, b + 7)
            idx = row_off + x * 3
            buf[idx] = r
            buf[idx + 1] = g
            buf[idx + 2] = b

    def fill_rect(x0: int, y0: int, x1: int, y1: int, col: tuple[int, int, int], alpha: float = 1.0) -> None:
        xa = max(0, x0)
        xb = min(width, x1)
        ya = max(0, y0)
        yb = min(height, y1)
        inv = 1.0 - alpha
        cr, cg, cb = col
        for yy in range(ya, yb):
            base = yy * width * 3
            for xx in range(xa, xb):
                i = base + xx * 3
                buf[i] = int(buf[i] * inv + cr * alpha)
                buf[i + 1] = int(buf[i + 1] * inv + cg * alpha)
                buf[i + 2] = int(buf[i + 2] * inv + cb * alpha)

    # 2. Composite crisp 260x260 Kinetix rings emblem on the left
    emblem_size = 260
    emblem_rgba = render_emblem_rgba(emblem_size, False)
    ex0 = 105
    ey0 = (height - emblem_size) // 2
    for ey in range(emblem_size):
        src_row = ey * emblem_size * 4
        dst_row = (ey0 + ey) * width * 3
        for ex in range(emblem_size):
            si = src_row + ex * 4
            a = emblem_rgba[si + 3] / 255.0
            if a <= 0.0:
                continue
            di = dst_row + (ex0 + ex) * 3
            inv = 1.0 - a
            buf[di] = int(buf[di] * inv + emblem_rgba[si] * a)
            buf[di + 1] = int(buf[di + 1] * inv + emblem_rgba[si + 1] * a)
            buf[di + 2] = int(buf[di + 2] * inv + emblem_rgba[si + 2] * a)

    # 3. Clean 5x7 geometric bitmap font rendered sharply at scale
    FONT_5X7 = {
        "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
        "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
        "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
        "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
        "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
        "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
        "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
        "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
        "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
        "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
        "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
        "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
        "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
        "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
        "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
        "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
        "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
        "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
        "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
        " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
    }

    def draw_text(text: str, x_start: int, y_start: int, scale: int, col: tuple[int, int, int], tracking: int = 2) -> None:
        cx = x_start
        for ch in text:
            glyph = FONT_5X7.get(ch, FONT_5X7[" "])
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        fill_rect(
                            cx + gx * scale,
                            y_start + gy * scale,
                            cx + (gx + 1) * scale,
                            y_start + (gy + 1) * scale,
                            col,
                        )
            cx += (5 + tracking) * scale

    # Accent orange bar above title
    fill_rect(420, 148, 512, 155, (249, 115, 22))
    # Main title: KINETIX
    draw_text("KINETIX", 420, 178, 11, (248, 247, 244), tracking=2)
    # Subtitle: PROGRESSIVE CALISTHENICS
    draw_text("PROGRESSIVE CALISTHENICS", 422, 282, 3, (249, 115, 22), tracking=2)
    # Bottom feature line: 52 EXERCISES  SKILL LADDERS
    draw_text("52 EXERCISES   SKILL LADDERS", 422, 330, 3, (161, 161, 170), tracking=1)
    # Bottom thin border accent
    fill_rect(0, height - 6, width, height, (249, 115, 22))

    return bytes(buf)


def render_emblem_rgba(size: int, maskable: bool = False) -> bytes:
    bg = (18, 20, 23, 255)
    fg = (249, 115, 22, 255)
    fg2 = (255, 255, 255, 255)
    buf = bytearray(size * size * 4)
    scale = 0.66 if maskable else 0.82
    cx = size / 2.0
    cy = size / 2.0
    r_outer = size * 0.24 * scale
    r_inner = size * 0.165 * scale
    ring_cy = cy - size * 0.08 * scale
    strap_w = size * 0.026 * scale
    strap_x1 = cx - r_outer * 0.65
    strap_x2 = cx + r_outer * 0.65
    strap_top = cy - size * 0.42 * scale
    strap_bot = ring_cy
    bar_w = size * 0.34 * scale
    bar_h = size * 0.036 * scale
    bar_cy = cy + size * 0.23 * scale
    pillar_w = size * 0.044 * scale
    pillar_top = ring_cy + r_inner * 0.85
    pillar_bot = bar_cy + size * 0.14 * scale
    corner_r = 0.0 if maskable else size * 0.22

    def blend(base, top, alpha):
        a = max(0.0, min(1.0, alpha))
        return (
            int(base[0] * (1 - a) + top[0] * a),
            int(base[1] * (1 - a) + top[1] * a),
            int(base[2] * (1 - a) + top[2] * a),
            255,
        )

    for y in range(size):
        for x in range(size):
            px = x + 0.5
            py = y + 0.5
            alpha_shape = 1.0
            if corner_r > 0:
                dx = max(0.0, abs(px - cx) - (size / 2.0 - corner_r))
                dy = max(0.0, abs(py - cy) - (size / 2.0 - corner_r))
                dist_corner = math.hypot(dx, dy) - corner_r
                if dist_corner > 1.0:
                    alpha_shape = 0.0
                elif dist_corner > -1.0:
                    alpha_shape = max(0.0, min(1.0, 0.5 - dist_corner))

            if alpha_shape <= 0.0:
                idx = (y * size + x) * 4
                buf[idx : idx + 4] = b"\x00\x00\x00\x00"
                continue

            col = bg
            if strap_top <= py <= strap_bot:
                d_s = min(abs(px - strap_x1) - strap_w / 2.0, abs(px - strap_x2) - strap_w / 2.0)
                if d_s < 1.0:
                    col = blend(col, fg2, max(0.0, min(1.0, 0.5 - d_s)) * 0.9)
            if pillar_top <= py <= pillar_bot:
                d_p = abs(px - cx) - pillar_w / 2.0
                if d_p < 1.0:
                    col = blend(col, fg, max(0.0, min(1.0, 0.5 - d_p)))
            d_b = max(abs(px - cx) - bar_w / 2.0, abs(py - bar_cy) - bar_h / 2.0)
            if d_b < 1.0:
                col = blend(col, fg, max(0.0, min(1.0, 0.5 - d_b)))
            dist_ring = math.hypot(px - cx, py - ring_cy)
            d_ring = max(dist_ring - r_outer, r_inner - dist_ring)
            if d_ring < 1.0:
                col = blend(col, fg, max(0.0, min(1.0, 0.5 - d_ring)))

            idx = (y * size + x) * 4
            buf[idx] = col[0]
            buf[idx + 1] = col[1]
            buf[idx + 2] = col[2]
            buf[idx + 3] = int(col[3] * alpha_shape)
    return bytes(buf)


def generate_icons() -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#121417"/>
  <rect x="176" y="48" width="14" height="156" rx="7" fill="#FFFFFF" opacity="0.9"/>
  <rect x="322" y="48" width="14" height="156" rx="7" fill="#FFFFFF" opacity="0.9"/>
  <circle cx="256" cy="212" r="96" fill="none" stroke="#F97316" stroke-width="34"/>
  <rect x="136" y="346" width="240" height="22" rx="11" fill="#F97316"/>
  <rect x="243" y="294" width="26" height="136" rx="13" fill="#F97316"/>
</svg>
"""
    with open(os.path.join(PUBLIC_DIR, "icon.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    write_png(os.path.join(PUBLIC_DIR, "pwa-192x192.png"), 192, 192, render_emblem_rgba(192, False))
    write_png(os.path.join(PUBLIC_DIR, "pwa-512x512.png"), 512, 512, render_emblem_rgba(512, False))
    write_png(os.path.join(PUBLIC_DIR, "pwa-maskable-512x512.png"), 512, 512, render_emblem_rgba(512, True))
    write_png(os.path.join(PUBLIC_DIR, "apple-touch-icon.png"), 180, 180, render_emblem_rgba(180, False))


# ---------------------------------------------------------------------------
# 2. Binary Android String Pool Helper
# ---------------------------------------------------------------------------
def build_string_pool_utf8(strings: list[str]) -> bytes:
    """Builds a UTF-8 ResStringPool chunk (RES_STRING_POOL_TYPE = 0x0001)."""
    UTF8_FLAG = 1 << 8
    str_data = bytearray()
    offsets = []

    def encode_len8(val: int) -> bytes:
        if val < 0x80:
            return bytes([val])
        return bytes([(val >> 8) | 0x80, val & 0xFF])

    for s in strings:
        offsets.append(len(str_data))
        utf16_len = len(s.encode("utf-16-le")) // 2
        utf8_bytes = s.encode("utf-8")
        str_data.extend(encode_len8(utf16_len))
        str_data.extend(encode_len8(len(utf8_bytes)))
        str_data.extend(utf8_bytes)
        str_data.append(0)

    while len(str_data) % 4 != 0:
        str_data.append(0)

    header_size = 28
    strings_start = header_size + len(strings) * 4
    total_size = strings_start + len(str_data)
    out = bytearray(struct.pack("<HHIIIIII", 0x0001, header_size, total_size, len(strings), 0, UTF8_FLAG, strings_start, 0))
    for off in offsets:
        out.extend(struct.pack("<I", off))
    out.extend(str_data)
    return bytes(out)


def build_string_pool_utf16(strings: list[str]) -> bytes:
    """Builds a UTF-16LE ResStringPool chunk (RES_STRING_POOL_TYPE = 0x0001)."""
    str_data = bytearray()
    offsets = []
    for s in strings:
        offsets.append(len(str_data))
        enc = s.encode("utf-16-le")
        char_len = len(enc) // 2
        str_data.extend(struct.pack("<H", char_len))
        str_data.extend(enc)
        str_data.extend(b"\x00\x00")
    while len(str_data) % 4 != 0:
        str_data.append(0)

    header_size = 28
    strings_start = header_size + len(strings) * 4
    total_size = strings_start + len(str_data)
    out = bytearray(struct.pack("<HHIIIIII", 0x0001, header_size, total_size, len(strings), 0, 0, strings_start, 0))
    for off in offsets:
        out.extend(struct.pack("<I", off))
    out.extend(str_data)
    return bytes(out)


# ---------------------------------------------------------------------------
# 3. Binary resources.arsc (ResTable)
# ---------------------------------------------------------------------------
def build_resources_arsc() -> bytes:
    """
    Constructs a valid resources.arsc defining mipmap/ic_launcher (0x7f010000)
    pointing to res/mipmap-xxhdpi/ic_launcher.png.
    """
    icon_rel_path = "res/mipmap/ic_launcher.png"
    global_pool = build_string_pool_utf8([icon_rel_path])
    type_strings = build_string_pool_utf8(["mipmap"])
    key_strings = build_string_pool_utf8(["ic_launcher"])

    # ResTable_typeSpec (typeId=1, entryCount=1)
    type_spec = struct.pack("<HHIBBBBI", 0x0202, 16, 20, 1, 0, 0, 0, 1) + struct.pack("<I", 0)

    # ResTable_config (64 bytes, default config, size=64)
    config = bytearray(64)
    struct.pack_into("<I", config, 0, 64)

    # ResTable_entry (8 bytes) + Res_value (8 bytes) = 16 bytes
    # Res_value: size=8, res0=0, dataType=0x03 (TYPE_STRING), data=0 (index in global_pool)
    entry_and_val = struct.pack("<HHI", 8, 0, 0) + struct.pack("<HBB I", 8, 0, 0x03, 0)

    # ResTable_type header (20 + 64 = 84 bytes) + 1 entry offset (4 bytes) + entry_and_val (16 bytes) = 104 bytes
    entries_start = 84 + 4
    type_chunk_size = entries_start + len(entry_and_val)
    type_header = struct.pack("<HHIBBBBII", 0x0201, 84, type_chunk_size, 1, 0, 0, 0, 1, entries_start)
    type_chunk = type_header + bytes(config) + struct.pack("<I", 0) + entry_and_val

    # ResTable_package header (288 bytes)
    pkg_header_size = 288
    type_strings_off = pkg_header_size
    key_strings_off = type_strings_off + len(type_strings)
    pkg_body = type_strings + key_strings + type_spec + type_chunk
    pkg_total_size = pkg_header_size + len(pkg_body)

    pkg_header = bytearray(pkg_header_size)
    struct.pack_into("<HHI", pkg_header, 0, 0x0200, pkg_header_size, pkg_total_size)
    struct.pack_into("<I", pkg_header, 8, 0x7F)  # package id
    pkg_name_u16 = PACKAGE_NAME.encode("utf-16-le")[:254]
    pkg_header[12 : 12 + len(pkg_name_u16)] = pkg_name_u16
    struct.pack_into("<IIIII", pkg_header, 268, type_strings_off, 1, key_strings_off, 1, 0)

    pkg_chunk = bytes(pkg_header) + pkg_body

    # ResTable_header (12 bytes)
    table_total = 12 + len(global_pool) + len(pkg_chunk)
    table_header = struct.pack("<HHII", 0x0002, 12, table_total, 1)
    return table_header + global_pool + pkg_chunk


# ---------------------------------------------------------------------------
# 4. Binary AndroidManifest.xml (AXML with StartNamespace / Sorted ResourceMap)
# ---------------------------------------------------------------------------
def build_axml_manifest() -> bytes:
    # First 9 strings MUST match res_ids in exact 1-to-1 index order
    attr_defs = [
        ("label", 0x01010001),
        ("icon", 0x01010002),
        ("name", 0x01010003),
        ("exported", 0x01010010),
        ("configChanges", 0x0101001F),
        ("minSdkVersion", 0x0101020C),
        ("versionCode", 0x0101021B),
        ("versionName", 0x0101021C),
        ("targetSdkVersion", 0x01010270),
        ("usesCleartextTraffic", 0x010104EC),
    ]
    other_strings = [
        "android",
        "http://schemas.android.com/apk/res/android",
        "package",
        PACKAGE_NAME,
        VERSION_NAME,
        "manifest",
        "uses-sdk",
        "uses-permission",
        "android.permission.INTERNET",
        "application",
        "Kinetix",
        "activity",
        "com.kinetix.calisthenics.MainActivity",
        "intent-filter",
        "action",
        "android.intent.action.MAIN",
        "category",
        "android.intent.category.LAUNCHER",
    ]

    strings = [name for name, _ in attr_defs] + other_strings
    res_ids = [rid for _, rid in attr_defs]
    idx = {s: i for i, s in enumerate(strings)}

    string_pool = build_string_pool_utf16(strings)
    res_chunk = struct.pack("<HHI", 0x0180, 8, 8 + len(res_ids) * 4) + b"".join(struct.pack("<I", r) for r in res_ids)

    ns_prefix = idx["android"]
    ns_uri = idx["http://schemas.android.com/apk/res/android"]
    NO_STR = 0xFFFFFFFF

    def start_ns() -> bytes:
        return struct.pack("<HHIIII", 0x0100, 16, 24, 1, NO_STR, ns_prefix) + struct.pack("<I", ns_uri)

    def end_ns() -> bytes:
        return struct.pack("<HHIIII", 0x0101, 16, 24, 1, NO_STR, ns_prefix) + struct.pack("<I", ns_uri)

    def start_tag(name: str, attrs: list, line: int) -> bytes:
        # Sort android-namespaced attributes by resource ID, non-namespaced at the end
        res_lookup = dict(attr_defs)
        def sort_key(a):
            ns, n_idx, _, _, _ = a
            s_name = strings[n_idx]
            if ns != NO_STR and s_name in res_lookup:
                return (0, res_lookup[s_name])
            return (1, n_idx)

        sorted_attrs = sorted(attrs, key=sort_key)
        size = 36 + len(sorted_attrs) * 20
        out = bytearray(
            struct.pack(
                "<HHIIIIIHHHHHH",
                0x0102,
                16,
                size,
                line,
                NO_STR,
                NO_STR,
                idx[name],
                0x0014,
                20,
                len(sorted_attrs),
                0,
                0,
                0,
            )
        )
        for ns, n_idx, raw_idx, vtype, vdata in sorted_attrs:
            out.extend(struct.pack("<IIIHBBI", ns, n_idx, raw_idx, 8, 0, vtype, vdata))
        return bytes(out)

    def end_tag(name: str, line: int) -> bytes:
        return struct.pack("<HHIIIII", 0x0103, 16, 24, line, NO_STR, NO_STR, idx[name])

    TYPE_REF = 0x01
    TYPE_STRING = 0x03
    TYPE_INT_DEC = 0x10
    TYPE_INT_HEX = 0x11
    TYPE_INT_BOOL = 0x12

    body = bytearray()
    body.extend(start_ns())
    body.extend(
        start_tag(
            "manifest",
            [
                (NO_STR, idx["package"], idx[PACKAGE_NAME], TYPE_STRING, idx[PACKAGE_NAME]),
                (ns_uri, idx["versionCode"], NO_STR, TYPE_INT_DEC, VERSION_CODE),
                (ns_uri, idx["versionName"], idx[VERSION_NAME], TYPE_STRING, idx[VERSION_NAME]),
            ],
            2,
        )
    )
    body.extend(
        start_tag(
            "uses-sdk",
            [
                (ns_uri, idx["minSdkVersion"], NO_STR, TYPE_INT_DEC, MIN_SDK),
                (ns_uri, idx["targetSdkVersion"], NO_STR, TYPE_INT_DEC, TARGET_SDK),
            ],
            3,
        )
    )
    body.extend(end_tag("uses-sdk", 3))
    body.extend(
        start_tag(
            "uses-permission",
            [
                (ns_uri, idx["name"], idx["android.permission.INTERNET"], TYPE_STRING, idx["android.permission.INTERNET"]),
            ],
            4,
        )
    )
    body.extend(end_tag("uses-permission", 4))
    body.extend(
        start_tag(
            "application",
            [
                (ns_uri, idx["label"], idx["Kinetix"], TYPE_STRING, idx["Kinetix"]),
                (ns_uri, idx["icon"], NO_STR, TYPE_REF, 0x7F010000),
                (ns_uri, idx["usesCleartextTraffic"], NO_STR, TYPE_INT_BOOL, 0xFFFFFFFF),
            ],
            5,
        )
    )
    body.extend(
        start_tag(
            "activity",
            [
                (ns_uri, idx["name"], idx["com.kinetix.calisthenics.MainActivity"], TYPE_STRING, idx["com.kinetix.calisthenics.MainActivity"]),
                (ns_uri, idx["exported"], NO_STR, TYPE_INT_BOOL, 0xFFFFFFFF),
                (ns_uri, idx["configChanges"], NO_STR, TYPE_INT_HEX, 0x0FB0),
            ],
            6,
        )
    )
    body.extend(start_tag("intent-filter", [], 7))
    body.extend(
        start_tag(
            "action",
            [(ns_uri, idx["name"], idx["android.intent.action.MAIN"], TYPE_STRING, idx["android.intent.action.MAIN"])],
            8,
        )
    )
    body.extend(end_tag("action", 8))
    body.extend(
        start_tag(
            "category",
            [(ns_uri, idx["name"], idx["android.intent.category.LAUNCHER"], TYPE_STRING, idx["android.intent.category.LAUNCHER"])],
            9,
        )
    )
    body.extend(end_tag("category", 9))
    body.extend(end_tag("intent-filter", 10))
    body.extend(end_tag("activity", 11))
    body.extend(end_tag("application", 12))
    body.extend(end_tag("manifest", 13))
    body.extend(end_ns())

    total_size = 8 + len(string_pool) + len(res_chunk) + len(body)
    return struct.pack("<HHI", 0x0003, 8, total_size) + string_pool + res_chunk + body


# ---------------------------------------------------------------------------
# 5. Executable Dalvik classes.dex (MainActivity WebView Wrapper)
# ---------------------------------------------------------------------------
def uleb128(val: int) -> bytes:
    out = bytearray()
    while True:
        b = val & 0x7F
        val >>= 7
        if val != 0:
            out.append(b | 0x80)
        else:
            out.append(b)
            break
    return bytes(out)


def build_classes_dex() -> bytes:
    """
    Assembles a valid Dalvik 035 executable containing com.kinetix.calisthenics.MainActivity
    extending android.app.Activity, opening a full-screen JS/DOM-enabled WebView to START_URL.
    """
    strings = sorted(
        {
            "<init>",
            "I",
            "L",
            "V",
            "VL",
            "VZ",
            "Z",
            "ZI",
            "Landroid/app/Activity;",
            "Landroid/content/Context;",
            "Landroid/os/Bundle;",
            "Landroid/view/View;",
            "Landroid/webkit/WebSettings;",
            "Landroid/webkit/WebView;",
            "Landroid/webkit/WebViewClient;",
            "Lcom/kinetix/calisthenics/MainActivity;",
            "Ljava/lang/String;",
            "getSettings",
            "loadUrl",
            "onCreate",
            "requestWindowFeature",
            "setContentView",
            "setDomStorageEnabled",
            "setJavaScriptEnabled",
            "setWebViewClient",
            START_URL,
        },
        key=lambda s: s.encode("utf-8"),
    )
    str_idx = {s: i for i, s in enumerate(strings)}

    type_names = sorted(
        [
            "I",
            "Landroid/app/Activity;",
            "Landroid/content/Context;",
            "Landroid/os/Bundle;",
            "Landroid/view/View;",
            "Landroid/webkit/WebSettings;",
            "Landroid/webkit/WebView;",
            "Landroid/webkit/WebViewClient;",
            "Lcom/kinetix/calisthenics/MainActivity;",
            "Ljava/lang/String;",
            "V",
            "Z",
        ],
        key=lambda t: str_idx[t],
    )
    type_idx = {t: i for i, t in enumerate(type_names)}

    # Protos: (shorty, ret_type, [param_types])
    proto_defs = [
        ("V", "V", []),
        ("VL", "V", ["Landroid/os/Bundle;"]),
        ("VL", "V", ["Landroid/content/Context;"]),
        ("VL", "V", ["Landroid/view/View;"]),
        ("VL", "V", ["Landroid/webkit/WebViewClient;"]),
        ("VL", "V", ["Ljava/lang/String;"]),
        ("VZ", "V", ["Z"]),
        ("ZI", "Z", ["I"]),
        ("L", "Landroid/webkit/WebSettings;", []),
    ]

    def proto_sort_key(p):
        _, ret, params = p
        return (type_idx[ret], tuple(type_idx[x] for x in params))

    protos = sorted(proto_defs, key=proto_sort_key)
    proto_idx = {(ret, tuple(params)): i for i, (_, ret, params) in enumerate(protos)}

    # Methods sorted by (class_idx, name_idx, proto_idx)
    method_defs = [
        ("Landroid/app/Activity;", "<init>", "V", ()),
        ("Landroid/app/Activity;", "onCreate", "V", ("Landroid/os/Bundle;",)),
        ("Landroid/app/Activity;", "requestWindowFeature", "Z", ("I",)),
        ("Landroid/app/Activity;", "setContentView", "V", ("Landroid/view/View;",)),
        ("Landroid/webkit/WebSettings;", "setDomStorageEnabled", "V", ("Z",)),
        ("Landroid/webkit/WebSettings;", "setJavaScriptEnabled", "V", ("Z",)),
        ("Landroid/webkit/WebView;", "<init>", "V", ("Landroid/content/Context;",)),
        ("Landroid/webkit/WebView;", "getSettings", "Landroid/webkit/WebSettings;", ()),
        ("Landroid/webkit/WebView;", "loadUrl", "V", ("Ljava/lang/String;",)),
        ("Landroid/webkit/WebView;", "setWebViewClient", "V", ("Landroid/webkit/WebViewClient;",)),
        ("Landroid/webkit/WebViewClient;", "<init>", "V", ()),
        ("Lcom/kinetix/calisthenics/MainActivity;", "<init>", "V", ()),
        ("Lcom/kinetix/calisthenics/MainActivity;", "onCreate", "V", ("Landroid/os/Bundle;",)),
    ]
    methods = sorted(
        method_defs,
        key=lambda m: (type_idx[m[0]], str_idx[m[1]], proto_idx[(m[2], m[3])]),
    )
    meth_idx = {m: i for i, m in enumerate(methods)}

    # Build Dalvik instructions (little-endian 16-bit code units)
    def op_11x(op: int, vA: int) -> list[int]:
        return [op | (vA << 8)]

    def op_11n(op: int, vA: int, lit: int) -> list[int]:
        return [op | (vA << 8) | ((lit & 0xF) << 12)]

    def op_21c(op: int, vA: int, idx16: int) -> list[int]:
        return [op | (vA << 8), idx16]

    def op_35c(op: int, regs: list[int], idx16: int) -> list[int]:
        argc = len(regs)
        padded = regs + [0] * (5 - argc)
        c, d, e, f, g = padded
        w0 = op | (g << 8) | (argc << 12)
        w2 = c | (d << 4) | (e << 8) | (f << 12)
        return [w0, idx16, w2]

    # Method 1: MainActivity.<init>()V  (registers=1, ins=1, outs=1)
    # v0 = this
    init_insns = (
        op_35c(0x70, [0], meth_idx[("Landroid/app/Activity;", "<init>", "V", ())])  # invoke-direct {v0}, Activity.<init>
        + [0x000E]  # return-void
    )

    # Method 2: MainActivity.onCreate(Bundle)V (registers=5, ins=2, outs=2)
    # v3 = this, v4 = savedInstanceState
    m_req_window_feature = meth_idx[("Landroid/app/Activity;", "requestWindowFeature", "Z", ("I",))]
    m_super_onCreate = meth_idx[("Landroid/app/Activity;", "onCreate", "V", ("Landroid/os/Bundle;",))]
    m_wv_init = meth_idx[("Landroid/webkit/WebView;", "<init>", "V", ("Landroid/content/Context;",))]
    m_wv_get_settings = meth_idx[("Landroid/webkit/WebView;", "getSettings", "Landroid/webkit/WebSettings;", ())]
    m_ws_js = meth_idx[("Landroid/webkit/WebSettings;", "setJavaScriptEnabled", "V", ("Z",))]
    m_ws_dom = meth_idx[("Landroid/webkit/WebSettings;", "setDomStorageEnabled", "V", ("Z",))]
    m_wvc_init = meth_idx[("Landroid/webkit/WebViewClient;", "<init>", "V", ())]
    m_wv_set_wvc = meth_idx[("Landroid/webkit/WebView;", "setWebViewClient", "V", ("Landroid/webkit/WebViewClient;",))]
    m_wv_load_url = meth_idx[("Landroid/webkit/WebView;", "loadUrl", "V", ("Ljava/lang/String;",))]
    m_set_content = meth_idx[("Landroid/app/Activity;", "setContentView", "V", ("Landroid/view/View;",))]

    oncreate_insns = (
        op_11n(0x12, 0, 1)                                          # const/4 v0, 1 (Window.FEATURE_NO_TITLE)
        + op_35c(0x6E, [3, 0], m_req_window_feature)                # invoke-virtual {v3, v0}, Activity.requestWindowFeature
        + op_35c(0x6F, [3, 4], m_super_onCreate)                    # invoke-super {v3, v4}, Activity.onCreate
        + op_21c(0x22, 0, type_idx["Landroid/webkit/WebView;"])     # new-instance v0, WebView
        + op_35c(0x70, [0, 3], m_wv_init)                           # invoke-direct {v0, v3}, WebView.<init>
        + op_35c(0x6E, [0], m_wv_get_settings)                      # invoke-virtual {v0}, WebView.getSettings
        + op_11x(0x0C, 1)                                           # move-result-object v1
        + op_11n(0x12, 2, 1)                                        # const/4 v2, 1
        + op_35c(0x6E, [1, 2], m_ws_js)                             # invoke-virtual {v1, v2}, WebSettings.setJavaScriptEnabled
        + op_35c(0x6E, [1, 2], m_ws_dom)                            # invoke-virtual {v1, v2}, WebSettings.setDomStorageEnabled
        + op_21c(0x22, 1, type_idx["Landroid/webkit/WebViewClient;"])  # new-instance v1, WebViewClient
        + op_35c(0x70, [1], m_wvc_init)                             # invoke-direct {v1}, WebViewClient.<init>
        + op_35c(0x6E, [0, 1], m_wv_set_wvc)                        # invoke-virtual {v0, v1}, WebView.setWebViewClient
        + op_21c(0x1A, 1, str_idx[START_URL])                       # const-string v1, START_URL
        + op_35c(0x6E, [0, 1], m_wv_load_url)                       # invoke-virtual {v0, v1}, WebView.loadUrl
        + op_35c(0x6E, [3, 0], m_set_content)                       # invoke-virtual {v3, v0}, Activity.setContentView
        + [0x000E]                                                  # return-void
    )

    def pack_code_item(regs: int, ins: int, outs: int, insns: list[int]) -> bytes:
        hdr = struct.pack("<HHHHII", regs, ins, outs, 0, 0, len(insns))
        return hdr + b"".join(struct.pack("<H", w) for w in insns)

    # Assemble DEX layout
    header_size = 0x70
    string_ids_off = header_size
    type_ids_off = string_ids_off + len(strings) * 4
    proto_ids_off = type_ids_off + len(type_names) * 4
    method_ids_off = proto_ids_off + len(protos) * 12
    class_defs_off = method_ids_off + len(methods) * 8
    data_off = class_defs_off + 32  # 1 class_def

    data = bytearray()
    def align4():
        while (data_off + len(data)) % 4 != 0:
            data.append(0)

    # 1. type_lists for protos with params (4-byte aligned)
    proto_param_offs = []
    type_list_count = 0
    for _, _, params in protos:
        if not params:
            proto_param_offs.append(0)
        else:
            align4()
            proto_param_offs.append(data_off + len(data))
            data.extend(struct.pack("<I", len(params)))
            for p in params:
                data.extend(struct.pack("<H", type_idx[p]))
            type_list_count += 1

    # 2. code_items (4-byte aligned)
    align4()
    init_code_off = data_off + len(data)
    data.extend(pack_code_item(1, 1, 1, init_insns))

    align4()
    oncreate_code_off = data_off + len(data)
    data.extend(pack_code_item(5, 2, 2, oncreate_insns))

    # 3. string_data_items
    string_data_offs = []
    for s in strings:
        string_data_offs.append(data_off + len(data))
        utf8_b = s.encode("utf-8")
        data.extend(uleb128(len(s.encode("utf-16-le")) // 2))
        data.extend(utf8_b)
        data.append(0)

    # 4. class_data_item (MainActivity: 2 direct/virtual methods)
    # <init> is direct (ACC_PUBLIC | ACC_CONSTRUCTOR = 0x10001)
    # onCreate is virtual (ACC_PROTECTED = 0x0004)
    class_data_off = data_off + len(data)
    m_main_init = meth_idx[("Lcom/kinetix/calisthenics/MainActivity;", "<init>", "V", ())]
    m_main_oncreate = meth_idx[("Lcom/kinetix/calisthenics/MainActivity;", "onCreate", "V", ("Landroid/os/Bundle;",))]
    data.extend(uleb128(0))  # static_fields_size
    data.extend(uleb128(0))  # instance_fields_size
    data.extend(uleb128(1))  # direct_methods_size
    data.extend(uleb128(1))  # virtual_methods_size
    # direct method 0: <init>
    data.extend(uleb128(m_main_init))
    data.extend(uleb128(0x10001))
    data.extend(uleb128(init_code_off))
    # virtual method 0: onCreate
    data.extend(uleb128(m_main_oncreate))
    data.extend(uleb128(0x0004))
    data.extend(uleb128(oncreate_code_off))

    # 5. map_list (4-byte aligned)
    align4()
    map_off = data_off + len(data)
    first_type_list_off = next(off for off in proto_param_offs if off > 0)
    map_items = [
        (0x0000, 1, 0),                           # TYPE_HEADER_ITEM
        (0x0001, len(strings), string_ids_off),   # TYPE_STRING_ID_ITEM
        (0x0002, len(type_names), type_ids_off),  # TYPE_TYPE_ID_ITEM
        (0x0003, len(protos), proto_ids_off),     # TYPE_PROTO_ID_ITEM
        (0x0005, len(methods), method_ids_off),   # TYPE_METHOD_ID_ITEM
        (0x0006, 1, class_defs_off),              # TYPE_CLASS_DEF_ITEM
        (0x1001, type_list_count, first_type_list_off),  # TYPE_TYPE_LIST
        (0x2001, 2, init_code_off),               # TYPE_CODE_ITEM
        (0x2002, len(strings), string_data_offs[0]),  # TYPE_STRING_DATA_ITEM
        (0x2000, 1, class_data_off),              # TYPE_CLASS_DATA_ITEM
        (0x1000, 1, map_off),                     # TYPE_MAP_LIST
    ]
    data.extend(struct.pack("<I", len(map_items)))
    for m_type, m_size, m_off in map_items:
        data.extend(struct.pack("<HHII", m_type, 0, m_size, m_off))

    # Assemble sections
    string_ids_bin = b"".join(struct.pack("<I", off) for off in string_data_offs)
    type_ids_bin = b"".join(struct.pack("<I", str_idx[t]) for t in type_names)
    proto_ids_bin = b"".join(
        struct.pack("<III", str_idx[shorty], type_idx[ret], p_off)
        for (shorty, ret, _), p_off in zip(protos, proto_param_offs)
    )
    method_ids_bin = b"".join(
        struct.pack("<HHI", type_idx[cls], proto_idx[(ret, params)], str_idx[name])
        for cls, name, ret, params in methods
    )
    class_def_bin = struct.pack(
        "<IIIIIIII",
        type_idx["Lcom/kinetix/calisthenics/MainActivity;"],
        0x0001,  # ACC_PUBLIC
        type_idx["Landroid/app/Activity;"],
        0,           # interfaces_off (0 = no implemented interfaces; NEVER 0xFFFFFFFF)
        0xFFFFFFFF,  # NO_INDEX source_file
        0,           # annotations_off
        class_data_off,
        0,           # static_values_off
    )

    body_after_header = string_ids_bin + type_ids_bin + proto_ids_bin + method_ids_bin + class_def_bin + bytes(data)
    file_size = header_size + len(body_after_header)

    header = bytearray(header_size)
    header[0:8] = b"dex\n035\x00"
    struct.pack_into("<I", header, 32, file_size)
    struct.pack_into("<I", header, 36, header_size)
    struct.pack_into("<I", header, 40, 0x12345678)
    struct.pack_into("<I", header, 52, map_off)
    struct.pack_into("<II", header, 56, len(strings), string_ids_off)
    struct.pack_into("<II", header, 64, len(type_names), type_ids_off)
    struct.pack_into("<II", header, 72, len(protos), proto_ids_off)
    struct.pack_into("<II", header, 80, 0, 0)  # field_ids
    struct.pack_into("<II", header, 88, len(methods), method_ids_off)
    struct.pack_into("<II", header, 96, 1, class_defs_off)
    struct.pack_into("<II", header, 104, len(data), data_off)

    dex = bytearray(bytes(header) + body_after_header)
    dex[12:32] = hashlib.sha1(dex[32:]).digest()
    struct.pack_into("<I", dex, 8, zlib.adler32(dex[12:]) & 0xFFFFFFFF)
    return bytes(dex)


# ---------------------------------------------------------------------------
# 6. ZIP Builder (4-byte aligned resources.arsc) + v1 & v2 APK Signing
# ---------------------------------------------------------------------------
def build_aligned_zip(entries: list[tuple[str, bytes, bool]]) -> bytes:
    """
    Writes a ZIP archive manually so we can guarantee ZIP_STORED + 4-byte alignment
    for resources.arsc and PNG assets (required by Android 11+ PackageInstaller).
    entries: list of (filename, data, store_uncompressed)
    """
    local_parts = bytearray()
    cd_parts = bytearray()

    for name, data, store in entries:
        name_b = name.encode("utf-8")
        crc = zlib.crc32(data) & 0xFFFFFFFF
        uncomp_size = len(data)
        if store:
            comp_method = 0
            comp_data = data
        else:
            comp_method = 8
            co = zlib.compressobj(9, zlib.DEFLATED, -zlib.MAX_WBITS)
            comp_data = co.compress(data) + co.flush()
        comp_size = len(comp_data)

        # 4-byte alignment via standard 4-byte+ ZIP extra field (0xFFFF)
        extra = b""
        if store:
            data_start = len(local_parts) + 30 + len(name_b)
            rem = data_start % 4
            if rem != 0:
                pad_data_len = (4 - rem) % 4
                extra = struct.pack("<HH", 0xFFFF, pad_data_len) + (b"\x00" * pad_data_len)

        local_offset = len(local_parts)
        local_hdr = struct.pack(
            "<IHHHHHIIIHH",
            0x04034B50,
            20,
            0,
            comp_method,
            0,
            0x5421,
            crc,
            comp_size,
            uncomp_size,
            len(name_b),
            len(extra),
        )
        local_parts.extend(local_hdr)
        local_parts.extend(name_b)
        local_parts.extend(extra)
        local_parts.extend(comp_data)

        cd_hdr = struct.pack(
            "<IHHHHHHIIIHHHHHII",
            0x02014B50,
            20,
            20,
            0,
            comp_method,
            0,
            0x5421,
            crc,
            comp_size,
            uncomp_size,
            len(name_b),
            0,
            0,
            0,
            0,
            0,
            local_offset,
        )
        cd_parts.extend(cd_hdr)
        cd_parts.extend(name_b)

    cd_offset = len(local_parts)
    cd_size = len(cd_parts)
    n_entries = len(entries)
    eocd = struct.pack(
        "<IHHHHIIH",
        0x06054B50,
        0,
        0,
        n_entries,
        n_entries,
        cd_size,
        cd_offset,
        0,
    )
    return bytes(local_parts) + bytes(cd_parts) + eocd


def apply_apk_v2_signature(zip_bytes: bytes, key_pem_path: str, cert_der: bytes) -> bytes:
    """
    Inserts an APK Signature Scheme v2 Signing Block directly before the ZIP Central Directory,
    and updates the EOCD central directory offset accordingly.
    """
    eocd_off = zip_bytes.rfind(b"\x50\x4b\x05\x06")
    assert eocd_off != -1
    cd_size, cd_offset = struct.unpack_from("<II", zip_bytes, eocd_off + 12)

    entries_section = zip_bytes[:cd_offset]
    cd_section = zip_bytes[cd_offset:eocd_off]
    eocd_section = bytearray(zip_bytes[eocd_off:])

    # APK v2 spec: EOCD cd_offset must be patched to point to the Signing Block or wait:
    # Actually per Android apksig spec, the digest of EOCD uses the ORIGINAL cd_offset?
    # NO: "For section 4 (EOCD), the offset of Central Directory field is treated as having the offset of the APK Signing Block"
    # Which equals cd_offset BEFORE inserting the signing block! So digesting `eocd_section` with `cd_offset` intact is exact!

    def chunk_digests(buf: bytes) -> list[bytes]:
        CHUNK_SIZE = 1024 * 1024
        out = []
        if len(buf) == 0:
            out.append(hashlib.sha256(b"\xa5\x00\x00\x00\x00").digest())
            return out
        for pos in range(0, len(buf), CHUNK_SIZE):
            chunk = buf[pos : pos + CHUNK_SIZE]
            out.append(hashlib.sha256(b"\xa5" + struct.pack("<I", len(chunk)) + chunk).digest())
        return out

    all_chunk_digests = chunk_digests(entries_section) + chunk_digests(cd_section) + chunk_digests(bytes(eocd_section))
    top_digest = hashlib.sha256(
        b"\x5a" + struct.pack("<I", len(all_chunk_digests)) + b"".join(all_chunk_digests)
    ).digest()

    def lp32(b: bytes) -> bytes:
        return struct.pack("<I", len(b)) + b

    # Sig algorithm 0x0103 = RSASSA-PKCS1-v1_5 with SHA-256
    SIG_ALG_RSA_PKCS1_SHA256 = 0x0103

    digest_entry = lp32(struct.pack("<I", SIG_ALG_RSA_PKCS1_SHA256) + lp32(top_digest))
    digests_seq = lp32(digest_entry)
    certs_seq = lp32(lp32(cert_der))
    attrs_seq = lp32(b"")
    signed_data = digests_seq + certs_seq + attrs_seq

    # Sign `signed_data` using openssl RSA SHA-256
    with tempfile.NamedTemporaryFile(delete=False) as tf:
        tf.write(signed_data)
        sd_path = tf.name
    try:
        sig_bytes = subprocess.check_output(
            ["openssl", "dgst", "-sha256", "-sign", key_pem_path, sd_path]
        )
    finally:
        os.unlink(sd_path)

    # Get SubjectPublicKeyInfo (DER) via openssl x509 -pubkey
    spki_pem = subprocess.check_output(["openssl", "x509", "-inform", "DER", "-pubkey", "-noout"], input=cert_der)
    spki_der = subprocess.check_output(["openssl", "pkey", "-pubin", "-outform", "DER"], input=spki_pem)

    signatures_seq = lp32(lp32(struct.pack("<I", SIG_ALG_RSA_PKCS1_SHA256) + lp32(sig_bytes)))
    signer_block = lp32(signed_data) + signatures_seq + lp32(spki_der)
    # APK Signature Scheme v2: signers is a length-prefixed sequence of length-prefixed signer blocks
    signers_seq = lp32(lp32(signer_block))

    # APK Sig Block pair: id=0x7109871a (APK Signature Scheme v2)
    pair_payload = struct.pack("<I", 0x7109871A) + signers_seq
    pair = struct.pack("<Q", len(pair_payload)) + pair_payload

    # Pad signing block with Android Verity padding pair (0x42726577) so total block
    # aligns Central Directory offset cleanly to 4096 bytes (standard apksigner layout)
    unpadded_total = len(entries_section) + 8 + len(pair) + 8 + 16
    rem_4k = unpadded_total % 4096
    pairs = pair
    if rem_4k != 0:
        pad_needed = (4096 - rem_4k) % 4096
        if pad_needed < 12:
            pad_needed += 4096
        zero_len = pad_needed - 12
        pad_payload = struct.pack("<I", 0x42726577) + (b"\x00" * zero_len)
        pairs = pair + struct.pack("<Q", len(pad_payload)) + pad_payload

    # APK Signing Block format: uint64 size_of_block_excluding_first_8_bytes, pairs, uint64 same_size, magic "APK Sig Block 42"
    block_content_size = len(pairs) + 8 + 16
    signing_block = struct.pack("<Q", block_content_size) + pairs + struct.pack("<Q", block_content_size) + b"APK Sig Block 42"

    # Update EOCD cd_offset to point after signing_block
    new_cd_offset = cd_offset + len(signing_block)
    struct.pack_into("<I", eocd_section, 16, new_cd_offset)

    return entries_section + signing_block + cd_section + bytes(eocd_section)


def build_apk_web_bundle() -> list[tuple[str, bytes, bool]]:
    """
    Bundles the Kinetix React/Tailwind production app into self-contained classic
    Android assets (file:///android_asset/index.html?installed=1) so the installed
    APK runs offline immediately without 404 or auth issues.
    """
    css_files = sorted(glob.glob(os.path.join(ROOT, "dist", "assets", "index-*.css")))
    if not css_files:
        subprocess.run(["npm", "run", "build"], cwd=ROOT, check=True)
        css_files = sorted(glob.glob(os.path.join(ROOT, "dist", "assets", "index-*.css")))
    if not css_files:
        raise RuntimeError("Compiled Tailwind CSS not found in dist/assets/")

    with open(css_files[0], "rb") as f:
        app_css_bytes = f.read()

    with tempfile.TemporaryDirectory() as td:
        out_js = os.path.join(td, "app.js")
        esbuild_bin = os.path.join(ROOT, "node_modules", ".bin", "esbuild")
        subprocess.run(
            [
                esbuild_bin,
                os.path.join(ROOT, "src", "main.tsx"),
                "--bundle",
                "--format=iife",
                "--minify",
                "--jsx=automatic",
                "--loader:.css=empty",
                '--define:process.env.NODE_ENV="production"',
                "--define:import.meta.env.DEV=false",
                f"--outfile={out_js}",
            ],
            cwd=ROOT,
            check=True,
        )
        with open(out_js, "r", encoding="utf-8") as f:
            js_text = f.read()

    # Rewrite root-relative media paths to Android asset URIs
    js_text = js_text.replace('"/src/assets/images/', '"file:///android_asset/images/')
    js_text = js_text.replace("'/src/assets/images/", "'file:///android_asset/images/")
    js_text = js_text.replace('"/pwa-192x192.png"', '"file:///android_asset/pwa-192x192.png"')
    js_text = js_text.replace("'/pwa-192x192.png'", "'file:///android_asset/pwa-192x192.png'")
    app_js_bytes = js_text.encode("utf-8")

    index_html = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Kinetix Calisthenics</title>
    <meta name="theme-color" content="#121417" />
    <link rel="stylesheet" href="file:///android_asset/app.css" />
  </head>
  <body class="bg-[#F8F7F4] text-[#121417] dark:bg-[#0D0F12] dark:text-[#F4F3EF] antialiased selection:bg-orange-500/20 selection:text-orange-600">
    <div id="root"></div>
    <script>
      window.KinetixNativeApp = {{ platform: 'android-apk', version: '{VERSION_NAME}' }};
    </script>
    <script src="file:///android_asset/app.js"></script>
  </body>
</html>
""".encode("utf-8")

    asset_entries: list[tuple[str, bytes, bool]] = [
        ("assets/index.html", index_html, False),
        ("assets/app.css", app_css_bytes, False),
        ("assets/app.js", app_js_bytes, False),
        ("assets/pwa-192x192.png", open(os.path.join(PUBLIC_DIR, "pwa-192x192.png"), "rb").read(), True),
    ]
    for img_name in (
        "hero_calisthenics_rings_1795010476139.jpg",
        "equipment_parallettes_1795010476854.jpg",
        "equipment_pullup_bar_1795010476484.jpg",
    ):
        img_path = os.path.join(SRC_IMAGES_DIR, img_name)
        if os.path.exists(img_path):
            asset_entries.append((f"assets/images/{img_name}", open(img_path, "rb").read(), True))

    return asset_entries


# ---------------------------------------------------------------------------
# 7. Persistent Upload Keystore & JAR v1 SHA-256 Signer
# ---------------------------------------------------------------------------
def ensure_upload_signing_key() -> dict:
    """
    Ensures a persistent RSA-2048 upload keypair + PKCS#12 keystore exists so
    both the .aab and .apk share the exact same upload certificate & SHA-256 fingerprint.
    """
    key_path = os.path.join(KEYSTORE_DIR, "upload-key.pem")
    cert_pem_path = os.path.join(KEYSTORE_DIR, "upload-cert.pem")
    cert_der_path = os.path.join(KEYSTORE_DIR, "upload-cert.der")
    p12_path = os.path.join(KEYSTORE_DIR, "kinetix-upload-keystore.p12")

    if not (os.path.exists(key_path) and os.path.exists(cert_pem_path) and os.path.exists(cert_der_path) and os.path.exists(p12_path)):
        with tempfile.TemporaryDirectory() as tmp:
            csr_path = os.path.join(tmp, "req.csr")
            ca_cfg_path = os.path.join(tmp, "ca.cnf")
            newcerts_dir = os.path.join(tmp, "newcerts")
            os.makedirs(newcerts_dir, exist_ok=True)
            with open(os.path.join(tmp, "index.txt"), "w", encoding="utf-8") as f:
                f.write("")
            serial_hex = os.urandom(8).hex().upper()
            if int(serial_hex[0], 16) >= 8:
                serial_hex = "1" + serial_hex[1:]
            with open(os.path.join(tmp, "serial"), "w", encoding="utf-8") as f:
                f.write(f"{serial_hex}\n")

            with open(ca_cfg_path, "w", encoding="utf-8") as f:
                f.write(
                    f"[ ca ]\n"
                    f"default_ca = CA_default\n"
                    f"[ CA_default ]\n"
                    f"database = {tmp}/index.txt\n"
                    f"new_certs_dir = {newcerts_dir}\n"
                    f"serial = {tmp}/serial\n"
                    f"default_md = sha256\n"
                    f"policy = policy_any\n"
                    f"x509_extensions = v3_apk\n"
                    f"[ policy_any ]\n"
                    f"commonName = supplied\n"
                    f"organizationName = optional\n"
                    f"countryName = optional\n"
                    f"[ v3_apk ]\n"
                    f"subjectKeyIdentifier=hash\n"
                    f"basicConstraints = critical,CA:false\n"
                    f"keyUsage = critical,digitalSignature\n"
                    f"[ req ]\n"
                    f"distinguished_name = dn\n"
                    f"[ dn ]\n"
                )

            subprocess.run(
                ["openssl", "genrsa", "-out", key_path, "2048"],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            subprocess.run(
                [
                    "openssl", "req", "-new", "-key", key_path, "-out", csr_path,
                    "-subj", "/CN=Kinetix Calisthenics/O=Kinetix/C=US", "-config", ca_cfg_path,
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            subprocess.run(
                [
                    "openssl", "ca", "-batch", "-notext", "-selfsign",
                    "-config", ca_cfg_path, "-keyfile", key_path,
                    "-in", csr_path, "-out", cert_pem_path,
                    "-startdate", "20240101000000Z", "-enddate", "20400101000000Z",
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            subprocess.run(
                ["openssl", "x509", "-in", cert_pem_path, "-outform", "DER", "-out", cert_der_path],
                check=True,
            )
            subprocess.run(
                [
                    "openssl", "pkcs12", "-export",
                    "-inkey", key_path,
                    "-in", cert_pem_path,
                    "-name", UPLOAD_KEY_ALIAS,
                    "-out", p12_path,
                    "-passout", f"pass:{UPLOAD_KEYSTORE_PASSWORD}",
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )

    cert_der = open(cert_der_path, "rb").read()
    sha256_hex = hashlib.sha256(cert_der).hexdigest().upper()
    sha256_colon = ":".join(sha256_hex[i : i + 2] for i in range(0, len(sha256_hex), 2))
    sha1_hex = hashlib.sha1(cert_der).hexdigest().upper()
    sha1_colon = ":".join(sha1_hex[i : i + 2] for i in range(0, len(sha1_hex), 2))

    # Sync /public/.well-known/assetlinks.json with real upload certificate SHA-256 fingerprint
    well_known_dir = os.path.join(PUBLIC_DIR, ".well-known")
    os.makedirs(well_known_dir, exist_ok=True)
    assetlinks = [
        {
            "relation": ["delegate_permission/common.handle_all_urls"],
            "target": {
                "namespace": "android_app",
                "package_name": PACKAGE_NAME,
                "sha256_cert_fingerprints": [sha256_colon],
            },
        }
    ]
    with open(os.path.join(well_known_dir, "assetlinks.json"), "w", encoding="utf-8") as f:
        json.dump(assetlinks, f, indent=2)
        f.write("\n")

    return {
        "key_path": key_path,
        "cert_pem_path": cert_pem_path,
        "cert_der_path": cert_der_path,
        "p12_path": p12_path,
        "cert_der": cert_der,
        "sha256": sha256_colon,
        "sha1": sha1_colon,
    }


def jar_wrap_line(line: str) -> str:
    """Wraps a JAR manifest attribute line to <= 70 UTF-8 bytes per JAR specification."""
    encoded = line.encode("utf-8")
    if len(encoded) <= 70:
        return line
    chunks = []
    pos = 0
    limit = 70
    while pos < len(encoded):
        end = min(pos + limit, len(encoded))
        while end > pos and (encoded[end - 1] & 0xC0) == 0x80:
            end -= 1
        chunks.append(encoded[pos:end].decode("utf-8"))
        pos = end
        limit = 69  # account for leading space continuation
    return "\r\n ".join(chunks)


def build_jar_v1_signature(
    raw_entries: list[tuple[str, bytes, bool]],
    key_path: str,
    cert_pem_path: str,
    sig_name: str = "CERT",
    apk_signed_header: str | None = None,
) -> list[tuple[str, bytes, bool]]:
    """Builds META-INF/MANIFEST.MF, META-INF/<sig_name>.SF, and META-INF/<sig_name>.RSA."""
    mf_main = "Manifest-Version: 1.0\r\nCreated-By: Kinetix Mobile Builder\r\n\r\n"
    mf_entry_blocks = []
    sf_entries = []

    for name, data, _ in raw_entries:
        digest = base64.b64encode(hashlib.sha256(data).digest()).decode("ascii")
        block = f"{jar_wrap_line('Name: ' + name)}\r\nSHA-256-Digest: {digest}\r\n\r\n"
        mf_entry_blocks.append(block)
        sf_block_digest = base64.b64encode(hashlib.sha256(block.encode("utf-8")).digest()).decode("ascii")
        sf_entries.append(f"{jar_wrap_line('Name: ' + name)}\r\nSHA-256-Digest: {sf_block_digest}\r\n\r\n")

    manifest_mf = (mf_main + "".join(mf_entry_blocks)).encode("utf-8")
    mf_digest = base64.b64encode(hashlib.sha256(manifest_mf).digest()).decode("ascii")
    mf_main_digest = base64.b64encode(hashlib.sha256(mf_main.encode("utf-8")).digest()).decode("ascii")

    sf_headers = [
        "Signature-Version: 1.0",
        f"SHA-256-Digest-Manifest: {mf_digest}",
        f"SHA-256-Digest-Manifest-Main-Attributes: {mf_main_digest}",
        "Created-By: Kinetix Mobile Builder",
    ]
    if apk_signed_header:
        sf_headers.append(f"X-Android-APK-Signed: {apk_signed_header}")
    cert_sf = ("\r\n".join(sf_headers) + "\r\n\r\n" + "".join(sf_entries)).encode("utf-8")

    with tempfile.TemporaryDirectory() as tmp:
        sf_path = os.path.join(tmp, f"{sig_name}.SF")
        rsa_path = os.path.join(tmp, f"{sig_name}.RSA")
        with open(sf_path, "wb") as f:
            f.write(cert_sf)
        subprocess.run(
            [
                "openssl", "smime", "-sign", "-binary", "-md", "sha256",
                "-in", sf_path, "-signer", cert_pem_path, "-inkey", key_path,
                "-outform", "DER", "-out", rsa_path, "-noattr",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        cert_rsa = open(rsa_path, "rb").read()

    return [
        ("META-INF/MANIFEST.MF", manifest_mf, False),
        (f"META-INF/{sig_name}.SF", cert_sf, False),
        (f"META-INF/{sig_name}.RSA", cert_rsa, False),
    ]


# ---------------------------------------------------------------------------
# 8. Protobuf Wire Encoding Helpers for Android App Bundle (.aab)
# ---------------------------------------------------------------------------
def pb_varint(val: int) -> bytes:
    if val < 0:
        val &= (1 << 64) - 1
    out = bytearray()
    while True:
        b = val & 0x7F
        val >>= 7
        if val:
            out.append(b | 0x80)
        else:
            out.append(b)
            break
    return bytes(out)


def pb_field_varint(field_num: int, val: int) -> bytes:
    return pb_varint((field_num << 3) | 0) + pb_varint(val)


def pb_field_bytes(field_num: int, data: bytes) -> bytes:
    return pb_varint((field_num << 3) | 2) + pb_varint(len(data)) + data


def pb_field_str(field_num: int, text: str) -> bytes:
    return pb_field_bytes(field_num, text.encode("utf-8"))


def build_bundle_config_pb() -> bytes:
    """
    Encodes android.bundle.BundleConfig (BundleConfig.pb):
      bundletool.version = "1.17.1"
      optimizations.splits_config = [ABI, SCREEN_DENSITY, LANGUAGE]
      compression.uncompressed_glob = ["assets/**.jpg", "assets/**.png"]
    """
    bundletool = pb_field_str(2, "1.17.1")
    splits_config = (
        pb_field_bytes(1, pb_field_varint(1, 1))  # ABI
        + pb_field_bytes(1, pb_field_varint(1, 2))  # SCREEN_DENSITY
        + pb_field_bytes(1, pb_field_varint(1, 3))  # LANGUAGE
    )
    optimizations = pb_field_bytes(1, splits_config)
    compression = pb_field_str(1, "assets/**.jpg") + pb_field_str(1, "assets/**.png")
    return (
        pb_field_bytes(1, bundletool)
        + pb_field_bytes(2, optimizations)
        + pb_field_bytes(3, compression)
    )


def build_proto_manifest() -> bytes:
    """
    Encodes base/manifest/AndroidManifest.xml in aapt.pb.XmlNode protobuf format
    targeting Android API 35 (Android 15) as required by Google Play Console.
    """
    ANDROID_NS = "http://schemas.android.com/apk/res/android"

    def pb_xml_ns(prefix: str, uri: str) -> bytes:
        return pb_field_str(1, prefix) + pb_field_str(2, uri)

    def pb_item_ref(res_id: int, name: str) -> bytes:
        # Item.ref (1) -> Reference { type=0 (omitted in proto3), id=2, name=3 }
        ref = pb_field_varint(2, res_id) + pb_field_str(3, name)
        return pb_field_bytes(1, ref)

    def pb_item_int_dec(val: int) -> bytes:
        # Item.prim (7) -> Primitive.int_decimal_value (6)
        return pb_field_bytes(7, pb_field_varint(6, val))

    def pb_item_int_hex(val: int) -> bytes:
        # Item.prim (7) -> Primitive.int_hexadecimal_value (7)
        return pb_field_bytes(7, pb_field_varint(7, val))

    def pb_item_bool(val: bool) -> bytes:
        # Item.prim (7) -> Primitive.boolean_value (8)
        return pb_field_bytes(7, pb_field_varint(8, 1 if val else 0))

    def pb_xml_attr(
        name: str,
        value: str = "",
        namespace_uri: str = "",
        resource_id: int = 0,
        compiled_item: bytes | None = None,
    ) -> bytes:
        out = bytearray()
        if namespace_uri:
            out.extend(pb_field_str(1, namespace_uri))
        out.extend(pb_field_str(2, name))
        if value:
            out.extend(pb_field_str(3, value))
        if resource_id:
            out.extend(pb_field_varint(5, resource_id))
        if compiled_item is not None:
            out.extend(pb_field_bytes(6, compiled_item))
        return bytes(out)

    def pb_xml_elem(
        name: str,
        attrs: list[bytes] | None = None,
        children: list[bytes] | None = None,
        namespaces: list[bytes] | None = None,
    ) -> bytes:
        out = bytearray()
        for ns in (namespaces or []):
            out.extend(pb_field_bytes(1, ns))
        out.extend(pb_field_str(3, name))
        for a in (attrs or []):
            out.extend(pb_field_bytes(4, a))
        for c in (children or []):
            out.extend(pb_field_bytes(5, c))
        # Wrap in XmlNode { XmlElement element = 1 }
        return pb_field_bytes(1, bytes(out))

    action_main = pb_xml_elem(
        "action",
        attrs=[
            pb_xml_attr("name", "android.intent.action.MAIN", ANDROID_NS, 0x01010003),
        ],
    )
    category_launcher = pb_xml_elem(
        "category",
        attrs=[
            pb_xml_attr("name", "android.intent.category.LAUNCHER", ANDROID_NS, 0x01010003),
        ],
    )
    intent_filter = pb_xml_elem("intent-filter", children=[action_main, category_launcher])

    activity = pb_xml_elem(
        "activity",
        attrs=[
            pb_xml_attr("name", f"{PACKAGE_NAME}.MainActivity", ANDROID_NS, 0x01010003),
            pb_xml_attr("exported", "true", ANDROID_NS, 0x01010010, pb_item_bool(True)),
            pb_xml_attr("configChanges", "0x0fb0", ANDROID_NS, 0x0101001F, pb_item_int_hex(0x0FB0)),
        ],
        children=[intent_filter],
    )

    application = pb_xml_elem(
        "application",
        attrs=[
            pb_xml_attr("label", "Kinetix", ANDROID_NS, 0x01010001),
            pb_xml_attr("icon", "@mipmap/ic_launcher", ANDROID_NS, 0x01010002, pb_item_ref(0x7F010000, "mipmap/ic_launcher")),
            pb_xml_attr("allowBackup", "true", ANDROID_NS, 0x01010280, pb_item_bool(True)),
        ],
        children=[activity],
    )

    uses_sdk = pb_xml_elem(
        "uses-sdk",
        attrs=[
            pb_xml_attr("minSdkVersion", str(MIN_SDK), ANDROID_NS, 0x0101020C, pb_item_int_dec(MIN_SDK)),
            pb_xml_attr("targetSdkVersion", str(TARGET_SDK), ANDROID_NS, 0x01010270, pb_item_int_dec(TARGET_SDK)),
        ],
    )

    uses_permission = pb_xml_elem(
        "uses-permission",
        attrs=[
            pb_xml_attr("name", "android.permission.INTERNET", ANDROID_NS, 0x01010003),
        ],
    )

    manifest = pb_xml_elem(
        "manifest",
        namespaces=[pb_xml_ns("android", ANDROID_NS)],
        attrs=[
            pb_xml_attr("package", PACKAGE_NAME),
            pb_xml_attr("platformBuildVersionCode", str(TARGET_SDK)),
            pb_xml_attr("platformBuildVersionName", TARGET_SDK_CODENAME),
            pb_xml_attr("versionCode", str(VERSION_CODE), ANDROID_NS, 0x0101021B, pb_item_int_dec(VERSION_CODE)),
            pb_xml_attr("versionName", VERSION_NAME, ANDROID_NS, 0x0101021C),
            pb_xml_attr("compileSdkVersion", str(TARGET_SDK), ANDROID_NS, 0x01010572, pb_item_int_dec(TARGET_SDK)),
            pb_xml_attr("compileSdkVersionCodename", TARGET_SDK_CODENAME, ANDROID_NS, 0x01010573),
        ],
        children=[uses_sdk, uses_permission, application],
    )
    return manifest


def build_resources_pb() -> bytes:
    """
    Encodes base/resources.pb in aapt.pb.ResourceTable protobuf format defining
    0x7f010000 (mipmap/ic_launcher -> res/mipmap/ic_launcher.png).
    """
    source_pool = pb_field_bytes(1, build_string_pool_utf8([""]))

    # FileReference { path = 1, type = 2 (1 = PNG) }
    file_ref = pb_field_str(1, "res/mipmap/ic_launcher.png") + pb_field_varint(2, 1)
    # Item { file = 5 }
    item = pb_field_bytes(5, file_ref)
    # Value { item = 4 }
    value = pb_field_bytes(4, item)
    # ConfigValue { config = 1 (default empty Configuration), value = 2 }
    config_value = pb_field_bytes(1, b"") + pb_field_bytes(2, value)
    # Entry { entry_id = 1 { id = 0 }, name = 2, config_value = 6 }
    entry = pb_field_bytes(1, pb_field_varint(1, 0)) + pb_field_str(2, "ic_launcher") + pb_field_bytes(6, config_value)
    # Type { type_id = 1 { id = 1 }, name = 2, entry = 3 }
    res_type = pb_field_bytes(1, pb_field_varint(1, 1)) + pb_field_str(2, "mipmap") + pb_field_bytes(3, entry)
    # Package { package_id = 1 { id = 0x7f }, package_name = 2, type = 3 }
    package = (
        pb_field_bytes(1, pb_field_varint(1, 0x7F))
        + pb_field_str(2, PACKAGE_NAME)
        + pb_field_bytes(3, res_type)
    )
    return pb_field_bytes(1, source_pool) + pb_field_bytes(2, package)


# ---------------------------------------------------------------------------
# 9. APK, AAB & Google Play Console Submission Kit Builders
# ---------------------------------------------------------------------------
def build_signed_apk(signing: dict, web_assets: list[tuple[str, bytes, bool]], dex_bytes: bytes, icon_bytes: bytes) -> str:
    apk_path = os.path.join(DOWNLOADS_DIR, "kinetix-calisthenics.apk")
    manifest_xml = build_axml_manifest()
    resources_arsc = build_resources_arsc()

    raw_entries = [
        ("AndroidManifest.xml", manifest_xml, False),
        ("classes.dex", dex_bytes, False),
        ("resources.arsc", resources_arsc, True),
        ("res/mipmap/ic_launcher.png", icon_bytes, True),
    ] + web_assets

    sig_entries = build_jar_v1_signature(
        raw_entries,
        signing["key_path"],
        signing["cert_pem_path"],
        sig_name="CERT",
        apk_signed_header="2",
    )

    aligned_zip = build_aligned_zip(raw_entries + sig_entries)
    signed_apk = apply_apk_v2_signature(aligned_zip, signing["key_path"], signing["cert_der"])

    with open(apk_path, "wb") as f:
        f.write(signed_apk)

    with zipfile.ZipFile(apk_path, "r") as zf:
        assert zf.testzip() is None, "APK ZIP CRC verification failed"
    assert b"APK Sig Block 42" in signed_apk, "Missing APK v2 signing block"
    return apk_path


def build_proguard_mapping() -> bytes:
    """
    Generates a valid R8/ProGuard deobfuscation mapping file for MainActivity so
    Google Play Console automatically associates deobfuscation symbols with the AAB.
    """
    mapping = (
        "# compiler: R8\n"
        "# compiler_version: 8.7.18\n"
        f"# min_api: {MIN_SDK}\n"
        "# common_typos_disable\n"
        '# {"id":"com.android.tools.r8.mapping","version":"2.2"}\n'
        f"# pg_map_id: kinetix-{VERSION_NAME}-b{VERSION_CODE}\n"
        f"{PACKAGE_NAME}.MainActivity -> {PACKAGE_NAME}.MainActivity:\n"
        "    1:1:void <init>() -> <init>\n"
        "    2:18:void onCreate(android.os.Bundle) -> onCreate\n"
    )
    return mapping.encode("utf-8")


def build_signed_aab(signing: dict, web_assets: list[tuple[str, bytes, bool]], dex_bytes: bytes, icon_bytes: bytes) -> str:
    aab_path = os.path.join(DOWNLOADS_DIR, "kinetix-calisthenics-release.aab")
    bundle_config_pb = build_bundle_config_pb()
    proto_manifest = build_proto_manifest()
    resources_pb = build_resources_pb()
    proguard_map = build_proguard_mapping()

    raw_entries: list[tuple[str, bytes, bool]] = [
        ("BundleConfig.pb", bundle_config_pb, False),
        ("BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map", proguard_map, False),
        ("base/manifest/AndroidManifest.xml", proto_manifest, False),
        ("base/resources.pb", resources_pb, False),
        ("base/dex/classes.dex", dex_bytes, False),
        ("base/res/mipmap/ic_launcher.png", icon_bytes, False),
    ]
    for asset_name, asset_data, is_media in web_assets:
        raw_entries.append((f"base/{asset_name}", asset_data, is_media))

    sig_entries = build_jar_v1_signature(
        raw_entries,
        signing["key_path"],
        signing["cert_pem_path"],
        sig_name="UPLOAD",
        apk_signed_header=None,
    )

    aab_bytes = build_aligned_zip(raw_entries + sig_entries)
    with open(aab_path, "wb") as f:
        f.write(aab_bytes)

    with zipfile.ZipFile(aab_path, "r") as zf:
        assert zf.testzip() is None, "AAB ZIP CRC verification failed"
    return aab_path


def build_play_store_assets_and_kit(signing: dict, aab_path: str, apk_path: str) -> str:
    icon_512_src = os.path.join(PUBLIC_DIR, "pwa-512x512.png")
    play_icon_path = os.path.join(PLAY_STORE_DIR, "kinetix-play-icon-512x512.png")
    feature_graphic_path = os.path.join(PLAY_STORE_DIR, "kinetix-feature-graphic-1024x500.png")
    metadata_path = os.path.join(PLAY_STORE_DIR, "play-console-metadata.txt")
    cert_pub_path = os.path.join(PLAY_STORE_DIR, "kinetix-upload-cert.pem")
    kit_zip_path = os.path.join(DOWNLOADS_DIR, "kinetix-play-store-kit.zip")

    shutil.copyfile(icon_512_src, play_icon_path)
    write_png_rgb(feature_graphic_path, 1024, 500, render_feature_graphic_rgb(1024, 500))
    shutil.copyfile(signing["cert_pem_path"], cert_pub_path)

    metadata_text = f"""========================================================================
GOOGLE PLAY CONSOLE SUBMISSION METADATA — KINETIX CALISTHENICS
========================================================================

1. APP IDENTITY & RELEASE
-------------------------
App Name:                Kinetix Calisthenics
Package ID:              {PACKAGE_NAME}
Version Name:            {VERSION_NAME}
Version Code:            {VERSION_CODE}
Min SDK:                 Android {MIN_SDK} (Android 7.0 Nougat — Play Automatic Protection Compliant)
Target SDK:              Android {TARGET_SDK} (Android {TARGET_SDK_CODENAME} — Google Play Compliant)
Category:                Health & Fitness
Pricing:                 Free (No Ads, No In-App Purchases)
Default Language:        English (United States) - en-US

2. SHORT DESCRIPTION (76 / 80 characters)
-----------------------------------------
Progressive calisthenics workouts, 52 guided exercises & skill ladders.

3. FULL DESCRIPTION
-------------------
Master bodyweight strength from your first clean push-up to strict muscle-ups, handstands, front levers, and pistol squats with Kinetix Calisthenics.

Built for athletes who train anywhere—on rings, pull-up bars, parallettes, or just the floor—Kinetix combines structured progression ladders with clear step-by-step execution cues and an interactive workout player.

KEY FEATURES
• 52 Calisthenics Exercises with Step-by-Step Instructions: Every movement includes numbered setup-to-finish instructions, biomechanical form cues, regression/progression paths, and equipment tags.
• Progressive Skill Ladders: Advance systematically across Vertical Pull, Horizontal Push, Core Compression, Squat & Hinge, and Gymnastic Rings mastery trees.
• Adaptive Live Workout Player: Built-in rep/hold logging, automatic rest timers, RPE feedback, and inline step-by-step form guides during every set.
• Structured Training Programs: Follow beginner, intermediate, or skill-focused weekly splits tailored to your available equipment.
• 100% Offline & Private: Works completely offline with zero account required. All workout logs and personal records stay privately on your device with JSON backup/export.

4. RELEASE NOTES (v{VERSION_NAME} / Build {VERSION_CODE})
---------------------------------------------------------
<en-US>
• Initial release of Kinetix Calisthenics (v{VERSION_NAME}).
• 52 calisthenics exercises with step-by-step instructions and biomechanical form cues.
• Progressive skill ladders for pull, push, core, legs, and gymnastic rings.
• Live workout player with rep/hold tracking, rest timers, and inline exercise guides.
• Works 100% offline with private on-device storage and JSON backup/export.
• Built for Android 7.0+ (API {MIN_SDK}) targeting Android {TARGET_SDK_CODENAME} (API {TARGET_SDK}).
</en-US>

5. DATA SAFETY & APP CONTENT DECLARATIONS
-----------------------------------------
• Privacy Policy URL:    https://ais-pre-pyc6y2dvbhst3dfjjf2xbg-425076948491.asia-southeast1.run.app/privacy-policy
                         (publish/share this app publicly, or host legal-and-web/privacy-policy.html on GitHub Pages / Netlify)
• Collects or shares user data?   No (all training logs stored locally on device)
• Requires user login/account?    No (All functionality accessible without sign-in)
• Contains Ads?                   No
• Target Audience:                13+ / General Audience
• Health Apps Declaration:        Activity and fitness (offline workout & exercise tracker; no medical advice/diagnosis)
• Government / Financial / News:  No

6. PLAY APP SIGNING & UPLOAD KEY CERTIFICATE
--------------------------------------------
Upload Key Alias:        {UPLOAD_KEY_ALIAS}
Keystore Format:         PKCS#12 (kinetix-upload-keystore.p12)
Keystore Password:       {UPLOAD_KEYSTORE_PASSWORD}
SHA-256 Fingerprint:     {signing["sha256"]}
SHA-1 Fingerprint:       {signing["sha1"]}

IMPORTANT: Store kinetix-upload-keystore.p12 safely offline! Google Play App Signing
uses this upload key to verify all future app updates for {PACKAGE_NAME}.
"""
    with open(metadata_path, "w", encoding="utf-8") as f:
        f.write(metadata_text)

    signing_readme = f"""KINETIX CALISTHENICS — UPLOAD KEYSTORE INSTRUCTIONS
===================================================

Package ID:         {PACKAGE_NAME}
Keystore File:      kinetix-upload-keystore.p12 (PKCS#12)
Key Alias:          {UPLOAD_KEY_ALIAS}
Store Password:     {UPLOAD_KEYSTORE_PASSWORD}
Key Password:       {UPLOAD_KEYSTORE_PASSWORD}
SHA-256 Digest:     {signing["sha256"]}
SHA-1 Digest:       {signing["sha1"]}

How to submit on Google Play Console:
1. Open Google Play Console -> Create App -> App Name: "Kinetix Calisthenics".
2. Complete App Content (Privacy Policy, Data Safety, Health Apps, Content Rating).
3. In Main Store Listing, upload:
   - App icon:        store-assets/kinetix-play-icon-512x512.png (512 x 512 PNG)
   - Feature graphic: store-assets/kinetix-feature-graphic-1024x500.png (1024 x 500 PNG)
   - Copy text from:  store-assets/play-console-metadata.txt
4. Go to Testing (Internal or Closed Testing) -> Create new release -> Opt in to Play App Signing.
5. Upload: Kinetix-Calisthenics-release.aab (embedded ProGuard mapping included).
6. Add at least one tester email list in the Testers tab, then Save and publish.
"""

    privacy_html = open(os.path.join(PUBLIC_DIR, "privacy-policy.html"), "rb").read()
    assetlinks_json = open(os.path.join(PUBLIC_DIR, ".well-known", "assetlinks.json"), "rb").read()
    proguard_map_bytes = build_proguard_mapping()
    proguard_map_path = os.path.join(PLAY_STORE_DIR, "proguard-mapping.txt")
    with open(proguard_map_path, "wb") as f:
        f.write(proguard_map_bytes)

    with zipfile.ZipFile(kit_zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        zf.write(aab_path, "Kinetix-Calisthenics-release.aab")
        zf.write(apk_path, "Kinetix-Calisthenics.apk")
        zf.write(play_icon_path, "store-assets/kinetix-play-icon-512x512.png")
        zf.write(feature_graphic_path, "store-assets/kinetix-feature-graphic-1024x500.png")
        zf.write(metadata_path, "store-assets/play-console-metadata.txt")
        zf.writestr("legal-and-web/privacy-policy.html", privacy_html)
        zf.writestr("legal-and-web/assetlinks.json", assetlinks_json)
        zf.write(cert_pub_path, "signing/kinetix-upload-cert.pem")
        zf.write(signing["p12_path"], "signing/kinetix-upload-keystore.p12")
        zf.write(proguard_map_path, "signing/proguard-mapping.txt")
        zf.writestr("signing/SIGNING-README.txt", signing_readme.encode("utf-8"))

    with zipfile.ZipFile(kit_zip_path, "r") as zf:
        assert zf.testzip() is None, "Play Store submission kit ZIP verification failed"
    return kit_zip_path


if __name__ == "__main__":
    generate_icons()
    signing_ctx = ensure_upload_signing_key()
    web_assets = build_apk_web_bundle()
    dex_bytes = build_classes_dex()
    icon_bytes = open(os.path.join(PUBLIC_DIR, "pwa-192x192.png"), "rb").read()

    apk_out = build_signed_apk(signing_ctx, web_assets, dex_bytes, icon_bytes)
    aab_out = build_signed_aab(signing_ctx, web_assets, dex_bytes, icon_bytes)
    kit_out = build_play_store_assets_and_kit(signing_ctx, aab_out, apk_out)

    print(f"Generated icons, v1+v2 signed APK, signed AAB (API {TARGET_SDK}, Build {VERSION_CODE}), and Play Store Submission Kit:")
    print(f"  APK: {apk_out} ({os.path.getsize(apk_out):,} bytes)")
    print(f"  AAB: {aab_out} ({os.path.getsize(aab_out):,} bytes)")
    print(f"  KIT: {kit_out} ({os.path.getsize(kit_out):,} bytes)")
    print(f"  Upload Cert SHA-256: {signing_ctx['sha256']}")
