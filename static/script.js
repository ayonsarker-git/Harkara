document.addEventListener('DOMContentLoaded', () => {
    const filesView = document.getElementById('filesView');
    const qrView = document.getElementById('qrView');
    const qrToggleBtn = document.getElementById('qrToggleBtn');
    const viewFilesBtn = document.getElementById('viewFilesBtn');
    const copyIpBtn = document.getElementById('copyIpBtn');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileInput = document.getElementById('fileInput');
    const dropZone = document.getElementById('dropZone');
    const progressWrap = document.getElementById('progressWrap');
    const progressFill = document.getElementById('progressFill');
    const progressPercent = document.getElementById('progressPercent');
    const progressLabel = document.getElementById('progressLabel');
    const toast = document.getElementById('toast');

    let qrGenerated = false;

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2200);
    }

    function openQrView() {
        filesView.classList.remove('active');
        qrView.classList.add('active');
        qrToggleBtn.classList.add('active');

        if (!qrGenerated) {
            const qrContainer = document.getElementById('qrcode');
            const url = qrContainer.dataset.url;
            if (typeof QRCode !== 'undefined') {
                new QRCode(qrContainer, {
                    text: url,
                    width: 210,
                    height: 210,
                    colorDark: '#0b0708',
                    colorLight: '#ffffff',
                    correctLevel: QRCode.CorrectLevel.M
                });
            } else {
                qrContainer.innerHTML = `<p style="color:#111;font-weight:700;padding:12px;">${url}</p>`;
            }
            qrGenerated = true;
        }
    }

    function openFilesView() {
        qrView.classList.remove('active');
        filesView.classList.add('active');
        qrToggleBtn.classList.remove('active');
    }

    // Files <-> QR Code স্ক্রিন সুইচ
    qrToggleBtn.addEventListener('click', () => {
        if (qrView.classList.contains('active')) {
            openFilesView();
        } else {
            openQrView();
        }
    });

    viewFilesBtn.addEventListener('click', openFilesView);

    // IP অ্যাড্রেসে ক্লিক করলে লিংক কপি হবে
    copyIpBtn.addEventListener('click', () => {
        const url = copyIpBtn.dataset.url;
        const temp = document.createElement('textarea');
        temp.value = url;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        showToast('লিংক কপি হয়েছে!');
    });

    // ফাইল আপলোড ও লাইভ প্রগ্রেস বার
    function uploadFiles(files) {
        if (!files || files.length === 0) return;

        const formData = new FormData();
        for (const f of files) {
            formData.append('files', f);
        }

        progressWrap.classList.remove('hidden');
        progressFill.style.width = '0%';
        progressPercent.textContent = '0%';
        progressLabel.textContent = `${files.length}টি ফাইল আপলোড হচ্ছে...`;

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/upload', true);

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                progressFill.style.width = percent + '%';
                progressPercent.textContent = percent + '%';
            }
        };

        xhr.onload = () => {
            if (xhr.status === 200) {
                progressLabel.textContent = 'সম্পন্ন!';
                setTimeout(() => window.location.reload(), 350);
            } else {
                showToast('আপলোডে সমস্যা হয়েছে!');
                progressWrap.classList.add('hidden');
            }
        };

        xhr.onerror = () => {
            showToast('কানেকশন বিচ্ছিন্ন হয়েছে!');
            progressWrap.classList.add('hidden');
        };

        xhr.send(formData);
    }

    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
        uploadFiles(fileInput.files);
        fileInput.value = '';
    });

    // পিসিতে ফাইল টেনে এনে ছাড়লে (Drag & Drop) অটো আপলোড
    ['dragenter', 'dragover'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
    });

    ['dragleave', 'drop'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
        });
    });

    dropZone.addEventListener('drop', (e) => {
        uploadFiles(e.dataTransfer.files);
    });
});