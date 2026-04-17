from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from bson.objectid import ObjectId
import random

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"error": "Provee email y password"}), 400

    email = data['email']
    password = data['password']

    db = current_app.db
    if db.users.find_one({"email": email}):
        return jsonify({"error": "El email ya está registrado"}), 400

    new_pseudo = f"Trader_{random.randint(1000, 9999)}"
    db.users.insert_one({
        "email": email,
        "password": generate_password_hash(password),
        "pseudonym": new_pseudo,
        "favorites": []
    })

    return jsonify({"message": "✅ Usuario registrado correctamente"}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    db = current_app.db
    user = db.users.find_one({"email": email})
    
    if user and check_password_hash(user['password'], password):
        access_token = create_access_token(identity=str(user['_id']))
        # Rescatamos el pseudonimo guardado, o inventamos uno clásico
        pseudonym = user.get('pseudonym', f"Inversor{str(user['_id'])[-4:]}")
        return jsonify({
            "token": access_token, 
            "email": email,
            "pseudonym": pseudonym
        }), 200
    
    return jsonify({"error": "Email o contraseña inválidos"}), 401

@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    new_name = request.json.get('pseudonym')
    
    if not new_name or len(new_name) > 15:
        return jsonify({"error": "Nombre inválido (máx 15 letras)"}), 400
        
    db = current_app.db
    db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"pseudonym": new_name}})
    return jsonify({"status": "success", "pseudonym": new_name}), 200
