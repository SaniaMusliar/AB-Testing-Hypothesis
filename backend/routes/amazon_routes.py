from flask import Blueprint, jsonify
from analytics.amazon_analytics import get_amazon_analysis, run_amazon_ab_test

amazon_bp = Blueprint('amazon', __name__)

@amazon_bp.route('/analysis', methods=['GET'])
def analysis():
    return jsonify(get_amazon_analysis())

@amazon_bp.route('/ab-test', methods=['GET'])
def ab_test():
    return jsonify(run_amazon_ab_test())
