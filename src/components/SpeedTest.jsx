import React, { useState, useRef } from 'react';

// Komponen untuk ikon
const Icon = ({ children, style }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '12px', ...style }}>{children}</svg>
);
const DownloadIcon = () => <Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Icon>;
const UploadIcon = () => <Icon style={{ color: '#4A5568' }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 5 17 10" /><line x1="12" y1="5" x2="12" y2="17" /></Icon>;
const PingIcon = () => <Icon style={{ color: '#4A5568' }}><path d="M20.94 11a9 9 0 1 1-3.79-6.84" /><path d="M22 2 11 13" /></Icon>;


// Komponen utama SpeedTest
const SpeedTest = () => {
  // State untuk menyimpan hasil tes
  const [result, setResult] = useState({
    ping: 'N/A',
    dl: '--',
    ul: 'N/A',
  });

  // State untuk mengontrol status UI
  const [isTesting, setIsTesting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  
  // Ref untuk AbortController
  const abortControllerRef = useRef(null);

  // Fungsi untuk memformat angka
  const format = (d) => {
    d = Number(d);
    if (!d || d === 0) return '...';
    if (d < 10) return d.toFixed(2);
    if (d < 100) return d.toFixed(1);
    return d.toFixed(0);
  };

  // Fungsi utama untuk memulai tes
  const startTest = async () => {
    setIsTesting(true);
    setProgress(0);
    setError(null);
    setResult({ ping: 'N/A', dl: '...', ul: 'N/A' });

    // URL file uji coba (10MB) dari CDN yang andal dengan CORS terbuka
    const testUrl = 'https://cachefly.cachefly.net/10mb.test';
    const startTime = performance.now();
    
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    try {
      const response = await fetch(testUrl + `?t=${new Date().getTime()}`, { signal }); // Tambahkan timestamp untuk mencegah cache
      if (!response.body) {
        throw new Error("ReadableStream not supported in this browser.");
      }

      const reader = response.body.getReader();
      const contentLength = +response.headers.get('Content-Length');
      let receivedLength = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        receivedLength += value.length;
        
        const durationInSeconds = (performance.now() - startTime) / 1000;
        const bitsLoaded = receivedLength * 8;
        const speedBps = bitsLoaded / durationInSeconds;
        const speedMbps = speedBps / 1000 / 1000;

        setResult(prev => ({ ...prev, dl: format(speedMbps) }));
        setProgress((receivedLength / contentLength) * 100);
      }

      const durationInSeconds = (performance.now() - startTime) / 1000;
      const finalSpeed = format((receivedLength * 8) / durationInSeconds / 1000000);
      setResult(prev => ({ ...prev, dl: finalSpeed }));
      console.log(`Final Download Speed: ${finalSpeed} Mbps`);

    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Test cancelled by user.');
        setResult({ ping: 'N/A', dl: '--', ul: 'N/A' });
      } else {
        console.error("Speedtest error:", err);
        setError("Tes gagal. Periksa koneksi internet Anda.");
        setResult({ ping: 'N/A', dl: '--', ul: 'N/A' });
      }
    } finally {
      setIsTesting(false);
    }
  };

  // Fungsi untuk membatalkan tes
  const abortTest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // Komponen Speedometer
  const Speedometer = ({ value, currentSpeed }) => {
    const angle = -90 + (value / 100) * 180;
    const x = 200 + 150 * Math.cos((angle * Math.PI) / 180);
    const y = 190 + 150 * Math.sin((angle * Math.PI) / 180);
    return (
      <div style={{ position: 'relative', width: 400, height: 200, margin: '20px auto' }}>
        <svg width="400" height="200" viewBox="0 0 400 200">
          <path d="M 50 190 A 150 150 0 0 1 350 190" stroke="#4A5568" strokeWidth="20" fill="none" />
          <path d={`M 50 190 A 150 150 0 0 1 ${x} ${y}`} stroke="#4299E1" strokeWidth="20" fill="none" style={{ transition: 'all 0.3s ease' }} />
        </svg>
        <div style={{ position: 'absolute', bottom: '10px', width: '100%', textAlign: 'center', fontSize: '48px', fontWeight: 'bold', color: '#E2E8F0' }}>
          {currentSpeed}
          <span style={{ fontSize: '24px', marginLeft: '10px' }}>Mbps</span>
        </div>
      </div>
    );
  };

  return (
    <div style={styles.main}>
        <div style={styles.header}>
            <h1 style={styles.title}>Internet Speed Test</h1>
        </div>

        <div style={styles.gaugeSection}>
            <Speedometer value={progress} currentSpeed={result.dl} />
        </div>
        
        {error && (<div style={styles.errorBox}>{error}</div>)}

        <div style={styles.resultsGrid}>
          <div style={styles.resultItemDisabled}><PingIcon /><div><span style={styles.resultLabel}>Ping</span><span style={styles.resultValue}>{result.ping}</span></div></div>
          <div style={styles.resultItem}><DownloadIcon /><div><span style={styles.resultLabel}>Download</span><span style={styles.resultValue}>{result.dl} <small>Mbps</small></span></div></div>
          <div style={styles.resultItemDisabled}><UploadIcon /><div><span style={styles.resultLabel}>Upload</span><span style={styles.resultValue}>{result.ul}</span></div></div>
        </div>
        <div style={styles.buttonContainer}>
          {!isTesting ? (
            <button style={styles.startButton} onClick={startTest}>
              Start Test
            </button>
          ) : (
            <button style={styles.stopButton} onClick={abortTest}>Cancel</button>
          )}
        </div>
    </div>
  );
};

const styles = {
  main: { display: 'flex', flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center', width: '100vw', height: '100vh', backgroundColor: '#1A202C', color: '#E2E8F0', fontFamily: 'sans-serif', padding: '20px', boxSizing: 'border-box', textAlign: 'center' },
  header: { width: '100%' },
  title: { margin: '0 0 10px 0', fontSize: '2.5rem' },
  gaugeSection: { display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minHeight: '240px' },
  errorBox: { width: '100%', maxWidth: '450px', backgroundColor: 'rgba(229, 62, 62, 0.3)', border: '1px solid #E53E3E', color: '#FED7D7', padding: '15px 20px', borderRadius: '8px', margin: '10px 0', fontSize: '1rem' },
  resultsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px', width: '100%', maxWidth: '800px', margin: '15px 0' },
  resultItem: { display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2D3748', padding: '20px', borderRadius: '10px' },
  resultItemDisabled: { display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2D3748', padding: '20px', borderRadius: '10px', opacity: 0.4 },
  resultLabel: { display: 'block', fontSize: '1rem', color: '#A0AEC0' },
  resultValue: { display: 'block', fontSize: '2rem', fontWeight: 'bold' },
  buttonContainer: { width: '100%', paddingTop: '10px' },
  startButton: { backgroundColor: '#4299E1', color: 'white', border: 'none', padding: '18px 45px', fontSize: '1.5rem', borderRadius: '50px', cursor: 'pointer', transition: 'background-color 0.3s, transform 0.2s' },
  stopButton: { backgroundColor: '#E53E3E', color: 'white', border: 'none', padding: '18px 45px', fontSize: '1.5rem', borderRadius: '50px', cursor: 'pointer', transition: 'background-color 0.3s, transform 0.2s' },
};

export default SpeedTest;
