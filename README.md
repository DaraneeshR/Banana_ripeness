# 🍌 Smart Banana Ripeness Detection — SCAIS Lab Project

**CNN-based image classification | 4 Classes | MobileNetV2 Transfer Learning**

---

## Project Structure

```
banana-ripeness/
├── colab/
│   └── banana_cnn_train.ipynb      ← Train & download model here
├── backend/
│   ├── app.py                      ← Flask REST API
│   ├── requirements.txt
│   └── model/
│       └── banana_ripeness_model.h5  ← Place downloaded model here
└── frontend/
    ├── package.json
    └── src/
        ├── App.js
        ├── App.css
        └── index.js
```

---

## Step 1: Train the Model in Google Colab

1. Open `colab/banana_cnn_train.ipynb` in [Google Colab](https://colab.research.google.com)
2. Upload your `kaggle.json` API key when prompted (Cell 2)
3. Run all cells — training runs for **12 epochs** (Phase 1) + 6 fine-tuning epochs
4. Download `banana_ripeness_model.h5` from the last cell
5. Place it in `backend/model/banana_ripeness_model.h5`

**Dataset used:** `saurabhshahane/banana-ripeness-classification` (Kaggle)

> ⚠️ After downloading, open `backend/app.py` and check that `CLASS_NAMES`  
> matches the order in `class_indices.json` (also downloaded from Colab).

---

## Step 2: Run the Backend (Flask)

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start server
python app.py
```

Backend runs at: `http://localhost:5000`

Test it:
```bash
curl http://localhost:5000/health
```

---

## Step 3: Run the Frontend (React)

```bash
cd frontend
npm install
npm start
```

Frontend runs at: `http://localhost:3000`

> The `"proxy": "http://localhost:5000"` in `package.json` routes API calls automatically.

---

## API Reference

### `GET /health`
Returns model status and class names.

### `POST /predict`
| Field | Type | Description |
|-------|------|-------------|
| `image` | File | JPG / PNG / WebP banana image |

**Response:**
```json
{
  "success": true,
  "prediction": "Ripe",
  "confidence": 94.7,
  "all_probabilities": {
    "Unripe": 1.2,
    "Ripe": 94.7,
    "Overripe": 3.1,
    "Rotten": 1.0
  },
  "info": {
    "emoji": "🍌",
    "description": "Perfect ripeness! ...",
    "advice": "Best consumed now ...",
    "edible": true
  }
}
```

---

## Model Architecture

| Layer | Details |
|-------|---------|
| Input | 224 × 224 × 3 |
| Base | MobileNetV2 (ImageNet, frozen Phase 1) |
| Pooling | GlobalAveragePooling2D |
| BN + Dense | 256 → ReLU → Dropout(0.4) |
| Dense | 128 → ReLU → Dropout(0.3) |
| Output | 4 classes → Softmax |

**Phase 1:** 12 epochs, base frozen, LR = 1e-3  
**Phase 2:** 6 fine-tuning epochs, top 30 layers unfrozen, LR = 1e-5

---

## Classes

| Label | Stage | Advice |
|-------|-------|--------|
| 🟢 Unripe | Starch not converted | Wait 2–4 days |
| 🍌 Ripe | Peak sweetness | Eat now |
| 🟠 Overripe | Very sweet & soft | Use for baking/smoothies |
| 💀 Rotten | Spoiled | Discard |

---

*CHRIST (Deemed to be University) · Centre for Artificial Intelligence · 2026*
