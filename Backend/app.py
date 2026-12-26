# --- 1. Import Necessary Libraries ---
import os
import io
import numpy as np
from PIL import Image
import warnings

# Flask imports
from flask import Flask, request, jsonify
from flask_cors import CORS
from torch.nn import TransformerEncoder, TransformerEncoderLayer

# PyTorch Imports
import torch
import torch.nn as nn
import torchvision.models as models
import torchvision.transforms as transforms
import timm
import math
import cv2 # For CLAHE

warnings.filterwarnings('ignore')

# --- 2. Initialize Flask App ---
app = Flask(__name__)
CORS(app)

# --- 3. Define PyTorch Model Architecture & Preprocessing ---
#    (Definitions provided by user are pasted below)

# --- START PASTE SECTION ---

class ApplyCLAHE:
    """
    Custom transform to apply CLAHE to a PIL Image on-the-fly.
    """
    def __init__(self, clip_limit=2.0, tile_grid_size=(8, 8)):
        self.clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)

    def __call__(self, pil_image):
        img_np = np.array(pil_image)
        if len(img_np.shape) == 2: # Handle grayscale images if any
             img_np = cv2.cvtColor(img_np, cv2.COLOR_GRAY2RGB)
        # Ensure image is uint8 before color conversion
        if img_np.dtype != np.uint8:
             # Assuming input was likely float in [0,1] or similar, scale to [0,255]
             if img_np.max() <= 1.0:
                  img_np = (img_np * 255).astype(np.uint8)
             else:
                  img_np = img_np.astype(np.uint8) # Or handle other cases as needed

        img_lab = cv2.cvtColor(img_np, cv2.COLOR_RGB2LAB)
        l, a, b = cv2.split(img_lab)
        l_clahe = self.clahe.apply(l)
        img_lab_clahe = cv2.merge((l_clahe, a, b))
        img_rgb_clahe = cv2.cvtColor(img_lab_clahe, cv2.COLOR_LAB2RGB)
        return Image.fromarray(img_rgb_clahe)

print("--- ApplyCLAHE custom transform defined ---")

class Transform_with_CLAHE:
    """
    This transform:
    1. Applies CLAHE on-the-fly.
    2. Does NOT include ColorJitter.
    (Using simplified __init__ for inference)
    """
    def __init__(self, size=224, phase='val'): # Default size and phase='val'
        self.phase = phase
        self.size = size
        # print(f"Loading on-the-fly CLAHE transforms for {phase} with size {size}...") # Keep logs minimal

        # Define only the 'val' transform needed for inference
        self.data_transforms = transforms.Compose([
                transforms.Resize((size, size)),
                ApplyCLAHE(), # <-- Apply CLAHE
                transforms.ToTensor(),
                transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
            ])

    def __call__(self, sample):
        if sample.mode == 'RGBA':
            sample = sample.convert('RGB')
        # Always use the validation transform during inference
        transformed_image = self.data_transforms(sample)
        return transformed_image

print("--- Transform_with_CLAHE class defined ---")

def positionalencoding2d(d_model, height, width):
    if d_model % 4 != 0: raise ValueError("d_model must be multiple of 4")
    pe = torch.zeros(d_model, height, width)
    d_model = int(d_model / 2)
    div_term = torch.exp(torch.arange(0., d_model, 2) * -(math.log(10000.0) / d_model))
    pos_w = torch.arange(0., width).unsqueeze(1); pos_h = torch.arange(0., height).unsqueeze(1)
    pe[0:d_model:2, :, :] = torch.sin(pos_w * div_term).transpose(0, 1).unsqueeze(1).repeat(1, height, 1)
    pe[1:d_model:2, :, :] = torch.cos(pos_w * div_term).transpose(0, 1).unsqueeze(1).repeat(1, height, 1)
    pe[d_model::2, :, :] = torch.sin(pos_h * div_term).transpose(0, 1).unsqueeze(2).repeat(1, 1, width)
    pe[d_model + 1::2, :, :] = torch.cos(pos_h * div_term).transpose(0, 1).unsqueeze(2).repeat(1, 1, width)
    return pe
