from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import os
import traceback

app = Flask(__name__, static_url_path='/static', static_folder='static')
CORS(app)

UPLOAD_FOLDER = os.path.join(app.static_folder, 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

# Toggle this off if you want to skip the AI call entirely and always use
# the simple overlay (useful while testing without internet access).
USE_AI_TRYON = True


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# =========================================================
# Fallback: naive overlay (no AI, always works, always fast)
# =========================================================
def generate_fit_basic(photo_path, cloth_path, output_path):
    photo = Image.open(photo_path).convert("RGBA")
    cloth = Image.open(cloth_path).convert("RGBA")

    target_w = photo.width // 3
    ratio = target_w / cloth.width
    cloth = cloth.resize((target_w, int(cloth.height * ratio)))

    x = (photo.width - cloth.width) // 2
    y = photo.height // 4
    photo.paste(cloth, (x, y), cloth)

    photo.save(output_path, "PNG")


# =========================================================
# Real AI try-on via the public OOTDiffusion Hugging Face Space
# https://huggingface.co/spaces/levihsu/OOTDiffusion
#
# OOTDiffusion has two modes: "half-body" (tops, shirts, jackets)
# and "full-body" (dresses, gowns, agbada, robes, full outfits).
# We pick the mode automatically based on keywords in the garment
# description, since full-length traditional wear needs the
# full-body model to fit correctly.
#
# NOTE: If this Space requires an HF access token (some ZeroGPU
# Spaces do), set HF_TOKEN below with a free token from
# https://huggingface.co/settings/tokens
# =========================================================
HF_TOKEN = None  # e.g. "hf_xxxxxxxxxxxxxxxxxxxxxxxx" — leave None to try anonymously

FULL_BODY_KEYWORDS = [
    "dress", "gown", "agbada", "boubou", "robe", "kaftan",
    "abaya", "jumpsuit", "wrapper", "maxi", "kimono"
]

LOWER_BODY_KEYWORDS = [
    "jeans", "denim", "trousers", "pants", "skirt", "shorts", "leggings"
]


# Maps the dropdown/gallery category straight to what OOTDiffusion expects.
# "Dress" covers full-length/full-body items — the majority of this catalog.
CATEGORY_TO_MODE = {
    "Dress": ("full", "Dress"),
    "Upper-body": ("half", "Upper-body"),
    "Lower-body": ("full", "Lower-body"),
}


def classify_garment_category(description, explicit_category=None):
    """Prefer an explicit category passed from the front end (accurate,
    no guessing). Only fall back to keyword-matching the description
    if no category was provided."""
    if explicit_category in CATEGORY_TO_MODE:
        return CATEGORY_TO_MODE[explicit_category]

    desc = description.lower()
    if any(word in desc for word in FULL_BODY_KEYWORDS):
        return "full", "Dress"
    if any(word in desc for word in LOWER_BODY_KEYWORDS):
        return "full", "Lower-body"
    # Most of this catalog is full-body wear, so default here too
    return "full", "Dress"


def generate_fit_ai(photo_path, cloth_path, output_path, garment_description="a piece of clothing", garment_category=None):
    from gradio_client import Client, handle_file

    client = Client("levihsu/OOTDiffusion", hf_token=HF_TOKEN) if HF_TOKEN else Client("levihsu/OOTDiffusion")

    mode, category = classify_garment_category(garment_description, garment_category)
    api_name = "/process_dc" if mode == "full" else "/process_hd"

    predict_kwargs = dict(
        vton_img=handle_file(photo_path),
        garm_img=handle_file(cloth_path),
        n_samples=1,
        n_steps=30,       # higher = slower but more accurate draping
        image_scale=2.5,  # how closely it sticks to the garment reference
        seed=42,
    )

    # The full-body (Dress Code) endpoint needs to know which category
    # of garment this is; the half-body endpoint doesn't take this arg.
    if mode == "full":
        predict_kwargs["category"] = category

    result = client.predict(**predict_kwargs, api_name=api_name)

    # result is typically a list of generated image paths/dicts
    print("OOTDiffusion raw result:", repr(result))

    if isinstance(result, (list, tuple)) and len(result) > 0:
        first = result[0]
        if isinstance(first, dict) and "image" in first:
            generated_path = first["image"]
        elif isinstance(first, str):
            generated_path = first
        else:
            generated_path = first
    else:
        generated_path = result

    # The path may itself be a dict like {"path": "...", "url": "..."}
    if isinstance(generated_path, dict):
        generated_path = generated_path.get("path") or generated_path.get("url")

    generated = Image.open(generated_path).convert("RGBA")
    generated.save(output_path, "PNG")


def image_to_technical_sketch(img):
    """Convert a garment photo into a clean line-art sketch — the kind
    a tailor can actually work from. Pure PIL/numpy, runs locally and
    instantly, no external AI service required."""
    import numpy as np
    from PIL import ImageOps, ImageFilter

    gray = ImageOps.grayscale(img)
    inverted = ImageOps.invert(gray)
    blurred = inverted.filter(ImageFilter.GaussianBlur(radius=12))

    gray_arr = np.asarray(gray).astype("float32")
    blur_arr = np.asarray(blurred).astype("float32")

    # Classic "color dodge" blend — produces a clean pencil/line-sketch look
    sketch_arr = np.minimum(255, (gray_arr * 255) / (255 - blur_arr + 1e-6))
    sketch_arr = np.clip(sketch_arr, 0, 255).astype("uint8")

    sketch = Image.fromarray(sketch_arr, mode="L")

    # Punch up contrast so linework reads clearly (good for printing/handing to a tailor)
    sketch = ImageOps.autocontrast(sketch, cutoff=2)

    return sketch.convert("RGBA")


@app.route('/sketch', methods=['POST'])
def sketch():
    cloth = request.files.get('cloth')

    if not cloth:
        return jsonify({"error": "No garment image provided."}), 400

    if not allowed_file(cloth.filename):
        return jsonify({"error": "Unsupported file type"}), 400

    cloth_path = os.path.join(UPLOAD_FOLDER, cloth.filename)
    cloth.save(cloth_path)

    try:
        source_img = Image.open(cloth_path).convert("RGB")
        sketch_img = image_to_technical_sketch(source_img)

        sketch_filename = f"sketch_{os.path.splitext(cloth.filename)[0]}.png"
        sketch_path = os.path.join(UPLOAD_FOLDER, sketch_filename)
        sketch_img.save(sketch_path, "PNG")

        return jsonify({
            "sketch_url": f"/static/uploads/{sketch_filename}",
            "message": "Here's your sketch!"
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": f"Could not generate sketch: {e}"}), 500


@app.route('/generate', methods=['POST'])
def generate():
    photo = request.files.get('photo')
    cloth = request.files.get('cloth')
    garment_description = request.form.get('garment_description', 'a piece of clothing')
    garment_category = request.form.get('garment_category')

    if not photo or not cloth:
        return jsonify({"error": "Missing files"}), 400

    if not (allowed_file(photo.filename) and allowed_file(cloth.filename)):
        return jsonify({"error": "Unsupported file type"}), 400

    photo_path = os.path.join(UPLOAD_FOLDER, photo.filename)
    cloth_path = os.path.join(UPLOAD_FOLDER, cloth.filename)
    photo.save(photo_path)
    cloth.save(cloth_path)

    output_filename = f"fit_{os.path.splitext(photo.filename)[0]}.png"
    output_path = os.path.join(UPLOAD_FOLDER, output_filename)

    used_ai = False

    if USE_AI_TRYON:
        try:
            generate_fit_ai(photo_path, cloth_path, output_path, garment_description, garment_category)
            used_ai = True
        except Exception as e:
            # AI call failed (Space asleep, offline, rate-limited, etc.)
            # Fall back so the user still gets a result instead of an error.
            print("AI try-on failed, falling back to basic overlay:")
            traceback.print_exc()

    if not used_ai:
        try:
            generate_fit_basic(photo_path, cloth_path, output_path)
        except Exception as e:
            return jsonify({"error": f"Could not generate fit: {e}"}), 500

    return jsonify({
        "photo_url": f"/static/uploads/{photo.filename}",
        "cloth_url": f"/static/uploads/{cloth.filename}",
        "result_url": f"/static/uploads/{output_filename}",
        "message": "Here's your generated fit!" if used_ai else "Generated with basic preview (AI service unavailable).",
        "ai_used": used_ai
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)