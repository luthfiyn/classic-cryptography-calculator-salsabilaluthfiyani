const mod = (n, m) => ((n % m) + m) % m;
const formatInput = (text) => text.toUpperCase().replace(/[^A-Z]/g, '');
const modInverse = (a, m) => {
    for (let x = 1; x < m; x++) {
        if (((a % m) * (x % m)) % m == 1) return x;
    }
    return -1;
};

const vigenere = (text, key, isDecrypt) => {
    text = formatInput(text); key = formatInput(key) || 'A';
    let out = '';
    for (let i = 0, j = 0; i < text.length; i++) {
        let p = text.charCodeAt(i) - 65;
        let k = key.charCodeAt(j % key.length) - 65;
        let c = isDecrypt ? mod(p - k, 26) : mod(p + k, 26);
        out += String.fromCharCode(c + 65);
        j++;
    }
    return out;
};

const affine = (text, a, b, isDecrypt) => {
    text = formatInput(text);
    a = parseInt(a); b = parseInt(b);
    let out = '';
    let aInv = modInverse(a, 26);
    if (isDecrypt && aInv === -1) throw new Error("Nilai 'A' tidak valid karena tidak memiliki invers modulo 26.");
    for (let i = 0; i < text.length; i++) {
        let p = text.charCodeAt(i) - 65;
        let c = isDecrypt ? mod(aInv * (p - b), 26) : mod(a * p + b, 26);
        out += String.fromCharCode(c + 65);
    }
    return out;
};

const playfair = (text, key, isDecrypt) => {
    key = formatInput(key).replace(/J/g, 'I');
    let alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
    let matrix = [];
    let seen = new Set();
    for (let char of key + alphabet) {
        if (!seen.has(char)) { seen.add(char); matrix.push(char); }
    }
    text = formatInput(text).replace(/J/g, 'I');
    if (!isDecrypt) {
        let pairs = [];
        for (let i = 0; i < text.length; i += 2) {
            let c1 = text[i];
            let c2 = text[i + 1];
            if (!c2) { pairs.push(c1 + 'X'); }
            else if (c1 === c2) { pairs.push(c1 + 'X'); i--; } 
            else { pairs.push(c1 + c2); }
        }
        text = pairs.join('');
    }
    let out = '';
    for (let i = 0; i < text.length; i += 2) {
        let c1 = text[i], c2 = text[i + 1];
        let idx1 = matrix.indexOf(c1), idx2 = matrix.indexOf(c2);
        let r1 = Math.floor(idx1 / 5), c1_idx = idx1 % 5;
        let r2 = Math.floor(idx2 / 5), c2_idx = idx2 % 5;
        let n1, n2;
        if (r1 === r2) {
            n1 = matrix[r1 * 5 + mod(c1_idx + (isDecrypt ? -1 : 1), 5)];
            n2 = matrix[r2 * 5 + mod(c2_idx + (isDecrypt ? -1 : 1), 5)];
        } else if (c1_idx === c2_idx) {
            n1 = matrix[mod(r1 + (isDecrypt ? -1 : 1), 5) * 5 + c1_idx];
            n2 = matrix[mod(r2 + (isDecrypt ? -1 : 1), 5) * 5 + c2_idx];
        } else {
            n1 = matrix[r1 * 5 + c2_idx];
            n2 = matrix[r2 * 5 + c1_idx];
        }
        out += n1 + n2;
    }
    return out;
};

