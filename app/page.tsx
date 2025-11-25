"use client";

import { useState, useEffect, useRef } from "react";

// --- 1. SETUP: The Coins we want to watch ---
const TARGET_ASSETS = ["BTC", "ETH", "SOL", "AVAX", "ARB"];

// --- 2. SETUP: Mock Safety Scores ---
// (We use this because we don't have the real API key yet)
const MOCK_SCORES: Record<string, number> = {
  BTC: 92, // High Safety
  ETH: 88, // High Safety
  SOL: 75, // Medium Safety
  AVAX: 65, // Medium Safety
  ARB: 45, // Low Safety
};

export default function Watchtower() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // This keeps track of previous prices to see if they went Up or Down
  const prevPricesRef = useRef<Record<string, number>>({});

  // --- 3. FUNCTION: Get Data from Hyperliquid API ---
  // --- 3. FUNCTION: Get Data from Hyperliquid API ---
  const fetchMarketData = async () => {
    try {
      // Fetching from Hyperliquid (Public API)
      const response = await fetch("https://api.hyperliquid.xyz/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "metaAndAssetCtxs" }),
      });

      const data = await response.json();
      
      // FIX: The universe is inside an object, so we access .universe
      const universe = data[0].universe; 
      const ctxs = data[1]; // Prices are in the second item

      const processedData: any[] = [];

      // Filter to find only our 5 target coins
      universe.forEach((u: any, index: number) => {
        const symbol = u.name;
        if (TARGET_ASSETS.includes(symbol)) {
          // Check if we have price data for this asset
          const assetCtx = ctxs[index];
          if (assetCtx) {
            const price = parseFloat(assetCtx.markPx);
            const dayOpen = parseFloat(assetCtx.prevDayPx);
            
            // Calculate 24 Hour Change
            const change24h = ((price - dayOpen) / dayOpen) * 100;
            
            // Get the Safety Score
            const safetyScore = MOCK_SCORES[symbol] || 50;
  
            processedData.push({
              symbol,
              price,
              prevPrice: prevPricesRef.current[symbol] || price,
              change24h,
              safetyScore,
            });
  
            // Save price for next update
            prevPricesRef.current[symbol] = price;
          }
        }
      });

      setAssets(processedData);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  // --- 4. EFFECT: Run this every 2.5 seconds ---
  useEffect(() => {
    fetchMarketData(); // Run once immediately
    const interval = setInterval(fetchMarketData, 2500); // Then run every 2.5s
    return () => clearInterval(interval);
  }, []);

  // --- 5. THE DESIGN (HTML) ---
  return (
    <main className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        
        {/* Title Header */}
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Watchtower
          </h1>
          <p className="text-gray-400 mt-2">Live Hyperliquid Prices & Safety Ratings</p>
        </header>

        {/* Loading State */}
        {loading && (
          <div className="text-center text-xl text-blue-400 animate-pulse">
            Connecting to Live Feed...
          </div>
        )}

        {/* The Grid of Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {!loading &&
            assets.map((asset) => (
              <AssetCard key={asset.symbol} asset={asset} />
            ))}
        </div>
      </div>
    </main>
  );
}

// --- 6. COMPONENT: The Individual Card Design ---
function AssetCard({ asset }: { asset: any }) {
  // Check if price is Up or Down
  const isPriceUp = asset.price > asset.prevPrice;
  const isPriceDown = asset.price < asset.prevPrice;
  
  // Check if Volatility is high (drop > 5%)
  const isVolatile = asset.change24h < -5;

  // Determine Color for Safety Score
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-400 border-green-400/30 bg-green-400/10";
    if (score >= 60) return "text-yellow-400 border-yellow-400/30 bg-yellow-400/10";
    return "text-red-500 border-red-500/30 bg-red-500/10";
  };

  return (
    <div className="relative bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-xl hover:border-gray-500 transition-all">
      
      {/* Volatility Badge (Only shows if crashing) */}
      {isVolatile && (
        <span className="absolute top-3 right-3 bg-red-600/20 text-red-400 text-xs font-bold px-2 py-1 rounded-full border border-red-600 animate-pulse">
          ⚠️ High Volatility
        </span>
      )}

      {/* Asset Name and Score */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">{asset.symbol}</h2>
        
        <div className={`flex flex-col items-end px-3 py-1 rounded-lg border ${getScoreColor(asset.safetyScore)}`}>
          <span className="text-xs font-semibold uppercase opacity-80">Safety</span>
          <span className="text-lg font-bold">{asset.safetyScore}</span>
        </div>
      </div>

      {/* Price Section */}
      <div className="mt-4">
        <p className="text-gray-400 text-sm">Live Price</p>
        <div className="flex items-baseline gap-3">
          <span
            className={`text-3xl font-mono font-medium transition-colors duration-300 ${
              isPriceUp ? "text-green-400" : isPriceDown ? "text-red-400" : "text-white"
            }`}
          >
            ${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
          </span>
          
          {/* Percentage Change */}
          <span className={`text-sm font-medium ${asset.change24h >= 0 ? "text-green-500" : "text-red-500"}`}>
            {asset.change24h > 0 ? "+" : ""}
            {asset.change24h.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
}