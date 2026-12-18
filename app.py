import os
import re
import socket
from flask import Flask, render_template, request, send_from_directory, jsonify, redirect, url_for

app = Flask(__name__)

UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def get_local_ip():
    """পিসির আসল লোকাল Wi-Fi IP অটোমেটিক বের করে"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip


def clean_filename(name):
    """বাংলা নাম ঠিক রেখে শুধু অপ্রয়োজনীয় চিহ্ন বাদ দেয়"""
    name = os.path.basename(name).strip()
    return re.sub(r'[<>:"/\\|?*]', '_', name)


def format_size(size_bytes):
    """ফাইল সাইজকে B, KB, MB, GB-তে রূপান্তর করে"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024:
            return f"{size_bytes:.1f} {unit}" if unit != 'B' else f"{size_bytes} B"
        size_bytes /= 1024
    return f"{size_bytes:.1f} TB"


def get_file_type(filename):
    """ফাইলের ধরন অনুযায়ী আলাদা কালার ব্যাজ ঠিক করে"""
    ext = os.path.splitext(filename)[1].lower()
    if ext == '.pdf':
        return 'pdf'
    if ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']:
        return 'img'
    if ext in ['.xls', '.xlsx', '.csv']:
        return 'xls'
    if ext in ['.doc', '.docx', '.txt', '.ppt', '.pptx']:
        return 'doc'
    if ext in ['.mp4', '.mkv', '.mov', '.avi', '.mp3', '.wav']:
        return 'media'
    if ext in ['.zip', '.rar', '.7z']:
        return 'zip'
    return 'file'


@app.route('/')
def home():
    files_data = []
    for name in os.listdir(UPLOAD_FOLDER):
        full_path = os.path.join(UPLOAD_FOLDER, name)
        if os.path.isfile(full_path):
            files_data.append({
                'name': name,
                'size': format_size(os.path.getsize(full_path)),
                'type': get_file_type(name),
                'ext': (os.path.splitext(name)[1][1:] or 'FILE').upper()[:4],
                'mtime': os.path.getmtime(full_path)
            })

    # নতুন আপলোড করা ফাইল সবার ওপরে দেখাবে
    files_data.sort(key=lambda x: x['mtime'], reverse=True)

    local_ip = get_local_ip()
    server_url = f"http://{local_ip}:5000"

    return render_template(
        'index.html',
        files=files_data,
        local_ip=f"{local_ip}:5000",
        server_url=server_url
    )


@app.route('/upload', methods=['POST'])
def upload_files():
    uploaded = request.files.getlist('files')
    saved_count = 0
    for file in uploaded:
        if file and file.filename:
            safe_name = clean_filename(file.filename)
            if safe_name and safe_name not in ['.', '..']:
                file.save(os.path.join(UPLOAD_FOLDER, safe_name))
                saved_count += 1
    return jsonify({'status': 'ok', 'count': saved_count})


@app.route('/download/<path:filename>')
def download_file(filename):
    safe_name = os.path.basename(filename)
    return send_from_directory(UPLOAD_FOLDER, safe_name, as_attachment=True)


@app.route('/delete/<path:filename>', methods=['POST'])
def delete_file(filename):
    safe_name = os.path.basename(filename)
    target = os.path.join(UPLOAD_FOLDER, safe_name)
    if os.path.isfile(target):
        os.remove(target)
    return redirect(url_for('home'))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)