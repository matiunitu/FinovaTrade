from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson.objectid import ObjectId

portfolio_bp = Blueprint('portfolio', __name__)

@portfolio_bp.route('/favorites', methods=['GET'])
@jwt_required()
def get_favorites():
    user_id = get_jwt_identity()
    db = current_app.db
    user = db.users.find_one({"_id": ObjectId(user_id)})
    
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    favorites = user.get('favorites', [])
    return jsonify({"status": "success", "data": favorites}), 200

@portfolio_bp.route('/favorites', methods=['POST'])
@jwt_required()
def add_favorite():
    user_id = get_jwt_identity()
    data = request.get_json()
    symbol = data.get('symbol')
    
    if not symbol:
        return jsonify({"error": "Symbol missing"}), 400
        
    db = current_app.db
    db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$addToSet": {"favorites": symbol}}
    )
    return jsonify({"status": "success"}), 200

@portfolio_bp.route('/favorites/<symbol>', methods=['DELETE'])
@jwt_required()
def remove_favorite(symbol):
    user_id = get_jwt_identity()
    db = current_app.db
    db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$pull": {"favorites": symbol}}
    )
    return jsonify({"status": "success"}), 200
