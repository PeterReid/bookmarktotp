// Base32 decode
function base32Decode(s) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, value = 0, output = [];
  for (let i = 0; i < s.length; i++) {
    value = (value << 5) | alphabet.indexOf(s[i].toUpperCase());
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(output);
}

// TOTP generator
async function generateTOTP(secret) {
  const key = base32Decode(secret.replace(/\s/g, ''));
  const time = Math.floor(Date.now() / 1000 / 30);
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setUint32(4, time, false);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, buffer);
  const bytes = new Uint8Array(signature);
  const offset = bytes[bytes.length - 1] & 0x0f;
  const signatureView = new DataView(signature);
  const code = (signatureView.getUint32(offset) & 0x7fffffff) % 1000000;
  
  return code.toString().padStart(6, '0');
}

// Wait for page to load
addEventListener('DOMContentLoaded', () => {
  // Get secret from URL fragment (yes, that's what it's called!)
  const secret = location.hash.slice(1);
  document.body.innerHTML='<div id="code" style="font-size:5em;display:flex;height:100vh;align-items:center;justify-content:center;cursor:pointer">------';
  
  const codeEl = document.getElementById('code');
  
  // Copy to clipboard on click
  codeEl.onclick = () => navigator.clipboard.writeText(codeEl.textContent);

  // Update TOTP code
  async function update() {
    if (secret) {
      const code = await generateTOTP(secret);
      codeEl.textContent = code;
    }
  }

  // Update immediately and then every second
  update();
  setInterval(update, 1000);
});
