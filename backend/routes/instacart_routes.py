from flask import Blueprint, jsonify
from analytics.instacart_analytics import get_instacart_analysis, run_instacart_ab_test

instacart_bp = Blueprint('instacart', __name__)

@instacart_bp.route('/analysis', methods=['GET'])
def analysis():
    return jsonify(get_instacart_analysis())

@instacart_bp.route('/ab-test', methods=['GET'])
def ab_test():
    return jsonify(run_instacart_ab_test())
