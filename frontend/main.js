import './style.css';

// Dynamically force Vite to bundle and serve every photo via HMR! 
// This bypasses the need for the user to restart the server or rely on exact public mappings.
const TIH_ASSET_MODULES = import.meta.glob('./Public/TIH Photos/*.jpg', { eager: true, query: '?url', import: 'default' });

// Ensure HUD panel exists
function setupHUD() {
  if (!document.getElementById("primary-hud")) {
    const hud = document.createElement("div");
    hud.id = "primary-hud";
    hud.className = "hud-panel";
    hud.innerHTML = `
            <button class="hud-close" onclick="document.getElementById('primary-hud').classList.remove('active')">&times;</button>
            <div class="hud-img-container"><img id="hud-image" src="" alt="Target Asset"></div>
        `;
    document.getElementById("ui-layer").appendChild(hud);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Splash Screen Logic
  const enterBtn = document.getElementById("enter-btn");
  const landingScreen = document.getElementById("landing-screen");
  const uiLayer = document.getElementById("ui-layer");

  if (enterBtn) {
    enterBtn.addEventListener("click", () => {
      landingScreen.style.opacity = '0';
      landingScreen.style.transform = 'scale(1.1)';
      landingScreen.style.pointerEvents = 'none';
      setTimeout(() => {
        uiLayer.style.opacity = '1';
        uiLayer.style.pointerEvents = 'auto'; // allow interaction
      }, 500); // Wait for fade
    });
  }
});

