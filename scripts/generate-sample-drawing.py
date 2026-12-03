"""Generate the two-page synthetic PDF used in the local inspection workflow."""

from pathlib import Path


def page_contents(page):
    drawing = [
        "0.15 0.22 0.30 RG 0.7 w",
        "24 24 552 372 re S",
        "132 115 336 180 re S",
        "132 310 m 132 341 l 468 310 m 468 341 l 132 330 m 468 330 l S",
        "132 330 m 143 334 l 143 326 l h f 468 330 m 457 334 l 457 326 l h f",
        "132 268 m 90 307 l 62 307 l S",
        "132 115 m 77 87 l 60 87 l S",
        "0.1 0.18 0.28 rg",
        "BT /F1 9 Tf 267 336 Td (80.00 +/-0.10) Tj ET",
        "BT /F1 9 Tf 47 313 Td (4X DIA 10.00 +/-0.05) Tj ET",
        "BT /F1 9 Tf 42 72 Td (25.00 +/-0.10) Tj ET",
        "BT /F1 15 Tf 336 66 Td (SYNTHETIC INSPECTION PLATE) Tj ET",
        f"BT /F1 10 Tf 336 49 Td (DEMO-001   REV A   PAGE {page} / 2) Tj ET",
        "BT /F1 9 Tf 336 35 Td (DIMENSIONS IN MM) Tj ET",
    ]
    for x, y in [(168, 151), (432, 151), (168, 259), (432, 259)]:
        drawing.append(
            f"{x + 11} {y} m {x + 11} {y + 6} {x + 6} {y + 11} {x} {y + 11} c "
            f"{x - 6} {y + 11} {x - 11} {y + 6} {x - 11} {y} c "
            f"{x - 11} {y - 6} {x - 6} {y - 11} {x} {y - 11} c "
            f"{x + 6} {y - 11} {x + 11} {y - 6} {x + 11} {y} c S"
        )
    content = "\n".join(drawing).encode("ascii")
    return f"<< /Length {len(content)} >>\nstream\n".encode("ascii") + content + b"\nendstream"


def generate():
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 420] /Resources 5 0 R /Contents 7 0 R >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 620 440] /CropBox [12 12 600 420] /Rotate 90 /Resources 5 0 R /Contents 8 0 R >>",
        b"<< /Font << /F1 6 0 R >> >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        page_contents(1),
        page_contents(2),
    ]
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, 1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode("ascii") + obj + b"\nendobj\n")
    table_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode("ascii"))
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{table_offset}\n%%EOF\n".encode("ascii"))
    return pdf


if __name__ == "__main__":
    destination = Path(__file__).resolve().parents[1] / "fixtures" / "synthetic" / "inspection-plate.pdf"
    destination.write_bytes(generate())
