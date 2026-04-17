import os
from datetime import timedelta
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv

# Database and Plugins
from pymongo import MongoClient
from flask_jwt_extended import JWTManager
from flask_socketio import SocketIO

load_dotenv()

# Instancias Globales
mongo = None
jwt = JWTManager()
socketio = SocketIO(cors_allowed_origins="*")

def create_app():
    global mongo
    app = Flask(__name__)
    CORS(app)
    
    # Configuraciones Notables
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "super-secreto-finova-trade-2026")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=30)
    
    # Iniciar Plugins Nucleo
    jwt.init_app(app)
    socketio.init_app(app)
    
    # Conectar a MongoDB
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/finovatrade")
    try:
        client = MongoClient(mongo_uri)
        # Probamos la conexión
        client.admin.command('ping')
        print(">> Conectado a MongoDB local/remoto exitosamente!")
        mongo = client.get_database("finovatrade") # Se fuerza el nombre para evitar errores de URI
    except Exception as e:
        print(f">> Error conectando a MongoDB: {e}")
        mongo = None
    
    # Vaciamos a la app principal para poder llamarlo en Auth.py
    app.db = mongo
    
    # Registrar Rutas Nuevas
    from .routes.portfolio import portfolio_bp
    from .routes.market import market_bp
    from .routes.auth import auth_bp
    
    app.register_blueprint(portfolio_bp, url_prefix='/api/portfolio')
    app.register_blueprint(market_bp, url_prefix='/api/market')
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    
    @app.route('/api/health')
    def health_check():
        return {'status': 'ok', 'database': 'MongoDB Activada'}
        
    return app
