const noteForm = document.querySelector('[data-note-form]');
const source = noteForm.querySelector('#note-body');
const editor = noteForm.querySelector('[data-note-editor]');
const toolbar = noteForm.querySelector('[data-note-toolbar]');
const imagePicker = noteForm.querySelector('[data-note-image-picker]');
const imageButton = noteForm.querySelector('[data-note-image-button]');
const imageStatus = noteForm.querySelector('#note-image-status');
const imageHelp = 'Paste an image or use Upload images. PNG, JPEG, GIF or WebP, up to 2 MB each and 6 MB per note.';
const imageLimitMessage = 'Images could not be added. Use PNG, JPEG, GIF or WebP up to 2 MB each and 6 MB per note.';
const maxImageBytes = 2 * 1024 * 1024;
const maxNoteImageBytes = 6 * 1024 * 1024;
const imageType = /^image\/(png|jpeg|gif|webp)$/;
const imageData = /^data:image\/(png|jpeg|gif|webp);base64,/;
let savedRange;
let readingImages = false;

editor.innerHTML = source.value;
source.required = false;
source.hidden = true;
toolbar.hidden = false;
editor.hidden = false;
imageStatus.textContent = imageHelp;
imageStatus.hidden = false;

function focusEditor(range) {
    editor.focus();
    const selection = window.getSelection();
    if (!range || !editor.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
}

function imageSize(src) {
    const header = src.match(imageData);
    if (!header) {
        return 0;
    }
    const padding = src.endsWith('==') ? 2 : Number(src.endsWith('='));
    return Math.floor((src.length - header[0].length) * 3 / 4) - padding;
}

function insertImages(images, range) {
    let total = Array.from(editor.querySelectorAll('img'))
        .reduce((size, image) => size + imageSize(image.src), 0);
    const content = document.createElement('div');
    for (const {src, alt} of images) {
        const size = imageSize(src);
        if (size <= 0 || size > maxImageBytes || total + size > maxNoteImageBytes) {
            imageStatus.textContent = imageLimitMessage;
            return;
        }
        const image = document.createElement('img');
        image.src = src;
        image.alt = alt;
        content.append(image, document.createElement('br'));
        total += size;
    }
    focusEditor(range);
    document.execCommand('insertHTML', false, content.innerHTML);
    if (window.getSelection().rangeCount) {
        savedRange = window.getSelection().getRangeAt(0).cloneRange();
    }
    imageStatus.textContent = images.length === 1 ? 'Image added.' : 'Images added.';
}

function readImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => resolve({src: reader.result, alt: file.name}));
        reader.addEventListener('error', reject);
        reader.readAsDataURL(file);
    });
}

async function insertFiles(files, range) {
    if (readingImages || !files.length) {
        return;
    }
    if (files.some(file => !imageType.test(file.type) || file.size > maxImageBytes)
            || files.reduce((size, file) => size + file.size, 0) > maxNoteImageBytes) {
        imageStatus.textContent = imageLimitMessage;
        return;
    }
    readingImages = true;
    imageButton.disabled = true;
    imageStatus.textContent = 'Adding images…';
    try {
        insertImages(await Promise.all(files.map(readImage)), range);
    } catch {
        imageStatus.textContent = 'Could not read the selected images.';
    } finally {
        readingImages = false;
        imageButton.disabled = false;
    }
}

document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (selection.rangeCount && editor.contains(selection.getRangeAt(0).commonAncestorContainer)) {
        savedRange = selection.getRangeAt(0).cloneRange();
    }
});

toolbar.addEventListener('mousedown', (event) => {
    if (event.target.closest('button')) {
        event.preventDefault();
    }
});

toolbar.addEventListener('click', (event) => {
    const button = event.target.closest('[data-command]');
    if (!button) {
        return;
    }

    const command = button.dataset.command;
    let value = button.dataset.value;
    if (command === 'createLink') {
        if (!savedRange || savedRange.collapsed) {
            window.alert('Select the text you want to link.');
            editor.focus();
            return;
        }
        const input = window.prompt('Enter an HTTP or HTTPS URL');
        if (!input) {
            return;
        }
        try {
            const url = new URL(input);
            if (!['http:', 'https:'].includes(url.protocol)) {
                throw new Error('Unsupported protocol');
            }
            value = url.href;
        } catch {
            window.alert('Enter a valid HTTP or HTTPS URL.');
            return;
        }
    }

    focusEditor(savedRange);
    document.execCommand(command, false, value);
});

imageButton.addEventListener('click', () => imagePicker.click());
imagePicker.addEventListener('change', () => {
    insertFiles(Array.from(imagePicker.files), savedRange);
    imagePicker.value = '';
});

editor.addEventListener('paste', (event) => {
    event.preventDefault();
    const clipboard = event.clipboardData;
    const selection = window.getSelection();
    const range = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : savedRange;
    const files = Array.from(clipboard.files).filter(file => file.type.startsWith('image/'));
    if (files.length) {
        insertFiles(files, range);
        return;
    }
    const fragment = document.createElement('template');
    fragment.innerHTML = clipboard.getData('text/html');
    const images = Array.from(fragment.content.querySelectorAll('img'))
        .map(image => ({src: image.getAttribute('src') || '', alt: image.getAttribute('alt') || ''}))
        .filter(image => imageData.test(image.src));
    if (images.length) {
        insertImages(images, range);
        return;
    }
    document.execCommand('insertText', false, clipboard.getData('text/plain'));
});

editor.addEventListener('drop', (event) => event.preventDefault());

noteForm.addEventListener('submit', (event) => {
    if (readingImages) {
        event.preventDefault();
        imageStatus.textContent = 'Wait for the images to finish loading.';
        return;
    }
    if (!editor.innerText.trim() && !editor.querySelector('img')) {
        event.preventDefault();
        editor.focus();
        window.alert('Write something in the note.');
        return;
    }
    source.value = editor.innerHTML;
});
