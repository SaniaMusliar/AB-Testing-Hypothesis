from flask import Blueprint, request, jsonify
import os, threading, json
import shutil
from storage.registry import (init_db,create_dataset,update_dataset,get_dataset,list_datasets, delete_dataset,dataset_exists)
from analytics.dynamic_analytics import analyze_dataset, UPLOAD_DIR
from analytics.dynamic_analytics import analyze_custom

dataset_bp = Blueprint('datasets', __name__)
init_db()

ALLOWED_EXT = {'.csv', '.zip'}

@dataset_bp.route('/upload', methods=['POST'])
def upload():
    file = request.files.get('file')
    if not file or not file.filename:
        return jsonify({'error': 'No file provided'}), 400
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXT:
        return jsonify({'error': 'Only .csv and .zip files are allowed'}), 400

    ds_id = create_dataset(file.filename)
    ds_dir = os.path.join(UPLOAD_DIR, ds_id)
    os.makedirs(ds_dir, exist_ok=True)
    raw_path = os.path.join(ds_dir, file.filename)
    file.save(raw_path)  # Flask streams large files to a temp file internally

    update_dataset(ds_id, status='processing')
    thread = threading.Thread(target=_run_analysis, args=(ds_id, raw_path))
    thread.start()

    return jsonify({'dataset_id': ds_id, 'status': 'processing'})

def _run_analysis(ds_id, raw_path):
    try:
        result = analyze_dataset(raw_path, ds_id)
        update_dataset(ds_id, status='done', row_count=result['row_count'],
                        columns_json=json.dumps(result['columns']),
                        result_json=json.dumps(result))
    except Exception as e:
        update_dataset(ds_id, status='error', error=str(e))

@dataset_bp.route('/<ds_id>/status', methods=['GET'])
def status(ds_id):
    ds = get_dataset(ds_id)
    if not ds:
        return jsonify({'error': 'Dataset not found'}), 404
    return jsonify({'status': ds['status'], 'error': ds.get('error')})

@dataset_bp.route('/<ds_id>/ab-test', methods=['GET'])
def ab_test(ds_id):
    ds = get_dataset(ds_id)
    if not ds:
        return jsonify({'error': 'Dataset not found'}), 404
    if ds['status'] != 'done':
        return jsonify({'status': ds['status'], 'error': ds.get('error')}), 202
    return jsonify(json.loads(ds['result_json']))

@dataset_bp.route('', methods=['GET'])
def list_all():
    return jsonify(list_datasets())

@dataset_bp.route('/<ds_id>', methods=['DELETE'])
def delete_uploaded_dataset(ds_id):

    if not dataset_exists(ds_id):
        return jsonify({
            "error":"Dataset not found"
        }),404

    dataset_folder = os.path.join(
        UPLOAD_DIR,
        ds_id
    )

    if os.path.exists(dataset_folder):
        shutil.rmtree(
            dataset_folder,
            ignore_errors=True
        )

    delete_dataset(ds_id)

    return jsonify({

        "success":True,

        "message":"Dataset deleted successfully"

    })

@dataset_bp.route('/<ds_id>/custom-ab-test', methods=['POST'])
def custom_ab_test(ds_id):
    ds = get_dataset(ds_id)
    if not ds:
        return jsonify({'error': 'Dataset not found'}), 404
    if ds['status'] != 'done':
        return jsonify({'status': ds['status'], 'error': ds.get('error')}), 202

    config = request.get_json(force=True) or {}
    raw_path = os.path.join(UPLOAD_DIR, ds_id, ds['filename'])
    result = analyze_custom(raw_path, ds_id, config)
    return jsonify(result)