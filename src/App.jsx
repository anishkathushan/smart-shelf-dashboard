import { useEffect, useRef, useState } from "react";
import { ref, onValue } from "firebase/database";
import { database } from "./firebase";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import "./App.css";

function App() {
  const [level1, setLevel1] = useState(0);
  const [level2, setLevel2] = useState(0);
  const [history, setHistory] = useState([]);

  const previousCounts = useRef(null);

  const formatTime = () => {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  useEffect(() => {
    const savedHistory = localStorage.getItem("smartShelfHistory");

    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    const shelfRef = ref(database, "Smart_shelf");

    const unsubscribe = onValue(shelfRef, (snapshot) => {
      if (!snapshot.exists()) return;

      const data = snapshot.val();

      const newLevel1 = Number(data.Level_1?.item_count || 0);
      const newLevel2 = Number(data.Level_2?.item_count || 0);

      setLevel1(newLevel1);
      setLevel2(newLevel2);

      const currentCounts = {
        level_1: newLevel1,
        level_2: newLevel2,
      };

      if (previousCounts.current === null) {
        previousCounts.current = currentCounts;

        setHistory((oldHistory) => {
          if (oldHistory.length > 0) return oldHistory;

          const firstPoint = {
            time: formatTime(),
            level_1: newLevel1,
            level_2: newLevel2,
          };

          const updatedHistory = [firstPoint];
          localStorage.setItem("smartShelfHistory", JSON.stringify(updatedHistory));
          return updatedHistory;
        });

        return;
      }

      const changed =
        previousCounts.current.level_1 !== newLevel1 ||
        previousCounts.current.level_2 !== newLevel2;

      if (changed) {
        previousCounts.current = currentCounts;

        setHistory((oldHistory) => {
          const newPoint = {
            time: formatTime(),
            level_1: newLevel1,
            level_2: newLevel2,
          };

          const updatedHistory = [...oldHistory, newPoint].slice(-10);

          localStorage.setItem("smartShelfHistory", JSON.stringify(updatedHistory));

          return updatedHistory;
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const total = level1 + level2;

  const historyData =
    history.length > 0
      ? history
      : [
          {
            time: "Now",
            level_1: level1,
            level_2: level2,
          },
        ];

  const renderBottles = (count) => {
    const visibleCount = Math.min(count, 20);

    return (
      <div className="bottle-grid">
        {Array.from({ length: visibleCount }).map((_, index) => (
          <span key={index} className="bottle-icon">
            🧴
          </span>
        ))}
        {count > 20 && <span className="more-bottles">+{count - 20}</span>}
      </div>
    );
  };

  return (
    <div className="dashboard">
      <div className="hero">
        <div>
          <p className="tag">Smart Cosmetic Shelf</p>
          <h1>Live Bottle Count Dashboard</h1>
        </div>

        <div className="total-card">
          <span className="large-icon">🧴</span>
          <div>
            <p>Total Bottles</p>
            <h2>{total}</h2>
          </div>
        </div>
      </div>

      <div className="cards">
        <div className="shelf-card">
          <div className="card-header">
            <div>
              <p className="level-label">Upper Shelf Level</p>
              <h2>Level 1</h2>
            </div>
            <span className="count-badge">{level1}</span>
          </div>

          {renderBottles(level1)}
        </div>

        <div className="shelf-card">
          <div className="card-header">
            <div>
              <p className="level-label">Lower Shelf Level</p>
              <h2>Level 2</h2>
            </div>
            <span className="count-badge">{level2}</span>
          </div>

          {renderBottles(level2)}
        </div>
      </div>

      <div className="graphs">
        <div className="graph-card">
          <h2>Level 1 Bottle Count</h2>
          <p>Recent 10 readings stored in browser</p>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="level_1"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="graph-card">
          <h2>Level 2 Bottle Count</h2>
          <p>Recent 10 readings stored in browser</p>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="level_2"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default App;