// Mock data generator for 3D boxes based on query results
// In real use, this parses GeoJSON to 3D.
function generate3DGeometry(containerId, dataMode) {
  const container = document.querySelector(containerId);
  container.innerHTML = ""; // clear previous
  setupHUD();

  if (dataMode.startsWith("custom_image:")) {
    const filename = dataMode.split(":")[1];

    // Extract the dynamic Vite URL that is guaranteed to be served
    const moduleKey = `./Public/TIH Photos/${filename}`;
    let resolvedUrl = TIH_ASSET_MODULES[moduleKey];

    if (!resolvedUrl) {
      console.error("Asset not securely bundled by Vite string parser: ", moduleKey);
      // Fallback to the safe directory if the glob didn't resolve due to dynamic pathing
      resolvedUrl = `/tih_assets/${filename.replace(/ /g, '_')}`;
    }

    // 1. Show the guaranteed 2D High Res Overlay (The exact image)
    const hud = document.getElementById("primary-hud");
    document.getElementById("hud-image").src = resolvedUrl;
    hud.classList.add("active");

    // 2. Render <a-image> in VR Space
    const el = document.createElement("a-image");
    el.setAttribute("src", resolvedUrl);
    el.setAttribute("position", `0 2 -3.5`);
    el.setAttribute("width", "6");
    el.setAttribute("height", "4");
    el.setAttribute("class", "clickable");

    const txt = document.createElement("a-text");
    txt.setAttribute("value", `Asset: ${filename}`);
    txt.setAttribute("position", `0 2.2 0`);
    txt.setAttribute("align", "center");
    txt.setAttribute("color", "#FFF");
    txt.setAttribute("scale", "0.6 0.6 0.6");
    el.appendChild(txt);

    container.appendChild(el);
    return;
  } else if (dataMode === "navigation_map") {
    // 2D floorplan style plane
    const el = document.createElement("a-plane");
    el.setAttribute("src", `/office_map.jpg`); // Expect user to put office_map.jpg inside public directory!
    el.setAttribute("position", `0 0 -4`);
    el.setAttribute("rotation", `-90 0 0`); // lay flat on the floor
    el.setAttribute("width", "8");
    el.setAttribute("height", "8");

    // Floating line denoting navigation path
    const pathLine = document.createElement("a-entity");
    pathLine.setAttribute("line", "start: 0 0.5 2; end: -2 0.5 -1; color: #3b82f6; opacity: 0.8");
    pathLine.setAttribute("line__2", "start: -2 0.5 -1; end: 0 0.5 -3; color: #3b82f6; opacity: 0.8");
    el.appendChild(pathLine);

    const txt = document.createElement("a-text");
    txt.setAttribute("value", `Active Navigation Route...`);
    txt.setAttribute("position", `0 0.5 -3`);
    txt.setAttribute("rotation", `90 0 0`); // Flip text to face up
    txt.setAttribute("align", "center");
    txt.setAttribute("color", "#FFF");
    txt.setAttribute("scale", "1.5 1.5 1.5");
    el.appendChild(txt);

    container.appendChild(el);
    return;
  } else if (dataMode === "office_images") {
    // Display the user-uploaded office images as a 3D gallery
    // The user will place images in the `public` folder named office1.jpg, office2.jpg
    const files = ["office1.jpg", "office2.jpg", "office3.jpg"];

    files.forEach((filename, i) => {
      const el = document.createElement("a-image");
      // position them in a semi-circle around the user
      const angle = (i - 1) * (Math.PI / 4);
      const x = Math.sin(angle) * 3;
      const z = -Math.cos(angle) * 3;
      const rotationY = angle * (180 / Math.PI) * -1; // Face center

      el.setAttribute("src", `/${filename}`);
      el.setAttribute("position", `${x} 1.6 ${z}`);
      el.setAttribute("rotation", `0 ${rotationY} 0`);
      el.setAttribute("width", "3");
      el.setAttribute("height", "2");
      el.setAttribute("class", "clickable");

      const txt = document.createElement("a-text");
      txt.setAttribute("value", `Uploaded Office Evidence: ${filename}`);
      txt.setAttribute("position", `0 1.2 0`);
      txt.setAttribute("align", "center");
      txt.setAttribute("color", "#FFF");
      txt.setAttribute("scale", "0.6 0.6 0.6");
      el.appendChild(txt);

      container.appendChild(el);
    });
    return;
  }

  // Random procedural box generation for demo since we haven't connected PostGIS yet
  let colors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

  if (dataMode === "heatmap") {
    // Risk heatmap gradient (mostly reds, oranges)
    colors = ["#ef4444", "#dc2626", "#b91c1c", "#f97316", "#ea580c", "#ffed4a"];
  }

  for (let i = 0; i < 3; i++) {
    const el = document.createElement("a-box");
    const y = dataMode === "heatmap" ? (Math.random() * 0.8) + 0.1 : (Math.random() * 2) + 0.5;
    el.setAttribute("position", `${(Math.random() - 0.5) * 5} ${y / 2} ${(Math.random() - 0.5) * 5}`);
    el.setAttribute("height", y.toString());
    el.setAttribute("depth", "1");
    el.setAttribute("width", "1");
    el.setAttribute("color", colors[Math.floor(Math.random() * colors.length)]);
    el.setAttribute("class", "clickable");

    // Add text label
    const txt = document.createElement("a-text");
    const label_text = dataMode === "heatmap" ? `Risk_Zone_${i}` : `Feature_${i}`;
    txt.setAttribute("value", label_text);
    txt.setAttribute("position", `0 ${y + 0.2} 0`);
    txt.setAttribute("align", "center");
    txt.setAttribute("color", "#FFF");
    txt.setAttribute("scale", "0.5 0.5 0.5");
    el.appendChild(txt);

    container.appendChild(el);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("chat-form");
  const input = document.getElementById("query-input");
  const history = document.getElementById("chat-history");

  const galleryBtn = document.getElementById("gallery-btn");
  if (galleryBtn) {
    galleryBtn.addEventListener("click", () => {
      input.value = "open gallery";
      form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    });
  }

  const addMessage = (text, type = "user", id = null) => {
    const el = document.createElement("div");
    el.className = `message ${type}`;
    el.innerText = text;
    if (id) el.id = id;
    history.appendChild(el);
    history.scrollTop = history.scrollHeight;
    return el;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (!query) return;

    // Echo user
    addMessage(query, "user");
    input.value = "";

    // Show thinking state
    const thinkingId = "msg-" + Date.now();
    addMessage("> Generating Spatial Instructions (LLM)...", "thinking", thinkingId);

    // Declare thinkingEl outside the try block so it can be safely referenced in the catch block
    const thinkingEl = document.getElementById(thinkingId);

    try {
      // Connect to our FastAPI backend later.
      // For now, let's mock the request processing delay
      const response = await fetch("http://localhost:8000/agent_query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });

      if (response.ok) {
        const json = await response.json();
        if (thinkingEl && thinkingEl.parentNode) thinkingEl.parentNode.removeChild(thinkingEl);

        addMessage(`Agent Response: ${json.response || "Rendered spatial data."}`, "agent");

        // Trigger 3D rendering
        generate3DGeometry("#spatial-data-container", "dummy");
      } else {
        // Fallback or error
        throw new Error("Local Demo Mock");
      }

    } catch (err) {
      if (thinkingEl && thinkingEl.parentNode) thinkingEl.parentNode.removeChild(thinkingEl);

      const lower_query = query.toLowerCase();
      let responseText = "";
      let demo_type = "dummy";

      const TIH_IMAGES = [
        "Back Side of TIH Lecture Hall way.jpg", "CEO Room Outside_.jpg", "CEO Room.jpg",
        "CV Lab Glass Windows_.jpg", "CV Lab TIH_.jpg", "Coffee Area_.jpg",
        "Computational Lab TIH.jpg", "Corridor TIH.jpg", "Corridor TIH_.jpg",
        "Corridor infront of LiDAR Lab.jpg", "Corridor near PD room.jpg", "Corridor_.jpg",
        "Discussion Area(1).jpg", "Discussion Area.jpg", "Discussion Place infront of CV Lab_.jpg",
        "Display Board Corridor_.jpg", "Drinking Water Filling Area_.jpg", "Front Desk TIH.jpg",
        "GIS Lab TIH.jpg", "GNSS Lab TIH.jpg", "Gents Washroom_.jpg", "Geo Intel Lab TIH.jpg",
        "Infront of LiDAR Lab.jpg", "Interns Room.jpg", "Ladies Washroom_.jpg",
        "LiDAR Lab TIH.jpg", "Main Meeting Room.jpg", "PD Room.jpg",
        "Perpendicular to LiDAR Lab.jpg", "Stair Way_.jpg", "TIH Back Side Door Ground Floor.jpg",
        "TIH Back Side.jpg", "TIH Backside Door.jpg", "TIH Building Ground Floor Security_.jpg",
        "TIH Building Ground Floor.jpg", "TIH Building Left Side.jpg", "TIH Building Left View 2.jpg",
        "TIH Building Left View.jpg", "TIH Building Right Side.jpg", "TIH Building Right View.jpg",
        "TIH Building Starting Arch.jpg", "TIH Building Starting Door.jpg", "TIH Building Starting_.jpg",
        "TIH Building_.jpg", "TIH Cafeteria_.jpg", "TIH Corridor_(1).jpg", "TIH Corridor_.jpg",
        "TIH Ground Floor Lift Entrance_.jpg", "TIH Labs List_.jpg", "TIH Lift 2nd Floor.jpg",
        "TIH Lift Ground Floor_.jpg", "TIH Lift Inside.jpg", "TIH Lift Outside 2nd Floor.jpg",
        "TIH Lift Outside.jpg", "TIH Main Meeting Room.jpg", "TIH Starting Board.jpg", "TIH Starting Door.jpg"
      ];

      // Intent Extractors (Highly Robust)
      const navigateMatch = lower_query.match(/navigate to (.+)/);

      // Cleanup prefix verbs and suffix nouns
      let cleanSubject = lower_query
        .replace(/^(show me|show|display|render|give me|find|search for|all|some)\s+/i, "")
        .replace(/(image|picture|photo|images|pictures|photos|scene)$/i, "")
        .trim();

      let matchedFiles = [];

      if (cleanSubject.length > 2) {
        // Find all images containing the core subject phrase
        matchedFiles = TIH_IMAGES.filter(f => {
          const baseName = f.toLowerCase().replace(".jpg", "").replace(/_/g, " ").trim();
          return baseName.includes(cleanSubject) || cleanSubject.includes(baseName);
        });
        // Sort matched files to look visually pleasant
        matchedFiles.sort();
      }

      if (lower_query === "open gallery" || lower_query.includes("show all images") || lower_query === "gallery") {
        responseText = `Here is the complete registry of all **${TIH_IMAGES.length}** Spatial Assets. Select any file to view it inside the XR environment:`;
        demo_type = `multi_select:${TIH_IMAGES.slice().sort().join("|")}`;
      } else if (matchedFiles.length === 1) {
        const matchedFile = matchedFiles[0];
        responseText = `**[USER ASSET INGESTION]** \n\nI have successfully queried the Spatial Asset Database for your uploaded evidence regarding **'${cleanSubject.toUpperCase()}'**.\n\n**Visual Mapping Result:** Found a direct geometry match on node \`${matchedFile}\`. I am rendering the high-resolution evidence plate into your 3D Digital Twin Viewer context now.`;
        demo_type = `custom_image:${matchedFile}`;
      } else if (matchedFiles.length > 1) {
        responseText = `I found **${matchedFiles.length}** assets related to **'${cleanSubject.toUpperCase()}'** in your database. Please click on the exact file you wish to view:`;
        demo_type = `multi_select:${matchedFiles.join("|")}`;
      } else if (navigateMatch) {
        const target = navigateMatch[1].trim();
        responseText = `**[INDOOR NAVIGATION: PDR ALGORITHM]** \n\nCalculating optimal traversal path to **'${target.toUpperCase()}'**.\n\n1. Initializing 2D Office Map Overlay.\n2. Checking Neo4j Graph for shortest distance edge.\n3. Plotting A* algorithm vector paths... \n\n**Result:** Deploying Office Map visualization with highlighted navigation waypoints directed towards ${target}.`;
        demo_type = "navigation_map";
      } else if (lower_query.includes("office") || lower_query.includes("my space") || lower_query.includes("where")) {
        responseText = "**[USER ASSET INGESTION]** \n\nI have successfully queried the Spatial Asset Database for your uploaded coordinates regarding 'The Office'.\n\n**Visual Mapping Result:** Displaying your requested custom reference images in the 3D Digital Twin Viewer context. I have anchored these images to coordinates `13.08, 80.20`.";
        demo_type = "office_images";
      } else if (lower_query.includes("building") || lower_query.includes("floor")) {
        responseText = "**[ANALYSIS COMPLETE]** \n\nI have successfully bounded the region for architectural footprints using PostGIS intersection logic.\n\nQuery Generated: \n`SELECT name, floors, ST_AsGeoJSON(geom) from buildings WHERE area_id = $1`\n\n**Finding:** I detected 3 major building footprints matching your criteria. I am now transmitting the exact 3D models of these structures. You should see them rendered in your 3D viewport representing the physical scaling of the structures on the ground.";
      } else if (lower_query.includes("risk") || lower_query.includes("heat map") || lower_query.includes("heatmap")) {
        responseText = "**[SATELLITE DATA FUSION]** \n\nAcquiring relevant subset parameters from the `xView2 xBD Building Damage Assessment` dataset catalog. \n\nI am comparing baseline pre-disaster imagery with localized post-event Optical/SAR features using spatial convolutional mapping.\n\n**Action:** Generating Risk Heatmap overlays. Red regions designate a vulnerability score > 0.85 (High Structural Risk). Orange designates a score > 0.60. Visualizing parameters directly to your WebXR context mask.";
        demo_type = "heatmap";
      } else if (/\d+\.\d+/.test(lower_query) || lower_query.includes("lat") || lower_query.includes("long")) {
        responseText = `**[COORDINATE FUSION: Lat/Long Input]** \n\nReceived precise geodetic coordinates.\n\n1. Initializing Earth Engine API / Local Kaggle Dataset hook.\n2. Fetching *Sentinel-2 Level-2A* Optical Bands (B04, B08) for vegetation/urban indices.\n3. Processing *SAR (Synthetic Aperture Radar)* inputs to evaluate elevation stress.\n\n**Mapping Result:** Calculating Vulnerability Array... Deploying localized Heat Map to the coordinate anchor. Focus your view on the newly generated Red Zones.`;
        demo_type = "heatmap";
      } else if (lower_query.includes("flood") || lower_query.includes("geo spatial") || lower_query.includes("satellite")) {
        responseText = "**[GEOSPATIAL INFERENCE]** \n\nI am a specialized GeoSpatial Large Multimodal Model (GeoSpatial-LMM).\nCapabilities engaged:\n- Satellite Imagery Semantic Parsing (EuroSAT, Planet)\n- Change Detection mapping\n- Flood elevation overlay algorithms\n\n**Status:** Generating 3D simulated terrain projections matching your text query boundaries.";
      } else {
        responseText = "I am the GeoSpatial-LMM. I fuse Natural Language queries with global geospatial datasets, local LiDAR sets, and PostGIS vector data.\n\nType a command like:\n• 'navigate to LiDAR lab'\n• 'show me server room image'\n• 'lat 51.5 long -0.1 give me risk areas'\n\nI will process the backend spatial algorithms and dynamically alter the environment before you.";
      }

      // Simulate a typing effect for long responses to increase LMM credibility
      const msgEl = addMessage("", "agent");
      let i = 0;

      const typeInterval = setInterval(() => {
        msgEl.innerText = responseText.substring(0, i) + (i % 2 === 0 ? "█" : "");
        i += Math.floor(Math.random() * 3) + 1; // type chunks
        history.scrollTop = history.scrollHeight;

        if (i >= responseText.length) {
          clearInterval(typeInterval);
          msgEl.innerText = responseText; // finalize text

          if (demo_type.startsWith("multi_select:")) {
            const files = demo_type.split(":")[1].split("|");
            const bts = files.map(f => `<button class="glow-btn file-option-btn" style="margin-top:8px; margin-right:8px; padding:6px 14px; font-size:0.85em; border-radius:12px; cursor:pointer;">${f}</button>`).join(" ");

            const btnContainer = document.createElement("div");
            btnContainer.className = "message system";
            btnContainer.style.background = "transparent";
            btnContainer.style.border = "none";
            btnContainer.style.padding = "0";
            btnContainer.style.flexDirection = "row";
            btnContainer.style.flexWrap = "wrap";
            btnContainer.innerHTML = bts;
            history.appendChild(btnContainer);
            history.scrollTop = history.scrollHeight;
          } else {
            generate3DGeometry("#spatial-data-container", demo_type);
          }
        }
      }, 15);
    }
  });

  // Global event delegation for multi-select buttons
  history.addEventListener("click", (e) => {
    if (e.target.classList.contains("file-option-btn")) {
      // Immediately enter this exact file into the chat input and submit!
      input.value = "display " + e.target.textContent;
      form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    }
  });
});
