# MetaMask Connection Troubleshooting

## Issue
MetaMask extension is installed but not being detected by the dashboard.

## Solutions to Try

### 1. Check Browser Compatibility
MetaMask works best with:
- **Chrome/Brave** (Recommended)
- **Firefox**
- **Edge**

### 2. Verify MetaMask is Enabled
1. Click the MetaMask extension icon in your browser
2. Make sure it's unlocked (enter password if needed)
3. Check that the extension is enabled in your browser settings

### 3. Check Browser Console
1. Open the dashboard: http://localhost:8080
2. Press **F12** to open Developer Tools
3. Go to **Console** tab
4. Look for these messages:
   - ✅ "MetaMask detected!" = Working
   - ❌ "MetaMask NOT detected" = Issue

### 4. Refresh and Retry
1. Hard refresh the page: **Ctrl+Shift+R** (Windows) or **Cmd+Shift+R** (Mac)
2. Click "Connect Wallet" again

### 5. Check Extension Permissions
1. Go to browser extensions page:
   - Chrome: `chrome://extensions/`
   - Firefox: `about:addons`
   - Edge: `edge://extensions/`
2. Find MetaMask
3. Make sure it has permission to access all sites

### 6. Alternative: Use Browser DevTools
If MetaMask still doesn't work, you can interact directly with contracts using:
```javascript
// In browser console (F12)
const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
console.log('Connected:', await signer.getAddress());
```

### 7. Last Resort: Reinstall MetaMask
1. Backup your seed phrase first!
2. Remove MetaMask extension
3. Reinstall from https://metamask.io
4. Restore your wallet

## What Browser Are You Using?
Please let me know which browser you're using so I can provide more specific help!
