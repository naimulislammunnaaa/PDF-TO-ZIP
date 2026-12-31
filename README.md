# PDF to ZIP

A simple website that puts several PDF files into one ZIP file. It runs
only on your own computer - nothing is uploaded anywhere else.

## What it does

- Add one or more PDF files with a button or by drag and drop
- Shows a list with each file's name and size, with a Remove button
- Type a name for the ZIP file
- Click the big **Make ZIP** button to download one ZIP with all the
  PDFs inside - they are not changed or converted in any way
- If two files have the same name, both are kept (the second one is
  renamed to `name (2).pdf` inside the ZIP)
- Only accepts real PDF files, up to 50 MB in total
- Shows clear error messages if something is wrong
- Never saves anything to disk - everything happens in memory and is
  thrown away right after the download

## How to install it (one time only)

1. Make sure Python is installed on your computer.
2. Open a terminal in this folder.
3. Install the one required library by running:

   ```
   py -m pip install -r requirements.txt
   ```

## How to run it

Run:

```
py app.py
```

Then open this link in your browser:

```
http://127.0.0.1:5001
```

To stop the website, go back to the terminal window and press `Ctrl+C`.

## Project layout

- `app.py` - the Flask website and all the ZIP-making logic.
- `templates/index.html` - the page.
- `static/style.css` - the page's styling.
- `static/script.js` - the browser-side logic (file list, upload, download).
