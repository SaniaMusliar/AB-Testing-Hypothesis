from flask import Blueprint, jsonify
from storage.registry import list_datasets

overview_bp = Blueprint('overview', __name__)

@overview_bp.route('/stats', methods=['GET'])
def stats():
    uploaded = list_datasets()
    uploaded_done = [d for d in uploaded if d['status'] == 'done']
    return jsonify({
        'total_datasets': 3 + len(uploaded_done),
        'total_records': '4.7M+',
        'statistical_tests': 2,
        'features_engineered': 3 + len(uploaded_done),
        'hypotheses_tested': 3 + len(uploaded_done),
        'datasets': [
            {'name': 'Amazon Fine Food Reviews', 'records': '568,454', 'test': 'Welch T-Test'},
            {'name': 'Instacart Market Basket', 'records': '3.4M+', 'test': 'Welch T-Test'},
            {'name': 'RetailRocket E-Commerce', 'records': '2.7M+', 'test': 'Proportion Z-Test'},
        ] + [
            {'name': d['filename'], 'records': f"{d['row_count']:,}" if d['row_count'] else '—', 'test': 'Auto-selected'}
            for d in uploaded_done
        ]
    })