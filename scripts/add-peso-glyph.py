"""Copy the peso sign (U+20B1) from a latin-ext font file into its latin file.

Google Fonts puts ₱ in the "latin-ext" subset. The site shows ₱ in the first
paint of the home and menu pages, so the browser had to load a second,
larger font file for one character. This script copies the one glyph into
the "latin" file instead. The two files come from the same font version,
so the glyph, its variations and its advance width carry over unchanged.

Usage (needs fontTools and brotli: pip install fonttools brotli):

    python3 scripts/add-peso-glyph.py LATIN.woff2 LATIN_EXT.woff2 OUT.woff2

Then rename OUT.woff2 to its content hash (see src/styles/fonts.css).
"""

import copy
import sys

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables

PESO = 0x20B1


def region_key(region):
    return tuple(
        (a.StartCoord, a.PeakCoord, a.EndCoord) for a in region.VarRegionAxis
    )


def copy_advance_variation(dst, src, name):
    """Give the glyph in dst the same HVAR advance deltas it has in src."""
    s_hvar, d_hvar = src["HVAR"].table, dst["HVAR"].table
    for hvar in (s_hvar, d_hvar):
        if hvar.AdvWidthMap is None or hvar.LsbMap is not None or hvar.RsbMap is not None:
            sys.exit("this script copies only an HVAR with an advance map and no side-bearing maps")
    s_store, d_store = s_hvar.VarStore, d_hvar.VarStore
    var_idx = s_hvar.AdvWidthMap.mapping[name]
    s_data = s_store.VarData[var_idx >> 16]
    deltas = s_data.Item[var_idx & 0xFFFF]

    d_regions = d_store.VarRegionList.Region
    d_keys = [region_key(r) for r in d_regions]
    region_index = []
    for ri in s_data.VarRegionIndex:
        region = s_store.VarRegionList.Region[ri]
        key = region_key(region)
        if key not in d_keys:
            d_regions.append(copy.deepcopy(region))
            d_keys.append(key)
        region_index.append(d_keys.index(key))
    d_store.VarRegionList.RegionCount = len(d_regions)

    data = otTables.VarData()
    data.VarRegionIndex = region_index
    data.VarRegionCount = len(region_index)
    data.Item = [list(deltas)]
    data.ItemCount = 1
    data.calculateNumShorts()
    d_store.VarData.append(data)
    d_store.VarDataCount = len(d_store.VarData)
    d_hvar.AdvWidthMap.mapping[name] = (len(d_store.VarData) - 1) << 16


def widen_font_limits(font, name):
    """Raise the font-wide maxima and bounds if the new glyph exceeds them.

    The font is loaded with recalcBBoxes=False, so fontTools does not do this.
    """
    glyph, maxp, hhea, head = font["glyf"][name], font["maxp"], font["hhea"], font["head"]
    points, contours = glyph.getMaxpValues()[:2]
    maxp.maxPoints = max(maxp.maxPoints, points)
    maxp.maxContours = max(maxp.maxContours, contours)
    advance, lsb = font["hmtx"][name]
    hhea.advanceWidthMax = max(hhea.advanceWidthMax, advance)
    hhea.minLeftSideBearing = min(hhea.minLeftSideBearing, lsb)
    hhea.minRightSideBearing = min(hhea.minRightSideBearing, advance - glyph.xMax)
    hhea.xMaxExtent = max(hhea.xMaxExtent, glyph.xMax)
    head.xMin, head.yMin = min(head.xMin, glyph.xMin), min(head.yMin, glyph.yMin)
    head.xMax, head.yMax = max(head.xMax, glyph.xMax), max(head.yMax, glyph.yMax)


def main(latin_path, ext_path, out_path):
    # Keep the bounding boxes as stored. Some differ by one unit from the
    # computed ones, and a change would move those glyphs' phantom points.
    # Keep the timestamp too, so the same input always gives the same bytes
    # and the same hashed file name.
    dst = TTFont(latin_path, recalcBBoxes=False, recalcTimestamp=False)
    src = TTFont(ext_path)
    if PESO in dst.getBestCmap():
        sys.exit(f"{latin_path} already has U+20B1")
    name = src.getBestCmap()[PESO]
    if name in dst.getGlyphOrder():
        sys.exit(f"{latin_path} already has a glyph named {name}")
    glyph = src["glyf"][name]
    if glyph.isComposite():
        sys.exit("the peso glyph is a composite. Copy its components first.")

    # Read every table before the glyph order changes. fontTools reads
    # tables lazily, and a table read later would not match the new order.
    dst.ensureDecompiled()
    dst.setGlyphOrder(dst.getGlyphOrder() + [name])
    dst["glyf"].glyphOrder = dst.getGlyphOrder()
    dst["glyf"][name] = copy.deepcopy(glyph)
    dst["hmtx"][name] = src["hmtx"][name]
    if "gvar" in src:
        dst["gvar"].variations[name] = copy.deepcopy(src["gvar"].variations[name])
    if "HVAR" in src:
        copy_advance_variation(dst, src, name)
    for table in dst["cmap"].tables:
        if table.isUnicode():
            table.cmap[PESO] = name
    widen_font_limits(dst, name)

    dst.flavor = "woff2"
    dst.save(out_path)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
