from flask import Blueprint, jsonify
from analytics.retailrocket_analytics import get_retailrocket_analysis, run_retailrocket_ab_test

retailrocket_bp = Blueprint('retailrocket', __name__)

@retailrocket_bp.route('/analysis', methods=['GET'])
def analysis():
    return jsonify(get_retailrocket_analysis())

@retailrocket_bp.route('/ab-test', methods=['GET'])
def ab_test():
    return jsonify(run_retailrocket_ab_test())
