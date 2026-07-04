import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { Droplets, ThermometerSun, FlaskRoundIcon as Flask, Info, RefreshCw, Calendar, Sprout } from "lucide-react"
import MoistureSVGChart from "./Graph/moisture"
import TemperatureSVGChart from "./Graph/tempature"
import PhSVGChart from "./Graph/ph"
import AllSVGChart from "./Graph/all"
import SoilGauge from "./Graph/soil-gauge"
import "../styles/Dashboard/FarmInfoDashboard/farminformation.css"

// Blynk API configuration
const BLYNK_TOKEN = "PBrw14c3z0O1biZJaH258X9MGpW-FnCE"
const BLYNK_BASE_URL = "https://blr1.blynk.cloud/external/api/get"

// Sensor API endpoints mapping
const sensorEndpoints = {
  airTemperature: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V0`,
  airHumidity: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V1`,
  soilMoisture: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V2`,
  soilTemperature: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V3`,
  soilEC: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V4`,
  soilPH: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V5`,
  nitrogen: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V6`,
  phosphorus: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V7`,
  potassium: `${BLYNK_BASE_URL}?token=${BLYNK_TOKEN}&V8`,
}

// Fetch sensor data from Blynk API
const fetchSensorData = async () => {
  try {
    const responses = await Promise.all([
      fetch(sensorEndpoints.airTemperature),
      fetch(sensorEndpoints.airHumidity),
      fetch(sensorEndpoints.soilMoisture),
      fetch(sensorEndpoints.soilTemperature),
      fetch(sensorEndpoints.soilEC),
      fetch(sensorEndpoints.soilPH),
      fetch(sensorEndpoints.nitrogen),
      fetch(sensorEndpoints.phosphorus),
      fetch(sensorEndpoints.potassium),
    ])

    const data = await Promise.all(responses.map(res => res.json()))
    
    return {
      airTemperature: parseFloat(data[0] || 0),
      airHumidity: parseFloat(data[1] || 0),
      moisture: parseFloat(data[2] || 0),
      temperature: parseFloat(data[3] || 0),
      soilEC: parseFloat(data[4] || 0),
      ph: parseFloat(data[5] || 0),
      nitrogen: parseFloat(data[6] || 0),
      phosphorus: parseFloat(data[7] || 0),
      potassium: parseFloat(data[8] || 0),
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching sensor data:', error)
    // Fallback to default values
    return {
      moisture: 65,
      temperature: 22,
      ph: 6.5,
      airTemperature: 25,
      airHumidity: 60,
      soilEC: 1.2,
      nitrogen: 45,
      phosphorus: 30,
      potassium: 25,
      lastUpdated: new Date().toISOString(),
    }
  }
}

// Responsive chart container component
function ResponsiveChartContainer({ selectedChart }) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const containerRef = useRef(null)

  useEffect(() => {
    function updateSize() {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth
        const height = 300
        setDimensions({ width, height })
      }
    }
    updateSize()
    window.addEventListener("resize", updateSize)
    return () => window.removeEventListener("resize", updateSize)
  }, [])

  return (
    <div ref={containerRef} style={{ width: "100%", height: dimensions.height }}>
      {selectedChart === "moisture" && <MoistureSVGChart width={dimensions.width} height={dimensions.height} />}
      {selectedChart === "temperature" && <TemperatureSVGChart width={dimensions.width} height={dimensions.height} />}
      {selectedChart === "ph" && <PhSVGChart width={dimensions.width} height={dimensions.height} />}
      {selectedChart === "all" && <AllSVGChart width={dimensions.width} height={dimensions.height} />}
    </div>
  )
}

