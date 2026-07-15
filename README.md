# Local Share Pro

🚀 Single-scan QR WebRTC file transfer application

**Features:**
- 📱 QR Code based room joining
- 🔗 Direct P2P file transfer with WebRTC
- 💾 Automatic file download on receiver
- ⚡ No server-side file storage
- 🌍 Works offline after initial connection
- 📝 Arabic UI support
- 🏥 Health check endpoint

## Deployment on Railway

### Prerequisites
- Node.js 18+
- npm

### Environment Variables
```
PORT=8080
NODE_ENV=production
```

### Start Command
```bash
npm start
```

### Endpoints
- **Home:** `/` - Serves the frontend
- **WebSocket:** `/ws` - WebRTC signaling
- **Health:** `/health` - Server status

## Usage

1. Visit the deployed URL
2. Click "تشغيل على الكمبيوتر" (Start on Computer)
3. Share the QR code with another device
4. Scan QR or share the link
5. Once connected, drag and drop files to transfer

## Local Development

```bash
npm install
npm start
# Open http://localhost:8080
```

## Technical Stack

- **Backend:** Express.js + WebSockets (ws)
- **Frontend:** Vanilla JavaScript + HTML5
- **File Transfer:** WebRTC Data Channels
- **Signaling:** Custom JSON over WebSocket
- **Styling:** Modern CSS Grid + Animations
