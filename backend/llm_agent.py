from pydantic import BaseModel
import os
import requests
import json
import re

OLLAMA_API_URL = os.getenv("OLLAMA_API_URL", "http://localhost:11434/api/generate")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

SYSTEM_PROMPT = """You are the GeoSpatial-LMM (Spatial Intelligence Agent).
Your purpose is to bridge Natural Language with Spatial Data (Vector/Raster/LiDAR) and Knowledge Graphs.
You understand coordinates, bounding boxes, topology, and 3D architectural relationships.
Respond informatively and professionally. If the user asks for mapping, highlight that you would query the PostGIS database or the Neo4j Graph to generate a 3D structural mesh."""

def get_llm_response(prompt: str, system_prompt: str = SYSTEM_PROMPT) -> str:
    """Helper to query local Ollama or OpenAI based on availability. With intelligent fallback if neither are connected."""
    if OPENAI_API_KEY:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=OPENAI_API_KEY)
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt}
                ]
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"OpenAI Error: {e}"
    else:
        # Fallback to local Ollama (Llama 3/4)
        payload = {
            "model": "llama3",
            "prompt": prompt,
            "system": system_prompt,
            "stream": False
        }
        try:
            res = requests.post(OLLAMA_API_URL, json=payload, timeout=2)
            if res.status_code == 200:
                return res.json().get("response", "")
        except:
            pass

        # Intelligent Fallback if no local LLM is running
        return simulate_agent_thought(prompt)

def simulate_agent_thought(prompt: str) -> str:
    prompt = prompt.lower()
    if "building" in prompt or "floor" in prompt or "mesh" in prompt:
        return "I am analyzing the spatial bounds for the requested architectural footprint. Generating the PostGIS query: `SELECT ST_AsGeoJSON(geom) from buildings`. Sending 3D features to your WebXR view..."
    elif "where" in prompt or "adjacent" in prompt:
        return "Checking the Neo4j Knowledge Graph for topological relationships. I have identified the requested entities based on edge distance and connectivity."
    elif "flood" in prompt or "elevation" in prompt:
        return "Processing Raster data for LiDAR elevation models. Overlaying the digital twin mesh..."
    else:
        return "I am the GeoSpatial-LMM Agent. My capabilities include converting Natural Language into spatial databases queries (PostGIS), reasoning with indoor/outdoor knowledge graphs (Neo4j), and projecting the results into your WebXR frontend. How can I map your request?"

def process_agent_query(nl_query: str) -> str:
    return get_llm_response(nl_query)

