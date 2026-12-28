const noteForm = document.querySelector('[data-note-form]');
const source = noteForm.querySelector('#note-body');
const editor = noteForm.querySelector('[data-note-editor]');
const toolbar = noteForm.querySelector('[data-note-toolbar]');
const formatButtons = toolbar.querySelectorAll('[data-command]');
const imagePicker = noteForm.querySelector('[data-note-image-picker]');
const imageButton = noteForm.querySelector('[data-note-image-button]');
const imageStatus = noteForm.querySelector('#note-image-status');
const imageTools = toolbar.querySelector('[data-note-image-tools]');
const imageWidth = imageTools.querySelector('#note-image-width');
const imageWidthValue = imageTools.querySelector('[data-note-image-width-value]');
const imageAlignments = imageTools.querySelectorAll('[data-image-align]');
const flowchartButton = noteForm.querySelector('[data-note-flowchart-button]');
const flowchartDialog = document.querySelector('[data-note-flowchart-dialog]');
const flowchartForm = flowchartDialog.querySelector('form');
const flowchartSteps = flowchartDialog.querySelector('[data-flowchart-steps]');
const flowchartRemove = flowchartDialog.querySelector('[data-flowchart-remove]');
const imageHelp = 'Paste an image or use Upload images. PNG, JPEG, GIF or WebP, up to 2 MB each and 6 MB per note.';
const imageLimitMessage = 'Images could not be added. Use PNG, JPEG, GIF or WebP up to 2 MB each and 6 MB per note.';
const maxImageBytes = 2 * 1024 * 1024;
const maxNoteImageBytes = 6 * 1024 * 1024;
const imageType = /^image\/(png|jpeg|gif|webp)$/;
const imageData = /^data:image\/(png|jpeg|gif|webp);base64,/;
const imageAligned = new Set(['left', 'center', 'right']);
const maxImageWidth = Number(imageWidth.max);
let savedRange;
let readingImages = false;
let selectedImage;
let draggedImage;
let selectedFlowchart;
let flowchartInsertionRange;

editor.innerHTML = source.value;
editor.querySelectorAll('figure.note-flowchart').forEach(makeFlowchartEditable);
editor.querySelectorAll('img').forEach(image => { image.tabIndex = 0; });
source.disabled = true;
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

function makeFlowchartEditable(chart) {
    chart.contentEditable = 'false';
    chart.tabIndex = 0;
    chart.title = 'Edit flowchart';
}

function openFlowchart(chart) {
    selectedFlowchart = chart;
    flowchartInsertionRange = savedRange?.cloneRange();
    flowchartInsertionRange?.collapse(false);
    flowchartSteps.value = chart
        ? Array.from(chart.querySelectorAll(':scope > ol > li'), step => step.textContent).join('\n')
        : '';
    flowchartSteps.setCustomValidity('');
    flowchartRemove.hidden = !chart;
    flowchartDialog.showModal();
}

function exitNumberedItem(item, selection) {
    const list = item.parentElement;
    const paragraph = document.createElement('p');
    paragraph.append(document.createElement('br'));
    list.after(paragraph);

    if (item.nextElementSibling) {
        const remainingItems = document.createElement('ol');
        remainingItems.start = list.start + Array.from(list.children).indexOf(item);
        while (item.nextElementSibling) {
            remainingItems.append(item.nextElementSibling);
        }
        paragraph.after(remainingItems);
    }

    item.remove();
    if (!list.children.length) {
        list.remove();
    }
    selection.collapse(paragraph, 0);
    updateFormatButtons();
}