const hill3x3 = (text, matrix, isDecrypt) => {
    text = formatInput(text);
    if (text.length === 0) return '';
    while (text.length % 3 !== 0) text += 'X';
    let keyMat = matrix.map(row => row.map(v => mod(parseInt(v || 0), 26)));
    if (isDecrypt) {
        let det = keyMat[0][0] * (keyMat[1][1] * keyMat[2][2] - keyMat[1][2] * keyMat[2][1])
                - keyMat[0][1] * (keyMat[1][0] * keyMat[2][2] - keyMat[1][2] * keyMat[2][0])
                + keyMat[0][2] * (keyMat[1][0] * keyMat[2][1] - keyMat[1][1] * keyMat[2][0]);
        det = mod(det, 26);
        let detInv = modInverse(det, 26);
        if (detInv === -1) throw new Error("Matriks tidak dapat dibalik (Tidak bisa didekripsi).");
        let adj = [
            [
                keyMat[1][1] * keyMat[2][2] - keyMat[1][2] * keyMat[2][1],
                -(keyMat[0][1] * keyMat[2][2] - keyMat[0][2] * keyMat[2][1]),
                keyMat[0][1] * keyMat[1][2] - keyMat[0][2] * keyMat[1][1]
            ],
            [
                -(keyMat[1][0] * keyMat[2][2] - keyMat[1][2] * keyMat[2][0]),
                keyMat[0][0] * keyMat[2][2] - keyMat[0][2] * keyMat[2][0],
                -(keyMat[0][0] * keyMat[1][2] - keyMat[0][2] * keyMat[1][0])
            ],
            [
                keyMat[1][0] * keyMat[2][1] - keyMat[1][1] * keyMat[2][0],
                -(keyMat[0][0] * keyMat[2][1] - keyMat[0][1] * keyMat[2][0]),
                keyMat[0][0] * keyMat[1][1] - keyMat[0][1] * keyMat[1][0]
            ]
        ];
        keyMat = adj.map(row => row.map(v => mod(v * detInv, 26)));
    }
    let out = '';
    for (let i = 0; i < text.length; i += 3) {
        let p = [text.charCodeAt(i) - 65, text.charCodeAt(i + 1) - 65, text.charCodeAt(i + 2) - 65];
        for (let r = 0; r < 3; r++) {
            let sum = keyMat[r][0] * p[0] + keyMat[r][1] * p[1] + keyMat[r][2] * p[2];
            out += String.fromCharCode(mod(sum, 26) + 65);
        }
    }
    return out;
};

const ENIGMA_CONFIG = {
    rotors: {
        I: { wiring: "EKMFLGDQVZNTOWYHXUSPAIBRCJ", notch: "Q" },
        II: { wiring: "AJDKSIRUXBLHWTMCQGZNPYFVOE", notch: "E" },
        III: { wiring: "BDFHJLCPRTXVZNYEIWGAKMUSQO", notch: "V" },
        IV: { wiring: "ESOVPZJAYQUIRHXLNFTGKDCMWB", notch: "J" },
        V: { wiring: "VZBRGITYUPSDNHLXAWMJQOFECK", notch: "Z" }
    },
    reflectors: {
        B: "YRUHQSLDPXNGOKMIEBFZCWVJAT",
        C: "FVPJIAOYEDRZXWGCTKUQSBNMHL"
    }
};

class EnigmaRotor {
    constructor(type, startPos) {
        this.wiring = ENIGMA_CONFIG.rotors[type].wiring;
        this.notch = ENIGMA_CONFIG.rotors[type].notch.charCodeAt(0) - 65;
        this.pos = startPos.charCodeAt(0) - 65;
    }
    step() { this.pos = (this.pos + 1) % 26; }
    atNotch() { return this.pos === this.notch; }
    forward(c) {
        let shifted = (c + this.pos) % 26;
        let mapped = this.wiring.charCodeAt(shifted) - 65;
        return (mapped - this.pos + 26) % 26;
    }
    backward(c) {
        let shifted = (c + this.pos) % 26;
        let mapped = this.wiring.indexOf(String.fromCharCode(shifted + 65));
        return (mapped - this.pos + 26) % 26;
    }
}