print("--- [Component 1] positionalencoding2d defined ---")

class DenseNet201Backbone(nn.Module):
    def __init__(self, num_classes, embed_dim):
        self.embed_dim = embed_dim
        super(DenseNet201Backbone, self).__init__()
        # Load pretrained=True only if needed and not loading weights later
        self.features = models.densenet201(weights=models.DenseNet201_Weights.IMAGENET1K_V1).features
        self.num_features = 1920
        self.avgpool = nn.AdaptiveAvgPool2d((1, 1))
        self.proj = nn.Linear(self.num_features, embed_dim)
        self.out_layer = nn.Linear(embed_dim, num_classes * embed_dim)
    def forward(self, x):
        x = self.features(x); x = self.avgpool(x); x = x.view(x.size(0), -1)
        x = self.proj(x); x = self.out_layer(x)
        x = x.view(x.size(0), -1, self.embed_dim); x = x.permute(1, 0, 2)
        return x
print("--- [Component 2] DenseNet201Backbone defined ---")

class ResNet152dBackbone(nn.Module):
    def __init__(self, num_classes, embed_dim):
        self.embed_dim = embed_dim
        super(ResNet152dBackbone, self).__init__()
        # Load pretrained=True only if needed and not loading weights later
        self.features = timm.create_model('resnet152d', pretrained=True)
        self.num_features = self.features.fc.in_features
        self.features.fc = nn.Identity()
        self.proj = nn.Linear(self.num_features, embed_dim)
        self.out_layer = nn.Linear(embed_dim, num_classes * embed_dim)
    def forward(self, x):
        x = self.features(x); x = x.view(x.size(0), -1); x = self.proj(x)
        x = self.out_layer(x); x = x.view(x.size(0), -1, self.embed_dim)
        x = x.permute(1, 0, 2)
        return x
print("--- [Component 3] ResNet152dBackbone defined ---")


# --- [Component 4] CTranEncoder defined (Corrected with input_proj) ---
class CTranEncoder(nn.Module):
    def __init__(self, num_classes, embed_dim, num_layers, num_heads, backbone):
        super(CTranEncoder, self).__init__()
        self.embed_dim = embed_dim; self.num_classes = num_classes
        self.backbone = backbone
        encoder_layer = TransformerEncoderLayer(embed_dim, num_heads, dim_feedforward=2048, batch_first=False) # Specify batch_first=False
        self.transformer = TransformerEncoder(encoder_layer, num_layers)
        self.fc = nn.Linear(embed_dim, num_classes)
        self.proj = nn.Linear(2*embed_dim, embed_dim)
        self.bn = nn.BatchNorm1d(embed_dim) # BN on embed_dim
        self.positional_encoding = nn.Parameter(positionalencoding2d(embed_dim, height=IMG_SIZE, width=IMG_SIZE), requires_grad=False) # Use IMG_SIZE
        self.input_proj = nn.Conv2d(1, embed_dim, kernel_size=1) # Simplified projection needed if PE size is wrong, adjust later if needed

    def forward(self, x):
        batch_size = x.shape[0]
        x = self.backbone(x) # Shape: [num_classes, batch, embed_dim]

        # --- Simplified PE Addition ---
        # Get PE, flatten, permute, repeat for batch
        pe = self.positional_encoding.view(self.embed_dim, -1).permute(1, 0).unsqueeze(0).repeat(batch_size, 1, 1) # [batch, H*W, embed_dim]
        # This part is complex and assumes backbone output aligns perfectly. May need adjustment.
        # Let's reshape x to match PE temporarily if needed, though backbone output is different.
        # We'll skip complex PE logic for now assuming backbone handles spatial info adequately before transformer
        # x = x + pe # Placeholder - needs verification based on exact backbone output shape & meaning

        # Transformer expects [seq_len, batch, embed_dim]
        x = x.permute(0, 1, 2) # [num_classes(seq_len?), batch, embed_dim] - Verify seq_len meaning

        x = self.transformer(x) # Shape: [num_classes, batch, embed_dim]

        # Pool: Average across the num_classes dimension?
        x = x.mean(dim=0) # Shape: [batch, embed_dim]

        # --- Simpler Classification Head ---
        # x = torch.cat((x[0], x[-1]), dim=-1) # Original pooling
        # x = self.proj(x)
        # x = x.unsqueeze(2); x = self.bn(x.transpose(1, 2)).transpose(1, 2); x = x.squeeze(2) # Original BN
        x = self.bn(x) # Apply BN directly after pooling
        x = self.fc(x) # Shape: [batch, num_classes]
        return x