flowchartButton.addEventListener('click', () => openFlowchart(null));
editor.addEventListener('click', (event) => {
    selectImage(event.target.closest('img'));
    const chart = event.target.closest('figure.note-flowchart');
    if (chart) {
        openFlowchart(chart);
    }
});
editor.addEventListener('keydown', (event) => {
    if (event.target.matches('figure.note-flowchart') && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        openFlowchart(event.target);
    } else if (event.key === 'Backspace' && !event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const selection = window.getSelection();
        const anchor = selection.anchorNode;
        const element = anchor instanceof Element ? anchor : anchor?.parentElement;
        const item = element?.closest('li');
        if (selection.isCollapsed && item?.parentElement.matches('ol')
                && !item.textContent.replace(/\u200b/g, '').trim() && !item.querySelector('img, figure, ul, ol')) {
            event.preventDefault();
            exitNumberedItem(item, selection);
        }
    }
});
flowchartDialog.querySelector('[data-flowchart-cancel]').addEventListener('click', () => flowchartDialog.close());
flowchartRemove.addEventListener('click', () => {
    selectedFlowchart.remove();
    flowchartDialog.close();
    focusEditor(savedRange);
});
flowchartSteps.addEventListener('input', () => flowchartSteps.setCustomValidity(''));

flowchartForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const steps = flowchartSteps.value.split('\n').map(step => step.trim()).filter(Boolean);
    if (steps.length < 2 || steps.length > 12 || steps.some(step => step.length > 120)) {
        flowchartSteps.setCustomValidity('Enter 2 to 12 steps, with up to 120 characters per step.');
        flowchartSteps.reportValidity();
        return;
    }
    const list = document.createElement('ol');
    for (const step of steps) {
        const item = document.createElement('li');
        item.textContent = step;
        list.append(item);
    }
    flowchartDialog.close();
    if (selectedFlowchart) {
        selectedFlowchart.replaceChildren(list);
    } else {
        const chart = document.createElement('figure');
        chart.className = 'note-flowchart';
        chart.setAttribute('aria-label', 'Flowchart');
        makeFlowchartEditable(chart);
        chart.append(list);
        focusEditor(flowchartInsertionRange);
        document.execCommand('insertHTML', false, chart.outerHTML + '<p><br></p>');
    }
});

function imageSize(src) {
    const header = src.match(imageData);
    if (!header) {
        return 0;
    }
    const padding = src.endsWith('==') ? 2 : Number(src.endsWith('='));
    return Math.floor((src.length - header[0].length) * 3 / 4) - padding;
}

function updateImageTools() {
    const editorStyle = getComputedStyle(editor);
    const availableWidth = editor.clientWidth - parseFloat(editorStyle.paddingLeft) - parseFloat(editorStyle.paddingRight);
    const currentWidth = Number(selectedImage.getAttribute('width')) || selectedImage.width || 1;
    imageWidth.max = Math.min(maxImageWidth, Math.max(currentWidth, Math.floor(availableWidth)));
    imageWidth.value = currentWidth;
    imageWidthValue.value = imageWidth.value + ' px';
    for (const button of imageAlignments) {
        button.setAttribute('aria-pressed', String(button.dataset.imageAlign === selectedImage.dataset.align));
    }
}

function selectImage(image) {
    selectedImage?.removeAttribute('data-selected-image');
    selectedImage = image;
    imageTools.hidden = !image;
    if (image) {
        image.setAttribute('data-selected-image', '');
        updateImageTools();
    }
}

editor.addEventListener('focusin', (event) => {
    if (event.target.matches('img')) {
        selectImage(event.target);
    }
});
editor.addEventListener('input', () => {
    if (selectedImage && !editor.contains(selectedImage)) {
        selectImage(null);
    }
});
imageWidth.addEventListener('input', () => {
    selectedImage.width = Number(imageWidth.value);
    imageWidthValue.value = imageWidth.value + ' px';
});
imageTools.addEventListener('click', (event) => {
    const button = event.target.closest('[data-image-align]');
    if (button) {
        const align = button.dataset.imageAlign;
        if (selectedImage.dataset.align === align) {
            delete selectedImage.dataset.align;
        } else {
            selectedImage.dataset.align = align;
        }
        updateImageTools();
    }
});

