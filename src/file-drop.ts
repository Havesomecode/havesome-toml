function isFileDrag(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

// A missed drop must not replace the page. Leave text and lesson drags alone.
function preventFileNavigation(event: DragEvent): void {
  if (isFileDrag(event)) event.preventDefault();
}
document.addEventListener("dragover", preventFileNavigation);
document.addEventListener("drop", preventFileNavigation);

export function bindFileInput(
  picker: HTMLInputElement,
  editor: HTMLTextAreaElement,
  open: (file: File) => Promise<void>,
): void {
  picker.addEventListener("change", () => {
    const file = picker.files?.[0];
    if (file) void open(file);
  });
  const clear = () => editor.classList.remove("file-drag-over");
  editor.addEventListener("dragover", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    editor.classList.add("file-drag-over");
  });
  editor.addEventListener("dragleave", clear);
  editor.addEventListener("drop", (event) => {
    clear();
    const file = event.dataTransfer?.files[0];
    if (!file) return;
    event.preventDefault();
    void open(file);
  });
}
