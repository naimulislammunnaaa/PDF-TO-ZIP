/*
  PDF to ZIP - browser side
  ---------------------------
  This script keeps the list of chosen PDF files in memory (nothing is
  sent to the server yet), lets the student remove files from the list,
  and then sends everything to the server at once when they click
  "Make ZIP". The server sends back a ZIP file, which we download.

  "pdfFiles" is our list of chosen files, in the order they were added.
  Each item is just the File object the browser gives us.
*/

const pdfFiles = [];

// --- Grab the HTML elements we need ---
const dropzone = document.getElementById("dropzone");
const addButton = document.getElementById("add-button");
const fileInput = document.getElementById("file-input");
const fileListBox = document.getElementById("file-list");
const errorBox = document.getElementById("error-box");
const zipNameInput = document.getElementById("zip-name");
const makeZipButton = document.getElementById("make-zip-button");
const resultBox = document.getElementById("result-box");

// --- Adding files: button click opens the file picker ---
addButton.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  addFiles(fileInput.files);
  fileInput.value = ""; // so picking the same file again still triggers "change"
});

// --- Adding files: drag and drop onto the dropzone ---
["dragover", "dragenter"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
});
["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
  });
});
dropzone.addEventListener("drop", (event) => {
  addFiles(event.dataTransfer.files);
});

/** Add every PDF file from a FileList to our list, skipping anything else. */
function addFiles(fileList) {
  clearErrors();

  for (const file of fileList) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      showError(`"${file.name}" is not a PDF file, so it was skipped.`);
      continue;
    }
    pdfFiles.push(file);
  }

  renderFileList();
  updateMakeZipButton();
}

/** Draw the list of chosen files, each with its size and a Remove button. */
function renderFileList() {
  fileListBox.innerHTML = "";

  if (pdfFiles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-text";
    empty.textContent = "No PDF files added yet.";
    fileListBox.appendChild(empty);
    return;
  }

  pdfFiles.forEach((file, index) => {
    const row = document.createElement("div");
    row.className = "file-row";

    const info = document.createElement("div");
    info.className = "file-info";
    info.textContent = file.name;

    const size = document.createElement("span");
    size.className = "file-size";
    size.textContent = formatFileSize(file.size);
    info.appendChild(size);

    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => removeFile(index));

    row.appendChild(info);
    row.appendChild(removeButton);
    fileListBox.appendChild(row);
  });
}

function removeFile(index) {
  pdfFiles.splice(index, 1);
  renderFileList();
  updateMakeZipButton();
}

/** Turn a byte count into something easy to read, like "1.3 MB". */
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function updateMakeZipButton() {
  makeZipButton.disabled = pdfFiles.length === 0;
}

function showError(message) {
  const box = document.createElement("div");
  box.className = "message error";
  box.textContent = message;
  errorBox.appendChild(box);
}

function clearErrors() {
  errorBox.innerHTML = "";
}

// --- The main "Make ZIP" button ---
makeZipButton.addEventListener("click", makeZip);

async function makeZip() {
  clearErrors();
  resultBox.innerHTML = "";

  if (pdfFiles.length === 0) {
    showError("Please add at least one PDF file first.");
    return;
  }

  makeZipButton.disabled = true;
  makeZipButton.textContent = "Working...";

  const formData = new FormData();
  for (const file of pdfFiles) {
    formData.append("pdfs", file);
  }
  formData.append("zip_name", zipNameInput.value.trim() || "documents");

  try {
    const response = await fetch("/make-zip", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      showError(data.error || "Something went wrong while making the ZIP.");
      return;
    }

    // The server sends the ZIP file's name in this header.
    const zipName = getDownloadName(response) || "documents.zip";

    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = zipName;
    link.className = "main-button download-link";
    link.style.display = "inline-block";
    link.style.marginTop = "10px";
    link.textContent = "Download your ZIP again";
    resultBox.appendChild(link);

    const success = document.createElement("div");
    success.className = "message success";
    success.textContent = `Done! Your ZIP has ${pdfFiles.length} PDF file(s). The download should start automatically.`;
    resultBox.appendChild(success);

    // Start the download right away, so the student does not have to click twice.
    link.click();
  } catch (error) {
    showError(`Something went wrong while making the ZIP: ${error.message}`);
  } finally {
    makeZipButton.disabled = pdfFiles.length === 0;
    makeZipButton.textContent = "Make ZIP";
  }
}

/** Read the file name the server chose from the Content-Disposition header. */
function getDownloadName(response) {
  const header = response.headers.get("Content-Disposition");
  if (!header) return null;
  const match = header.match(/filename="?([^"]+)"?/);
  return match ? match[1] : null;
}