const enigmaProcess = (text, rotorTypes, positions, reflectorType, plugboardStr) => {
    text = formatInput(text);
    let rotors = [
        new EnigmaRotor(rotorTypes[0], positions[0]), 
        new EnigmaRotor(rotorTypes[1], positions[1]), 
        new EnigmaRotor(rotorTypes[2], positions[2])  
    ];
    let reflector = ENIGMA_CONFIG.reflectors[reflectorType];
    let pb = {};
    let pbPairs = formatInput(plugboardStr).match(/.{1,2}/g) || [];
    for (let pair of pbPairs) {
        if (pair.length === 2) {
            pb[pair[0]] = pair[1];
            pb[pair[1]] = pair[0];
        }
    }
    let out = '';
    for (let i = 0; i < text.length; i++) {
        let char = text[i];
        let stepMid = rotors[2].atNotch();
        let stepLeft = rotors[1].atNotch();
        if (stepLeft) { rotors[0].step(); rotors[1].step(); } 
        else if (stepMid) { rotors[1].step(); }
        rotors[2].step(); 
        if (pb[char]) char = pb[char];
        let c = char.charCodeAt(0) - 65;
        c = rotors[2].forward(c);
        c = rotors[1].forward(c);
        c = rotors[0].forward(c);
        c = reflector.charCodeAt(c) - 65;
        c = rotors[0].backward(c);
        c = rotors[1].backward(c);
        c = rotors[2].backward(c);
        char = String.fromCharCode(c + 65);
        if (pb[char]) char = pb[char];
        out += char;
    }
    return out;
};

