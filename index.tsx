import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';

/**
 * Utility: Format Currency
 * formats numbers to Bengali/Indian locale or standard US based on preference.
 */
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 2
  }).format(amount);
};

/**
 * ==========================================
 * CALCULATOR LOGIC (with Bengali Comments)
 * ==========================================
 */

/**
 * EMI Calculator Logic
 * সূত্র: P * r * (1+r)^n / ((1+r)^n - 1)
 * @param {number} p - Principal (আসল)
 * @param {number} r - Annual Interest Rate (বার্ষিক সুদের হার %)
 * @param {number} n - Tenure in months (সময় - মাসে)
 * @returns {object} EMI, Total Payment, Total Interest, Schedule
 */
const calculateEMI = (p: number, r: number, n: number) => {
  // বাংলা: মাসিক সুদের হার বের করা হচ্ছে (বার্ষিক হার / ১২ / ১০০)
  const monthlyRate = r / 12 / 100;
  
  let emi = 0;
  if (r === 0) {
    emi = p / n;
  } else {
    // বাংলা: ইএমআই এর সূত্র প্রয়োগ
    emi = p * monthlyRate * Math.pow(1 + monthlyRate, n) / (Math.pow(1 + monthlyRate, n) - 1);
  }

  const totalPayment = emi * n;
  const totalInterest = totalPayment - p;

  // বাংলা: ঋণ পরিশোধের তালিকা (Amortization Schedule) তৈরি
  let balance = p;
  const schedule = [];
  for (let i = 1; i <= n; i++) {
    const interestPayment = balance * monthlyRate;
    const principalPayment = emi - interestPayment;
    balance -= principalPayment;
    
    // শুধু প্রথম ১ বছর বা ছোট লোনের জন্য পুরোটা রাখা যেতে পারে, এখানে সব রাখছি
    schedule.push({
      month: i,
      emi: emi,
      interest: interestPayment,
      principal: principalPayment,
      balance: Math.max(0, balance)
    });
  }

  return { emi, totalPayment, totalInterest, schedule };
};

/**
 * Present Value (PV) Logic
 * সূত্র: PV = FV / (1 + r/m)^(n*m)
 * @param {number} fv - Future Value (ভবিষ্যৎ মূল্য)
 * @param {number} r - Annual Rate % (বার্ষিক হার)
 * @param {number} n - Years (বছর)
 * @param {number} m - Compounding Frequency (বছরে কতবার চক্রবৃদ্ধি হয়)
 */
const calculatePV = (fv: number, r: number, n: number, m: number = 1) => {
  // বাংলা: সুদের হার দশমিকে রূপান্তর (r/100)
  const rateDecimal = r / 100;
  // বাংলা: বর্তমান মূল্য বের করার সূত্র
  const pv = fv / Math.pow(1 + rateDecimal / m, n * m);
  return pv;
};

/**
 * Future Value (FV) Logic
 * সূত্র: FV = PV * (1+r)^n + PMT * ... (Series)
 * @param {number} pv - Present Value/Lump Sum (বর্তমান জমা)
 * @param {number} pmt - Periodic Contribution (পর্যায়ক্রমিক জমা)
 * @param {number} r - Annual Rate % (বার্ষিক হার)
 * @param {number} n - Years (বছর)
 * @param {number} m - Compounding Freq (চক্রবৃদ্ধি সংখ্যা/বছর)
 */
const calculateFV = (pv: number, pmt: number, r: number, n: number, m: number = 1) => {
  const rateDecimal = r / 100;
  const periods = n * m;
  const ratePerPeriod = rateDecimal / m;

  // বাংলা: এককালীন জমার ভবিষ্যৎ মূল্য
  const fvLumpSum = pv * Math.pow(1 + ratePerPeriod, periods);
  
  // বাংলা: পর্যায়ক্রমিক জমার (SIP) ভবিষ্যৎ মূল্য
  let fvSeries = 0;
  if (pmt > 0 && r > 0) {
    fvSeries = pmt * (Math.pow(1 + ratePerPeriod, periods) - 1) / ratePerPeriod;
  } else if (pmt > 0 && r === 0) {
    fvSeries = pmt * periods;
  }

  const totalFV = fvLumpSum + fvSeries;
  const totalInvested = pv + (pmt * periods);
  const totalInterest = totalFV - totalInvested;

  return { fv: totalFV, totalInvested, totalInterest };
};


/**
 * ==========================================
 * REACT COMPONENTS
 * ==========================================
 */

const InfoIcon = ({ text }: { text: string }) => (
  <span className="tooltip-icon" data-tooltip={text}>?</span>
);

