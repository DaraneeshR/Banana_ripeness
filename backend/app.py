from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
import io
import os
import json
import logging

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ─── Config ───────────────────────────────────────────────
MODEL_PATH      = os.path.join(os.path.dirname(__file__), 'model', 'banana_ripeness_model.h5')
CLASS_INDEX_PATH = os.path.join(os.path.dirname(__file__), 'model', 'class_indices.json')
IMG_SIZE         = 224

# Load class names dynamically from class_indices.json
if os.path.exists(CLASS_INDEX_PATH):
    with open(CLASS_INDEX_PATH, 'r') as f:
        _class_indices = json.load(f)                       # e.g. {"Overripe": 0, "Ripe": 1, ...}
    CLASS_NAMES = [k for k, v in sorted(_class_indices.items(), key=lambda x: x[1])]
    logger.info(f'✅ Loaded class names from class_indices.json: {CLASS_NAMES}')
else:
    CLASS_NAMES = ['Overripe', 'Ripe', 'Rotten', 'Unripe']  # fallback
    logger.warning(f'class_indices.json not found at {CLASS_INDEX_PATH}, using default class names')

CLASS_INFO = {
    'Unripe': {
        'emoji': '🟢',
        'color': '#4CAF50',
        'description': 'Banana is not yet ready to eat. The starch has not converted to sugar.',
        'advice': 'Leave at room temperature for 2–4 days to ripen naturally.',
        'edible': True
    },
    'Ripe': {
        'emoji': '🍌',
        'color': '#FFC107',
        'description': 'Perfect ripeness! Sugar content is optimal for eating.',
        'advice': 'Best consumed now or within 1–2 days. Ideal for eating fresh.',
        'edible': True
    },
    'Overripe': {
        'emoji': '🟡',
        'color': '#FF9800',
        'description': 'Very sweet and soft. Past peak freshness but still safe.',
        'advice': 'Great for smoothies, banana bread, or baking. Use today.',
        'edible': True
    },
    'Rotten': {
        'emoji': '🚫',
        'color': '#F44336',
        'description': 'Banana has spoiled. Mold or fermentation may be present.',
        'advice': 'Discard immediately. Not safe for consumption.',
        'edible': False
    }
}

# ─── Load Model ───────────────────────────────────────────
model = None

def load_model():
    global model
    if not os.path.exists(MODEL_PATH):
        logger.warning(f'Model not found at {MODEL_PATH}. Place banana_ripeness_model.h5 inside backend/model/')
        return False
    try:
        # Patch: strip 'quantization_config' that newer-Keras serialises but
        # this version of Keras does not accept during from_config().
        import keras
        _original_from_config = keras.layers.Layer.from_config.__func__

        @classmethod
        def _patched_from_config(cls, config):
            config.pop('quantization_config', None)
            return _original_from_config(cls, config)

        keras.layers.Layer.from_config = _patched_from_config

        model = tf.keras.models.load_model(MODEL_PATH, compile=False)

        # Restore original method
        keras.layers.Layer.from_config = _original_from_config

        logger.info('✅ Model loaded successfully')
        return True
    except Exception as e:
        logger.error(f'Failed to load model: {e}')
        return False

# ─── Preprocess ───────────────────────────────────────────
def preprocess_image(image_bytes):
    img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    img = img.resize((IMG_SIZE, IMG_SIZE))
    arr = np.array(img, dtype=np.float32) / 255.0
    arr = np.expand_dims(arr, axis=0)           # (1, 224, 224, 3)
    return arr

# ─── Routes ───────────────────────────────────────────────
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'model_loaded': model is not None,
        'classes': CLASS_NAMES
    })

@app.route('/predict', methods=['POST'])
def predict():
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided. Key must be "image".'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400

    allowed = {'jpg', 'jpeg', 'png', 'webp'}
    ext = file.filename.rsplit('.', 1)[-1].lower()
    if ext not in allowed:
        return jsonify({'error': f'File type .{ext} not supported. Use jpg/png.'}), 400

    if model is None:
        return jsonify({'error': 'Model not loaded. Place banana_ripeness_model.h5 in backend/model/'}), 503

    try:
        img_bytes = file.read()
        arr = preprocess_image(img_bytes)

        preds = model.predict(arr, verbose=0)[0]           # shape: (4,)
        pred_idx = int(np.argmax(preds))
        confidence = float(np.max(preds))

        predicted_class = CLASS_NAMES[pred_idx]
        info = CLASS_INFO.get(predicted_class, {})

        # All class probabilities
        all_probs = {CLASS_NAMES[i]: round(float(preds[i]) * 100, 2) for i in range(len(CLASS_NAMES))}

        return jsonify({
            'success': True,
            'prediction': predicted_class,
            'confidence': round(confidence * 100, 2),
            'all_probabilities': all_probs,
            'info': info
        })

    except Exception as e:
        logger.error(f'Prediction error: {e}')
        return jsonify({'error': str(e)}), 500

# ─── Main ─────────────────────────────────────────────────
if __name__ == '__main__':
    load_model()
    app.run(host='0.0.0.0', port=5000, debug=True)
