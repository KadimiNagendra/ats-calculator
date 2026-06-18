from fastapi import APIRouter

from app.api.routes import analysis, auth, profile, versions

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(analysis.router)
api_router.include_router(versions.router)
api_router.include_router(profile.router)