// --- EMI Component ---
const EMICalculator = () => {
  const [principal, setPrincipal] = useState<number | ''>(100000);
  const [rate, setRate] = useState<number | ''>(10);
  const [years, setYears] = useState<number | ''>(2);
  const [result, setResult] = useState<any>(null);

  const handleCalculate = () => {
    if (!principal || !rate || !years) return;
    const p = Number(principal);
    const r = Number(rate);
    const y = Number(years);
    
    if (p < 0 || r < 0 || y <= 0) return;
    const res = calculateEMI(p, r, y * 12);
    setResult(res);
  };

  const downloadCSV = () => {
    if (!result || !result.schedule) return;
    const headers = "Month,EMI,Interest,Principal,Balance\n";
    const rows = result.schedule.map((row: any) => 
      `${row.month},${row.emi.toFixed(2)},${row.interest.toFixed(2)},${row.principal.toFixed(2)},${row.balance.toFixed(2)}`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'amortization_schedule.csv';
    a.click();
  };

  return (
    <div className="calculator-grid">
      <div className="input-section">
        <div className="form-group">
          <label>Loan Amount (Principal) <InfoIcon text="The total amount you want to borrow" /></label>
          <input 
            type="number" 
            placeholder="e.g. 500000"
            value={principal} 
            onChange={(e) => setPrincipal(e.target.value === '' ? '' : Number(e.target.value))} 
          />
          {Number(principal) < 0 && <span className="error-msg">Amount cannot be negative</span>}
        </div>
        <div className="form-group">
          <label>Interest Rate (% per annum)</label>
          <input 
            type="number" 
            placeholder="e.g. 9.5"
            value={rate} 
            onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))} 
          />
        </div>
        <div className="form-group">
          <label>Tenure (Years)</label>
          <input 
            type="number" 
            placeholder="e.g. 5"
            value={years} 
            onChange={(e) => setYears(e.target.value === '' ? '' : Number(e.target.value))} 
          />
        </div>
        <button className="btn btn-primary btn-full" onClick={handleCalculate}>Calculate EMI</button>
      </div>

      <div className="result-section">
        {result ? (
          <div className="result-box">
            <span className="result-label">Monthly EMI</span>
            <div className="result-value">{formatCurrency(result.emi)}</div>
            
            <div className="breakdown">
              <div className="breakdown-row">
                <span>Total Payment</span>
                <strong>{formatCurrency(result.totalPayment)}</strong>
              </div>
              <div className="breakdown-row">
                <span>Total Interest</span>
                <strong>{formatCurrency(result.totalInterest)}</strong>
              </div>
            </div>
            
            <div style={{marginTop: '1.5rem'}}>
               <button className="btn btn-secondary btn-full" onClick={downloadCSV}>
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                 Download Schedule
               </button>
            </div>
          </div>
        ) : (
          <div style={{textAlign: 'center', color: 'var(--text-light)'}}>
            <p>Enter loan details to see your repayment plan.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// --- PV Component ---
const PVCalculator = () => {
  const [fv, setFv] = useState<number | ''>(100000);
  const [rate, setRate] = useState<number | ''>(8);
  const [years, setYears] = useState<number | ''>(5);
  const [pv, setPv] = useState<number | null>(null);

  const calculate = () => {
    if(!fv || !rate || !years) return;
    setPv(calculatePV(Number(fv), Number(rate), Number(years)));
  };

  return (
    <div className="calculator-grid">
      <div className="input-section">
        <div className="form-group">
          <label>Target Future Value <InfoIcon text="Amount you want to have in the future" /></label>
          <input type="number" value={fv} onChange={(e) => setFv(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Discount Rate (%)</label>
          <input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Time Period (Years)</label>
          <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} />
        </div>
        <button className="btn btn-primary btn-full" onClick={calculate}>Calculate PV</button>
      </div>

      <div className="result-section">
        {pv ? (
        <div className="result-box">
          <span className="result-label">Present Value</span>
          <div className="result-value">{formatCurrency(pv)}</div>
          <div className="breakdown">
              <p style={{fontSize: '0.9rem', color: 'var(--text-secondary)'}}>
                  To reach <strong>{formatCurrency(Number(fv))}</strong> in {years} years at {rate}%, invest this amount today.
              </p>
          </div>
        </div>
        ) : (
            <div style={{textAlign: 'center', color: 'var(--text-light)'}}>
            <p>Calculate how much you need to invest today.</p>
            </div>
        )}
      </div>
    </div>
  );
};

// --- FV Component ---
const FVCalculator = () => {
  const [pv, setPv] = useState<number | ''>(10000);
  const [contribution, setContribution] = useState<number | ''>(5000);
  const [rate, setRate] = useState<number | ''>(12);
  const [years, setYears] = useState<number | ''>(10);
  const [result, setResult] = useState<any>(null);

  const calculate = () => {
    if (pv === '' || contribution === '' || rate === '' || years === '') return;
    // Assuming monthly contribution if entered
    setResult(calculateFV(Number(pv), Number(contribution), Number(rate), Number(years), 12)); 
  };

  return (
    <div className="calculator-grid">
      <div className="input-section">
        <div className="form-group">
          <label>Initial Investment (Lump Sum)</label>
          <input type="number" value={pv} onChange={(e) => setPv(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Monthly Contribution <InfoIcon text="Amount you add every month" /></label>
          <input type="number" value={contribution} onChange={(e) => setContribution(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Annual Interest Rate (%)</label>
          <input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Duration (Years)</label>
          <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} />
        </div>
        <button className="btn btn-primary btn-full" onClick={calculate}>Calculate Future Value</button>
      </div>

      <div className="result-section">
        {result ? (
          <div className="result-box">
            <span className="result-label">Future Value</span>
            <div className="result-value">{formatCurrency(result.fv)}</div>
            <div className="breakdown">
                <div className="breakdown-row">
                    <span>Total Invested</span>
                    <strong>{formatCurrency(result.totalInvested)}</strong>
                </div>
                <div className="breakdown-row">
                    <span>Interest Earned</span>
                    <strong style={{color: 'var(--success)'}}>{formatCurrency(result.totalInterest)}</strong>
                </div>
            </div>
          </div>
        ) : <div style={{textAlign: 'center', color: 'var(--text-light)'}}><p>See how your money grows over time.</p></div>}
      </div>
    </div>
  );
};

// --- Main App Component ---
const App = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div>
      {/* Navigation */}
      <header>
        <div className="nav-container">
          <div className="brand">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            Simple Finance
          </div>
          
          <button className="menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? '✕' : '☰'}
          </button>

          <nav className={`nav-links ${mobileMenuOpen ? 'mobile-menu-visible' : ''}`}>
             <button className={activeTab === 'home' ? 'active' : ''} onClick={() => scrollToSection('home')}>Home</button>
             <button className={activeTab === 'emi' ? 'active' : ''} onClick={() => scrollToSection('emi')}>EMI Calculator</button>
             <button className={activeTab === 'pv' ? 'active' : ''} onClick={() => scrollToSection('pv')}>PV Calculator</button>
             <button className={activeTab === 'fv' ? 'active' : ''} onClick={() => scrollToSection('fv')}>FV Calculator</button>
             <button className={activeTab === 'about' ? 'active' : ''} onClick={() => scrollToSection('about')}>About</button>
          </nav>
        </div>
      </header>

      <main>
        {/* Home Overview */}
        <section id="home">
            <div style={{textAlign: 'center', padding: '6rem 1rem 4rem'}}>
                <h1 style={{marginBottom: '1.5rem'}}>Master Your Financial Future</h1>
                <p style={{fontSize: '1.25rem', maxWidth: '600px', margin: '0 auto 2.5rem', lineHeight: '1.6'}}>
                    Professional tools to calculate loans, investments, and time-value of money. accurate, free, and privacy-focused.
                </p>
                <div style={{display: 'flex', gap: '1rem', justifyContent: 'center'}}>
                    <button className="btn btn-primary" onClick={() => scrollToSection('emi')}>Start Calculating</button>
                </div>
            </div>
        </section>

        {/* EMI Section */}
        <section id="emi">
            <h2>EMI Calculator</h2>
            <div className="card">
                <EMICalculator />
            </div>
        </section>

        {/* PV Section */}
        <section id="pv">
            <h2>Present Value (PV)</h2>
            <div className="card">
                <p style={{marginBottom: '2rem'}}>
                    Calculate the current worth of a future sum of money or stream of cash flows given a specific rate of return.
                </p>
                <PVCalculator />
            </div>
        </section>

        {/* FV Section */}
        <section id="fv">
            <h2>Future Value (FV)</h2>
            <div className="card">
                <p style={{marginBottom: '2rem'}}>
                    Determine the value of a current asset at a future date based on an assumed growth rate.
                </p>
                <FVCalculator />
            </div>
        </section>

        {/* About Section */}
        <section id="about">
            <h2>About & How It Works</h2>
            <div className="card">
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem'}}>
                    <div>
                        <h3>EMI (Equated Monthly Installment)</h3>
                        <p style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                            Calculates fixed payments for loans. Formula: <code>P * r * (1+r)^n / ((1+r)^n - 1)</code>. Use this to plan your home or car loans.
                        </p>
                    </div>
                    <div>
                        <h3>Present Value (PV)</h3>
                        <p style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                           Determines how much you need to invest today to reach a specific goal. Formula: <code>PV = FV / (1 + r)^n</code>.
                        </p>
                    </div>
                    <div>
                        <h3>Future Value (FV)</h3>
                        <p style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                            Projects how much your investment will grow. Crucial for retirement planning and savings goals.
                        </p>
                    </div>
                </div>
                <div style={{marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                    <p>All calculations are performed locally on your device. No data is sent to any server.</p>
                </div>
            </div>
        </section>
      </main>

      <footer>
        <p>© 2024 Simple Finance. Built for educational and professional use.</p>
      </footer>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);