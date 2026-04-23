import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
# import asyncpg
# from neo4j import GraphDatabase
import uvicorn


app = FastAPI(title="GeoSpatial-LMM API")

# Setup CORS since Frontend will likely run on a different port during dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Neo4j Driver
neo4j_uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
neo4j_user = os.getenv("NEO4J_USER", "neo4j")
neo4j_password = os.getenv("NEO4J_PASSWORD", "neo4jpassword")
# neo4j_driver = GraphDatabase.driver(neo4j_uri, auth=(neo4j_user, neo4j_password))
neo4j_driver = None

class QueryRequest(BaseModel):
    query: str

class SpatialQueryRequest(BaseModel):
    sql: str

class GraphQueryRequest(BaseModel):
    cypher: str

# Helper to connect to PostGIS
async def get_db_pool():
    return None

@app.on_event("startup")
async def startup_event():
    # Setup PostGIS/pgvector extensions on startup
    pool = await get_db_pool()
    if pool:
        try:
            async with pool.acquire() as conn:
                await conn.execute('CREATE EXTENSION IF NOT EXISTS postgis;')
                await conn.execute('CREATE EXTENSION IF NOT EXISTS vector;')
                # Create a sample table for buildings
                await conn.execute('''
                    CREATE TABLE IF NOT EXISTS buildings (
                        id SERIAL PRIMARY KEY,
                        name VARCHAR(100),
                        type VARCHAR(50),
                        floors INT,
                        geom geometry(Polygon, 4326)
                    );
                ''')
        except:
            pass
        finally:
            await pool.close()

@app.on_event("shutdown")
def shutdown_event():
    try:
        if neo4j_driver:
            neo4j_driver.close()
    except:
        pass

@app.get("/")
def read_root():
    return {"message": "GeoSpatial-LMM API is running."}

@app.post("/execute_sql")
async def execute_sql(req: SpatialQueryRequest):
    """Executes a direct SQL query against PostGIS and returns GeoJSON-like features"""
    try:
        pool = await get_db_pool()
        if not pool:
             return {"status": "error", "message": "PostGIS Database offline for this demo."}
        try:
             async with pool.acquire() as conn:
                 records = await conn.fetch(req.sql)
                 results = [dict(r) for r in records]
        finally:
             await pool.close()
        return {"status": "success", "data": results}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/execute_cypher")
def execute_cypher(req: GraphQueryRequest):
    """Executes a Cypher query against Neo4j"""
    try:
        if not neo4j_driver:
            return {"status": "error", "message": "Neo4j Database offline for this demo."}
        with neo4j_driver.session() as session:
            result = session.run(req.cypher)
            data = [record.data() for record in result]
        return {"status": "success", "data": data}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from llm_agent import process_agent_query

@app.post("/agent_query")
def agent_query(req: QueryRequest):
    # Pass user query to the local LLM or API model
    agent_response = process_agent_query(req.query)
    
    # We could parse if the agent decided to execute SQL or Cypher here
    # For now we relay the text back to UI. We also tell UI to generate features.
    
    return {
        "response": agent_response,
        "spatial_data_ready": True # Tells UI to render
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
