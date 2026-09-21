from dotenv import load_dotenv
load_dotenv() # Force load the .env file BEFORE importing routes

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import sos, chat, map_data, auth
import models
from database import engine

# Create all database tables automatically on startup!
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Flood Evacuation Route Optimizer API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(sos.router)
app.include_router(chat.router)
app.include_router(map_data.router)

@app.get("/")
def root():
    return {"message": "Flood Evacuation Route Optimizer API is running"}