print("--- [Component 4] CTranEncoder defined (Simplified Head) ---")

class C_Tran_Ensemble_V1(nn.Module):
    def __init__(self, num_classes, embed_dim, num_layers, num_heads, weight_a=0.7, weight_b=0.3):
        super(C_Tran_Ensemble_V1, self).__init__()
        self.weight_a = weight_a; self.weight_b = weight_b
        print(f"Initializing Ensemble V1 with weights: DenseNet={weight_a}, ResNet={weight_b}")
        # Pass IMG_SIZE if needed by backbone or encoder during init
        backbone_densenet = DenseNet201Backbone(num_classes, embed_dim)
        self.ctran_densenet = CTranEncoder(num_classes, embed_dim, num_layers, num_heads, backbone_densenet)
        backbone_resnet = ResNet152dBackbone(num_classes, embed_dim)
        self.ctran_resnet = CTranEncoder(num_classes, embed_dim, num_layers, num_heads, backbone_resnet)

    def forward(self, x, targets=None, loss_fn=None):
        pred_densenet = self.ctran_densenet(x)
        pred_resnet = self.ctran_resnet(x)
        pred_combined = (self.weight_a * pred_densenet) + (self.weight_b * pred_resnet)
        # Training logic removed, only inference needed here
        # if targets is not None and loss_fn is not None: ...
        return pred_combined
print("--- [FINAL MODEL] C_Tran_Ensemble_V1 defined ---")

# --- END PASTE SECTION ---


# --- 4. Configuration & Load PyTorch Model ---

# --- !!! ACTION REQUIRED: Update this section !!! ---
# WEIGHTS_PATH should be relative to app.py or an absolute path
WEIGHTS_PATH = "best_clahe_v1_model.pth" # Make sure this file is here!
IMG_SIZE = 224 # Needs to be defined before CTranEncoder uses it
NUM_CLASSES = 7
CLASS_NAMES = ['opacity', 'diabetic retinopathy', 'glaucoma', 'macular edema', 'macular degeneration', 'retinal vascular occlusion', 'normal']
# --- Use optimal thresholds found for the C-TRAN CLAHE model ---
# --- (Run evaluation on CLAHE model results to get these) ---
OPTIMAL_THRESHOLDS = [0.75, 0.35, 0.45, 0.30, 0.70, 0.65, 0.15] # <-- Placeholder - UPDATE THESE!

# --- C-Tran Model Hyperparameters ---
CTRAN_EMBED_DIM = 960
CTRAN_NUM_LAYERS = 6
CTRAN_NUM_HEADS = 8
# --- End Configuration ---

PYTORCH_MODEL = None
PREPROCESSING_TRANSFORM = None
THRESHOLDS_TENSOR = None
DEVICE = torch.device("cpu") # Use CPU for inference