editor.addEventListener('dragstart', (event) => {
    draggedImage = event.target.closest('img');
    if (draggedImage) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-portfolio-note-image', 'move');
    }
});
editor.addEventListener('dragover', (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = draggedImage ? 'move' : 'none';
});
editor.addEventListener('dragend', () => { draggedImage = null; });
editor.addEventListener('drop', (event) => {
    event.preventDefault();
    if (!draggedImage || event.target.closest('figure.note-flowchart')) {
        return;
    }
    const {clientX, clientY} = event;
    const position = document.caretPositionFromPoint?.(clientX, clientY);
    const range = position ? document.createRange() : document.caretRangeFromPoint?.(clientX, clientY);
    if (position) {
        range.setStart(position.offsetNode, position.offset);
    }
    if (range && editor.contains(range.startContainer)) {
        range.collapse(true);
        range.insertNode(draggedImage);
        range.setStartAfter(draggedImage);
        range.collapse(true);
        focusEditor(range);
        selectImage(draggedImage);
    }
    draggedImage = null;
});

function insertImages(images, range) {
    let total = Array.from(editor.querySelectorAll('img'))
        .reduce((size, image) => size + imageSize(image.src), 0);
    const content = document.createElement('div');
    for (const {src, alt, width, align} of images) {
        const size = imageSize(src);
        if (size <= 0 || size > maxImageBytes || total + size > maxNoteImageBytes) {
            imageStatus.textContent = imageLimitMessage;
            return;
        }
        const image = document.createElement('img');
        image.src = src;
        image.alt = alt;
        image.tabIndex = 0;
        if (/^[1-9][0-9]{0,3}$/.test(width) && Number(width) <= maxImageWidth) {
            image.width = Number(width);
        }
        if (imageAligned.has(align)) {
            image.dataset.align = align;
        }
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

function selectedLink() {
    const {anchorNode, focusNode} = window.getSelection();
    const element = anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement;
    const link = element?.closest('a');
    return link && editor.contains(link) && link.contains(focusNode) ? link : null;
}

function updateFormatButtons() {
    const selection = window.getSelection();
    if (!selection.rangeCount || !editor.contains(selection.getRangeAt(0).commonAncestorContainer)) {
        return;
    }
    savedRange = selection.getRangeAt(0).cloneRange();
    const block = document.queryCommandValue('formatBlock').toLowerCase();
    const link = selectedLink();
    for (const button of formatButtons) {
        const {command, value} = button.dataset;
        let pressed;
        if (command === 'formatBlock') {
            pressed = value === block;
        } else if (command === 'createLink') {
            pressed = Boolean(link);
        } else {
            pressed = document.queryCommandState(command);
        }
        button.setAttribute('aria-pressed', String(pressed));
    }
}

document.addEventListener('selectionchange', updateFormatButtons);
editor.addEventListener('input', updateFormatButtons);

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
    focusEditor(savedRange);
    if (command === 'formatBlock' && document.queryCommandValue(command).toLowerCase() === value) {
        value = 'p';
    }
    if (command === 'createLink') {
        const selection = window.getSelection();
        const link = selectedLink();
        if (link) {
            if (selection.isCollapsed) {
                selection.selectAllChildren(link);
            }
            document.execCommand('unlink');
            updateFormatButtons();
            return;
        }
        if (selection.isCollapsed) {
            window.alert('Select the text you want to link.');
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

    document.execCommand(command, false, value);
    updateFormatButtons();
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
        .map(image => ({
            src: image.getAttribute('src') || '',
            alt: image.alt,
            width: image.getAttribute('width'),
            align: image.dataset.align
        }))
        .filter(image => imageData.test(image.src));
    if (images.length) {
        insertImages(images, range);
        return;
    }
    document.execCommand('insertText', false, clipboard.getData('text/plain'));
});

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
});

noteForm.addEventListener('formdata', (event) => {
    event.formData.set(source.name, editor.innerHTML);
});