export default function FarmerDashboard() {
  const [soilData, setSoilData] = useState({
    moisture: 0,
    temperature: 0,
    ph: 0,
    airTemperature: 0,
    airHumidity: 0,
    soilEC: 0,
    nitrogen: 0,
    phosphorus: 0,
    potassium: 0,
    lastUpdated: new Date().toISOString(),
  })
  const [isLoading, setIsLoading] = useState(false)
  const [selectedChart, setSelectedChart] = useState("moisture")

  // Fetch real sensor data from Blynk API
  const refreshData = async () => {
    setIsLoading(true)
    try {
      const sensorData = await fetchSensorData()
      setSoilData(sensorData)
    } catch (error) {
      console.error('Failed to refresh sensor data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Get suggestions based on soil data
  const getSuggestions = () => {
    const suggestions = []

    if (soilData.moisture < 40) {
      suggestions.push({
        type: "warning",
        title: "Low Soil Moisture",
        description: "Your soil is too dry. Consider watering your crops soon.",
        icon: Droplets,
      })
    } else if (soilData.moisture > 80) {
      suggestions.push({
        type: "warning",
        title: "High Soil Moisture",
        description: "Your soil is too wet. Avoid watering until moisture levels decrease.",
        icon: Droplets,
      })
    }

    if (soilData.temperature < 18) {
      suggestions.push({
        type: "warning",
        title: "Low Soil Temperature",
        description: "Soil temperature is low. Consider using mulch to increase soil temperature.",
        icon: ThermometerSun,
      })
    } else if (soilData.temperature > 28) {
      suggestions.push({
        type: "warning",
        title: "High Soil Temperature",
        description: "Soil temperature is high. Consider providing shade or irrigation.",
        icon: ThermometerSun,
      })
    }

    if (soilData.ph < 5.5) {
      suggestions.push({
        type: "warning",
        title: "Low Soil pH",
        description: "Your soil is too acidic. Consider adding lime to raise pH.",
        icon: Flask,
      })
    } else if (soilData.ph > 7.5) {
      suggestions.push({
        type: "warning",
        title: "High Soil pH",
        description: "Your soil is too alkaline. Consider adding sulfur to lower pH.",
        icon: Flask,
      })
    }

    if (suggestions.length === 0) {
      suggestions.push({
        type: "info",
        title: "Optimal Soil Conditions",
        description: "Your soil conditions are currently optimal for most crops.",
        icon: Info,
      })
    }

    suggestions.push({
      type: "info",
      title: "Scheduled Maintenance",
      description: "Remember to check your irrigation system weekly.",
      icon: Calendar,
    })

    suggestions.push({
      type: "info",
      title: "Crop Rotation",
      description: "Consider rotating crops next season to maintain soil health.",
      icon: Sprout,
    })

    return suggestions
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  const [clientLastUpdated, setClientLastUpdated] = useState("")

  useEffect(() => {
    setClientLastUpdated(formatDate(soilData.lastUpdated))
  }, [soilData.lastUpdated])

  const getStatusColor = (value, type) => {
    if (type === "moisture") {
      if (value < 40 || value > 80) return "status-warning-farminformation"
      return "status-optimal-farminformation"
    } else if (type === "temperature") {
      if (value < 18 || value > 28) return "status-warning-farminformation"
      return "status-optimal-farminformation"
    } else if (type === "ph") {
      if (value < 5.5 || value > 7.5) return "status-warning-farminformation"
      return "status-optimal-farminformation"
    }
    return "status-optimal-farminformation"
  }

  useEffect(() => {
    refreshData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const suggestions = getSuggestions()

  return (
    <div className="dashboard-container-farminformation">
      <div className="container-farminformation">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{ display: "flex", flexDirection: "column", gap: "2rem" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="dashboard-header-farminformation">
              <h1 className="dashboard-title-farminformation">Farmer Dashboard</h1>
              <p className="dashboard-subtitle-farminformation">Monitor your soil conditions and get personalized recommendations.</p>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={refreshData} disabled={isLoading} className="btn-farminformation btn-primary-farminformation">
                <RefreshCw
                  className={isLoading ? "animate-rotate-farminformation" : ""}
                  style={{ marginRight: "8px", width: "16px", height: "16px" }}
                />
                {isLoading ? "Refreshing..." : "Refresh Data"}
              </button>
            </div>
          </div>

          <div className="stats-grid-farminformation">
            {/* Soil Moisture */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Soil Moisture</div>
                  <Droplets className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.moisture.toFixed(1)}%</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.moisture, "moisture")}`}>
                      {soilData.moisture < 40 ? "Low" : soilData.moisture > 80 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Soil Temperature */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Soil Temperature</div>
                  <ThermometerSun className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.temperature.toFixed(1)}°C</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.temperature, "temperature")}`}>
                      {soilData.temperature < 18 ? "Low" : soilData.temperature > 28 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Soil pH */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Soil pH</div>
                  <Flask className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.ph.toFixed(1)} pH</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.ph, "ph")}`}>
                      {soilData.ph < 5.5 ? "Acidic" : soilData.ph > 7.5 ? "Alkaline" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Air Temperature */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Air Temperature</div>
                  <ThermometerSun className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.airTemperature?.toFixed(1) || "0.0"}°C</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.airTemperature, "temperature")}`}>
                      {soilData.airTemperature < 18 ? "Low" : soilData.airTemperature > 28 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Air Humidity */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Air Humidity</div>
                  <Droplets className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.airHumidity?.toFixed(1) || "0.0"}%</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.airHumidity, "moisture")}`}>
                      {soilData.airHumidity < 40 ? "Low" : soilData.airHumidity > 70 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Soil EC */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Soil EC</div>
                  <Flask className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.soilEC?.toFixed(2) || "0.00"} mS/cm</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.soilEC, "moisture")}`}>
                      {soilData.soilEC < 0.5 ? "Low" : soilData.soilEC > 2.0 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Nitrogen */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Nitrogen (N)</div>
                  <Sprout className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.nitrogen?.toFixed(0) || "0"} mg/kg</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.nitrogen, "moisture")}`}>
                      {soilData.nitrogen < 20 ? "Low" : soilData.nitrogen > 60 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Phosphorus */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Phosphorus (P)</div>
                  <Sprout className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.phosphorus?.toFixed(0) || "0"} mg/kg</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.phosphorus, "moisture")}`}>
                      {soilData.phosphorus < 15 ? "Low" : soilData.phosphorus > 40 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Potassium */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.9 }}
            >
              <div className="stat-card-farminformation">
                <div className="stat-header-farminformation">
                  <div className="stat-title-farminformation">Potassium (K)</div>
                  <Sprout className="stat-icon-farminformation" />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="stat-value-farminformation">{soilData.potassium?.toFixed(0) || "0"} mg/kg</div>
                    <div className={`stat-status-farminformation ${getStatusColor(soilData.potassium, "moisture")}`}>
                      {soilData.potassium < 15 ? "Low" : soilData.potassium > 40 ? "High" : "Optimal"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

          </div>

          {/* Chart Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="chart-container-farminformation">
              <div className="chart-header-farminformation">
                <div className="chart-title-farminformation">Soil Data History</div>
                <div className="chart-description-farminformation">Last updated: {clientLastUpdated}</div>
              </div>
              <div className="chart-buttons-farminformation">
                <button
                  className={`chart-button-farminformation ${selectedChart === "moisture" ? "active-farminformation" : ""}`}
                  onClick={() => setSelectedChart("moisture")}
                >
                  Moisture Graph
                </button>
                <button
                  className={`chart-button-farminformation ${selectedChart === "temperature" ? "active-farminformation" : ""}`}
                  onClick={() => setSelectedChart("temperature")}
                >
                  Temperature Graph
                </button>
                <button
                  className={`chart-button-farminformation ${selectedChart === "ph" ? "active-farminformation" : ""}`}
                  onClick={() => setSelectedChart("ph")}
                >
                  pH Graph
                </button>
                <button
                  className={`chart-button-farminformation ${selectedChart === "all" ? "active-farminformation" : ""}`}
                  onClick={() => setSelectedChart("all")}
                >
                  All
                </button>
              </div>
              <ResponsiveChartContainer selectedChart={selectedChart} />
            </div>
          </motion.div>

          {/* Recommendations Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="chart-container-farminformation">
              <div className="chart-header-farminformation">
                <div className="chart-title-farminformation">Recommendations & Alerts</div>
                <div className="chart-description-farminformation">Based on your current soil conditions</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {suggestions.map((suggestion, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 * index }}
                  >
                    <div className={`alert-farminformation alert-${suggestion.type}-farminformation`}>
                      <suggestion.icon style={{ width: "16px", height: "16px" }} />
                      <div>
                        <div style={{ fontWeight: "600", marginBottom: "4px" }}>{suggestion.title}</div>
                        <div>{suggestion.description}</div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
