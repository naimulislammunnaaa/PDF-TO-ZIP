"""
PDF to ZIP
-----------
A simple website that puts several PDF files into one ZIP file.

How it works, in plain words:
- The student picks PDF files in the browser (nothing is sent yet).
- When they click "Make ZIP", the browser sends all the files to this
  server in one go.
- Python's own "zipfile" module packs them into one ZIP file, in memory.
- The ZIP is sent straight back as a download. Nothing is ever saved to
  disk, so there is nothing left over to delete afterwards.
- The PDFs themselves are never changed or converted - they go into the
  ZIP exactly as they were uploaded.
"""

import io
import os
import re
import zipfile

from flask import Flask, render_template, request, send_file, jsonify

app = Flask(__name__)

MAX_TOTAL_SIZE = 50 * 1024 * 1024  # 50 MB, in bytes
PDF_MAGIC_BYTES = b"%PDF-"  # every real PDF file starts with this


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/make-zip", methods=["POST"])
def make_zip():
    files = request.files.getlist("pdfs")

    if not files or all(not f.filename for f in files):
        return jsonify(error="Please add at least one PDF file first."), 400

    # Read every file into memory first, and check each one is a real PDF.
    pdf_items = []  # list of (filename, bytes)
    total_size = 0

    for file in files:
        if not file or not file.filename:
            continue

        if not file.filename.lower().endswith(".pdf"):
            return jsonify(error=f'"{file.filename}" is not a PDF file.'), 400

        file_bytes = file.read()

        if not file_bytes.startswith(PDF_MAGIC_BYTES):
            return jsonify(error=f'"{file.filename}" is not a real PDF file.'), 400

        total_size += len(file_bytes)
        if total_size > MAX_TOTAL_SIZE:
            return jsonify(error="These files are too big together. Please stay under 50 MB in total."), 400

        pdf_items.append((file.filename, file_bytes))

    if not pdf_items:
        return jsonify(error="Please add at least one PDF file first."), 400

    zip_name = request.form.get("zip_name", "").strip() or "documents"
    zip_name = safe_zip_name(zip_name)

    zip_bytes = build_zip(pdf_items)

    return send_file(
        io.BytesIO(zip_bytes),
        mimetype="application/zip",
        as_attachment=True,
        download_name=zip_name,
    )


def build_zip(pdf_items):
    """Pack every PDF into one ZIP file (in memory). If two files have the
    same name, the second one gets "(2)" added to its name, and so on,
    so both files are kept and neither one overwrites the other."""
    zip_buffer = io.BytesIO()
    used_names = {}

    with zipfile.ZipFile(zip_buffer, "w") as zip_file:
        for filename, file_bytes in pdf_items:
            final_name = make_unique_name(filename, used_names)
            zip_file.writestr(final_name, file_bytes)

    return zip_buffer.getvalue()


def make_unique_name(filename, used_names):
    """Return a name that has not been used yet in this ZIP, adding
    " (2)", " (3)", etc. to the file name (before ".pdf") if needed."""
    if filename not in used_names:
        used_names[filename] = 1
        return filename

    used_names[filename] += 1
    count = used_names[filename]

    base_name = filename[:-4]  # remove ".pdf" (we already checked it ends with .pdf)
    return f"{base_name} ({count}).pdf"


def safe_zip_name(name):
    """Turn whatever the student typed into a safe ZIP file name."""
    name = re.sub(r'[\\/:*?"<>|]', "_", name)  # remove characters not allowed in file names
    if not name.lower().endswith(".zip"):
        name += ".zip"
    return name


if __name__ == "__main__":
    # debug=False, and only reachable from this computer.
    app.run(debug=False, port=5001)