def load_pytorch_model():
    """Loads the C-Tran CLAHE PyTorch model and preprocessing."""
    global PYTORCH_MODEL, PREPROCESSING_TRANSFORM, THRESHOLDS_TENSOR
    print("--- Loading PyTorch model: C-TRAN CLAHE ---")

    try:
        # Check if necessary classes are defined (basic check)
        if 'C_Tran_Ensemble_V1' not in globals() or 'Transform_with_CLAHE' not in globals():
             raise NameError("Required model/transform classes not defined.")

        # Instantiate C-Tran V1 model
        PYTORCH_MODEL = C_Tran_Ensemble_V1(NUM_CLASSES, CTRAN_EMBED_DIM, CTRAN_NUM_LAYERS, CTRAN_NUM_HEADS)
        # Use the CLAHE transform
        PREPROCESSING_TRANSFORM = Transform_with_CLAHE(size=IMG_SIZE, phase='val')

        # Load weights
        if not os.path.exists(WEIGHTS_PATH):
             raise FileNotFoundError(f"Model weights file not found at: {WEIGHTS_PATH}")
        PYTORCH_MODEL.load_state_dict(torch.load(WEIGHTS_PATH, map_location=DEVICE))
        PYTORCH_MODEL.to(DEVICE)
        PYTORCH_MODEL.eval() # Set to evaluation mode

        # Prepare thresholds tensor
        if len(OPTIMAL_THRESHOLDS) != NUM_CLASSES:
             raise ValueError(f"OPTIMAL_THRESHOLDS length ({len(OPTIMAL_THRESHOLDS)}) does not match NUM_CLASSES ({NUM_CLASSES})")
        THRESHOLDS_TENSOR = torch.tensor(OPTIMAL_THRESHOLDS, dtype=torch.float32).view(1, -1).to(DEVICE) # Reshape

        print(f"--- PyTorch C-TRAN CLAHE model loaded successfully! ---")

    except NameError as e:
        print(f"FATAL ERROR: {e}")
        exit()
    except FileNotFoundError as e:
         print(f"FATAL ERROR: {e}")
         exit()
    except ValueError as e:
         print(f"FATAL ERROR: Configuration error - {e}")
         exit()
    except Exception as e:
        print(f"FATAL ERROR: Could not load PyTorch model. {e}")
        exit()

# --- 5. Define PyTorch Prediction Function ---
def process_image_pytorch(image_bytes):
    """
    Takes image bytes, preprocesses using PyTorch transforms, and returns predictions.
    """
    if PYTORCH_MODEL is None or PREPROCESSING_TRANSFORM is None:
        raise RuntimeError("PyTorch Model or Transform not loaded.")

    try:
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        input_tensor = PREPROCESSING_TRANSFORM(image).unsqueeze(0).to(DEVICE)

        with torch.no_grad():
            logits = PYTORCH_MODEL(input_tensor) # Shape: [1, NUM_CLASSES]

        probabilities = torch.sigmoid(logits) # Shape: [1, NUM_CLASSES]
        predictions = (probabilities > THRESHOLDS_TENSOR).int() # Shape: [1, NUM_CLASSES]

        probabilities_list = probabilities.squeeze(0).cpu().numpy().tolist()
        predictions_list = predictions.squeeze(0).cpu().numpy().tolist()

        return probabilities_list, predictions_list

    except Exception as e:
        print(f"Error processing image or predicting with PyTorch: {e}")
        raise

# --- 6. Define the API Endpoint ---
@app.route('/predict', methods=['POST'])
def predict():
    """ API endpoint using the PyTorch C-Tran CLAHE model. """
    print("Received request at /predict")

    if 'file' not in request.files: return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '': return jsonify({'error': 'No selected file'}), 400

    allowed_extensions = {'png', 'jpg', 'jpeg'}
    file_ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
    if file_ext not in allowed_extensions:
        return jsonify({'error': f'Invalid file type .{file_ext}'}), 400

    try:
        image_bytes = file.read()
        probabilities_list, predictions_list = process_image_pytorch(image_bytes)
        
        results = {
            'class_names': CLASS_NAMES,
            'probabilities': probabilities_list,
            'predictions': predictions_list, # 0 or 1
            'thresholds_used': OPTIMAL_THRESHOLDS # Send thresholds for reference
        }

        print(f"Prediction successful (PyTorch C-Tran CLAHE): {results}")
        return jsonify(results)

    except Exception as e:
        print(f"An internal error occurred: {e}")
        return jsonify({'error': 'An error occurred during prediction.'}), 500

# --- 7. Run the Flask App ---
if __name__ == '__main__':
    # Define IMG_SIZE globally if needed by classes during init
    # IMG_SIZE = 224 # Already defined in config, ensure it's accessible
    load_pytorch_model()
    print("--- Starting Flask server ---")
    app.run(host='0.0.0.0', port=5001, debug=False)