const App = () => {
    const [activeCipher, setActiveCipher] = React.useState('vigenere');
    const [input, setInput] = React.useState('');
    const [output, setOutput] = React.useState('');
    const [errorMsg, setErrorMsg] = React.useState('');
    const [toastMsg, setToastMsg] = React.useState('');

    const [vigKey, setVigKey] = React.useState('KUNCI');
    const [affKey, setAffKey] = React.useState({ a: 5, b: 8 });
    const [playKey, setPlayKey] = React.useState('KUNCI');
    const [hillKey, setHillKey] = React.useState([
        [6, 24, 1], [13, 16, 10], [20, 17, 15]
    ]); 
    const [eniKey, setEniKey] = React.useState({
        rotors: ['I', 'II', 'III'],
        positions: ['A', 'A', 'A'],
        reflector: 'B',
        plugboard: ''
    });

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3000);
    };

    const handleCopy = () => {
        if (!output) return;
        navigator.clipboard.writeText(output).then(() => {
            showToast('TEKS DISALIN!');
        });
    };

    const handleProcess = (isDecrypt) => {
        setErrorMsg('');
        try {
            let result = '';
            switch (activeCipher) {
                case 'vigenere': result = vigenere(input, vigKey, isDecrypt); break;
                case 'affine': result = affine(input, affKey.a, affKey.b, isDecrypt); break;
                case 'playfair': result = playfair(input, playKey, isDecrypt); break;
                case 'hill': result = hill3x3(input, hillKey, isDecrypt); break;
                case 'enigma': result = enigmaProcess(input, eniKey.rotors, eniKey.positions, eniKey.reflector, eniKey.plugboard); break;
            }
            setOutput(result);
            if(result) showToast('PROSES SELESAI!');
        } catch (err) {
            setErrorMsg(err.message);
            setOutput('');
        }
    };

    const renderKeyConfig = () => {
        const labelClass = "block text-[10px] sm:text-xs text-gray-700 mb-2 font-pixel uppercase";
        const inputClass = "w-full p-2 pixel-border-sm pixel-input font-mono-pixel text-2xl uppercase";
        
        switch (activeCipher) {
            case 'vigenere':
            case 'playfair':
                return (
                    <div>
                        <label className={labelClass}>KATA KUNCI (A-Z):</label>
                        <input type="text" value={activeCipher === 'vigenere' ? vigKey : playKey} 
                               onChange={(e) => activeCipher === 'vigenere' ? setVigKey(e.target.value) : setPlayKey(e.target.value)}
                               className={inputClass} placeholder="KUNCI" />
                    </div>
                );
            case 'affine':
                return (
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>NILAI A:</label>
                            <select value={affKey.a} onChange={(e) => setAffKey({...affKey, a: e.target.value})} className={inputClass + " bg-white"}>
                                 {[1,3,5,7,9,11,15,17,19,21,23,25].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>NILAI B:</label>
                            <input type="number" value={affKey.b} onChange={(e) => setAffKey({...affKey, b: e.target.value})} className={inputClass} min="0" max="25" />
                        </div>
                    </div>
                );
            case 'hill':
                return (
                    <div>
                        <label className={labelClass}>MATRIKS KUNCI 3X3:</label>
                        <div className="grid grid-cols-3 gap-2 w-full max-w-[200px] bg-[#d1d5db] p-3 pixel-border-sm">
                            {hillKey.map((row, r) => 
                                row.map((val, c) => (
                                    <input key={`${r}-${c}`} type="number" value={val} 
                                        onChange={(e) => {
                                            let newMat = [...hillKey];
                                            newMat[r][c] = e.target.value;
                                            setHillKey(newMat);
                                        }}
                                        className="w-full text-center p-1 pixel-border-sm pixel-input font-mono-pixel text-xl" />
                                ))
                            )}
                        </div>
                    </div>
                );
            case 'enigma':
                return (
                    <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-2 text-center text-[8px] sm:text-[10px] text-gray-700 font-pixel">
                            <div>L-ROTOR</div><div>M-ROTOR</div><div>R-ROTOR</div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {[0, 1, 2].map(i => (
                                <select key={`rotor-${i}`} value={eniKey.rotors[i]} onChange={(e) => {
                                    let newR = [...eniKey.rotors]; newR[i] = e.target.value; setEniKey({...eniKey, rotors: newR});
                                }} className={inputClass + " bg-white text-center p-1"}>
                                    {['I','II','III','IV','V'].map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            ))}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {[0, 1, 2].map(i => (
                                <select key={`pos-${i}`} value={eniKey.positions[i]} onChange={(e) => {
                                    let newP = [...eniKey.positions]; newP[i] = e.target.value; setEniKey({...eniKey, positions: newP});
                                }} className={inputClass + " bg-white text-center p-1"}>
                                    {Array.from({length: 26}, (_, x) => String.fromCharCode(x + 65)).map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                            <div>
                                <label className={labelClass}>REFLEKTOR:</label>
                                <select value={eniKey.reflector} onChange={(e) => setEniKey({...eniKey, reflector: e.target.value})} className={inputClass + " bg-white p-1"}>
                                    <option value="B">UKW B</option>
                                    <option value="C">UKW C</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>PLUGBOARD (EX: AB CD):</label>
                                <input type="text" value={eniKey.plugboard} onChange={(e) => setEniKey({...eniKey, plugboard: e.target.value})} className={inputClass + " p-1"} />
                            </div>
                        </div>
                    </div>
                );
        }
    };

    const ciphers = [
        { id: 'vigenere', name: 'VIGENERE' },
        { id: 'affine', name: 'AFFINE' },
        { id: 'playfair', name: 'PLAYFAIR' },
        { id: 'hill', name: 'HILL 3X3' },
        { id: 'enigma', name: 'ENIGMA' }
    ];

    return (
        <div className="max-w-5xl mx-auto relative">
            
            {toastMsg && (
                <div className="fixed top-5 left-1/2 transform -translate-x-1/2 z-50 bg-[#b9f6ca] text-[#2e7d32] p-4 pixel-border pixel-shadow font-pixel text-xs sm:text-sm animate-bounce">
                    &gt; {toastMsg}
                </div>
            )}

            <div className="bg-[#f5f5f5] pixel-border pixel-shadow text-[#4a4a4a] flex flex-col">
               
                <div className="bg-[#ffccbc] p-6 border-b-4 border-black text-center relative overflow-hidden">
                    <h1 className="text-xl sm:text-2xl font-pixel text-[#5d4037] drop-shadow-[2px_2px_0px_#fff]">
                        👾 CLASIC CRYPTOGRAPHY CALCULATOR 👾
                    </h1>
                    <p className="mt-3 text-[10px] sm:text-xs font-pixel text-[#5d4037] bg-white/60 inline-block px-2 py-1 pixel-border-sm">
                        by: salsabila luthfiyani - 21120123130060
                    </p>
                </div>

                <div className="flex flex-wrap border-b-4 border-black bg-[#cfd8dc]">
                    {ciphers.map(c => (
                        <button key={c.id} 
                            onClick={() => { setActiveCipher(c.id); setErrorMsg(''); setOutput(''); }}
                            className={`flex-1 py-3 px-2 sm:px-4 text-[8px] sm:text-[10px] font-pixel text-center transition-colors border-r-4 border-b-4 sm:border-b-0 border-black last:border-r-0
                            ${activeCipher === c.id 
                                ? 'bg-[#fff9c4] text-[#827717] shadow-[inset_0px_-4px_0px_0px_#fbc02d]' 
                                : 'bg-[#eceff1] text-[#546e7a] hover:bg-[#f5f5f5]'}`}>
                            {c.name}
                        </button>
                    ))}
                </div>

                <div className="p-4 sm:p-6 lg:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <div className="bg-[#b3e5fc] p-4 pixel-border pixel-shadow-sm">
                                <label className="block text-[10px] sm:text-xs font-pixel text-[#01579b] mb-2 flex items-center justify-between">
                                    <span>[ TEKS INPUT ]</span>
                                </label>
                                <textarea 
                                    value={input} 
                                    onChange={(e) => setInput(e.target.value)}
                                    className="w-full h-32 p-3 pixel-border-sm pixel-input font-mono-pixel text-2xl resize-none"
                                    placeholder="KETIK DI SINI..."
                                ></textarea>
                            </div>

                            <div className="bg-[#b2dfdb] p-4 pixel-border pixel-shadow-sm">
                                <h3 className="text-[10px] sm:text-xs font-pixel text-[#004d40] mb-4 border-b-4 border-black pb-2">
                                    ⚙️ CONFIG: {ciphers.find(c=>c.id === activeCipher).name}
                                </h3>
                                <div className="text-[#004d40]">
                                    {renderKeyConfig()}
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <button onClick={() => handleProcess(false)} 
                                    className="flex-1 bg-[#ff8a80] hover:bg-[#ff5252] text-white py-3 px-2 pixel-border pixel-shadow pixel-btn font-pixel text-[10px] sm:text-xs">
                                    🔐 ENCRYPT
                                </button>
                                <button onClick={() => handleProcess(true)} 
                                    className="flex-1 bg-[#81c784] hover:bg-[#66bb6a] text-white py-3 px-2 pixel-border pixel-shadow pixel-btn font-pixel text-[10px] sm:text-xs">
                                    🔓 DECRYPT
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col h-full space-y-4">
                            <div className="bg-[#e1bee7] p-4 pixel-border pixel-shadow-sm flex-grow flex flex-col relative">
                                <label className="block text-[10px] sm:text-xs font-pixel text-[#4a148c] mb-2 flex items-center justify-between">
                                    <span>[ TEKS OUTPUT ]</span>
                                    {output && (
                                        <button onClick={handleCopy} 
                                            className="bg-white text-[#4a148c] px-2 py-1 pixel-border-sm pixel-shadow-sm pixel-btn text-[8px]">
                                            📋 SALIN
                                        </button>
                                    )}
                                </label>
                                
                                <textarea 
                                    readOnly 
                                    value={output}
                                    className="w-full flex-grow min-h-[16rem] p-3 bg-[#212121] text-[#ccff90] pixel-border-sm font-mono-pixel text-3xl break-all focus:outline-none"
                                    placeholder=">_ HASIL..."
                                ></textarea>
                            </div>
                            
                            {errorMsg && (
                                <div className="bg-[#ffcdd2] border-4 border-[#ef5350] text-[#b71c1c] p-4 pixel-shadow-sm">
                                    <p className="font-pixel text-[10px] sm:text-xs mb-2">! ERROR !</p>
                                    <p className="font-mono-pixel text-lg">{errorMsg}</p>
                                </div>
                            )}
                        </div>
                        
                    </div>
                </div>
            </div>
        </div>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);