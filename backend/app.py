from flask import Flask, send_from_directory
from flask_cors import CORS
from routes.amazon_routes import amazon_bp
from routes.instacart_routes import instacart_bp
from routes.retailrocket_routes import retailrocket_bp
from routes.overview_routes import overview_bp
from routes.dataset_routes import dataset_bp
import os

app = Flask(__name__, static_folder='static', static_url_path='/static')
app.config['MAX_CONTENT_LENGTH'] = 2 * 1024 * 1024 * 1024  # 2GB
CORS(app)

app.register_blueprint(amazon_bp, url_prefix='/api/amazon')
app.register_blueprint(instacart_bp, url_prefix='/api/instacart')
app.register_blueprint(retailrocket_bp, url_prefix='/api/retailrocket')
app.register_blueprint(overview_bp, url_prefix='/api/overview')
app.register_blueprint(dataset_bp, url_prefix='/api/datasets')

# Serve React app for all non-API routes
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react_app(path):
    if path.startswith('api/'):
        return {'error': 'API endpoint not found'}, 404
    if path != "" and os.path.exists(app.static_folder + '/' + path):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, 'index.html')

if __name__ == '__main__':
    app.run(debug=True, port=5000, threaded=True)