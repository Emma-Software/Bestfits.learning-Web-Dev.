const photoInput = document.getElementById('photoUpload');
const clothInput = document.getElementById('clothUpload');
const photoPreview = document.getElementById('photoPreview');
const clothPreview = document.getElementById('clothPreview');
const generateBtn = document.getElementById('generateBtn');
const resultEl = document.getElementById('result');

function previewFile(input, imgEl) {
    const file = input.files[0];
    if (file) {
        imgEl.src = URL.createObjectURL(file);
    }
}

// Preview selected images
photoInput.addEventListener('change', () => previewFile(photoInput, photoPreview));
clothInput.addEventListener('change', () => previewFile(clothInput, clothPreview));

// If a garment was sent over from the Gallery, load it straight into the cloth slot
async function loadFromGallery() {
    const raw = sessionStorage.getItem('bestfits:selectedCloth');
    if (!raw) return;

    const banner = document.getElementById('fromGalleryBanner');
    let item;
    try {
        item = JSON.parse(raw);
    } catch {
        sessionStorage.removeItem('bestfits:selectedCloth');
        return;
    }

    try {
        const res = await fetch(item.icon);
        const blob = await res.blob();
        const ext = item.icon.split('.').pop();
        const file = new File([blob], `${item.id}.${ext}`, { type: blob.type || 'image/jpeg' });

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        clothInput.files = dataTransfer.files;
        previewFile(clothInput, clothPreview);
        clothInput.dataset.garmentName = item.name;

        // Map the gallery's category to the dropdown's values — most of
        // the catalog is full-length wear, so default toward that unless
        // it's clearly a layering piece (jackets, blazers, etc.)
        const categorySelect = document.getElementById('clothCategory');
        if (categorySelect) {
            categorySelect.value = (item.category === 'Outerwear') ? 'Upper-body' : 'Dress';
        }

        if (banner) {
            banner.innerHTML = `
                <div class="from-gallery-banner">
                    <span>Added from the gallery: <strong>${item.name}</strong></span>
                    <button type="button" id="clearGalleryPick">Remove</button>
                </div>
            `;
            document.getElementById('clearGalleryPick').addEventListener('click', () => {
                clothInput.value = '';
                clothPreview.src = '';
                banner.innerHTML = '';
                sessionStorage.removeItem('bestfits:selectedCloth');
            });
        }
    } catch (err) {
        console.error('Could not load garment from gallery:', err);
    } finally {
        sessionStorage.removeItem('bestfits:selectedCloth');
    }
}

loadFromGallery();

// Drag-and-drop support on the upload boxes
[[photoInput, photoPreview], [clothInput, clothPreview]].forEach(([input, imgEl]) => {
    const dropZone = input.closest('.form-group')?.querySelector('.file-drop');
    if (!dropZone) return;

    ['dragover', 'dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, (e) => e.preventDefault());
    });

    dropZone.addEventListener('drop', (e) => {
        const file = e.dataTransfer.files[0];
        if (file) {
            input.files = e.dataTransfer.files;
            previewFile(input, imgEl);
        }
    });
});

// Sketch tool: converts whichever garment image is in the cloth slot
// (manual upload, gallery pick, etc.) into a technical line sketch.
const sketchToggle = document.getElementById('sketchToggle');
const sketchPanel = document.getElementById('sketchPanel');
const sketchStatus = document.getElementById('sketchStatus');
const sketchResult = document.getElementById('sketchResult');
const sketchImage = document.getElementById('sketchImage');
const sketchDownload = document.getElementById('sketchDownload');

function refreshSketchAvailability() {
    if (!sketchToggle) return;
    sketchToggle.disabled = !clothInput.files[0];
}

// Re-check whenever a cloth image is set, from any source
clothInput.addEventListener('change', refreshSketchAvailability);
const clothObserver = new MutationObserver(refreshSketchAvailability);
clothObserver.observe(clothPreview, { attributes: true, attributeFilter: ['src'] });

if (sketchToggle) {
    sketchToggle.addEventListener('click', async () => {
        if (!clothInput.files[0]) return;

        sketchPanel.removeAttribute('hidden');
        sketchResult.setAttribute('hidden', '');
        sketchToggle.disabled = true;
        sketchStatus.textContent = 'Sketching your garment…';

        const formData = new FormData();
        formData.append('cloth', clothInput.files[0]);

        try {
            const res = await fetch('http://127.0.0.1:5000/sketch', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();

            if (!res.ok) {
                sketchStatus.textContent = data.error || 'Could not generate sketch. Try again.';
                return;
            }

            const imgRes = await fetch(`http://127.0.0.1:5000${data.sketch_url}`);
            const blob = await imgRes.blob();
            const objectUrl = URL.createObjectURL(blob);

            sketchImage.src = objectUrl;
            sketchDownload.href = objectUrl;
            sketchResult.removeAttribute('hidden');
            sketchStatus.textContent = 'Sketch ready — download it for your tailor.';
        } catch (err) {
            sketchStatus.textContent = 'Error: ' + err.message;
        } finally {
            sketchToggle.disabled = false;
        }
    });
}

// Handle Generate Fit button
generateBtn.addEventListener('click', async (event) => {
    event.preventDefault();

    if (!photoInput.files[0] || !clothInput.files[0]) {
        resultEl.innerText = "Please upload both a photo and a cloth image.";
        return;
    }

    const formData = new FormData();
    formData.append('photo', photoInput.files[0]);
    formData.append('cloth', clothInput.files[0]);
    formData.append('garment_description', clothInput.dataset.garmentName || 'a piece of clothing');
    formData.append('garment_category', document.getElementById('clothCategory')?.value || 'Dress');

    generateBtn.disabled = true;
    generateBtn.innerText = "Generating…";
    resultEl.innerText = "";

    try {
        const response = await fetch('http://127.0.0.1:5000/generate', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            resultEl.innerText = "Upload failed. Please try again.";
            return;
        }

        const data = await response.json();

        resultEl.innerHTML = `
            <p>${data.message}</p>
            <img src="http://127.0.0.1:5000${data.result_url}" alt="Your generated fit" width="260"/>
        `;
    } catch (err) {
        resultEl.innerText = "Error: " + err.message;
    } finally {
        generateBtn.disabled = false;
        generateBtn.innerText = "Generate fit";
    }
});