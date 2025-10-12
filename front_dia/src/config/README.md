# Frontend Configuration

## API Configuration

Update the `BASE_URL` in `src/config/api.js` to point to backend:

- **Local Development (Physical Device)**: Use computer's IP address (e.g., `http://192.168.1.100:4000`)
- **Local Development (Emulator)**: 
  - Android: `http://10.0.2.2:4000`
  - iOS Simulator: `http://localhost:4000`
- **Production**: Your deployed backend URL

## Theme

The theme configuration in `src/config/theme.js` uses the provided color scheme:
- Primary: #ee2624 (Red)
- Secondary: #faed35 (Yellow)
- Dark: #303030
- Light: #d9d9d9
- White: #ffffff

