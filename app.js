const chartContainer = document.getElementById("chart");
const symbolSelect = document.getElementById("symbol");
const intervalSelect = document.getElementById("interval");
const statusEl = document.getElementById("status");
const resetButton = document.getElementById("reset");

const chart = LightweightCharts.createChart(chartContainer, {
  layout: {
    background: { color: "#0d0f14" },
    textColor: "#e2e8f0",
  },
  grid: {
    vertLines: { color: "#1f2435" },
    horzLines: { color: "#1f2435" },
  },
  height: 380,
  rightPriceScale: {
    borderColor: "#1f2435",
  },
  timeScale: {
    borderColor: "#1f2435",
  },
});

const candleSeries = chart.addCandlestickSeries({
  upColor: "#22c55e",
  downColor: "#ef4444",
  wickUpColor: "#22c55e",
  wickDownColor: "#ef4444",
  borderVisible: false,
});

const keyLevelSeries = chart.addLineSeries({
  color: "#8b5cf6",
  lineWidth: 2,
  priceLineVisible: false,
});

const poiSeries = chart.addAreaSeries({
  topColor: "rgba(245, 158, 11, 0.25)",
  bottomColor: "rgba(245, 158, 11, 0.05)",
  lineColor: "rgba(245, 158, 11, 0.6)",
  lineWidth: 1,
});

const vwapSeries = chart.addLineSeries({
  color: "#38bdf8",
  lineWidth: 2,
  lineStyle: 2,
});

const toCandle = (item) => ({
  time: Math.floor(item[0] / 1000),
  open: Number(item[1]),
  high: Number(item[2]),
  low: Number(item[3]),
  close: Number(item[4]),
  volume: Number(item[5]),
});

const sampleData = [
  { time: 1711497600, open: 68200, high: 68950, low: 67500, close: 68450, volume: 1040 },
  { time: 1711501200, open: 68450, high: 69080, low: 68020, close: 68720, volume: 860 },
  { time: 1711504800, open: 68720, high: 69120, low: 68110, close: 68360, volume: 920 },
  { time: 1711508400, open: 68360, high: 68880, low: 67950, close: 68640, volume: 1010 },
  { time: 1711512000, open: 68640, high: 69400, low: 68420, close: 69220, volume: 1330 },
  { time: 1711515600, open: 69220, high: 69850, low: 69100, close: 69790, volume: 1200 },
  { time: 1711519200, open: 69790, high: 70200, low: 69480, close: 69960, volume: 1130 },
  { time: 1711522800, open: 69960, high: 70320, low: 69580, close: 69710, volume: 980 },
  { time: 1711526400, open: 69710, high: 70180, low: 69250, close: 69420, volume: 1080 },
  { time: 1711530000, open: 69420, high: 69940, low: 69040, close: 69810, volume: 1210 },
];

const deriveAnnotations = (data) => {
  const lastCandle = data[data.length - 1];
  const midIndex = Math.floor(data.length / 2);
  const keyLevel = data[midIndex].low;
  const poiLow = data[midIndex - 1]?.low ?? keyLevel;
  const poiHigh = data[midIndex + 1]?.high ?? lastCandle.high;

  keyLevelSeries.setData(
    data.map((item) => ({
      time: item.time,
      value: keyLevel,
    }))
  );

  poiSeries.setData(
    data.map((item) => ({
      time: item.time,
      value: poiHigh,
      baseline: poiLow,
    }))
  );

  const vwapData = [];
  let cumulativePV = 0;
  let cumulativeVolume = 0;

  data.forEach((item) => {
    const typicalPrice = (item.high + item.low + item.close) / 3;
    cumulativePV += typicalPrice * item.volume;
    cumulativeVolume += item.volume;
    vwapData.push({ time: item.time, value: cumulativePV / cumulativeVolume });
  });

  vwapSeries.setData(vwapData);
};

const updateStatus = (message, tone = "neutral") => {
  statusEl.textContent = message;
  statusEl.className = `status ${tone}`;
};

const loadCandles = async () => {
  updateStatus("Loading live candles…");
  const symbol = symbolSelect.value;
  const interval = intervalSelect.value;

  try {
    const response = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=150`
    );
    if (!response.ok) {
      throw new Error("Live data unavailable");
    }
    const raw = await response.json();
    const data = raw.map(toCandle);
    candleSeries.setData(data);
    deriveAnnotations(data);
    updateStatus(`Live data loaded · ${symbol} ${interval.toUpperCase()}`);
  } catch (error) {
    candleSeries.setData(sampleData);
    deriveAnnotations(sampleData);
    updateStatus("Using offline sample data", "warning");
  }
};

symbolSelect.addEventListener("change", loadCandles);
intervalSelect.addEventListener("change", loadCandles);
resetButton.addEventListener("click", () => {
  loadCandles();
});

loadCandles();
