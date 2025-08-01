import React, { useState, useEffect, useRef } from 'react';

// Komponen untuk ikon (Download, Upload, Ping)
const Icon = ({ children }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '12px' }}>{children}</svg>
);
const DownloadIcon = () => <Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Icon>;
const UploadIcon = () => <Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 5 17 10" /><line x1="12" y1="5" x2="12" y2="17" /></Icon>;
const PingIcon = () => <Icon><path d="M20.94 11a9 9 0 1 1-3.79-6.84" /><path d="M22 2 11 13" /></Icon>;

// Komponen utama SpeedTest
const SpeedTest = () => {
  // State untuk menyimpan hasil tes
  const [result, setResult] = useState({
    ping: '--',
    jitter: '--',
    dl: '--',
    ul: '--',
    ip: '...',
  });

  // State untuk mengontrol status UI
  const [isTesting, setIsTesting] = useState(false);
  const [testStage, setTestStage] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  // State untuk daftar server dan server yang dipilih
  const [serverList, setServerList] = useState([]);
  const [selectedServer, setSelectedServer] = useState(null);
  const [selectedServerIndex, setSelectedServerIndex] = useState("");

  // Ref untuk menyimpan instance speedtest
  const speedtestRef = useRef(null);

  // useEffect untuk memuat skrip dan menyiapkan daftar server
  useEffect(() => {
    const loadScript = () => {
        if (window.Speedtest) {
            setIsScriptLoaded(true);
            return;
        }
        const script = document.createElement('script');
        script.src = "/speedtest.js";
        script.async = true;
        script.onload = () => {
            console.log("✅ Skrip LibreSpeed (speedtest.js) berhasil dimuat.");
            setIsScriptLoaded(true);
        };
        script.onerror = () => {
            console.error("❌ Gagal memuat skrip speedtest.js.");
            setError("Gagal memuat library speedtest.js.");
        };
        document.body.appendChild(script);
    };
    
    loadScript();

    // 👉 PERBAIKAN FINAL: Daftar server publik terkurasi, fokus di Pulau Jawa
    const servers = [
        { name: 'Citra.net, Surabaya, ID', server: '//speedtest.citra.net.id/', dlURL: 'garbage.php', ulURL: 'empty.php', pingURL: 'empty.php', getIpURL: 'getIP.php' },
        { name: 'CBN, Jakarta, ID', server: '//speedtest.cbn.id/', dlURL: 'garbage.php', ulURL: 'empty.php', pingURL: 'empty.php', getIpURL: 'getIP.php' },
        { name: 'MyRepublic, Palembang, ID', server: '//speedtest.palembang.myrepublic.net.id/', dlURL: 'garbage.php', ulURL: 'empty.php', pingURL: 'empty.php', getIpURL: 'getIP.php' },
        { name: 'MyRepublic, Singapore, SG', server: '//speedtest.myrepublic.net.sg/', dlURL: 'garbage.php', ulURL: 'empty.php', pingURL: 'empty.php', getIpURL: 'getIP.php' }
    ];
    setServerList(servers);
    
    // 👉 PERBAIKAN: Otomatis pilih server pertama (Surabaya)
    if (servers.length > 0) {
        setSelectedServer(servers[0]);
        setSelectedServerIndex("0");
    }

  }, []);

  // Fungsi untuk memformat angka
  const format = (d) => {
    d = Number(d);
    if (!d || d === 0) return '...';
    if (d < 10) return d.toFixed(2);
    if (d < 100) return d.toFixed(1);
    return d.toFixed(0);
  };

  // Fungsi untuk menangani perubahan pilihan server
  const handleServerChange = (event) => {
    const serverIndex = event.target.value;
    setSelectedServerIndex(serverIndex);
    if (serverIndex) {
        setSelectedServer(serverList[serverIndex]);
    } else {
        setSelectedServer(null);
    }
  };

  // Fungsi utama untuk memulai tes
  const startTest = () => {
    if (!isScriptLoaded) {
      setError("Library speedtest belum siap.");
      return;
    }
    if (!selectedServer) {
      setError("Silakan pilih server pengujian terlebih dahulu.");
      return;
    }

    setIsTesting(true);
    setProgress(0);
    setError(null);
    setResult({ ping: '...', jitter: '...', dl: '...', ul: '...', ip: '...' });

    speedtestRef.current = new window.Speedtest();
    const s = speedtestRef.current;
    
    s.setSelectedServer(selectedServer);

    s.onupdate = (data) => {
      let currentStage = '';
      if (data.testState === 1) { currentStage = 'Download'; setProgress(data.dlProgress * 100); }
      else if (data.testState === 2) { currentStage = 'Upload'; setProgress(data.ulProgress * 100); }
      else if (data.testState === 3) { currentStage = 'Ping'; setProgress(0); }
      setTestStage(currentStage);
      setResult({ ping: format(data.pingStatus), jitter: format(data.jitterStatus), dl: format(data.dlStatus), ul: format(data.ulStatus), ip: data.clientIp });
    };

    s.onend = (aborted) => {
      setIsTesting(false);
      setTestStage(aborted ? 'Cancelled' : 'Finished');
      setProgress(100);
      if (!aborted && s.data) {
        console.log('Final Result:', s.data);
      } else if (!s.data) {
        setError("Tes gagal menghasilkan data yang valid. Coba server lain.");
      }
    };

    s.start();
  };

  // Fungsi untuk membatalkan tes
  const abortTest = () => {
    if (speedtestRef.current) {
      speedtestRef.current.abort();
    }
    setIsTesting(false);
    setResult({ ping: '--', jitter: '--', dl: '--', ul: '--', ip: '...' });
    setTestStage('');
    setError(null);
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
            <h1 style={styles.title}>Internet Speed Test (Full React)</h1>
            <p style={styles.subtitle}>Your IP: {result.ip}</p>
        </div>

        {!isTesting && (
            <div style={styles.serverSelector}>
                <select onChange={handleServerChange} style={styles.select} value={selectedServerIndex}>
                    <option value="" disabled>-- Pilih Server --</option>
                    {serverList.map((server, index) => (
                        <option key={index} value={index}>
                            {server.name}
                        </option>
                    ))}
                </select>
            </div>
        )}

        <div style={styles.gaugeSection}>
            {isTesting ? <Speedometer value={progress} currentSpeed={testStage === 'Download' ? result.dl : result.ul} /> : <div style={{height: 220}} />}
        </div>
        {isTesting && !error && (
          <div style={styles.statusBox}>
            <span>Status: {testStage}</span>
          </div>
        )}
        {error && (<div style={styles.errorBox}>{error}</div>)}
        <div style={styles.resultsGrid}>
          <div style={styles.resultItem}><PingIcon /><div><span style={styles.resultLabel}>Ping</span><span style={styles.resultValue}>{result.ping} <small>ms</small></span></div></div>
          <div style={styles.resultItem}><DownloadIcon /><div><span style={styles.resultLabel}>Download</span><span style={styles.resultValue}>{result.dl} <small>Mbps</small></span></div></div>
          <div style={styles.resultItem}><UploadIcon /><div><span style={styles.resultLabel}>Upload</span><span style={styles.resultValue}>{result.ul} <small>Mbps</small></span></div></div>
        </div>
        <div style={styles.buttonContainer}>
          {!isTesting ? (
            <button style={(isScriptLoaded && selectedServer) ? styles.startButton : styles.disabledButton} onClick={startTest} disabled={!isScriptLoaded || !selectedServer}>
              {isScriptLoaded ? 'Start Test' : 'Loading Library...'}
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
  subtitle: { color: '#A0AEC0', fontSize: '1.2rem', margin: 0 },
  serverSelector: {
    margin: '15px 0',
  },
  select: {
    padding: '10px 15px',
    fontSize: '1rem',
    backgroundColor: '#2D3748',
    color: '#E2E8F0',
    border: '1px solid #4A5568',
    borderRadius: '8px',
  },
  gaugeSection: { display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minHeight: '220px' },
  statusBox: { display: 'flex', justifyContent: 'center', width: '100%', maxWidth: '400px', backgroundColor: 'rgba(74, 85, 104, 0.5)', padding: '10px 20px', borderRadius: '8px', margin: '10px 0', fontSize: '1.1rem' },
  errorBox: { width: '100%', maxWidth: '450px', backgroundColor: 'rgba(229, 62, 62, 0.3)', border: '1px solid #E53E3E', color: '#FED7D7', padding: '15px 20px', borderRadius: '8px', margin: '10px 0', fontSize: '1rem' },
  resultsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px', width: '100%', maxWidth: '800px', margin: '15px 0' },
  resultItem: { display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2D3748', padding: '20px', borderRadius: '10px' },
  resultLabel: { display: 'block', fontSize: '1rem', color: '#A0AEC0' },
  resultValue: { display: 'block', fontSize: '2rem', fontWeight: 'bold' },
  buttonContainer: { width: '100%', paddingTop: '10px' },
  startButton: { backgroundColor: '#4299E1', color: 'white', border: 'none', padding: '18px 45px', fontSize: '1.5rem', borderRadius: '50px', cursor: 'pointer', transition: 'background-color 0.3s, transform 0.2s' },
  stopButton: { backgroundColor: '#E53E3E', color: 'white', border: 'none', padding: '18px 45px', fontSize: '1.5rem', borderRadius: '50px', cursor: 'pointer', transition: 'background-color 0.3s, transform 0.2s' },
  disabledButton: { backgroundColor: '#4A5568', color: '#A0AEC0', border: 'none', padding: '18px 45px', fontSize: '1.5rem', borderRadius: '50px', cursor: 'not-allowed' },
};

export default SpeedTest;
